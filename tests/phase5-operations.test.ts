import { describe, expect, it } from "vitest";
import {
  averageDurationSeconds,
  topClassifications,
} from "@/src/services/dashboard-metrics-service";
import { auditLogListSchema } from "@/src/validators/audit";

describe("métricas operativas", () => {
  it("calcula el tiempo promedio solo con procesos terminados", () => {
    const start = new Date("2026-07-23T10:00:00.000Z");
    expect(averageDurationSeconds([
      { startedAt: start, finishedAt: new Date("2026-07-23T10:00:10.000Z") },
      { startedAt: start, finishedAt: new Date("2026-07-23T10:00:20.000Z") },
      { startedAt: start, finishedAt: null },
    ])).toBe(15);
  });

  it("ordena y limita las clasificaciones más frecuentes", () => {
    expect(topClassifications(["CURP", "Acta", "CURP", null, "Factura"], 2))
      .toEqual([{ name: "CURP", count: 2 }, { name: "Acta", count: 1 }]);
  });
});

describe("filtros de auditoría", () => {
  it("normaliza identificadores, fechas y límite", () => {
    const parsed = auditLogListSchema.parse({
      search: " OCR ",
      userId: "2",
      from: "2026-07-01",
      limit: "50",
    });
    expect(parsed.search).toBe("OCR");
    expect(parsed.userId).toBe(2);
    expect(parsed.from).toBeInstanceOf(Date);
    expect(parsed.limit).toBe(50);
  });

  it("rechaza resultados y límites no permitidos", () => {
    expect(auditLogListSchema.safeParse({ result: "desconocido" }).success).toBe(false);
    expect(auditLogListSchema.safeParse({ limit: 501 }).success).toBe(false);
  });
});
