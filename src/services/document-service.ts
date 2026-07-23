import type { z } from "zod";
import { getEnv } from "@/src/config/env";
import { AppError } from "@/src/lib/errors";
import type { AccessTokenPayload } from "@/src/lib/security";
import { Document, DocumentExtractedField } from "@/src/models";
import { documentRepository } from "@/src/repositories/document-repository";
import { processingQueue } from "@/src/services/processing-queue";
import { documentReviewService } from "@/src/services/document-review-service";
import { storageProvider } from "@/src/services/storage-provider";
import { validateUpload } from "@/src/services/file-validation-service";
import type { documentListSchema, updateDocumentSchema } from "@/src/validators/document";

type ListInput = z.infer<typeof documentListSchema>;
type UpdateInput = z.infer<typeof updateDocumentSchema>;

export class DocumentService {
  list(input: ListInput, actor: AccessTokenPayload) {
    return documentRepository.list({
      ...input,
      ...(actor.role === "operador" ? { uploadedById: Number(actor.sub) } : {}),
    });
  }

  async get(id: number) {
    const document = await documentRepository.findById(id);
    if (!document) throw new AppError(404, "DOCUMENT_NOT_FOUND", "Documento no encontrado.");
    return document;
  }

  async getForActor(id: number, actor: AccessTokenPayload) {
    const document = await this.get(id);
    if (actor.role === "operador" && document.uploadedById !== Number(actor.sub)) {
      throw new AppError(403, "FORBIDDEN_DOCUMENT", "No tienes permisos para consultar este documento.");
    }
    return document;
  }

  async upload(file: File, uploadedById: number, caseId?: number | null) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const validated = validateUpload({
      name: file.name,
      type: file.type,
      size: file.size,
      buffer,
    }, getEnv().MAX_FILE_SIZE);
    const duplicate = await documentRepository.findByHash(validated.sha256);
    if (duplicate) {
      throw new AppError(409, "DUPLICATE_DOCUMENT", "Este archivo ya fue cargado.", {
        documentId: duplicate.id,
        originalName: duplicate.originalName,
      });
    }

    const storageKey = await storageProvider.saveTemporary(validated.buffer, validated.extension);
    try {
      const document = await Document.create({
        uploadedById,
        reviewedById: null,
        caseId: caseId ?? null,
        documentTypeId: null,
        storageDestinationId: null,
        originalName: validated.originalName,
        storedName: null,
        mimeType: validated.mimeType,
        extension: validated.extension,
        size: validated.size,
        sha256: validated.sha256,
        status: "pendiente",
        ocrText: null,
        confidence: null,
        classificationReason: null,
        storageKey,
        errorMessage: null,
        reviewedAt: null,
        reviewNotes: null,
        deletedAt: null,
      });
      processingQueue.enqueue(document.id);
      return document;
    } catch (error) {
      await storageProvider.remove(storageKey);
      throw error;
    }
  }

  async update(id: number, input: UpdateInput, actor?: AccessTokenPayload) {
    const document = actor ? await this.getForActor(id, actor) : await this.get(id);
    if (document.status === "completado") {
      throw new AppError(409, "DOCUMENT_FINALIZED", "Un documento resguardado ya no puede modificarse.");
    }
    if (input.fields) {
      for (const [fieldName, fieldValue] of Object.entries(input.fields)) {
        const current = await DocumentExtractedField.findOne({ where: { documentId: id, fieldName } });
        if (current) {
          await current.update({ fieldValue, correctedByUser: true, confidence: 100 });
        } else {
          await DocumentExtractedField.create({
            documentId: id,
            fieldName,
            fieldValue,
            confidence: 100,
            correctedByUser: true,
          });
        }
      }
    }
    await document.update({
      ...(input.caseId !== undefined ? { caseId: input.caseId } : {}),
      ...(input.documentTypeId !== undefined ? { documentTypeId: input.documentTypeId } : {}),
      ...(document.status === "rechazado" ? {
        status: "requiere_revision" as const,
        reviewedById: null,
        reviewedAt: null,
        reviewNotes: null,
      } : {}),
    });
    if (input.documentTypeId === null) {
      await document.update({ storedName: null });
      return this.get(id);
    }
    return (await documentReviewService.regenerateProposedName(id))!;
  }

  async enqueue(id: number, actor?: AccessTokenPayload) {
    const document = actor ? await this.getForActor(id, actor) : await this.get(id);
    if (!document.storageKey) {
      throw new AppError(409, "DOCUMENT_WITHOUT_FILE", "El documento no tiene un archivo disponible.");
    }
    await document.update({ status: "pendiente", errorMessage: null });
    return processingQueue.enqueue(id);
  }

  async remove(id: number, actor: AccessTokenPayload) {
    const document = await this.getForActor(id, actor);
    if (document.status === "completado" && actor.role !== "admin") {
      throw new AppError(403, "FINAL_DOCUMENT_ADMIN_ONLY", "Solo un administrador puede eliminar un documento resguardado.");
    }
    if (document.storageKey) await storageProvider.remove(document.storageKey);
    await document.destroy();
    return document;
  }
}

export const documentService = new DocumentService();
