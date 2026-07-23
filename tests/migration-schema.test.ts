import { createRequire } from "node:module";
import * as SequelizeDataTypes from "sequelize";
import { describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const migration = require("../database/migrations/20260723000001-create-initial-schema.cjs");

describe("migración inicial", () => {
  it("define todas las tablas requeridas en orden válido", async () => {
    const created: string[] = [];
    const queryInterface = {
      createTable: vi.fn(async (name: string) => { created.push(name); }),
      addIndex: vi.fn(async () => undefined),
    };

    await migration.up(queryInterface, SequelizeDataTypes);

    expect(created).toEqual([
      "roles",
      "users",
      "refresh_tokens",
      "document_types",
      "naming_rules",
      "cases",
      "storage_destinations",
      "documents",
      "document_extracted_fields",
      "document_processing_logs",
      "audit_logs",
    ]);
    expect(queryInterface.addIndex).toHaveBeenCalledTimes(3);
  });

  it("revierte las tablas desde las dependientes a las principales", async () => {
    const dropped: string[] = [];
    await migration.down({
      dropTable: vi.fn(async (name: string) => { dropped.push(name); }),
    });
    expect(dropped[0]).toBe("audit_logs");
    expect(dropped.at(-1)).toBe("roles");
  });
});
