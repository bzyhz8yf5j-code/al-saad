const DURATION_PATTERN = /^(\d+)(s|m|h|d)$/i;

const UNIT_SECONDS: Record<string, number> = {
  s: 1,
  m: 60,
  h: 3_600,
  d: 86_400,
};

export function durationToSeconds(
  value: string | undefined,
  fallbackSeconds: number,
): number {
  if (!value) return fallbackSeconds;

  const normalized = value.trim().toLowerCase();
  if (/^\d+$/.test(normalized)) {
    const seconds = Number(normalized);
    return Number.isSafeInteger(seconds) && seconds > 0
      ? seconds
      : fallbackSeconds;
  }

  const match = DURATION_PATTERN.exec(normalized);
  if (!match) return fallbackSeconds;

  const amount = Number(match[1]);
  const multiplier = UNIT_SECONDS[match[2]];
  const seconds = amount * multiplier;

  return Number.isSafeInteger(seconds) && seconds > 0
    ? seconds
    : fallbackSeconds;
}
