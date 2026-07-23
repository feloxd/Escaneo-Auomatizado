import { AuditLog } from "@/src/models";

type AuditInput = {
  userId?: number | null;
  documentId?: number | null;
  action: string;
  previousValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  ipAddress?: string | null;
  result: "exito" | "error";
  errorMessage?: string | null;
};

export class AuditService {
  async record(input: AuditInput) {
    try {
      await AuditLog.create({
        userId: input.userId ?? null,
        documentId: input.documentId ?? null,
        action: input.action,
        previousValue: input.previousValue ?? null,
        newValue: input.newValue ?? null,
        ipAddress: input.ipAddress ?? null,
        result: input.result,
        errorMessage: input.errorMessage ?? null,
      });
    } catch (error) {
      console.error("No fue posible registrar la auditoría", error);
    }
  }
}

export const auditService = new AuditService();
