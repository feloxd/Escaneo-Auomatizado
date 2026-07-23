import type { z } from "zod";
import { AppError } from "@/src/lib/errors";
import { CaseFile } from "@/src/models";
import { caseRepository } from "@/src/repositories/case-repository";
import type { createCaseSchema, updateCaseSchema } from "@/src/validators/case";

type CreateCaseInput = z.infer<typeof createCaseSchema>;
type UpdateCaseInput = z.infer<typeof updateCaseSchema>;

export class CaseService {
  list(search: string, status: CreateCaseInput["status"] | undefined, limit: number) {
    return caseRepository.list({ search, status, limit });
  }

  async get(id: number) {
    const caseFile = await caseRepository.findById(id);
    if (!caseFile) throw new AppError(404, "CASE_NOT_FOUND", "Expediente no encontrado.");
    return caseFile;
  }

  async create(input: CreateCaseInput) {
    if (await caseRepository.findByCaseNumber(input.caseNumber)) {
      throw new AppError(409, "CASE_NUMBER_EXISTS", "Ya existe ese número de expediente.");
    }
    if (input.curp && await caseRepository.findByCurp(input.curp)) {
      throw new AppError(409, "CASE_CURP_EXISTS", "Ya existe un expediente con esa CURP.");
    }
    return CaseFile.create(input);
  }

  async update(id: number, input: UpdateCaseInput) {
    const caseFile = await this.get(id);
    if (input.caseNumber && input.caseNumber !== caseFile.caseNumber) {
      const duplicate = await caseRepository.findByCaseNumber(input.caseNumber);
      if (duplicate) throw new AppError(409, "CASE_NUMBER_EXISTS", "Ya existe ese número de expediente.");
    }
    if (input.curp && input.curp !== caseFile.curp) {
      const duplicate = await caseRepository.findByCurp(input.curp);
      if (duplicate) throw new AppError(409, "CASE_CURP_EXISTS", "Ya existe un expediente con esa CURP.");
    }
    return caseFile.update(input);
  }
}

export const caseService = new CaseService();
