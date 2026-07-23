import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { requireApiUser } from "@/src/middlewares/auth";
import { documentService } from "@/src/services/document-service";
import { documentListSchema } from "@/src/validators/document";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const currentUser = requireApiUser(request);
    const query = documentListSchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    return success(await documentService.list(query, currentUser));
  } catch (error) {
    return apiError(error);
  }
}
