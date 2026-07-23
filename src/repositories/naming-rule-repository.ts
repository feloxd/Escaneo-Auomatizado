import { DocumentType, NamingRule } from "@/src/models";

export class NamingRuleRepository {
  list() {
    return NamingRule.findAll({
      include: [{
        model: DocumentType,
        as: "documentType",
        attributes: ["id", "name", "code"],
        required: false,
      }],
      order: [["isActive", "DESC"], ["name", "ASC"]],
    });
  }

  findById(id: number) {
    return NamingRule.findByPk(id, {
      include: [{ model: DocumentType, as: "documentType", required: false }],
    });
  }
}

export const namingRuleRepository = new NamingRuleRepository();
