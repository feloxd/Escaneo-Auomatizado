import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { parseNumericId } from "@/src/lib/ids";
import { requireApiUser } from "@/src/middlewares/auth";
import { documentService } from "@/src/services/document-service";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const currentUser = requireApiUser(request);
    return success(await documentService.enqueue(parseNumericId((await params).id), currentUser), 202);
  } catch (error) {
    return apiError(error);
  }
}
