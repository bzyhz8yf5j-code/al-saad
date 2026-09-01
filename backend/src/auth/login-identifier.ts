export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
export const USERNAME_PATTERN = /^[\p{L}\p{N}._-]+$/u;
export const E164_PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;

export type LoginIdentifier =
  | { kind: 'email'; normalized: string }
  | { kind: 'phone'; normalized: string }
  | { kind: 'username'; normalized: string };

export function normalizeUsername(value: string): string {
  return value.normalize('NFKC').trim().toLowerCase();
}

export function normalizePhone(value: string): string {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, '');
  return trimmed.startsWith('+') ? `+${digits}` : trimmed;
}

export function normalizeLoginIdentifier(value: string): LoginIdentifier {
  const trimmed = value.trim();
  if (trimmed.includes('@')) {
    return { kind: 'email', normalized: trimmed.toLowerCase() };
  }
  if (trimmed.startsWith('+')) {
    return { kind: 'phone', normalized: normalizePhone(trimmed) };
  }
  return { kind: 'username', normalized: normalizeUsername(trimmed) };
}
