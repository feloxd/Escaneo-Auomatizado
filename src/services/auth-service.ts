import { Op } from "sequelize";
import { getEnv } from "@/src/config/env";
import { AppError } from "@/src/lib/errors";
import {
  createAccessToken,
  createRefreshToken,
  hashRefreshToken,
  refreshExpirationDate,
  verifyPassword,
} from "@/src/lib/security";
import { RefreshToken, Role, User, type RoleCode } from "@/src/models";
import { userRepository } from "@/src/repositories/user-repository";

type SessionContext = { ipAddress?: string | null; userAgent?: string | null };
type SessionUser = { id: number; name: string; email: string; role: RoleCode };
type DemoRefreshSession = { user: SessionUser; expiresAt: Date };

const globalDemoSessions = globalThis as typeof globalThis & {
  demoRefreshSessions?: Map<string, DemoRefreshSession>;
};
const demoRefreshSessions = globalDemoSessions.demoRefreshSessions
  ??= new Map<string, DemoRefreshSession>();

export class AuthService {
  async login(identifier: string, password: string, context: SessionContext) {
    const env = getEnv();
    if (
      env.NODE_ENV !== "production"
      && env.DEMO_ADMIN_USERNAME
      && env.DEMO_ADMIN_PASSWORD
      && env.DEMO_ADMIN_EMAIL
      && identifier.toLowerCase() === env.DEMO_ADMIN_USERNAME.toLowerCase()
    ) {
      if (password !== env.DEMO_ADMIN_PASSWORD) {
        throw new AppError(401, "INVALID_CREDENTIALS", "Usuario o contraseña incorrectos.");
      }
      return this.issueDemoSession({
        id: 1,
        name: "Administrador",
        email: env.DEMO_ADMIN_EMAIL,
        role: "admin",
      });
    }

    const user = await userRepository.findByIdentifier(identifier);
    if (!user || !user.isActive || !user.role) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
    }

    await user.update({ lastLoginAt: new Date() });
    return this.issueSession(user, context);
  }

  async refresh(rawToken: string, context: SessionContext) {
    const tokenHash = hashRefreshToken(rawToken);
    const demoSession = demoRefreshSessions.get(tokenHash);
    if (demoSession) {
      demoRefreshSessions.delete(tokenHash);
      if (demoSession.expiresAt <= new Date()) {
        throw new AppError(401, "INVALID_REFRESH_TOKEN", "La sesión ya no es válida.");
      }
      return this.issueDemoSession(demoSession.user);
    }
    const stored = await RefreshToken.findOne({
      where: { tokenHash, revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
    });
    if (!stored) {
      throw new AppError(401, "INVALID_REFRESH_TOKEN", "La sesión ya no es válida.");
    }
    const user = await User.findByPk(stored.userId, {
      include: [{ model: Role, as: "role" }],
    });
    if (!user || !user.isActive || !user.role) {
      throw new AppError(401, "INACTIVE_USER", "El usuario no está disponible.");
    }

    const session = await this.issueSession(user, context);
    await stored.update({
      revokedAt: new Date(),
      replacedByTokenHash: hashRefreshToken(session.refreshToken),
    });
    return session;
  }

  async logout(rawToken?: string) {
    if (!rawToken) return;
    const tokenHash = hashRefreshToken(rawToken);
    if (demoRefreshSessions.delete(tokenHash)) return;
    await RefreshToken.update(
      { revokedAt: new Date() },
      { where: { tokenHash, revokedAt: null } },
    );
  }

  private issueDemoSession(user: SessionUser) {
    const accessToken = createAccessToken({
      sub: String(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
    });
    const refreshToken = createRefreshToken();
    demoRefreshSessions.set(hashRefreshToken(refreshToken), {
      user,
      expiresAt: refreshExpirationDate(),
    });
    return {
      accessToken,
      refreshToken,
      user,
      developmentFallback: true as const,
    };
  }

  private async issueSession(user: User, context: SessionContext) {
    if (!user.role) throw new AppError(500, "ROLE_NOT_LOADED", "No se pudo cargar el rol.");
    const userData = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role.code,
    };
    const accessToken = createAccessToken({
      sub: String(user.id),
      name: user.name,
      email: user.email,
      role: user.role.code,
    });
    const refreshToken = createRefreshToken();
    await RefreshToken.create({
      userId: user.id,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt: refreshExpirationDate(),
      revokedAt: null,
      replacedByTokenHash: null,
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent?.slice(0, 500) ?? null,
    });
    return { accessToken, refreshToken, user: userData, developmentFallback: false as const };
  }
}

export const authService = new AuthService();
