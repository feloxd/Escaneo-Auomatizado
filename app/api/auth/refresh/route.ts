import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { accessMaxAge, refreshMaxAge } from "@/src/lib/security";
import { requestIp } from "@/src/middlewares/auth";
import { authService } from "@/src/services/auth-service";
import { AppError } from "@/src/lib/errors";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const rawToken = request.cookies.get("refresh_token")?.value;
    if (!rawToken) throw new AppError(401, "MISSING_REFRESH_TOKEN", "La sesión ya no es válida.");
    const session = await authService.refresh(rawToken, {
      ipAddress: requestIp(request),
      userAgent: request.headers.get("user-agent"),
    });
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
    return apiError(error);
  }
}
