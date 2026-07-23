"use strict";

const bcrypt = require("bcryptjs");

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable ${name} para ejecutar el seeder.`);
  return value;
}

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert("roles", [
      { id: 1, name: "Administrador", code: "admin", description: "Acceso total al sistema", created_at: now, updated_at: now },
      { id: 2, name: "Operador", code: "operador", description: "Carga y revisión de documentos", created_at: now, updated_at: now },
    ]);
    await queryInterface.bulkInsert("users", [
      {
        role_id: 1,
        name: "Administrador de desarrollo",
        username: required("DEMO_ADMIN_USERNAME"),
        email: required("DEMO_ADMIN_EMAIL"),
        password_hash: await bcrypt.hash(required("DEMO_ADMIN_PASSWORD"), 12),
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        role_id: 2,
        name: "Operador de desarrollo",
        username: required("DEMO_OPERATOR_USERNAME"),
        email: required("DEMO_OPERATOR_EMAIL"),
        password_hash: await bcrypt.hash(required("DEMO_OPERATOR_PASSWORD"), 12),
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);
    await queryInterface.bulkInsert("document_types", [
      {
        id: 1,
        name: "CURP",
        code: "CURP",
        description: "Constancia de Clave Única de Registro de Población",
        keywords: JSON.stringify(["CLAVE ÚNICA DE REGISTRO DE POBLACIÓN", "CURP"]),
        expected_fields: JSON.stringify(["nombre", "apellido_paterno", "apellido_materno", "curp"]),
        naming_template: "{apellido_paterno}_{apellido_materno}_{nombre}_CURP.pdf",
        destination_folder: "curp",
        validation_rules: JSON.stringify({ curp: "required" }),
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        name: "Acta de nacimiento",
        code: "ACTA_NACIMIENTO",
        description: "Acta de nacimiento emitida por el registro civil",
        keywords: JSON.stringify(["ACTA DE NACIMIENTO", "REGISTRO CIVIL"]),
        expected_fields: JSON.stringify(["nombre", "apellidos", "fecha_documento", "folio"]),
        naming_template: "{apellido_paterno}_{apellido_materno}_{nombre}_ACTA_NACIMIENTO_{fecha_documento}.pdf",
        destination_folder: "actas_nacimiento",
        validation_rules: JSON.stringify({ fecha_documento: "required" }),
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: 3,
        name: "Identificación oficial",
        code: "IDENTIFICACION_OFICIAL",
        description: "Credencial oficial con fotografía",
        keywords: JSON.stringify(["INSTITUTO NACIONAL ELECTORAL", "CREDENCIAL PARA VOTAR"]),
        expected_fields: JSON.stringify(["nombre", "apellidos", "numero_identificacion"]),
        naming_template: "{apellido_paterno}_{apellido_materno}_{nombre}_IDENTIFICACION.pdf",
        destination_folder: "identificaciones",
        validation_rules: JSON.stringify({ numero_identificacion: "required" }),
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);
    await queryInterface.bulkInsert("naming_rules", [
      {
        document_type_id: null,
        name: "Regla general",
        template: "{numero_expediente}_{tipo_documento}_{folio}.pdf",
        uppercase: true,
        strip_accents: true,
        spaces_replacement: "_",
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);
    await queryInterface.bulkInsert("cases", [
      {
        case_number: "EXP-2026-0001",
        holder_name: "María López García",
        registration_number: "MAT-10001",
        curp: "LOGM900101MDFPRR01",
        email: "maria.lopez@example.local",
        phone: "5555550101",
        status: "activo",
        created_at: now,
        updated_at: now,
      },
      {
        case_number: "EXP-2026-0002",
        holder_name: "Juan Hernández Ruiz",
        registration_number: "MAT-10002",
        curp: "HERJ880202HDFRZN02",
        email: "juan.hernandez@example.local",
        phone: "5555550102",
        status: "activo",
        created_at: now,
        updated_at: now,
      },
    ]);
    await queryInterface.bulkInsert("storage_destinations", [
      {
        name: "Almacenamiento local",
        provider: "local",
        configuration: JSON.stringify({ basePath: process.env.STORAGE_PATH || "./storage" }),
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("storage_destinations", null, {});
    await queryInterface.bulkDelete("cases", null, {});
    await queryInterface.bulkDelete("naming_rules", null, {});
    await queryInterface.bulkDelete("document_types", null, {});
    await queryInterface.bulkDelete("users", null, {});
    await queryInterface.bulkDelete("roles", null, {});
  },
};
