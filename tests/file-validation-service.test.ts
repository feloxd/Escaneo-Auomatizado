import { describe, expect, it } from "vitest";
import { AppError } from "@/src/lib/errors";
import { validateUpload } from "@/src/services/file-validation-service";

describe("validateUpload", () => {
  it("acepta archivos por firma binaria y calcula SHA-256", () => {
    const buffer = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from("contenido"),
    ]);
    const result = validateUpload({
      name: "../captura.png",
      type: "image/png",
      size: buffer.length,
      buffer,
    }, 1024);
    expect(result.originalName).toBe("captura.png");
    expect(result.mimeType).toBe("image/png");
    expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it.each([
    ["vacío", { name: "vacio.pdf", type: "application/pdf", size: 0, buffer: Buffer.alloc(0) }, "EMPTY_FILE"],
    ["firma falsa", { name: "falso.pdf", type: "application/pdf", size: 5, buffer: Buffer.from("texto") }, "INVALID_SIGNATURE"],
    ["tipo discordante", { name: "foto.jpg", type: "image/png", size: 4, buffer: Buffer.from([0xff, 0xd8, 0xff, 0x00]) }, "MIME_MISMATCH"],
  ])("rechaza un archivo %s", (_label, input, code) => {
    try {
      validateUpload(input, 1024);
      throw new Error("Debió fallar");
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe(code);
    }
  });

  it("rechaza archivos que superan el límite", () => {
    const buffer = Buffer.concat([Buffer.from("%PDF"), Buffer.alloc(30)]);
    expect(() => validateUpload({
      name: "grande.pdf",
      type: "application/pdf",
      size: buffer.length,
      buffer,
    }, 10)).toThrow(/límite/);
  });
});

