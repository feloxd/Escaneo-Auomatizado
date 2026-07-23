import type { z } from "zod";
import { auditLogRepository } from "@/src/repositories/audit-log-repository";
import type { auditLogListSchema } from "@/src/validators/audit";

type AuditListInput = z.infer<typeof auditLogListSchema>;

export class AuditLogService {
  async list(input: AuditListInput) {
    const [items, actions] = await Promise.all([
      auditLogRepository.list(input),
      auditLogRepository.actions(),
    ]);
    return { items, actions };
  }
}

export const auditLogService = new AuditLogService();
