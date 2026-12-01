// The charging sessions card's reading of DEFA Power's sessions report.
import { expect, test } from 'vitest';
import { readMonths } from '@/dashboard/cards/charging/charging';
import type { JsonValue } from '@/models/generated/contracts';

const report = {
  months: ['2026-12', '2026-11'],
  documents: ['charging-2026-11-0123abcd.pdf', 'charging-2026-11-0123abcd.csv', 'charging-2026-10-0123abcd.csv'],
  sessions: [
    { id: 'C1-4', connector: 'Garage', start: '2026-12-01T20:00:00+02:00', end: null, open: true, energy: 5, cost: 1, costUnit: '€', use: 'business', complete: false, estimated: false },
    { id: 'C1-3', connector: 'Garage', start: '2026-11-30T22:00:00+02:00', end: '2026-12-01T06:00:00+02:00', open: false, energy: 40, cost: 4, costUnit: '€', use: 'business', complete: true, estimated: true },
    { id: 'C1-2', connector: 'Garage', start: '2026-11-20T18:00:00+02:00', end: '2026-11-20T20:00:00+02:00', open: false, energy: 10, cost: 2.5, costUnit: '€', use: 'private', complete: true, estimated: false },
    { id: 'C1-1', connector: 'Garage', start: '2026-11-04T12:04:05+02:00', end: '2026-11-04T13:10:05+02:00', open: false, energy: 11, cost: 1.79, costUnit: '€', use: 'business', complete: false, estimated: false },
    { id: 7, start: 'broken' },
  ],
} as unknown as JsonValue;

test('sessions go to the month they ended in, with the business totals and the files of the month', () => {
  const [december, november] = readMonths(report);

  expect(december.month).toBe('2026-12');
  expect(december.sessions.map(s => s.id)).toEqual(['C1-4', 'C1-3']);
  expect(december.businessEnergy).toBe(45);
  expect(december.documents).toEqual([]);
  expect(december.sessions[0].open).toBe(true);
  expect(december.sessions[1].estimated).toBe(true);

  expect(november.sessions.map(s => s.id)).toEqual(['C1-2', 'C1-1']);
  expect(november.businessEnergy).toBe(11);
  expect(november.businessCost).toBeCloseTo(1.79);
  expect(november.complete).toBe(false);
  expect(november.documents).toEqual(['charging-2026-11-0123abcd.csv', 'charging-2026-11-0123abcd.pdf']);
});

test('a mark the card sent counts at once', () => {
  const [, november] = readMonths(report, { 'C1-2': 'business' });
  expect(november.businessEnergy).toBe(21);
  expect(november.businessCost).toBeCloseTo(4.29);
});

test('a value that is not a sessions report has no months', () => {
  expect(readMonths(21)).toEqual([]);
  expect(readMonths(null as never)).toEqual([]);
  expect(readMonths({ months: 'x', sessions: {} })).toEqual([]);
});
