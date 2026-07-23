import { describe, expect, it } from "vitest";
import { loginSchema } from "@/src/validators/auth";
import { createUserSchema } from "@/src/validators/user";

describe("validación de entradas", () => {
  it("normaliza el usuario al iniciar sesión", () => {
    const result = loginSchema.parse({
      identifier: "TEST-ADMIN",
      password: "test-password-11",
    });
    expect(result.identifier).toBe("test-admin");
  });

  it("rechaza contraseñas débiles al crear usuarios", () => {
    const result = createUserSchema.safeParse({
      name: "Usuario Prueba",
      username: "usuario.prueba",
      email: "usuario@documentos.local",
      password: "sololetras",
      role: "operador",
    });
    expect(result.success).toBe(false);
  });
});
