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
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new AppError(422, "FILE_REQUIRED", "Debes seleccionar un archivo.");
    }
    const caseValue = formData.get("caseId");
    const caseId = typeof caseValue === "string" && caseValue ? Number(caseValue) : null;
    if (caseId !== null && (!Number.isInteger(caseId) || caseId <= 0)) {
      throw new AppError(422, "INVALID_CASE", "El expediente seleccionado no es válido.");
    }
    const document = await documentService.upload(file, Number(currentUser.sub), caseId);
    await auditService.record({
      userId: Number(currentUser.sub),
      documentId: document.id,
      action: "cargar_documento",
      newValue: { originalName: document.originalName, sha256: document.sha256, size: document.size },
      ipAddress: requestIp(request),
      result: "exito",
    });
    return success(document, 202);
  } catch (error) {
    return apiError(error);
  }
}

