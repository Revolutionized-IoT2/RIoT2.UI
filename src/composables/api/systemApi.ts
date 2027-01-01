import { Constants } from '@/models/constants';
import { useHttpClient } from '@/composables/httpClientService';
import { useOrchestratorStore } from '@/stores/orchestratorStore';
import type { SystemHealth } from '@/models/systemHealth';
import type { SecurityInfo, ServiceLogEntry } from '@/models/generated/contracts';

/** The System page (I46): the health report, logs and restarts, and the request the connection banner probes the API with. */
export function useSystemApi() {

  const httpClient = useHttpClient();
  const orchestratorStore = useOrchestratorStore();

  // tests/contracts.test.mjs takes each URL's method from the httpClient call that follows it.
  const url = (path: string, id = '', deviceId = '') => orchestratorStore.baseUrl
    + path.replace('{id}', encodeURIComponent(id)).replace('{deviceId}', encodeURIComponent(deviceId));

  function getHealth(): Promise<SystemHealth | null> {
    return httpClient.get<SystemHealth>(orchestratorStore.baseUrl + Constants.urlSystemHealth, { timeout: 20000 });
  }

  function getSystemLogs(): Promise<ServiceLogEntry[] | null> {
    const target = url(Constants.urlSystemLogs);
    return httpClient.get<ServiceLogEntry[]>(target, { timeout: 20000 });
  }

  function getNodeLogs(id: string): Promise<ServiceLogEntry[] | null> {
    const target = url(Constants.urlNodeLogs, id);
    return httpClient.get<ServiceLogEntry[]>(target, { timeout: 20000 });
  }

  function restartNode(id: string): Promise<unknown> {
    const target = url(Constants.urlRestartNode, id);
    return httpClient.post(target, null);
  }

  function restartDevice(id: string, deviceId: string): Promise<unknown> {
    const target = url(Constants.urlRestartDevice, id, deviceId);
    return httpClient.post(target, null);
  }

  /** GET /api/security/info on the orchestrator: anonymous and answered without any work. */
  function ping(): Promise<SecurityInfo | null> {
    return httpClient.get<SecurityInfo>(orchestratorStore.baseUrl + Constants.urlSecurityInfo, { timeout: 5000, headers: { Accept: 'application/json' } });
  }

  return { getHealth, getSystemLogs, getNodeLogs, restartNode, restartDevice, ping };
}
