import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { createAccessToken } from "@/src/lib/security";
import { requireApiUser } from "@/src/middlewares/auth";

function requestFor(role: "admin" | "operador") {
  const token = createAccessToken({
    sub: "1",
    email: `${role}@documentos.local`,
    name: role,
    role,
  });
  return new NextRequest("http://localhost/api/protected", {
    headers: { authorization: `Bearer ${token}` },
  });
}

describe("control de acceso por rol", () => {
  it("permite al administrador acceder a endpoints administrativos", () => {
    expect(requireApiUser(requestFor("admin"), ["admin"]).role).toBe("admin");
  });

  it("rechaza a un operador en endpoints administrativos", () => {
    expect(() => requireApiUser(requestFor("operador"), ["admin"])).toThrow(
      "No tienes permisos",
    );
  });

  it("rechaza peticiones sin token", () => {
    const request = new NextRequest("http://localhost/api/protected");
    expect(() => requireApiUser(request)).toThrow("Debes iniciar sesión");
  });
});
