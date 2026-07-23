import { describe, expect, it } from "vitest";
import {
  createAccessToken,
  createRefreshToken,
  hashPassword,
  hashRefreshToken,
  verifyAccessToken,
  verifyPassword,
} from "@/src/lib/security";

describe("seguridad de autenticación", () => {
  it("cifra y valida contraseñas con bcrypt", async () => {
    const password = "test-password-11!";
    const hash = await hashPassword(password);
    expect(hash).not.toBe(password);
    expect(await verifyPassword(password, hash)).toBe(true);
    expect(await verifyPassword("incorrecta", hash)).toBe(false);
  });

  it("emite y verifica un access token con rol", () => {
    const token = createAccessToken({
      sub: "42",
      email: "admin@documentos.local",
      name: "Admin",
      role: "admin",
    });
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe("42");
    expect(payload.role).toBe("admin");
    expect(payload.type).toBe("access");
  });

  it("genera refresh tokens aleatorios y almacena solo su hash", () => {
    const first = createRefreshToken();
    const second = createRefreshToken();
    expect(first).not.toBe(second);
    expect(hashRefreshToken(first)).toHaveLength(64);
    expect(hashRefreshToken(first)).not.toContain(first);
  });
});
