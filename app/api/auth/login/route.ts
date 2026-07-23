import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { accessMaxAge, refreshMaxAge } from "@/src/lib/security";
import { requestIp } from "@/src/middlewares/auth";
import { checkLoginRateLimit, clearLoginRateLimit } from "@/src/middlewares/rate-limit";
import { auditService } from "@/src/services/audit-service";
import { authService } from "@/src/services/auth-service";
import { loginSchema } from "@/src/validators/auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const ipAddress = requestIp(request);
  let identifier = "";
  try {
    const input = loginSchema.parse(await request.json());
    identifier = input.identifier;
    const rateKey = `${ipAddress}:${identifier}`;
    checkLoginRateLimit(rateKey);
    const session = await authService.login(input.identifier, input.password, {
      ipAddress,
      userAgent: request.headers.get("user-agent"),
    });
    clearLoginRateLimit(rateKey);
    if (!session.developmentFallback) {
      await auditService.record({
        userId: session.user.id,
        action: "inicio_sesion",
        newValue: { identifier },
        ipAddress,
        result: "exito",
      });
    }
    const response = success({
      accessToken: session.accessToken,
      tokenType: "Bearer",
      expiresIn: accessMaxAge(),
      user: session.user,
    });
    const secure = process.env.NODE_ENV === "production";
    response.cookies.set("access_token", session.accessToken, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      path: "/",
      maxAge: accessMaxAge(),
    });
    response.cookies.set("refresh_token", session.refreshToken, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      path: "/api/auth",
      maxAge: refreshMaxAge(),
    });
    return response;
  } catch (error) {
    await auditService.record({
      action: "inicio_sesion",
      newValue: identifier ? { identifier } : null,
      ipAddress,
      result: "error",
      errorMessage: error instanceof Error ? error.message : "Error desconocido",
    });
    return apiError(error);
  }
}
