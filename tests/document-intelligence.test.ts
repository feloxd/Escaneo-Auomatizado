import { describe, expect, it } from "vitest";
import type { DocumentType } from "@/src/models";
import { KeywordDocumentClassifier } from "@/src/services/document-classifier";
import { RegexFieldExtractor } from "@/src/services/field-extractor";

function type(id: number, name: string, keywords: string[]) {
  return { id, name, keywords } as DocumentType;
}

describe("KeywordDocumentClassifier", () => {
  it("clasifica usando palabras clave sin depender de acentos o mayúsculas", () => {
    const classifier = new KeywordDocumentClassifier();
    const result = classifier.classify(
      "ACTA DE NACIMIENTO. Registro Civil. Nombre del titular: Ana López",
      [
        type(1, "Acta de nacimiento", ["acta de nacimiento", "registro civil", "nacimiento"]),
        type(2, "Comprobante", ["domicilio", "recibo", "servicio"]),
      ],
    );
    expect(result.documentType?.id).toBe(1);
    expect(result.confidence).toBeGreaterThan(80);
    expect(result.matches).toContain("registro civil");
  });

  it("deja sin clasificar cuando no existe evidencia suficiente", () => {
    const result = new KeywordDocumentClassifier().classify(
      "Texto genérico sin señales",
      [type(1, "Acta", ["registro civil", "nacimiento"])],
    );
    expect(result.documentType).toBeNull();
  });
});

describe("RegexFieldExtractor", () => {
  it("extrae identificadores y datos frecuentes", () => {
    const fields = new RegexFieldExtractor().extract(
      "Nombre: Juan Pérez López CURP: PELJ900101HDFRPN09 RFC: PELJ900101AB1 " +
      "Expediente No. EXP-2026-0042 Folio: A-778 Matrícula: MAT-992 Fecha: 23/07/2026",
    );
    const map = Object.fromEntries(fields.map((field) => [field.name, field.value]));
    expect(map.curp).toBe("PELJ900101HDFRPN09");
    expect(map.rfc).toBe("PELJ900101AB1");
    expect(map.numero_expediente).toBe("EXP-2026-0042");
    expect(map.folio).toBe("A-778");
    expect(map.matricula).toBe("MAT-992");
    expect(map.fecha_documento).toBe("23/07/2026");
    expect(map.nombre).toBe("JUAN");
    expect(map.apellido_paterno).toBe("PÉREZ");
    expect(map.apellido_materno).toBe("LÓPEZ");
  });
});
