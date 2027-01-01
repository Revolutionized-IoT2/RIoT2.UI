import type { JsonValue } from '@/models/generated/contracts';
import { isJsonObject } from '@/composables/jsonValue';

export type SessionUse = 'business' | 'private';

/** One charging session from DEFA Power's `sessions` report. */
export interface ChargingSession {
  id: string;
  connector: string;
  /** ISO times in the node's local time; `end` is null while the car is plugged in. */
  start: string;
  end: string | null;
  open: boolean;
  energy: number;
  cost: number;
  costUnit: string;
  use: SessionUse;
  complete: boolean;
  estimated: boolean;
}

/** A month of sessions, newest first, with the business totals and the report files. */
export interface ChargingMonth {
  month: string;
  sessions: ChargingSession[];
  businessEnergy: number;
  businessCost: number;
  costUnit: string;
  complete: boolean;
  documents: string[];
}

const number = (value: JsonValue | undefined) => typeof value === 'number' && Number.isFinite(value) ? value : 0;
const text = (value: JsonValue | undefined) => typeof value === 'string' ? value : '';

function readSession(value: JsonValue): ChargingSession | undefined {
  if (!isJsonObject(value) || typeof value.id !== 'string' || typeof value.start !== 'string')
    return undefined;
  const end = typeof value.end === 'string' && value.end !== '' ? value.end : null;
  return {
    id: value.id,
    connector: text(value.connector),
    start: value.start,
    end,
    open: value.open === true || end == null,
    energy: number(value.energy),
    cost: number(value.cost),
    costUnit: text(value.costUnit) || '€',
    use: value.use === 'business' ? 'business' : 'private',
    complete: value.complete === true,
    estimated: value.estimated === true,
  };
}

/** The ledger month of a session: the month it ended in (an open one: the current month), in the node's local time. */
export function monthOf(session: ChargingSession, currentMonth: string): string {
  return session.end?.slice(0, 7) ?? currentMonth;
}

/**
 * The report's months, newest first, each with its sessions, business totals and report files. `uses` are marks the
 * card has sent that the next report confirms.
 */
export function readMonths(value: JsonValue | undefined, uses: Record<string, SessionUse> = {}): ChargingMonth[] {
  if (!isJsonObject(value))
    return [];
  const months = Array.isArray(value.months) ? value.months.filter((m): m is string => typeof m === 'string') : [];
  const documents = Array.isArray(value.documents) ? value.documents.filter((d): d is string => typeof d === 'string') : [];
  const sessions = (Array.isArray(value.sessions) ? value.sessions : [])
    .map(readSession)
    .filter((s): s is ChargingSession => s != null)
    .map(s => uses[s.id] != null ? { ...s, use: uses[s.id] } : s);
  const current = months[0] ?? '';
  return months.map(month => {
    const inMonth = sessions.filter(s => monthOf(s, current) === month);
    const business = inMonth.filter(s => s.use === 'business');
    return {
      month,
      sessions: inMonth,
      businessEnergy: business.reduce((sum, s) => sum + s.energy, 0),
      businessCost: business.reduce((sum, s) => sum + s.cost, 0),
      costUnit: inMonth[0]?.costUnit ?? '€',
      complete: business.every(s => s.complete),
      documents: documents.filter(d => d.includes(`-${month}-`)).sort(),
    };
  });
}

/** A month with the sessions a list shows of it. */
export type ChargingMonthRows = ChargingMonth & { rows: ChargingSession[] };

/** Each month with the sessions to list: the `count` newest across the months, or all of them. */
export function listSessions(months: ChargingMonth[], count = Infinity): ChargingMonthRows[] {
  let left = count;
  return months.map(month => {
    const rows = month.sessions.slice(0, left);
    left -= rows.length;
    return { ...month, rows };
  });
}

/** "November 2026" for "2026-11". */
export function monthTitle(month: string): string {
  const [year, index] = month.split('-').map(Number);
  if (!year || !index)
    return month;
  return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(year, index - 1, 1));
}

/** "4.11. 12:04–13:10", in the browser's time zone. */
export function sessionTime(session: ChargingSession): string {
  const start = new Date(session.start);
  if (Number.isNaN(start.getTime()))
    return session.start;
  const day = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'numeric' });
  const time = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
  if (session.end == null)
    return `${day.format(start)} ${time.format(start)}–`;
  const end = new Date(session.end);
  return end.toDateString() === start.toDateString()
    ? `${day.format(start)} ${time.format(start)}–${time.format(end)}`
    : `${day.format(start)} ${time.format(start)}–${day.format(end)} ${time.format(end)}`;
}
