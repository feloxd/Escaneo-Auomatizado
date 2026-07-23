import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { requireApiUser } from "@/src/middlewares/auth";
import { auditLogService } from "@/src/services/audit-log-service";
import { auditLogListSchema } from "@/src/validators/audit";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    requireApiUser(request, ["admin"]);
    const query = auditLogListSchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    return success(await auditLogService.list(query));
  } catch (error) {
    return apiError(error);
  }
}
