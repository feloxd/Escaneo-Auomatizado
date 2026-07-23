import { NextResponse, type NextRequest } from "next/server";
import { apiError } from "@/src/lib/api";
import { parseNumericId } from "@/src/lib/ids";
import { requireApiUser, requestIp } from "@/src/middlewares/auth";
import { auditService } from "@/src/services/audit-service";
import { documentService } from "@/src/services/document-service";
import { documentReviewService } from "@/src/services/document-review-service";

export const runtime = "nodejs";

function asciiFileName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "_")
    .replace(/["\\]/g, "_");
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const currentUser = requireApiUser(request);
    const id = parseNumericId((await params).id);
    await documentService.getForActor(id, currentUser);
    const { document, buffer } = await documentReviewService.read(id);
    const requestedName = document.storedName ?? document.originalName;
    const disposition = request.nextUrl.searchParams.get("download") === "1"
      ? "attachment"
      : "inline";
    if (disposition === "attachment") {
      await auditService.record({
        userId: Number(currentUser.sub),
        documentId: id,
        action: "descargar_documento",
        newValue: { fileName: requestedName, size: buffer.length },
        ipAddress: requestIp(request),
        result: "exito",
      });
    }
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": document.mimeType,
        "Content-Length": String(buffer.length),
        "Content-Disposition": `${disposition}; filename="${asciiFileName(requestedName)}"; filename*=UTF-8''${encodeURIComponent(requestedName)}`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
