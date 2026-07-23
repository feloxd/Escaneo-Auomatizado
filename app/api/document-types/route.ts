import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { requireApiUser, requestIp } from "@/src/middlewares/auth";
import { auditService } from "@/src/services/audit-service";
import { documentTypeService } from "@/src/services/document-type-service";
import { documentTypeSchema } from "@/src/validators/document-type";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    requireApiUser(request);
    const activeOnly = request.nextUrl.searchParams.get("active") === "true";
    return success(await documentTypeService.list(activeOnly));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = requireApiUser(request, ["admin"]);
    const documentType = await documentTypeService.create(
      documentTypeSchema.parse(await request.json()),
    );
    await auditService.record({
      userId: Number(currentUser.sub),
      action: "crear_tipo_documento",
      newValue: documentType.toJSON(),
      ipAddress: requestIp(request),
      result: "exito",
    });
    return success(documentType, 201);
  } catch (error) {
    return apiError(error);
  }
}
