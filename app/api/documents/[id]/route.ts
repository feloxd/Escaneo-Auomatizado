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
    const currentUser = requireApiUser(request);
    return success(await documentService.getForActor(parseNumericId((await params).id), currentUser));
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
    const previous = await documentService.getForActor(id, currentUser);
    const input = updateDocumentSchema.parse(await request.json());
    const updated = await documentService.update(
      id,
      input,
      currentUser,
    );
    const action = input.documentTypeId !== undefined
      ? "corregir_clasificacion"
      : input.fields
        ? "modificar_campos_documento"
        : "asignar_expediente";
    await auditService.record({
      userId: Number(currentUser.sub),
      documentId: id,
      action,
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const currentUser = requireApiUser(request);
    const id = parseNumericId((await params).id);
    const previous = await documentService.getForActor(id, currentUser);
    await documentService.remove(id, currentUser);
    await auditService.record({
      userId: Number(currentUser.sub),
      documentId: id,
      action: "eliminar_documento",
      previousValue: previous.toJSON(),
      ipAddress: requestIp(request),
      result: "exito",
    });
    return success({ id, deleted: true });
  } catch (error) {
    return apiError(error);
  }
}
