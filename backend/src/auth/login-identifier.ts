export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
export const USERNAME_PATTERN = /^[\p{L}\p{N}._-]+$/u;

export type LoginIdentifier =
  | { kind: 'email'; normalized: string }
  | { kind: 'username'; normalized: string };

export function normalizeUsername(value: string): string {
  return value.normalize('NFKC').trim().toLowerCase();
}

export function normalizeLoginIdentifier(value: string): LoginIdentifier {
  const trimmed = value.trim();
  if (trimmed.includes('@')) {
    return { kind: 'email', normalized: trimmed.toLowerCase() };
  }
  return { kind: 'username', normalized: normalizeUsername(trimmed) };
}
