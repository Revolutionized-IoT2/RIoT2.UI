import { defineAsyncComponent } from 'vue';
import { ComponentSize, ComponentType } from '@/models/enums';
import type { JsonValue } from '@/models/generated/contracts';
import { defineCard } from '../../sdk/types';

export type ChargingSettings = {
  showPrivate: boolean;
  sessionCount: number | null;
};

// The sample's sessions: one business session last month, a private one this month and one still charging.
function sampleSessions(): JsonValue {
  const now = new Date();
  const month = (offset: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  const lastMonth = (day: number, hour: number) => new Date(now.getFullYear(), now.getMonth() - 1, day, hour, 4).toISOString();
  const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 3600 * 1000).toISOString();
  const session = (id: string, start: string, end: string | null, energy: number, cost: number, use: string) =>
    ({ id, connector: 'Garage', start, end, open: end == null, energy, cost, costUnit: '€', use, complete: end != null, estimated: false });
  return {
    months: [month(0), month(-1)],
    documents: [`charging-${month(-1)}-0123abcd.csv`, `charging-${month(-1)}-0123abcd.pdf`],
    sessions: [
      session('C1-3', hoursAgo(2), null, 18.4, 2.31, 'business'),
      session('C1-2', lastMonth(20, 7), lastMonth(20, 9), 9.1, 1.62, 'private'),
      session('C1-1', lastMonth(12, 21), lastMonth(13, 3), 52.7, 6.08, 'business'),
    ],
  };
}

export default defineCard<ChargingSettings>({
  kind: 'charging',
  title: 'Charging sessions',
  description: 'EV charging sessions of this and last month from a DEFA Power charger: mark each business or private, see the business totals, and create and download the monthly charging cost report (CSV and PDF).',
  icon: 'mdi-ev-station',
  category: 'other',
  legacyType: ComponentType.numericValue,
  defaultSize: ComponentSize.half,
  defaults: { showPrivate: true, sessionCount: 3 },
  settings: [
    { key: 'showPrivate', type: 'boolean', label: 'Show private sessions', hint: 'Off: only the business sessions are listed.' },
    { key: 'sessionCount', type: 'number', label: 'Sessions on the card', min: 1, step: 1, hint: 'The newest sessions listed on the card; "All sessions" opens the rest.' },
  ],
  elements: {
    slots: [
      {
        role: 'sessions', label: 'Sessions',
        hint: 'DEFA Power\'s charging sessions report; its mark charging session command lets the card mark sessions business or private.',
        report: 'required', command: 'optional', accepts: ['object'],
      },
      {
        role: 'report', label: 'Create report',
        hint: 'DEFA Power\'s create charging cost report command, for the card\'s create buttons.',
        report: 'none', command: 'optional',
      },
    ],
  },
  suits: schema => schema.properties?.sessions != null && schema.properties?.months != null ? 1 : 0,
  sample: {
    name: 'Home charging',
    elements: [
      {
        name: 'Charging sessions', properties: { role: 'sessions' }, values: [sampleSessions()], command: true,
        schema: { type: 'object', properties: { months: { type: 'array' }, documents: { type: 'array' }, sessions: { type: 'array' } } },
      },
      { name: 'Create charging cost report', properties: { role: 'report' }, values: ['previous'], schema: { type: 'string' }, command: true },
    ],
  },
  component: defineAsyncComponent(() => import('./ChargingCard.vue')),
});
