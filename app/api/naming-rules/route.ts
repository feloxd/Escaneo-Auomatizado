import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { requireApiUser, requestIp } from "@/src/middlewares/auth";
import { auditService } from "@/src/services/audit-service";
import { namingRuleService } from "@/src/services/naming-rule-service";
import { namingRuleSchema } from "@/src/validators/naming-rule";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    requireApiUser(request);
    return success(await namingRuleService.list());
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = requireApiUser(request, ["admin"]);
    const rule = await namingRuleService.create(namingRuleSchema.parse(await request.json()));
    await auditService.record({
      userId: Number(currentUser.sub),
      action: "crear_regla_nombre",
      newValue: rule.toJSON(),
      ipAddress: requestIp(request),
      result: "exito",
    });
    return success(rule, 201);
  } catch (error) {
    return apiError(error);
  }
}
