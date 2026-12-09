import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { useNodeApi } from '@/composables/api/nodeApi';
import { voiceSatelliteLinks as buildVoiceSatelliteLinks, type MonitoringLink } from '@/composables/monitoringLinks';
import { useRequests } from './requests';
import { useTemplatesStore } from './templatesStore';
import { NodeType } from '@/models/enums';
import type SystemNode from '@/models/systemNode';
import type NodeConfiguration from '@/models/nodeConfiguration';
import type DeviceConfiguration from '@/models/deviceConfiguration';
import type DeviceStatus from '@/models/deviceStatus';
import type { PluginFile } from '@/models/pluginFile';
import type { CronValidationResult } from '@/models/cronValidationResult';
import type { NodeSync } from '@/models/nodeSync';
import type { ConnectorInfo } from '@/models/connectorInfo';
import type { DeviceAuthorizationRequest } from '@/models/deviceAuthorizationRequest';

/** Configured and online nodes, and the node editor's requests. */
export const useNodesStore = defineStore('nodes', () => {
  const api = useNodeApi();
  const templates = useTemplatesStore();
  const { loading, error, run } = useRequests();

  const nodes = ref<SystemNode[]>([]);
  const onlineNodes = ref<SystemNode[]>([]);
  /** The online connectors (design 7.3 phase 3), listed apart from the nodes. */
  const connectors = ref<ConnectorInfo[]>([]);
  /** Settings links for configured Voice satellite (Echo) devices, shown in the Monitoring menu. */
  const voiceSatelliteLinks = ref<MonitoringLink[]>([]);
  let voiceSatellitesLoaded = false;
  let voiceSatelliteGeneration = 0;
  let voiceSatelliteLoadPromise: Promise<void> | null = null;

  /** The online workflow engine (Elsa), which the menu links to. */
  const workflowNode = computed(() => onlineNodes.value.find(x => x.nodeType == NodeType.workflow));

  async function load(): Promise<void> {
    await Promise.all([
      run(async () => { nodes.value = await api.getNodes() ?? []; }),
      loadOnline(),
    ]);
  }

  async function loadOnline(): Promise<void> {
    await run(async () => { onlineNodes.value = await api.getOnlineNodes() ?? []; });
  }

  async function getConfiguration(id: string): Promise<NodeConfiguration | null> {
    return await run(() => api.getNodeConfiguration(id)) ?? null;
  }

  /** Saves a configuration, then reloads the nodes and the templates. Resolves to success. */
  async function saveConfiguration(configuration: NodeConfiguration): Promise<boolean> {
    const id = await run(() => api.saveNodeConfiguration(configuration));
    if (id == null)
      return false;
    await Promise.all([load(), templates.load()]);
    await loadVoiceSatellites(nodes.value.map(n => n.id));
    return true;
  }

  /** Deletes a node, then reloads the nodes and the templates. Resolves to success. */
  async function deleteNode(id: string): Promise<boolean> {
    if (await run(() => api.deleteNode(id)) === undefined)
      return false;
    await Promise.all([load(), templates.load()]);
    await loadVoiceSatellites(nodes.value.map(n => n.id));
    return true;
  }

  async function getDeviceTemplates(nodeId: string): Promise<DeviceConfiguration[]> {
    return await run(() => api.getDeviceTemplates(nodeId)) ?? [];
  }

  async function getDeviceStatuses(nodeId: string): Promise<DeviceStatus[]> {
    return await run(() => api.getNodeDevicesStatus(nodeId)) ?? [];
  }

  /**
   * A node's device statuses for the account section's refresh and poll: it doesn't set `loading`, and a
   * failure resolves to null without a snackbar.
   */
  async function pollDeviceStatuses(nodeId: string): Promise<DeviceStatus[] | null> {
    try {
      return await api.getNodeDevicesStatus(nodeId) ?? [];
    } catch {
      return null;
    }
  }

  /**
   * Starts a device's sign-in with its provider and resolves to the provider's sign-in address. It rejects with
   * the `ApiError` instead of showing the snackbar: the device's account section shows the reason.
   */
  async function startDeviceAuthorization(nodeId: string, deviceId: string, request: DeviceAuthorizationRequest): Promise<string> {
    const result = await api.startDeviceAuthorization(nodeId, deviceId, request);
    if (result?.authorizeUrl == null || result.authorizeUrl == '')
      throw new Error('The orchestrator returned no sign-in address.');
    return result.authorizeUrl;
  }

  async function checkPlugin(url: string): Promise<PluginFile | null> {
    return await run(() => api.checkPlugin({ url })) ?? null;
  }

  async function validateCron(expression: string): Promise<CronValidationResult | null> {
    return await run(() => api.validateCron({ expression })) ?? null;
  }

  /**
   * Updates the nodes' sync fields from GET /api/v2/nodes/sync (design 7.2 phase 6). Meant to be
   * polled: it doesn't set `loading`, and a failure keeps the last state without a snackbar.
   */
  async function refreshSync(): Promise<void> {
    let sync: NodeSync[] | null;
    try {
      sync = await api.getSync();
    } catch {
      return;
    }
    for (const entry of sync ?? []) {
      const node = nodes.value.find(n => n.id == entry.id);
      if (node == null)
        continue;
      const cameOnline = !node.isOnline && entry.isOnline;
      node.isOnline = entry.isOnline;
      // An offline node's device states are unknown, not the ones it last reported.
      if (!entry.isOnline)
        node.deviceStatuses = [];
      else if (cameOnline)
        api.getNodeDevicesStatus(node.id).then(statuses => { node.deviceStatuses = statuses ?? []; }, () => {});
      node.pluginManifest = entry.pluginManifest ?? node.pluginManifest;
      node.desiredRevision = entry.desiredRevision;
      node.appliedRevision = entry.appliedRevision;
      node.syncState = entry.syncState;
      node.configurationState = entry.configurationState;
      node.lastError = entry.lastError;
      node.failedDevices = entry.failedDevices;
    }
  }

  /** Sends a node its configuration again ("re-apply"). Resolves to success. */
  async function reapply(id: string): Promise<boolean> {
    if (await run(() => api.applyConfiguration(id)) === undefined)
      return false;
    await refreshSync();
    return true;
  }

  /**
   * Reloads the connectors and their health. Meant to be polled: it doesn't set `loading`, and a failure (an
   * orchestrator before 1.17.0 answers 404) keeps the last list without a snackbar.
   */
  async function loadConnectors(): Promise<void> {
    try {
      connectors.value = await api.getConnectors() ?? [];
    } catch {
      // Keep the last list.
    }
  }

  /**
   * Loads settings links for configured Voice satellite (Echo) devices without setting `loading` or showing a
   * snackbar on failure.
   */
  async function loadVoiceSatellites(nodeIds?: string[]): Promise<void> {
    if (typeof api.getNodeConfiguration !== 'function')
      return;
    const generation = ++voiceSatelliteGeneration;
    let ids = nodeIds;
    if (ids == null) {
      if (typeof api.getSync !== 'function')
        return;
      try {
        const sync = await api.getSync();
        ids = (sync ?? []).map(n => n.id);
      } catch {
        return;
      }
    }
    if (generation !== voiceSatelliteGeneration)
      return;
    if (ids.length === 0) {
      voiceSatelliteLinks.value = [];
      voiceSatellitesLoaded = true;
      return;
    }
    const results = await Promise.allSettled(ids.map(id => api.getNodeConfiguration(id)));
    if (generation !== voiceSatelliteGeneration)
      return;
    if (results.every(r => r.status === 'rejected'))
      return;
    const configurations = results
      .filter((r): r is PromiseFulfilledResult<NodeConfiguration | null> => r.status === 'fulfilled' && r.value != null)
      .map(r => r.value as NodeConfiguration);
    voiceSatelliteLinks.value = buildVoiceSatelliteLinks(configurations);
    voiceSatellitesLoaded = true;
  }

  /** Loads Voice satellite links once per session; later calls are no-ops until a node or backup changes. */
  function ensureVoiceSatellitesLoaded(): Promise<void> {
    if (voiceSatellitesLoaded)
      return Promise.resolve();
    if (voiceSatelliteLoadPromise == null) {
      voiceSatelliteLoadPromise = loadVoiceSatellites().finally(() => {
        voiceSatelliteLoadPromise = null;
      });
    }
    return voiceSatelliteLoadPromise;
  }

  return {
    nodes, onlineNodes, connectors, voiceSatelliteLinks, workflowNode, loading, error,
    load, loadOnline, loadConnectors, loadVoiceSatellites, ensureVoiceSatellitesLoaded,
    getConfiguration, saveConfiguration, deleteNode,
    getDeviceTemplates, getDeviceStatuses, pollDeviceStatuses, startDeviceAuthorization, checkPlugin, validateCron, refreshSync, reapply
  };
});
