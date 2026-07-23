import { describe, expect, it } from "vitest";
import { createCaseSchema } from "@/src/validators/case";
import { documentTypeSchema } from "@/src/validators/document-type";
import { namingRuleSchema } from "@/src/validators/naming-rule";

describe("validaciones de expedientes", () => {
  it("normaliza un expediente válido", () => {
    const value = createCaseSchema.parse({
      caseNumber: "exp-2026-0100",
      holderName: "María López",
      curp: "logm900101mdfprr01",
      rfc: "logm900101ab1",
      email: "",
      phone: "",
    });
    expect(value.caseNumber).toBe("EXP-2026-0100");
    expect(value.curp).toBe("LOGM900101MDFPRR01");
    expect(value.email).toBeNull();
  });

  it("rechaza una CURP mal formada", () => {
    const result = createCaseSchema.safeParse({
      caseNumber: "EXP-1",
      holderName: "Titular prueba",
      curp: "CURP-INVALIDA",
    });
    expect(result.success).toBe(false);
  });
});

describe("validaciones de catálogos", () => {
  it("impide recorridos en carpetas destino", () => {
    const result = documentTypeSchema.safeParse({
      name: "Documento de prueba",
      code: "PRUEBA",
      keywords: ["DOCUMENTO"],
      expectedFields: ["folio"],
      namingTemplate: "{folio}.pdf",
      destinationFolder: "../privado",
    });
    expect(result.success).toBe(false);
  });

  it("acepta una regla configurable segura", () => {
    const result = namingRuleSchema.parse({
      name: "Regla general",
      template: "{numero_expediente}_{folio}.pdf",
      uppercase: true,
      stripAccents: true,
      spacesReplacement: "_",
    });
    expect(result.documentTypeId).toBeNull();
    expect(result.isActive).toBe(true);
  });
});
