"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const id = { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true };
    const fk = { type: Sequelize.INTEGER.UNSIGNED };
    const dates = {
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    };

    await queryInterface.createTable("roles", {
      id,
      name: { type: Sequelize.STRING(80), allowNull: false },
      code: { type: Sequelize.ENUM("admin", "operador"), allowNull: false, unique: true },
      description: Sequelize.STRING(255),
      ...dates,
    });
    await queryInterface.createTable("users", {
      id,
      role_id: { ...fk, allowNull: false, references: { model: "roles", key: "id" } },
      name: { type: Sequelize.STRING(120), allowNull: false },
      username: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      email: { type: Sequelize.STRING(190), allowNull: false, unique: true },
      password_hash: { type: Sequelize.STRING(255), allowNull: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      last_login_at: Sequelize.DATE,
      deleted_at: Sequelize.DATE,
      ...dates,
    });
    await queryInterface.createTable("refresh_tokens", {
      id,
      user_id: { ...fk, allowNull: false, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
      token_hash: { type: Sequelize.STRING(64), allowNull: false, unique: true },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      revoked_at: Sequelize.DATE,
      replaced_by_token_hash: Sequelize.STRING(64),
      ip_address: Sequelize.STRING(45),
      user_agent: Sequelize.STRING(500),
      ...dates,
    });
    await queryInterface.createTable("document_types", {
      id,
      name: { type: Sequelize.STRING(120), allowNull: false },
      code: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      description: Sequelize.TEXT,
      keywords: { type: Sequelize.JSON, allowNull: false },
      expected_fields: { type: Sequelize.JSON, allowNull: false },
      naming_template: { type: Sequelize.STRING(500), allowNull: false },
      destination_folder: { type: Sequelize.STRING(255), allowNull: false },
      validation_rules: Sequelize.JSON,
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      deleted_at: Sequelize.DATE,
      ...dates,
    });
    await queryInterface.createTable("naming_rules", {
      id,
      document_type_id: { ...fk, references: { model: "document_types", key: "id" }, onDelete: "SET NULL" },
      name: { type: Sequelize.STRING(120), allowNull: false },
      template: { type: Sequelize.STRING(500), allowNull: false },
      uppercase: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      strip_accents: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      spaces_replacement: { type: Sequelize.STRING(10), allowNull: false, defaultValue: "_" },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      ...dates,
    });
    await queryInterface.createTable("cases", {
      id,
      case_number: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      holder_name: { type: Sequelize.STRING(180), allowNull: false },
      registration_number: Sequelize.STRING(80),
      curp: Sequelize.STRING(18),
      rfc: Sequelize.STRING(13),
      email: Sequelize.STRING(190),
      phone: Sequelize.STRING(30),
      status: { type: Sequelize.ENUM("activo", "inactivo", "cerrado"), allowNull: false, defaultValue: "activo" },
      ...dates,
    });
    await queryInterface.createTable("storage_destinations", {
      id,
      name: { type: Sequelize.STRING(120), allowNull: false },
      provider: { type: Sequelize.ENUM("local", "s3", "google_drive", "onedrive", "dropbox", "external_api"), allowNull: false },
      configuration: { type: Sequelize.JSON, allowNull: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      ...dates,
    });
    await queryInterface.createTable("documents", {
      id,
      uploaded_by_id: { ...fk, allowNull: false, references: { model: "users", key: "id" } },
      case_id: { ...fk, references: { model: "cases", key: "id" }, onDelete: "SET NULL" },
      document_type_id: { ...fk, references: { model: "document_types", key: "id" }, onDelete: "SET NULL" },
      storage_destination_id: { ...fk, references: { model: "storage_destinations", key: "id" }, onDelete: "SET NULL" },
      original_name: { type: Sequelize.STRING(255), allowNull: false },
      stored_name: Sequelize.STRING(255),
      mime_type: { type: Sequelize.STRING(120), allowNull: false },
      extension: { type: Sequelize.STRING(12), allowNull: false },
      size: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      sha256: { type: Sequelize.STRING(64), allowNull: false },
      status: {
        type: Sequelize.ENUM("pendiente", "procesando", "requiere_revision", "aprobado", "rechazado", "subiendo", "completado", "error"),
        allowNull: false,
        defaultValue: "pendiente",
      },
      ocr_text: Sequelize.TEXT("long"),
      confidence: Sequelize.DECIMAL(5, 2),
      classification_reason: Sequelize.TEXT,
      storage_key: Sequelize.STRING(500),
      error_message: Sequelize.TEXT,
      deleted_at: Sequelize.DATE,
      ...dates,
    });
    await queryInterface.addIndex("documents", ["sha256"], { name: "documents_sha256_idx" });
    await queryInterface.addIndex("documents", ["status"], { name: "documents_status_idx" });
    await queryInterface.createTable("document_extracted_fields", {
      id,
      document_id: { ...fk, allowNull: false, references: { model: "documents", key: "id" }, onDelete: "CASCADE" },
      field_name: { type: Sequelize.STRING(100), allowNull: false },
      field_value: Sequelize.TEXT,
      confidence: Sequelize.DECIMAL(5, 2),
      corrected_by_user: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      ...dates,
    });
    await queryInterface.createTable("document_processing_logs", {
      id,
      document_id: { ...fk, allowNull: false, references: { model: "documents", key: "id" }, onDelete: "CASCADE" },
      stage: { type: Sequelize.STRING(80), allowNull: false },
      status: { type: Sequelize.ENUM("iniciado", "completado", "error"), allowNull: false },
      message: Sequelize.TEXT,
      metadata: Sequelize.JSON,
      started_at: { type: Sequelize.DATE, allowNull: false },
      finished_at: Sequelize.DATE,
      ...dates,
    });
    await queryInterface.createTable("audit_logs", {
      id,
      user_id: { ...fk, references: { model: "users", key: "id" }, onDelete: "SET NULL" },
      document_id: { ...fk, references: { model: "documents", key: "id" }, onDelete: "SET NULL" },
      action: { type: Sequelize.STRING(100), allowNull: false },
      previous_value: Sequelize.JSON,
      new_value: Sequelize.JSON,
      ip_address: Sequelize.STRING(45),
      result: { type: Sequelize.ENUM("exito", "error"), allowNull: false },
      error_message: Sequelize.TEXT,
      ...dates,
    });
    await queryInterface.addIndex("audit_logs", ["action", "created_at"], { name: "audit_action_date_idx" });
  },

  async down(queryInterface) {
    for (const table of [
      "audit_logs",
      "document_processing_logs",
      "document_extracted_fields",
      "documents",
      "storage_destinations",
      "cases",
      "naming_rules",
      "document_types",
      "refresh_tokens",
      "users",
      "roles",
    ]) {
      await queryInterface.dropTable(table);
    }
  },
};
