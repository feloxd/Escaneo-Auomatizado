import type { z } from "zod";
import { AppError } from "@/src/lib/errors";
import { DocumentType } from "@/src/models";
import { documentTypeRepository } from "@/src/repositories/document-type-repository";
import type { documentTypeSchema, updateDocumentTypeSchema } from "@/src/validators/document-type";

type CreateInput = z.infer<typeof documentTypeSchema>;
type UpdateInput = z.infer<typeof updateDocumentTypeSchema>;

export class DocumentTypeService {
  list(activeOnly = false) {
    return documentTypeRepository.list(activeOnly);
  }

  async get(id: number) {
    const documentType = await documentTypeRepository.findById(id);
    if (!documentType) throw new AppError(404, "DOCUMENT_TYPE_NOT_FOUND", "Tipo de documento no encontrado.");
    return documentType;
  }

  async create(input: CreateInput) {
    if (await documentTypeRepository.findByCode(input.code)) {
      throw new AppError(409, "DOCUMENT_TYPE_CODE_EXISTS", "Ya existe un tipo con ese código.");
    }
    return DocumentType.create({ ...input, deletedAt: null });
  }

  async update(id: number, input: UpdateInput) {
    const documentType = await this.get(id);
    if (input.code && input.code !== documentType.code) {
      const duplicate = await documentTypeRepository.findByCode(input.code);
      if (duplicate) throw new AppError(409, "DOCUMENT_TYPE_CODE_EXISTS", "Ya existe un tipo con ese código.");
    }
    return documentType.update(input);
  }
}

export const documentTypeService = new DocumentTypeService();
