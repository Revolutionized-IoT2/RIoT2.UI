import type { DeviceRecoveryStatus } from '@/models/generated/contracts';

const maxRetries = 20;
const maxDelaySeconds = 86400;

/** "retry 2 of 5 at 12:45" or "gave up after 5 retries"; empty when the node isn't retrying. */
export function recoveryText(recovery: DeviceRecoveryStatus | null | undefined): string {
  if (recovery == null)
    return '';
  if (recovery.gaveUp)
    return `gave up after ${recovery.attempt} retries`;
  if (recovery.nextAttemptAt == null)
    return `retry ${recovery.attempt} of ${recovery.maxAttempts} in progress`;
  const at = new Date(recovery.nextAttemptAt * 1000).toLocaleTimeString();
  return `retry ${recovery.attempt + 1} of ${recovery.maxAttempts} at ${at}`;
}

/** Retry delays as comma-separated minutes. */
export function formatRetryMinutes(seconds: number[] | null | undefined): string {
  return (seconds ?? []).map(s => +(s / 60).toFixed(2)).join(', ');
}

/** Comma-separated minutes as seconds: null when empty (the node's default), undefined when invalid. */
export function parseRetryMinutes(text: string): number[] | null | undefined {
  if (text.trim() == '')
    return null;
  const seconds = text.split(',').map(part => part.trim() == '' ? NaN : Math.round(Number(part) * 60));
  return seconds.length <= maxRetries && seconds.every(s => s >= 1 && s <= maxDelaySeconds) ? seconds : undefined;
}
