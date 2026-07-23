import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { parseNumericId } from "@/src/lib/ids";
import { requireApiUser, requestIp } from "@/src/middlewares/auth";
import { auditService } from "@/src/services/audit-service";
import { namingRuleService } from "@/src/services/naming-rule-service";
import { updateNamingRuleSchema } from "@/src/validators/naming-rule";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    requireApiUser(request);
    return success(await namingRuleService.get(parseNumericId((await params).id)));
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const currentUser = requireApiUser(request, ["admin"]);
    const id = parseNumericId((await params).id);
    const current = await namingRuleService.get(id);
    const previousValue = current.toJSON();
    const updated = await namingRuleService.update(
      id,
      updateNamingRuleSchema.parse(await request.json()),
    );
    await auditService.record({
      userId: Number(currentUser.sub),
      action: "actualizar_regla_nombre",
      previousValue,
      newValue: updated.toJSON(),
      ipAddress: requestIp(request),
      result: "exito",
    });
    return success(updated);
  } catch (error) {
    return apiError(error);
  }
}
