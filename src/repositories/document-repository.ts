import { Op } from "sequelize";
import {
  CaseFile,
  Document,
  DocumentExtractedField,
  DocumentProcessingLog,
  DocumentType,
  User,
  type DocumentStatus,
} from "@/src/models";

export type DocumentListQuery = {
  search: string;
  status?: DocumentStatus;
  documentTypeId?: number;
  caseId?: number;
  uploadedById?: number;
  limit: number;
};

const summaryIncludes = [
  {
    model: DocumentType,
    as: "documentType",
    attributes: ["id", "name", "code", "namingTemplate", "destinationFolder", "expectedFields"],
    required: false,
  },
  { model: CaseFile, as: "case", attributes: ["id", "caseNumber", "holderName"], required: false },
  { model: User, as: "uploadedBy", attributes: ["id", "name"], required: false },
  { model: User, as: "reviewedBy", attributes: ["id", "name"], required: false },
];

export class DocumentRepository {
  list(query: DocumentListQuery) {
    const search = query.search
      ? { originalName: { [Op.like]: `%${query.search}%` } }
      : {};
    return Document.findAll({
      where: {
        ...search,
        ...(query.status ? { status: query.status } : {}),
        ...(query.documentTypeId ? { documentTypeId: query.documentTypeId } : {}),
        ...(query.caseId ? { caseId: query.caseId } : {}),
        ...(query.uploadedById ? { uploadedById: query.uploadedById } : {}),
      },
      include: summaryIncludes,
      order: [["createdAt", "DESC"]],
      limit: query.limit,
    });
  }

  findById(id: number) {
    return Document.findByPk(id, {
      include: [
        ...summaryIncludes,
        { model: DocumentExtractedField, as: "extractedFields", required: false },
        { model: DocumentProcessingLog, as: "processingLogs", required: false },
      ],
      order: [
        [{ model: DocumentProcessingLog, as: "processingLogs" }, "createdAt", "DESC"],
      ],
    });
  }

  findByHash(sha256: string) {
    return Document.findOne({ where: { sha256 } });
  }
}

export const documentRepository = new DocumentRepository();
