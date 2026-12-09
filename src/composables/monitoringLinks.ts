import type NodeConfiguration from '@/models/nodeConfiguration';

/**
 * Links to the monitoring tools that run next to RIoT2 (Grafana, InfluxDB, Prometheus), from the image's
 * VITE_GRAFANA_URL, VITE_INFLUXDB_URL and VITE_PROMETHEUS_URL, and to the settings pages of configured
 * Voice satellite (Echo / hassmic) devices. A tool without an http(s) address has no link: the setting is
 * empty, or the bundle still holds the placeholder the image's entrypoint replaces.
 */
export interface MonitoringLink {
  title: string;
  icon: string;
  url: string;
}

export interface MonitoringUrls {
  grafana?: string;
  influxdb?: string;
  prometheus?: string;
}

export const voiceSatelliteClassName = 'RIoT2.Net.Devices.Catalog.VoiceSatellite';

const voiceSatelliteSettingsPort = 28931;
const defaultVoiceSatelliteName = 'Voice satellite';
const echoIcon = 'mdi-microphone-outline';

const tools: (Omit<MonitoringLink, 'url'> & { key: keyof MonitoringUrls })[] = [
  { key: 'grafana', title: 'Grafana', icon: 'mdi-chart-box-outline' },
  { key: 'influxdb', title: 'InfluxDB', icon: 'mdi-database-outline' },
  { key: 'prometheus', title: 'Prometheus', icon: 'mdi-fire' },
];

function httpUrl(value: string | undefined): string | null {
  const text = value?.trim();
  if (!text)
    return null;
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

export function monitoringLinks(urls: MonitoringUrls): MonitoringLink[] {
  return tools.flatMap(({ key, title, icon }) => {
    const url = httpUrl(urls[key]);
    return url ? [{ title, icon, url }] : [];
  });
}

/** Builds hassmic's settings page URL (`http://<host>:28931/`) from a Voice satellite device's `host` parameter. */
export function voiceSatelliteSettingsUrl(host: string | undefined): string | null {
  const text = host?.trim();
  if (!text || /[\s/\\?#@]/.test(text))
    return null;
  // Bracket bare IPv6 addresses; a host:port or scheme value then also fails URL parsing.
  const authority = text.includes(':') && !text.startsWith('[') ? `[${text}]` : text;
  try {
    const url = new URL(`http://${authority}:${voiceSatelliteSettingsPort}/`);
    if (url.protocol !== 'http:' || url.port !== String(voiceSatelliteSettingsPort) || url.pathname !== '/'
      || url.username !== '' || url.password !== '' || url.search !== '' || url.hash !== '')
      return null;
    return url.href;
  } catch {
    return null;
  }
}

function deviceParameter(parameters: Record<string, string> | null | undefined, key: string): string | undefined {
  if (parameters == null)
    return undefined;
  if (key in parameters)
    return parameters[key];
  const wanted = key.toLowerCase();
  const match = Object.keys(parameters).find(k => k.toLowerCase() === wanted);
  return match !== undefined ? parameters[match] : undefined;
}

interface EchoEntry {
  url: string;
  baseTitle: string;
  nodeName: string;
  host: string;
}

/** Monitoring links for every configured Voice satellite (Echo) device with a valid `host` parameter. */
export function voiceSatelliteLinks(configurations: readonly NodeConfiguration[]): MonitoringLink[] {
  const entries: EchoEntry[] = [];
  const seenUrls = new Set<string>();
  const sortedNodes = [...configurations].sort((a, b) =>
    (a.name || a.id || '').localeCompare(b.name || b.id || '', undefined, { sensitivity: 'base' }),
  );

  for (const node of sortedNodes) {
    for (const device of node.deviceConfigurations ?? []) {
      if (device.classFullName !== voiceSatelliteClassName)
        continue;
      const host = deviceParameter(device.deviceParameters, 'host')?.trim();
      const url = voiceSatelliteSettingsUrl(host);
      if (url == null || seenUrls.has(url))
        continue;
      seenUrls.add(url);
      const deviceName = device.name?.trim() ?? '';
      const baseTitle = deviceName !== '' && deviceName.toLowerCase() !== defaultVoiceSatelliteName.toLowerCase()
        ? deviceName
        : 'Echo';
      entries.push({ url, baseTitle, nodeName: node.name?.trim() ?? '', host: host! });
    }
  }

  const baseCounts = new Map<string, number>();
  for (const entry of entries) {
    const key = entry.baseTitle.toLowerCase();
    baseCounts.set(key, (baseCounts.get(key) ?? 0) + 1);
  }

  const preliminary = entries.map(entry => {
    const duplicate = (baseCounts.get(entry.baseTitle.toLowerCase()) ?? 0) > 1;
    if (!duplicate)
      return { entry, title: entry.baseTitle };
    const suffix = entry.nodeName || entry.host;
    return { entry, title: `${entry.baseTitle} (${suffix})` };
  });

  const titleCounts = new Map<string, number>();
  for (const item of preliminary) {
    const key = item.title.toLowerCase();
    titleCounts.set(key, (titleCounts.get(key) ?? 0) + 1);
  }

  return preliminary.map(({ entry, title }) => ({
    title: (titleCounts.get(title.toLowerCase()) ?? 0) > 1 ? `${entry.baseTitle} (${entry.host})` : title,
    icon: echoIcon,
    url: entry.url,
  }));
}
