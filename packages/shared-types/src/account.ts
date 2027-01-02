export const USERNAME_MAX_LENGTH = 80;
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_BYTES = 72;

export type UsernameError = "REQUIRED" | "TOO_LONG" | "CONTAINS_AT";
export type PasswordError = "TOO_SHORT" | "TOO_LONG";

const countCharacters = (value: string) => Array.from(value).length;

export function validateUsername(username: string): UsernameError | null {
  const trimmed = username.trim();

  if (!trimmed) {
    return "REQUIRED";
  }
  if (countCharacters(trimmed) > USERNAME_MAX_LENGTH) {
    return "TOO_LONG";
  }
  return trimmed.includes("@") ? "CONTAINS_AT" : null;
}

export function validatePassword(password: string): PasswordError | null {
  if (countCharacters(password) < PASSWORD_MIN_LENGTH) {
    return "TOO_SHORT";
  }
  return new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES
    ? "TOO_LONG"
    : null;
}
