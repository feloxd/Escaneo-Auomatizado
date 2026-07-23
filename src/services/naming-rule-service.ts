import type { z } from "zod";
import { AppError } from "@/src/lib/errors";
import { DocumentType, NamingRule } from "@/src/models";
import { namingRuleRepository } from "@/src/repositories/naming-rule-repository";
import type { namingRuleSchema, updateNamingRuleSchema } from "@/src/validators/naming-rule";

type CreateInput = z.infer<typeof namingRuleSchema>;
type UpdateInput = z.infer<typeof updateNamingRuleSchema>;

export class NamingRuleService {
  list() {
    return namingRuleRepository.list();
  }

  async get(id: number) {
    const rule = await namingRuleRepository.findById(id);
    if (!rule) throw new AppError(404, "NAMING_RULE_NOT_FOUND", "Regla de nombre no encontrada.");
    return rule;
  }

  async create(input: CreateInput) {
    await this.validateDocumentType(input.documentTypeId);
    return NamingRule.create(input);
  }

  async update(id: number, input: UpdateInput) {
    const rule = await this.get(id);
    if (input.documentTypeId !== undefined) await this.validateDocumentType(input.documentTypeId);
    return rule.update(input);
  }

  private async validateDocumentType(documentTypeId?: number | null) {
    if (!documentTypeId) return;
    if (!await DocumentType.findByPk(documentTypeId)) {
      throw new AppError(422, "INVALID_DOCUMENT_TYPE", "El tipo de documento seleccionado no existe.");
    }
  }
}

export const namingRuleService = new NamingRuleService();
