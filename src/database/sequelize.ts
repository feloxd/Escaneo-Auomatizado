import { Sequelize } from "sequelize";
import { getEnv } from "@/src/config/env";

const globalDatabase = globalThis as typeof globalThis & {
  sequelize?: Sequelize;
};

export function getSequelize(): Sequelize {
  if (!globalDatabase.sequelize) {
    const env = getEnv();
    globalDatabase.sequelize = new Sequelize(
      env.DATABASE_NAME,
      env.DATABASE_USER,
      env.DATABASE_PASSWORD,
      {
        host: env.DATABASE_HOST,
        port: env.DATABASE_PORT,
        dialect: "mysql",
        logging: env.NODE_ENV === "development" ? console.debug : false,
        define: { underscored: true, timestamps: true },
        pool: { max: 10, min: 0, acquire: 30_000, idle: 10_000 },
      },
    );
  }
  return globalDatabase.sequelize;
}
