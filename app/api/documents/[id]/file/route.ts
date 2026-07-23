import { NextResponse, type NextRequest } from "next/server";
import { apiError } from "@/src/lib/api";
import { parseNumericId } from "@/src/lib/ids";
import { requireApiUser } from "@/src/middlewares/auth";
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
    requireApiUser(request);
    const { document, buffer } = await documentReviewService.read(
      parseNumericId((await params).id),
    );
    const requestedName = document.storedName ?? document.originalName;
    const disposition = request.nextUrl.searchParams.get("download") === "1"
      ? "attachment"
      : "inline";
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

