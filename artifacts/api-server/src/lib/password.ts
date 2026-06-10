import crypto from "crypto";

const ITERATIONS = 100000;
const KEY_LEN = 32;
const DIGEST = "sha256";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, ITERATIONS, KEY_LEN, DIGEST).toString("hex");
  return `pbkdf2:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (stored.startsWith("pbkdf2:")) {
    const [, salt, storedHash] = stored.split(":");
    const hash = crypto.pbkdf2Sync(password, salt, ITERATIONS, KEY_LEN, DIGEST).toString("hex");
    return hash === storedHash;
  }
  // Legacy placeholder: "hashed_<password>"
  if (stored.startsWith("hashed_")) {
    return stored === `hashed_${password}`;
  }
  return false;
}
