"use strict";

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const definitions = [
      {
        name: "Comprobante de domicilio",
        code: "COMPROBANTE_DOMICILIO",
        description: "Recibo o estado de cuenta usado para acreditar domicilio.",
        keywords: ["COMISIÓN FEDERAL DE ELECTRICIDAD", "DOMICILIO", "TOTAL A PAGAR"],
        expectedFields: ["nombre", "domicilio", "fecha_documento", "numero_servicio"],
        template: "{numero_expediente}_COMPROBANTE_DOMICILIO_{fecha_documento}.pdf",
        folder: "comprobantes_domicilio",
      },
      {
        name: "Constancia",
        code: "CONSTANCIA",
        description: "Constancias administrativas, laborales o de estudios.",
        keywords: ["CONSTANCIA", "HACE CONSTAR"],
        expectedFields: ["nombre", "fecha_documento", "folio"],
        template: "{numero_expediente}_CONSTANCIA_{folio}.pdf",
        folder: "constancias",
      },
      {
        name: "Contrato",
        code: "CONTRATO",
        description: "Contratos y convenios firmados.",
        keywords: ["CONTRATO", "CLÁUSULAS", "COMPARECEN"],
        expectedFields: ["nombre", "fecha_documento", "folio"],
        template: "{numero_expediente}_CONTRATO_{fecha_documento}.pdf",
        folder: "contratos",
      },
      {
        name: "Certificado",
        code: "CERTIFICADO",
        description: "Certificados oficiales o institucionales.",
        keywords: ["CERTIFICADO", "CERTIFICA"],
        expectedFields: ["nombre", "fecha_documento", "folio"],
        template: "{numero_expediente}_CERTIFICADO_{folio}.pdf",
        folder: "certificados",
      },
      {
        name: "Factura",
        code: "FACTURA",
        description: "Comprobante fiscal digital.",
        keywords: ["FACTURA", "UUID", "RFC", "CFDI"],
        expectedFields: ["rfc", "folio", "fecha_documento", "total"],
        template: "{numero_expediente}_FACTURA_{folio}.pdf",
        folder: "facturas",
      },
      {
        name: "Comprobante de pago",
        code: "COMPROBANTE_PAGO",
        description: "Recibos, transferencias y comprobantes de pago.",
        keywords: ["COMPROBANTE DE PAGO", "TRANSFERENCIA", "IMPORTE"],
        expectedFields: ["nombre", "fecha_documento", "folio", "total"],
        template: "{numero_expediente}_COMPROBANTE_PAGO_{folio}.pdf",
        folder: "comprobantes_pago",
      },
      {
        name: "Documento académico",
        code: "DOCUMENTO_ACADEMICO",
        description: "Historiales, boletas, diplomas y documentos escolares.",
        keywords: ["CALIFICACIONES", "HISTORIAL ACADÉMICO", "MATRÍCULA"],
        expectedFields: ["nombre", "matricula", "fecha_documento", "folio"],
        template: "{matricula}_DOCUMENTO_ACADEMICO_{fecha_documento}.pdf",
        folder: "documentos_academicos",
      },
    ];

    const [existingRows] = await queryInterface.sequelize.query(
      "SELECT code FROM document_types WHERE code IN (:codes)",
      { replacements: { codes: definitions.map((item) => item.code) } },
    );
    const existing = new Set(existingRows.map((row) => row.code));
    const missing = definitions.filter((item) => !existing.has(item.code));
    if (missing.length) {
      await queryInterface.bulkInsert("document_types", missing.map((item) => ({
        name: item.name,
        code: item.code,
        description: item.description,
        keywords: JSON.stringify(item.keywords),
        expected_fields: JSON.stringify(item.expectedFields),
        naming_template: item.template,
        destination_folder: item.folder,
        validation_rules: JSON.stringify({}),
        is_active: true,
        created_at: now,
        updated_at: now,
      })));
    }

    const [typeRows] = await queryInterface.sequelize.query(
      "SELECT id, code FROM document_types WHERE code IN ('COMPROBANTE_DOMICILIO', 'DOCUMENTO_ACADEMICO')",
    );
    const idByCode = Object.fromEntries(typeRows.map((row) => [row.code, row.id]));
    const ruleDefinitions = [
      {
        document_type_id: idByCode.COMPROBANTE_DOMICILIO,
        name: "Domicilio por expediente y fecha",
        template: "{numero_expediente}_COMPROBANTE_DOMICILIO_{fecha_documento}.pdf",
      },
      {
        document_type_id: idByCode.DOCUMENTO_ACADEMICO,
        name: "Académico por matrícula y fecha",
        template: "{matricula}_DOCUMENTO_ACADEMICO_{fecha_documento}.pdf",
      },
    ].filter((item) => item.document_type_id);
    const [existingRules] = await queryInterface.sequelize.query(
      "SELECT name FROM naming_rules WHERE name IN (:names)",
      { replacements: { names: ruleDefinitions.map((item) => item.name) } },
    );
    const existingRuleNames = new Set(existingRules.map((row) => row.name));
    const missingRules = ruleDefinitions.filter((item) => !existingRuleNames.has(item.name));
    if (missingRules.length) {
      await queryInterface.bulkInsert("naming_rules", missingRules.map((item) => ({
        ...item,
        uppercase: true,
        strip_accents: true,
        spaces_replacement: "_",
        is_active: true,
        created_at: now,
        updated_at: now,
      })));
    }

    const [existingCases] = await queryInterface.sequelize.query(
      "SELECT id FROM cases WHERE case_number = 'EXP-2026-0003'",
    );
    if (!existingCases.length) {
      await queryInterface.bulkInsert("cases", [{
        case_number: "EXP-2026-0003",
        holder_name: "Ana Martínez Soto",
        registration_number: "MAT-10003",
        curp: "MASA920305MDFRNN03",
        rfc: "MASA920305AB1",
        email: "ana.martinez@example.local",
        phone: "5555550103",
        status: "activo",
        created_at: now,
        updated_at: now,
      }]);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("cases", { case_number: "EXP-2026-0003" });
    await queryInterface.bulkDelete("naming_rules", {
      name: ["Domicilio por expediente y fecha", "Académico por matrícula y fecha"],
    });
    await queryInterface.bulkDelete("document_types", {
      code: [
        "COMPROBANTE_DOMICILIO",
        "CONSTANCIA",
        "CONTRATO",
        "CERTIFICADO",
        "FACTURA",
        "COMPROBANTE_PAGO",
        "DOCUMENTO_ACADEMICO",
      ],
    });
  },
};
