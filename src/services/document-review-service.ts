import path from "node:path";
import {
  DocumentProcessingLog,
  NamingRule,
  type Document,
  type DocumentType,
} from "@/src/models";
import { AppError } from "@/src/lib/errors";
import { documentRepository } from "@/src/repositories/document-repository";
import { fileNamingService } from "@/src/services/file-naming-service";
import { storageProvider } from "@/src/services/storage-provider";

function safeSegment(value: string, fallback: string) {
  const cleaned = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/^\.+|\.+$/g, "")
    .replace(/_+/g, "_")
    .slice(0, 100);
  return cleaned || fallback;
}

function safeFolder(value: string) {
  return value
    .split(/[\\/]+/)
    .filter(Boolean)
    .map((segment) => safeSegment(segment, "documentos"))
    .join("/");
}

async function reviewLog(
  documentId: number,
  status: "completado" | "error",
  message: string,
  metadata: Record<string, unknown> | null = null,
) {
  return DocumentProcessingLog.create({
    documentId,
    stage: "revision",
    status,
    message,
    metadata,
    startedAt: new Date(),
    finishedAt: new Date(),
  });
}

export class DocumentReviewService {
  async regenerateProposedName(documentId: number) {
    const document = await documentRepository.findById(documentId);
    if (!document) throw new AppError(404, "DOCUMENT_NOT_FOUND", "Documento no encontrado.");
    if (!document.documentType) return document;

    const namingRule = await NamingRule.findOne({
      where: { isActive: true, documentTypeId: document.documentType.id },
      order: [["id", "DESC"]],
    }) ?? await NamingRule.findOne({
      where: { isActive: true, documentTypeId: null },
      order: [["id", "DESC"]],
    });
    const fields = Object.fromEntries(
      (document.extractedFields ?? []).map((field) => [field.fieldName, field.fieldValue]),
    );
    const proposedName = fileNamingService.generate({
      ...fields,
      tipo_documento: document.documentType.code,
      numero_expediente: document.case?.caseNumber ?? fields.numero_expediente ?? null,
      matricula: fields.matricula ?? null,
      fecha: fields.fecha_documento ?? new Date().toISOString().slice(0, 10),
    }, {
      template: namingRule?.template ?? document.documentType.namingTemplate,
      uppercase: namingRule?.uppercase ?? true,
      stripAccents: namingRule?.stripAccents ?? true,
      spacesReplacement: namingRule?.spacesReplacement ?? "_",
      extension: document.extension,
    });
    await document.update({ storedName: proposedName });
    return documentRepository.findById(documentId);
  }

  async approve(documentId: number, reviewerId: number, notes?: string | null) {
    const document = await documentRepository.findById(documentId);
    if (!document) throw new AppError(404, "DOCUMENT_NOT_FOUND", "Documento no encontrado.");
    if (document.status !== "requiere_revision") {
      throw new AppError(409, "INVALID_DOCUMENT_STATUS", "Solo se pueden aprobar documentos pendientes de revisión.");
    }
    if (!document.case || !document.documentType) {
      throw new AppError(422, "INCOMPLETE_REVIEW", "Selecciona un expediente y un tipo documental antes de aprobar.");
    }
    if (!document.storageKey) {
      throw new AppError(409, "DOCUMENT_WITHOUT_FILE", "El archivo físico no está disponible.");
    }

    const refreshed = await this.regenerateProposedName(documentId);
    if (!refreshed?.storedName) {
      throw new AppError(422, "NAME_NOT_AVAILABLE", "No fue posible generar el nombre definitivo.");
    }
    const previousKey = document.storageKey;
    const finalKey = await this.availableKey(
      refreshed,
      refreshed.documentType as DocumentType,
      refreshed.case?.caseNumber ?? "SIN_EXPEDIENTE",
    );
    await document.update({ status: "subiendo", errorMessage: null });
    try {
      await storageProvider.move(previousKey, finalKey);
      try {
        await document.update({
          storedName: path.posix.basename(finalKey),
          storageKey: finalKey,
          status: "completado",
          reviewedById: reviewerId,
          reviewedAt: new Date(),
          reviewNotes: notes?.trim() || null,
          errorMessage: null,
        });
      } catch (error) {
        await storageProvider.move(finalKey, previousKey).catch(() => undefined);
        throw error;
      }
      await reviewLog(documentId, "completado", "Documento aprobado y resguardado.", {
        storageKey: finalKey,
        reviewerId,
      });
      return documentRepository.findById(documentId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No fue posible resguardar el documento.";
      await document.update({ status: "error", errorMessage: message });
      await reviewLog(documentId, "error", message);
      throw new AppError(500, "STORAGE_ERROR", "No fue posible mover el archivo al almacenamiento definitivo.");
    }
  }

  async reject(documentId: number, reviewerId: number, reason: string) {
    const document = await documentRepository.findById(documentId);
    if (!document) throw new AppError(404, "DOCUMENT_NOT_FOUND", "Documento no encontrado.");
    if (document.status !== "requiere_revision") {
      throw new AppError(409, "INVALID_DOCUMENT_STATUS", "Solo se pueden rechazar documentos pendientes de revisión.");
    }
    await document.update({
      status: "rechazado",
      reviewedById: reviewerId,
      reviewedAt: new Date(),
      reviewNotes: reason,
      errorMessage: null,
    });
    await reviewLog(documentId, "completado", "Documento rechazado para corrección.", {
      reviewerId,
      reason,
    });
    return documentRepository.findById(documentId);
  }

  async read(documentId: number) {
    const document = await documentRepository.findById(documentId);
    if (!document) throw new AppError(404, "DOCUMENT_NOT_FOUND", "Documento no encontrado.");
    if (!document.storageKey) throw new AppError(404, "FILE_NOT_FOUND", "Archivo no disponible.");
    try {
      return { document, buffer: await storageProvider.read(document.storageKey) };
    } catch {
      throw new AppError(404, "FILE_NOT_FOUND", "El archivo físico no está disponible.");
    }
  }

  private async availableKey(document: Document, documentType: DocumentType, caseNumber: string) {
    const folder = safeFolder(documentType.destinationFolder || documentType.code);
    const caseFolder = safeSegment(caseNumber, "SIN_EXPEDIENTE");
    const requestedName = safeSegment(document.storedName ?? document.originalName, `DOCUMENTO_${document.id}`);
    const extension = path.extname(requestedName);
    const baseName = requestedName.slice(0, Math.max(0, requestedName.length - extension.length));
    let version = 1;
    let key = `processed/${caseFolder}/${folder}/${requestedName}`;
    while (await storageProvider.exists(key)) {
      version += 1;
      key = `processed/${caseFolder}/${folder}/${baseName}_V${version}${extension}`;
    }
    return key;
  }
}

export const documentReviewService = new DocumentReviewService();
