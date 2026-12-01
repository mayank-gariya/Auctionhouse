export const LIMITS = {
  usernameMin: 3,
  usernameMax: 30,
  emailMax: 254,
  passwordMin: 8,
  // bcrypt ignores everything after 72 bytes
  passwordMaxBytes: 72,
  roomNameMax: 60,
  titleMax: 80,
  descriptionMax: 500,
  amountMax: 1_000_000_000,
  queueMax: 100,
};

const USERNAME = /^[A-Za-z0-9_.\- ]+$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

// Anything that is not a string becomes empty, which blocks query injection
export const text = (value: unknown): string =>
  typeof value === 'string' && !CONTROL.test(value) ? value.trim() : '';

export const isObjectId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);

// Money: a finite number from 0 up to the limit with at most two decimals
export const amount = (value: unknown): number | null => {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !/^\d+(\.\d{1,2})?$/.test(value.trim())) return null;

  const number = Number(value);

  if (!Number.isFinite(number) || number < 0 || number > LIMITS.amountMax) return null;
  if (Math.abs(number * 100 - Math.round(number * 100)) > 1e-6) return null;
  return number;
};

export const usernameError = (value: string): string | null => {
  if (value.length < LIMITS.usernameMin || value.length > LIMITS.usernameMax) {
    return `Username must be ${LIMITS.usernameMin} to ${LIMITS.usernameMax} characters.`;
  }
  return USERNAME.test(value) ? null : 'Username can use letters, numbers, spaces, dots, dashes and underscores.';
};

export const emailError = (value: string): string | null =>
  value.length <= LIMITS.emailMax && EMAIL.test(value) ? null : 'Enter a valid email address.';

export const passwordError = (value: string): string | null => {
  if (value.length < LIMITS.passwordMin) {
    return `Password must be at least ${LIMITS.passwordMin} characters long.`;
  }
  return Buffer.byteLength(value) <= LIMITS.passwordMaxBytes ? null : 'Password is too long.';
};


// Must match the ids in frontend/src/data/characters.js
const CHARACTERS = ['puffer', 'octo', 'seal', 'turtle', 'dog', 'cat', 'raccoon', 'penguin'];

export const characterId = (value: unknown): string | undefined =>
  typeof value === 'string' && CHARACTERS.includes(value) ? value : undefined;