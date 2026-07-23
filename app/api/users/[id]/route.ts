import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { AppError } from "@/src/lib/errors";
import { requireApiUser, requestIp } from "@/src/middlewares/auth";
import { User } from "@/src/models";
import { auditService } from "@/src/services/audit-service";
import { updateUserSchema } from "@/src/validators/user";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const currentUser = requireApiUser(request, ["admin"]);
    const id = Number((await params).id);
    if (!Number.isInteger(id)) throw new AppError(400, "INVALID_ID", "ID inválido.");
    if (id === Number(currentUser.sub)) {
      throw new AppError(422, "CANNOT_DISABLE_SELF", "No puedes desactivar tu propia cuenta.");
    }
    const input = updateUserSchema.parse(await request.json());
    const user = await User.findByPk(id);
    if (!user) throw new AppError(404, "USER_NOT_FOUND", "Usuario no encontrado.");
    const previousValue = { isActive: user.isActive };
    await user.update({ isActive: input.isActive });
    await auditService.record({
      userId: Number(currentUser.sub),
      action: input.isActive ? "activar_usuario" : "desactivar_usuario",
      previousValue,
      newValue: { isActive: user.isActive },
      ipAddress: requestIp(request),
      result: "exito",
    });
    return success({ id: user.id, isActive: user.isActive });
  } catch (error) {
    return apiError(error);
  }
}
