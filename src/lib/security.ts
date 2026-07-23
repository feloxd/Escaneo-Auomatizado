import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { getEnv } from "@/src/config/env";
import type { RoleCode } from "@/src/models";

export type AccessTokenPayload = {
  sub: string;
  email: string;
  name: string;
  role: RoleCode;
  type: "access";
};

function parseDuration(value: string): number {
  const amount = Number.parseInt(value.slice(0, -1), 10);
  const unit = value.at(-1);
  const multipliers = { s: 1, m: 60, h: 3600, d: 86_400 };
  return amount * multipliers[unit as keyof typeof multipliers];
}

export function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function createAccessToken(payload: Omit<AccessTokenPayload, "type">) {
  const env = getEnv();
  return jwt.sign(
    { ...payload, type: "access" },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"] },
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, getEnv().JWT_ACCESS_SECRET);
  if (typeof decoded === "string" || decoded.type !== "access") {
    throw new Error("Invalid access token");
  }
  return decoded as AccessTokenPayload;
}

export function createRefreshToken() {
  return randomBytes(48).toString("base64url");
}

export function hashRefreshToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function refreshExpirationDate() {
  return new Date(Date.now() + parseDuration(getEnv().JWT_REFRESH_EXPIRES_IN) * 1000);
}

export function accessMaxAge() {
  return parseDuration(getEnv().JWT_ACCESS_EXPIRES_IN);
}

export function refreshMaxAge() {
  return parseDuration(getEnv().JWT_REFRESH_EXPIRES_IN);
}
