import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { authService } from "@/src/services/auth-service";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    await authService.logout(request.cookies.get("refresh_token")?.value);
    const response = success({ message: "Sesión cerrada." });
    response.cookies.set("access_token", "", { httpOnly: true, path: "/", maxAge: 0 });
    response.cookies.set("refresh_token", "", { httpOnly: true, path: "/api/auth", maxAge: 0 });
    return response;
  } catch (error) {
    return apiError(error);
  }
}
