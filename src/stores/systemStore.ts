import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useSystemApi } from '@/composables/api/systemApi';
import { errorMessage } from '@/composables/errors';
import type { SystemHealth } from '@/models/systemHealth';
import type { ServiceLogEntry } from '@/models/generated/contracts';
import { useRequests } from './requests';

/**
 * The System page (I46): the health report and the connection banner's API probe. Both are quiet polls:
 * a failure keeps the last report and sets `error` without the snackbar, because the banner already says
 * when the API is unreachable.
 */
export const useSystemStore = defineStore('system', () => {
  const api = useSystemApi();

  const health = ref<SystemHealth | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  /** Warnings and errors by node id; the orchestrator's under ''. A node that couldn't tell has the reason. */
  const logs = ref<Record<string, ServiceLogEntry[] | string>>({});
  const requests = useRequests();

  async function load(): Promise<void> {
    if (loading.value)
      return;
    loading.value = true;
    try {
      health.value = await api.getHealth();
      error.value = null;
    } catch (failure) {
      error.value = errorMessage(failure);
    } finally {
      loading.value = false;
    }
  }

  async function loadLogs(nodeId = ''): Promise<void> {
    try {
      logs.value[nodeId] = (nodeId ? await api.getNodeLogs(nodeId) : await api.getSystemLogs()) ?? [];
    } catch (failure) {
      logs.value[nodeId] = errorMessage(failure);
    }
  }

  /** True when the orchestrator sent the restart; a failure is shown. */
  async function restart(nodeId: string, deviceId?: string): Promise<boolean> {
    const result = await requests.run(async () => {
      await (deviceId ? api.restartDevice(nodeId, deviceId) : api.restartNode(nodeId));
      return true;
    });
    return result === true;
  }

  /** Asks the API whether it answers; httpClientService records the result for the banner. */
  async function ping(): Promise<void> {
    try {
      await api.ping();
    } catch {
      // Recorded by httpClientService.
    }
  }

  return { health, loading, error, logs, load, loadLogs, restart, ping };
});
