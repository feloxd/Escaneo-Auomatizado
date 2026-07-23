import { Op, type WhereOptions } from "sequelize";
import { AuditLog, Document, User } from "@/src/models";

export type AuditLogQuery = {
  search: string;
  action?: string;
  result?: "exito" | "error";
  userId?: number;
  documentId?: number;
  from?: Date;
  to?: Date;
  limit: number;
};

export class AuditLogRepository {
  list(query: AuditLogQuery) {
    const createdAt: Record<symbol, Date> = {};
    if (query.from) createdAt[Op.gte] = query.from;
    if (query.to) {
      const inclusiveTo = new Date(query.to);
      inclusiveTo.setHours(23, 59, 59, 999);
      createdAt[Op.lte] = inclusiveTo;
    }
    const where: WhereOptions = {
      ...(query.action ? { action: query.action } : {}),
      ...(query.result ? { result: query.result } : {}),
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.documentId ? { documentId: query.documentId } : {}),
      ...(Object.getOwnPropertySymbols(createdAt).length ? { createdAt } : {}),
      ...(query.search ? {
        [Op.or]: [
          { action: { [Op.like]: `%${query.search}%` } },
          { errorMessage: { [Op.like]: `%${query.search}%` } },
        ],
      } : {}),
    };
    return AuditLog.findAll({
      where,
      include: [
        { model: User, as: "user", attributes: ["id", "name", "email"], required: false },
        { model: Document, as: "document", attributes: ["id", "originalName", "storedName", "status"], required: false },
      ],
      order: [["createdAt", "DESC"]],
      limit: query.limit,
    });
  }

  async actions() {
    const rows = await AuditLog.findAll({
      attributes: ["action"],
      group: ["action"],
      order: [["action", "ASC"]],
      raw: true,
    });
    return rows.map((row) => row.action);
  }
}

export const auditLogRepository = new AuditLogRepository();
