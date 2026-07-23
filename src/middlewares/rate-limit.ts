import { AppError } from "@/src/lib/errors";

type Entry = { count: number; resetAt: number };
const attempts = new Map<string, Entry>();

export function checkLoginRateLimit(key: string, limit = 8, windowMs = 15 * 60_000) {
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (current.count >= limit) {
    throw new AppError(429, "RATE_LIMITED", "Demasiados intentos. Intenta nuevamente más tarde.");
  }
  current.count += 1;
}

export function clearLoginRateLimit(key: string) {
  attempts.delete(key);
}
