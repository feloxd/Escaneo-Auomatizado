import { describe, expect, it } from "vitest";
import { ConfigurableFileNamingService } from "@/src/services/file-naming-service";

const service = new ConfigurableFileNamingService();
const options = {
  template: "{apellido_paterno}_{apellido_materno}_{nombre}_{tipo_documento}_{fecha}.pdf",
  uppercase: true,
  stripAccents: true,
  spacesReplacement: "_",
  extension: "pdf",
};

describe("generador de nombres", () => {
  it("aplica la plantilla, elimina acentos y conserva la extensión", () => {
    expect(service.generate({
      apellido_paterno: "López",
      apellido_materno: "García",
      nombre: "Juan",
      tipo_documento: "Acta nacimiento",
      fecha: "2026-07-23",
    }, options)).toBe("LOPEZ_GARCIA_JUAN_ACTA_NACIMIENTO_2026-07-23.pdf");
  });

  it("elimina caracteres inválidos y completa campos ausentes", () => {
    expect(service.generate({
      apellido_paterno: "López/García",
      nombre: null,
      tipo_documento: "CURP",
      fecha: "2026-07-23",
    }, options)).toBe("LOPEZ_GARCIA_SIN_DATO_SIN_DATO_CURP_2026-07-23.pdf");
  });

  it("reemplaza una extensión incorrecta", () => {
    expect(service.generate(
      { folio: "100" },
      { ...options, template: "documento_{folio}.jpg" },
    )).toBe("DOCUMENTO_100.pdf");
  });
});
