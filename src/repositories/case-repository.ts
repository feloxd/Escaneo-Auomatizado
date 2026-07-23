import { Op, literal } from "sequelize";
import { CaseFile, Document, DocumentType } from "@/src/models";

export type CaseListQuery = {
  search: string;
  status?: "activo" | "inactivo" | "cerrado";
  limit: number;
};

export class CaseRepository {
  list(query: CaseListQuery) {
    const searchCondition = query.search
      ? {
          [Op.or]: [
            { caseNumber: { [Op.like]: `%${query.search}%` } },
            { holderName: { [Op.like]: `%${query.search}%` } },
            { registrationNumber: { [Op.like]: `%${query.search}%` } },
            { curp: { [Op.like]: `%${query.search}%` } },
            { rfc: { [Op.like]: `%${query.search}%` } },
          ],
        }
      : {};
    return CaseFile.findAll({
      where: { ...searchCondition, ...(query.status ? { status: query.status } : {}) },
      attributes: {
        include: [[
          literal("(SELECT COUNT(*) FROM documents d WHERE d.case_id = CaseFile.id AND d.deleted_at IS NULL)"),
          "documentCount",
        ]],
      },
      order: [["updatedAt", "DESC"]],
      limit: query.limit,
    });
  }

  findById(id: number) {
    return CaseFile.findByPk(id, {
      include: [{
        model: Document,
        as: "documents",
        attributes: ["id", "originalName", "storedName", "status", "confidence", "createdAt"],
        include: [{
          model: DocumentType,
          as: "documentType",
          attributes: ["id", "name", "code"],
        }],
        required: false,
      }],
    });
  }

  findByCaseNumber(caseNumber: string) {
    return CaseFile.findOne({ where: { caseNumber } });
  }

  findByCurp(curp: string) {
    return CaseFile.findOne({ where: { curp } });
  }
}

export const caseRepository = new CaseRepository();
