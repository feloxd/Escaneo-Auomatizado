import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { AppError } from "@/src/lib/errors";
import { type AccessTokenPayload, verifyAccessToken } from "@/src/lib/security";
import type { RoleCode } from "@/src/models";

function enforceRole(user: AccessTokenPayload, roles?: RoleCode[]) {
  if (roles && !roles.includes(user.role)) {
    throw new AppError(403, "FORBIDDEN", "No tienes permisos para realizar esta acción.");
  }
  return user;
}

export function requireApiUser(request: NextRequest, roles?: RoleCode[]) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : request.cookies.get("access_token")?.value;
  if (!token) throw new AppError(401, "UNAUTHENTICATED", "Debes iniciar sesión.");
  try {
    return enforceRole(verifyAccessToken(token), roles);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(401, "INVALID_ACCESS_TOKEN", "La sesión expiró.");
  }
}

export async function getPageUser(roles?: RoleCode[]) {
  const token = (await cookies()).get("access_token")?.value;
  if (!token) return null;
  try {
    return enforceRole(verifyAccessToken(token), roles);
  } catch {
    return null;
  }
}

export function requestIp(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? request.headers.get("x-real-ip")
    ?? "unknown";
}
