import {
  CaseFile,
  DocumentExtractedField,
  DocumentProcessingLog,
  DocumentType,
  NamingRule,
} from "@/src/models";
import { documentRepository } from "@/src/repositories/document-repository";
import { documentClassifier } from "@/src/services/document-classifier";
import { fieldExtractor } from "@/src/services/field-extractor";
import { fileNamingService } from "@/src/services/file-naming-service";
import { ocrProvider } from "@/src/services/ocr-provider";
import { storageProvider } from "@/src/services/storage-provider";
import { auditService } from "@/src/services/audit-service";

async function log(
  documentId: number,
  stage: string,
  status: "iniciado" | "completado" | "error",
  message: string,
  metadata: Record<string, unknown> | null = null,
  startedAt = new Date(),
) {
  return DocumentProcessingLog.create({
    documentId,
    stage,
    status,
    message,
    metadata,
    startedAt,
    finishedAt: status === "iniciado" ? null : new Date(),
  });
}

export class DocumentProcessingService {
  async process(documentId: number) {
    const document = await documentRepository.findById(documentId);
    if (!document || !document.storageKey) return;
    const processStartedAt = new Date();
    await document.update({ status: "procesando", errorMessage: null });
    await log(
      documentId,
      "procesamiento",
      "iniciado",
      "Procesamiento en segundo plano iniciado.",
      null,
      processStartedAt,
    );

    try {
      const buffer = await storageProvider.read(document.storageKey);
      await log(documentId, "ocr", "iniciado", "Reconocimiento de texto iniciado.");
      const ocr = await ocrProvider.recognize(buffer, document.mimeType);
      if (ocr.text.replace(/\s/g, "").length < 8) {
        throw new Error("El OCR no produjo texto suficiente; el documento puede estar vacío o ilegible.");
      }
      await log(documentId, "ocr", "completado", "Texto reconocido.", {
        confidence: ocr.confidence,
        pages: ocr.pages,
        characters: ocr.text.length,
      });

      const documentTypes = await DocumentType.findAll({ where: { isActive: true } });
      const classification = documentClassifier.classify(ocr.text, documentTypes);
      await log(documentId, "clasificacion", "completado", classification.reason, {
        matches: classification.matches,
        confidence: classification.confidence,
      });

      const fields = fieldExtractor.extract(ocr.text);
      await DocumentExtractedField.destroy({ where: { documentId } });
      if (fields.length) {
        await DocumentExtractedField.bulkCreate(fields.map((field) => ({
          documentId,
          fieldName: field.name,
          fieldValue: field.value,
          confidence: field.confidence,
          correctedByUser: false,
        })));
      }
      await log(documentId, "extraccion", "completado", `${fields.length} campos detectados.`);

      const fieldMap = Object.fromEntries(fields.map((field) => [field.name, field.value]));
      const detectedCase = await this.findCase(fieldMap);
      const namingRule = await NamingRule.findOne({
        where: {
          isActive: true,
          ...(classification.documentType ? { documentTypeId: classification.documentType.id } : {}),
        },
        order: [["documentTypeId", "DESC"]],
      });
      const template = namingRule?.template
        ?? classification.documentType?.namingTemplate
        ?? "{tipo_documento}_{fecha}_{folio}";
      const storedName = fileNamingService.generate({
        ...fieldMap,
        tipo_documento: classification.documentType?.code ?? "SIN_CLASIFICAR",
        fecha: new Date().toISOString().slice(0, 10),
      }, {
        template,
        uppercase: namingRule?.uppercase ?? true,
        stripAccents: namingRule?.stripAccents ?? true,
        spacesReplacement: namingRule?.spacesReplacement ?? "_",
        extension: document.extension,
      });

      const combinedConfidence = Math.round(
        ocr.confidence * 0.55 + classification.confidence * 0.45,
      );
      await document.update({
        ocrText: ocr.text,
        confidence: combinedConfidence,
        documentTypeId: classification.documentType?.id ?? null,
        caseId: detectedCase?.id ?? document.caseId,
        storedName,
        classificationReason: JSON.stringify({
          reason: classification.reason,
          matches: classification.matches,
          ocrConfidence: ocr.confidence,
          classificationConfidence: classification.confidence,
        }),
        status: "requiere_revision",
        errorMessage: null,
      });
      await log(documentId, "procesamiento", "completado", "Documento listo para revisión.", {
        proposedName: storedName,
        fields: fields.length,
      }, processStartedAt);
      await auditService.record({
        userId: document.uploadedById,
        documentId,
        action: "procesar_ocr",
        previousValue: { status: "pendiente" },
        newValue: {
          status: "requiere_revision",
          confidence: combinedConfidence,
          fields: fields.length,
          durationMs: Date.now() - processStartedAt.getTime(),
        },
        result: "exito",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error de procesamiento desconocido.";
      await document.update({ status: "error", errorMessage: message });
      await log(documentId, "procesamiento", "error", message, null, processStartedAt);
      await auditService.record({
        userId: document.uploadedById,
        documentId,
        action: "procesar_ocr",
        previousValue: { status: "procesando" },
        newValue: { status: "error", durationMs: Date.now() - processStartedAt.getTime() },
        result: "error",
        errorMessage: message,
      });
    }
  }

  private async findCase(fields: Record<string, string>) {
    if (fields.numero_expediente) {
      const byNumber = await CaseFile.findOne({ where: { caseNumber: fields.numero_expediente } });
      if (byNumber) return byNumber;
    }
    if (fields.curp) return CaseFile.findOne({ where: { curp: fields.curp } });
    return null;
  }
}

export const documentProcessingService = new DocumentProcessingService();
