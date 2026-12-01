// These mirror src/utils/validate.ts on the server, which has the final say
export const LIMITS = {
  usernameMin: 3,
  usernameMax: 30,
  emailMax: 254,
  passwordMin: 8,
  passwordMaxBytes: 72,
  roomNameMax: 60,
  titleMax: 80,
  descriptionMax: 500,
  amountMax: 1_000_000_000,
};

export const usernameError = (value) => {
  if (value.length < LIMITS.usernameMin || value.length > LIMITS.usernameMax) {
    return `Username must be ${LIMITS.usernameMin} to ${LIMITS.usernameMax} characters.`;
  }
  return /^[A-Za-z0-9_.\- ]+$/.test(value) ? "" : "Username can use letters, numbers, spaces, dots, dashes and underscores.";
};

export const emailError = (value) =>
  value.length <= LIMITS.emailMax && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Enter a valid email address.";

export const passwordError = (value) => {
  if (value.length < LIMITS.passwordMin) return `Password must be at least ${LIMITS.passwordMin} characters long.`;
  return new TextEncoder().encode(value).length <= LIMITS.passwordMaxBytes ? "" : "Password is too long.";
};

export const isRoomId = (value) => /^[a-f0-9]{24}$/i.test(value);

// Money: digits with at most two decimals, up to the limit
export const isAmount = (value) => /^\d+(\.\d{1,2})?$/.test(value) && Number(value) <= LIMITS.amountMax;
