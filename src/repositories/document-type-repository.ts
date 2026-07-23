import { DocumentType, NamingRule } from "@/src/models";

export class DocumentTypeRepository {
  list(activeOnly = false) {
    return DocumentType.findAll({
      where: activeOnly ? { isActive: true } : undefined,
      include: [{
        model: NamingRule,
        as: "namingRules",
        attributes: ["id", "name", "template", "isActive"],
        required: false,
      }],
      order: [["name", "ASC"]],
    });
  }

  findById(id: number) {
    return DocumentType.findByPk(id, {
      include: [{ model: NamingRule, as: "namingRules", required: false }],
    });
  }

  findByCode(code: string) {
    return DocumentType.findOne({ where: { code }, paranoid: false });
  }
}

export const documentTypeRepository = new DocumentTypeRepository();
