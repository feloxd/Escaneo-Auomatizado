import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import * as SequelizeDataTypes from "sequelize";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { LocalStorageProvider } from "@/src/services/storage-provider";
import { approveDocumentSchema, rejectDocumentSchema } from "@/src/validators/document";

const require = createRequire(import.meta.url);
const migration = require("../database/migrations/20260723000003-add-document-review.cjs");

describe("migración de revisión documental", () => {
  it("agrega responsable, fecha, notas e índice", async () => {
    const added: string[] = [];
    const queryInterface = {
      addColumn: vi.fn(async (_table: string, column: string) => { added.push(column); }),
      addIndex: vi.fn(async () => undefined),
    };
    await migration.up(queryInterface, SequelizeDataTypes);
    expect(added).toEqual(["reviewed_by_id", "reviewed_at", "review_notes"]);
    expect(queryInterface.addIndex).toHaveBeenCalledWith(
      "documents",
      ["reviewed_by_id", "reviewed_at"],
      { name: "documents_review_idx" },
    );
  });
});

describe("decisiones de revisión", () => {
  it("admite aprobar sin notas y exige motivo al rechazar", () => {
    expect(approveDocumentSchema.parse({})).toEqual({});
    expect(rejectDocumentSchema.safeParse({ reason: "  " }).success).toBe(false);
    expect(rejectDocumentSchema.parse({ reason: "Documento incompleto" }).reason)
      .toBe("Documento incompleto");
  });
});

describe("almacenamiento local definitivo", () => {
  let root: string;
  let provider: LocalStorageProvider;

  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), "expediente-digital-"));
    provider = new LocalStorageProvider(root);
  });

  afterAll(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("mueve un archivo temporal a una ruta definitiva y permite consultarlo", async () => {
    const temporary = await provider.saveTemporary(Buffer.from("documento"), "pdf");
    expect(await provider.exists(temporary)).toBe(true);
    const finalKey = await provider.move(temporary, "processed/EXP-1/actas/documento.pdf");
    expect(finalKey).toBe("processed/EXP-1/actas/documento.pdf");
    expect(await provider.exists(temporary)).toBe(false);
    expect((await provider.read(finalKey)).toString()).toBe("documento");
  });

  it("bloquea recorridos fuera de la raíz configurada", async () => {
    await expect(Promise.resolve().then(() => provider.read("../secreto.txt")))
      .rejects.toThrow(/Ruta de almacenamiento/);
  });
});
