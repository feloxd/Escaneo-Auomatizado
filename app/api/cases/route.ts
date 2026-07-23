import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { requireApiUser, requestIp } from "@/src/middlewares/auth";
import { auditService } from "@/src/services/audit-service";
import { caseService } from "@/src/services/case-service";
import { caseQuerySchema, createCaseSchema } from "@/src/validators/case";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    requireApiUser(request);
    const query = caseQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    return success(await caseService.list(query.search, query.status, query.limit));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = requireApiUser(request);
    const input = createCaseSchema.parse(await request.json());
    const caseFile = await caseService.create(input);
    await auditService.record({
      userId: Number(currentUser.sub),
      action: "crear_expediente",
      newValue: caseFile.toJSON(),
      ipAddress: requestIp(request),
      result: "exito",
    });
    return success(caseFile, 201);
  } catch (error) {
    return apiError(error);
  }
}
