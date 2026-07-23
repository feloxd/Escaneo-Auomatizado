import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.DEMO_ADMIN_USERNAME = "test-admin";
  process.env.DEMO_ADMIN_PASSWORD = "test-password-11";
  process.env.DEMO_ADMIN_EMAIL = "test-admin@example.test";
});

import { authService } from "@/src/services/auth-service";
import { verifyAccessToken } from "@/src/lib/security";

describe("acceso administrativo de desarrollo", () => {
  it("permite iniciar sesión con variables locales sin depender de MySQL", async () => {
    const session = await authService.login("test-admin", "test-password-11", {});
    expect(session.user.role).toBe("admin");
    expect(session.developmentFallback).toBe(true);
    expect(verifyAccessToken(session.accessToken).role).toBe("admin");
    await authService.logout(session.refreshToken);
  });

  it("rechaza una contraseña incorrecta", async () => {
    await expect(authService.login("test-admin", "incorrecta", {})).rejects.toMatchObject({
      status: 401,
      code: "INVALID_CREDENTIALS",
    });
  });
});
