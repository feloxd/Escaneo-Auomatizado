import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { parseNumericId } from "@/src/lib/ids";
import { requireApiUser, requestIp } from "@/src/middlewares/auth";
import { auditService } from "@/src/services/audit-service";
import { documentReviewService } from "@/src/services/document-review-service";
import { documentService } from "@/src/services/document-service";
import { rejectDocumentSchema } from "@/src/validators/document";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const currentUser = requireApiUser(request);
    const id = parseNumericId((await params).id);
    const input = rejectDocumentSchema.parse(await request.json());
    const previous = await documentService.getForActor(id, currentUser);
    const updated = await documentReviewService.reject(id, Number(currentUser.sub), input.reason);
    await auditService.record({
      userId: Number(currentUser.sub),
      documentId: id,
      action: "rechazar_documento",
      previousValue: previous.toJSON(),
      newValue: updated?.toJSON() ?? null,
      ipAddress: requestIp(request),
      result: "exito",
    });
    return success(updated);
  } catch (error) {
    return apiError(error);
  }
}
