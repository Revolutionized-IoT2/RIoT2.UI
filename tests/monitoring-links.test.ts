// The menu's Monitoring links: only http(s) addresses become links, so an empty setting, or a placeholder the
// image's entrypoint didn't replace, shows nothing. Configured Voice satellite (Echo) devices add links to their
// own settings page on port 28931.
import { expect, test } from 'vitest';
import {
  monitoringLinks,
  voiceSatelliteClassName,
  voiceSatelliteLinks,
  voiceSatelliteSettingsUrl,
} from '@/composables/monitoringLinks';
import type NodeConfiguration from '@/models/nodeConfiguration';
import type DeviceConfiguration from '@/models/deviceConfiguration';

function node(id: string, name: string, devices: Partial<DeviceConfiguration>[]): NodeConfiguration {
  return {
    id,
    name,
    pluginPackageUrl: '',
    deviceConfigurations: devices.map((d, i) => ({
      id: d.id ?? `${id}-d${i}`,
      name: d.name ?? 'Voice satellite',
      classFullName: d.classFullName ?? voiceSatelliteClassName,
      commandTemplates: null,
      reportTemplates: null,
      refreshSchedule: '',
      deviceParameters: d.deviceParameters ?? null,
      matterEndpoints: null,
    })),
  };
}

test('the tools with an address get a link, in a fixed order', () => {
  const links = monitoringLinks({ prometheus: 'http://192.168.0.37:9090', grafana: ' http://192.168.0.35:3000 ' });

  expect(links.map(l => [l.title, l.url])).toEqual([
    ['Grafana', 'http://192.168.0.35:3000/'],
    ['Prometheus', 'http://192.168.0.37:9090/'],
  ]);
});

test('empty settings, placeholders and other schemes give no link', () => {
  expect(monitoringLinks({})).toEqual([]);
  expect(monitoringLinks({ grafana: '', influxdb: 'VITE_INFLUXDB_URL', prometheus: 'javascript:alert(1)' })).toEqual([]);
});

test('voiceSatelliteSettingsUrl builds port 28931 URLs for IPv4, hostnames and IPv6, rejecting invalid hosts', () => {
  expect(voiceSatelliteSettingsUrl(' 192.168.1.50 ')).toBe('http://192.168.1.50:28931/');
  expect(voiceSatelliteSettingsUrl('echo-kitchen.local')).toBe('http://echo-kitchen.local:28931/');
  expect(voiceSatelliteSettingsUrl('fe80::1')).toBe('http://[fe80::1]:28931/');
  expect(voiceSatelliteSettingsUrl('[fe80::1]')).toBe('http://[fe80::1]:28931/');

  for (const invalid of ['', '   ', '192.168.1.50:16700', 'http://192.168.1.50', 'javascript:alert(1)', 'echo/admin', 'user@echo', 'echo?x=1'])
    expect(voiceSatelliteSettingsUrl(invalid)).toBeNull();
});

test('a single Voice satellite device gets an Echo link (or its custom name) for both protocols', () => {
  const defaultNamed = voiceSatelliteLinks([
    node('n1', 'Living room', [{ name: 'Voice satellite', deviceParameters: { host: '192.168.1.50', protocol: 'esphome' } }]),
  ]);
  expect(defaultNamed).toEqual([
    { title: 'Echo', icon: 'mdi-microphone-outline', url: 'http://192.168.1.50:28931/' },
  ]);

  const renamed = voiceSatelliteLinks([
    node('n1', 'Kitchen', [{ name: 'Kitchen Echo', deviceParameters: { Host: '192.168.1.51', protocol: 'wyoming' } }]),
  ]);
  expect(renamed).toEqual([
    { title: 'Kitchen Echo', icon: 'mdi-microphone-outline', url: 'http://192.168.1.51:28931/' },
  ]);
});

test('multiple Voice satellite devices disambiguate duplicate names with node name or host', () => {
  const twoDefaults = voiceSatelliteLinks([
    node('n2', 'Living room', [{ name: 'Voice satellite', deviceParameters: { host: '192.168.1.52' } }]),
    node('n1', 'Kitchen', [{ name: 'Voice satellite', deviceParameters: { host: '192.168.1.51' } }]),
  ]);
  expect(twoDefaults.map(l => [l.title, l.url])).toEqual([
    ['Echo (Kitchen)', 'http://192.168.1.51:28931/'],
    ['Echo (Living room)', 'http://192.168.1.52:28931/'],
  ]);

  const sameNodeNames = voiceSatelliteLinks([
    node('n1', 'Node', [{ name: 'Voice satellite', deviceParameters: { host: '192.168.1.51' } }]),
    node('n2', 'Node', [{ name: 'Voice satellite', deviceParameters: { host: '192.168.1.52' } }]),
  ]);
  expect(sameNodeNames.map(l => [l.title, l.url])).toEqual([
    ['Echo (192.168.1.51)', 'http://192.168.1.51:28931/'],
    ['Echo (192.168.1.52)', 'http://192.168.1.52:28931/'],
  ]);

  const distinctNames = voiceSatelliteLinks([
    node('n1', 'Kitchen', [{ name: 'Kitchen Echo', deviceParameters: { host: '192.168.1.51' } }]),
    node('n2', 'Hall', [{ name: 'Voice satellite', deviceParameters: { host: '192.168.1.52' } }]),
  ]);
  expect(distinctNames.map(l => [l.title, l.url])).toEqual([
    ['Echo', 'http://192.168.1.52:28931/'],
    ['Kitchen Echo', 'http://192.168.1.51:28931/'],
  ]);
});

test('other devices, missing hosts and duplicate hosts are skipped', () => {
  const links = voiceSatelliteLinks([
    node('n1', 'Node 1', [
      { classFullName: 'RIoT2.Net.Devices.Catalog.GoogleCast', name: 'Speaker', deviceParameters: { host: '192.168.1.40' } },
      { name: 'Voice satellite', deviceParameters: { host: '' } },
      { name: 'Voice satellite', deviceParameters: { host: '192.168.1.50' } },
    ]),
    node('n2', 'Node 2', [
      { name: 'Duplicate Echo', deviceParameters: { host: '192.168.1.50' } },
    ]),
  ]);
  expect(links).toEqual([
    { title: 'Echo', icon: 'mdi-microphone-outline', url: 'http://192.168.1.50:28931/' },
  ]);
});
