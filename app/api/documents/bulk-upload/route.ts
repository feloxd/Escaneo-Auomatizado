import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { AppError } from "@/src/lib/errors";
import { requireApiUser, requestIp } from "@/src/middlewares/auth";
import { auditService } from "@/src/services/audit-service";
import { documentService } from "@/src/services/document-service";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const currentUser = requireApiUser(request);
    const formData = await request.formData();
    const files = formData.getAll("files").filter((item): item is File => item instanceof File);
    if (!files.length) throw new AppError(422, "FILES_REQUIRED", "Debes seleccionar al menos un archivo.");
    if (files.length > 20) throw new AppError(422, "TOO_MANY_FILES", "Solo puedes cargar 20 archivos por lote.");
    const caseValue = formData.get("caseId");
    const caseId = typeof caseValue === "string" && caseValue ? Number(caseValue) : null;
    if (caseId !== null && (!Number.isInteger(caseId) || caseId <= 0)) {
      throw new AppError(422, "INVALID_CASE", "El expediente seleccionado no es válido.");
    }

    const results: Array<Record<string, unknown>> = [];
    for (const file of files) {
      try {
        const document = await documentService.upload(file, Number(currentUser.sub), caseId);
        results.push({ success: true, document });
        await auditService.record({
          userId: Number(currentUser.sub),
          documentId: document.id,
          action: "cargar_documento_lote",
          newValue: { originalName: document.originalName, size: document.size },
          ipAddress: requestIp(request),
          result: "exito",
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "No fue posible cargar el archivo.";
        results.push({
          success: false,
          fileName: file.name,
          error: message,
        });
        await auditService.record({
          userId: Number(currentUser.sub),
          action: "cargar_documento_lote",
          newValue: { originalName: file.name, size: file.size },
          ipAddress: requestIp(request),
          result: "error",
          errorMessage: message,
        });
      }
    }
    return success({
      accepted: results.filter((result) => result.success).length,
      rejected: results.filter((result) => !result.success).length,
      results,
    }, 202);
  } catch (error) {
    return apiError(error);
  }
}
