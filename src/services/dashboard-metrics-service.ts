import { Op } from "sequelize";
import type { AccessTokenPayload } from "@/src/lib/security";
import {
  AuditLog,
  Document,
  DocumentProcessingLog,
  DocumentType,
  User,
  type DocumentStatus,
} from "@/src/models";

export function averageDurationSeconds(
  rows: Array<{ startedAt: Date; finishedAt: Date | null }>,
) {
  const durations = rows
    .filter((row) => row.finishedAt)
    .map((row) => Math.max(0, row.finishedAt!.getTime() - row.startedAt.getTime()));
  if (!durations.length) return 0;
  return Math.max(
    1,
    Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length / 1000),
  );
}

export function topClassifications(names: Array<string | null>, limit = 5) {
  const counts = new Map<string, number>();
  for (const name of names) {
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export class DashboardMetricsService {
  async get(actor: AccessTokenPayload) {
    const documentScope = actor.role === "operador"
      ? { uploadedById: Number(actor.sub) }
      : {};
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const statuses: DocumentStatus[] = [
      "pendiente", "procesando", "requiere_revision", "aprobado",
      "rechazado", "subiendo", "completado", "error",
    ];

    const [
      uploadedToday,
      pending,
      completed,
      errors,
      total,
      statusCounts,
      processedLogs,
      classifiedDocuments,
      activity,
    ] = await Promise.all([
      Document.count({ where: { ...documentScope, createdAt: { [Op.gte]: startOfDay } } }),
      Document.count({ where: { ...documentScope, status: { [Op.in]: ["pendiente", "procesando", "requiere_revision"] } } }),
      Document.count({ where: { ...documentScope, status: "completado" } }),
      Document.count({ where: { ...documentScope, status: "error" } }),
      Document.count({ where: documentScope }),
      Promise.all(statuses.map(async (status) => ({
        status,
        count: await Document.count({ where: { ...documentScope, status } }),
      }))),
      DocumentProcessingLog.findAll({
        where: { stage: "procesamiento", status: "completado", finishedAt: { [Op.ne]: null } },
        include: [{
          model: Document,
          as: "document",
          attributes: [],
          where: documentScope,
          required: true,
        }],
        order: [["finishedAt", "DESC"]],
        limit: 500,
      }),
      Document.findAll({
        where: { ...documentScope, documentTypeId: { [Op.ne]: null } },
        attributes: ["id"],
        include: [{ model: DocumentType, as: "documentType", attributes: ["name"], required: true }],
        order: [["createdAt", "DESC"]],
        limit: 500,
      }),
      AuditLog.findAll({
        include: [
          { model: User, as: "user", attributes: ["id", "name"], required: false },
          {
            model: Document,
            as: "document",
            attributes: ["id", "originalName", "storedName"],
            ...(actor.role === "operador" ? { where: documentScope, required: true } : { required: false }),
          },
        ],
        order: [["createdAt", "DESC"]],
        limit: 8,
      }),
    ]);

    return {
      stats: { uploadedToday, pending, completed, errors, total },
      averageProcessingSeconds: averageDurationSeconds(processedLogs),
      statusCounts,
      commonClassifications: topClassifications(
        classifiedDocuments.map((document) => document.documentType?.name ?? null),
      ),
      recentActivity: activity.map((item) => ({
        id: item.id,
        action: item.action,
        result: item.result,
        createdAt: item.createdAt,
        userName: item.user?.name ?? "Sistema",
        documentName: item.document?.storedName ?? item.document?.originalName ?? null,
      })),
    };
  }
}

export const dashboardMetricsService = new DashboardMetricsService();
