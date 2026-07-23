import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { parseNumericId } from "@/src/lib/ids";
import { requireApiUser, requestIp } from "@/src/middlewares/auth";
import { auditService } from "@/src/services/audit-service";
import { documentService } from "@/src/services/document-service";
import { updateDocumentSchema } from "@/src/validators/document";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    requireApiUser(request);
    return success(await documentService.get(parseNumericId((await params).id)));
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const currentUser = requireApiUser(request);
    const id = parseNumericId((await params).id);
    const previous = await documentService.get(id);
    const updated = await documentService.update(id, updateDocumentSchema.parse(await request.json()));
    await auditService.record({
      userId: Number(currentUser.sub),
      documentId: id,
      action: "actualizar_documento",
      previousValue: previous.toJSON(),
      newValue: updated.toJSON(),
      ipAddress: requestIp(request),
      result: "exito",
    });
    return success(updated);
  } catch (error) {
    return apiError(error);
  }
}

