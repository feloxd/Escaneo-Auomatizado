import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { AppError } from "@/src/lib/errors";
import { hashPassword } from "@/src/lib/security";
import { requireApiUser, requestIp } from "@/src/middlewares/auth";
import { Role, User } from "@/src/models";
import { userRepository } from "@/src/repositories/user-repository";
import { auditService } from "@/src/services/audit-service";
import { createUserSchema } from "@/src/validators/user";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    requireApiUser(request, ["admin"]);
    return success(await userRepository.list());
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = requireApiUser(request, ["admin"]);
    const input = createUserSchema.parse(await request.json());
    if (await User.findOne({ where: { email: input.email }, paranoid: false })) {
      throw new AppError(409, "EMAIL_ALREADY_EXISTS", "Ya existe un usuario con ese correo.");
    }
    if (await User.findOne({ where: { username: input.username }, paranoid: false })) {
      throw new AppError(409, "USERNAME_ALREADY_EXISTS", "Ese nombre de usuario ya está ocupado.");
    }
    const role = await Role.findOne({ where: { code: input.role } });
    if (!role) throw new AppError(422, "INVALID_ROLE", "El rol seleccionado no existe.");
    const user = await User.create({
      roleId: role.id,
      name: input.name,
      username: input.username,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      isActive: true,
      lastLoginAt: null,
      deletedAt: null,
    });
    await auditService.record({
      userId: Number(currentUser.sub),
      action: "crear_usuario",
      newValue: { id: user.id, username: user.username, email: user.email, role: input.role },
      ipAddress: requestIp(request),
      result: "exito",
    });
    return success(
      { id: user.id, name: user.name, username: user.username, email: user.email, role: input.role, isActive: user.isActive },
      201,
    );
  } catch (error) {
    return apiError(error);
  }
}
