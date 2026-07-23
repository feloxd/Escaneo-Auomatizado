import { z } from "zod";

const durationPattern = /^\d+[smhd]$/;

const schema = z.object({
  DATABASE_HOST: z.string().default("127.0.0.1"),
  DATABASE_PORT: z.coerce.number().int().positive().default(3306),
  DATABASE_NAME: z.string().default("expediente_digital"),
  DATABASE_USER: z.string().default("root"),
  DATABASE_PASSWORD: z.string().default(""),
  JWT_ACCESS_SECRET: z.string().min(32).default("dev-access-secret-change-me-00000000"),
  JWT_REFRESH_SECRET: z.string().min(32).default("dev-refresh-secret-change-me-0000000"),
  JWT_ACCESS_EXPIRES_IN: z.string().regex(durationPattern).default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().regex(durationPattern).default("7d"),
  STORAGE_PATH: z.string().default("./storage"),
  MAX_FILE_SIZE: z.coerce.number().int().positive().default(10_485_760),
  OCR_PROVIDER: z.string().default("tesseract"),
  DEMO_ADMIN_USERNAME: z.string().min(3).optional(),
  DEMO_ADMIN_PASSWORD: z.string().min(7).optional(),
  DEMO_ADMIN_EMAIL: z.email().optional(),
  DEMO_OPERATOR_USERNAME: z.string().min(3).optional(),
  DEMO_OPERATOR_PASSWORD: z.string().min(7).optional(),
  DEMO_OPERATOR_EMAIL: z.email().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type AppEnv = z.infer<typeof schema>;

let cached: AppEnv | undefined;

export function getEnv(): AppEnv {
  cached ??= schema.parse(process.env);
  return cached;
}
