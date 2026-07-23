require("dotenv").config({ path: ".env.local" });
require("dotenv").config();

const base = {
  username: process.env.DATABASE_USER || "root",
  password: process.env.DATABASE_PASSWORD || "",
  database: process.env.DATABASE_NAME || "expediente_digital",
  host: process.env.DATABASE_HOST || "127.0.0.1",
  port: Number(process.env.DATABASE_PORT || 3306),
  dialect: "mysql",
  logging: false,
  seederStorage: "sequelize",
  seederStorageTableName: "SequelizeData",
  define: {
    underscored: true,
    timestamps: true,
  },
};

module.exports = {
  development: base,
  test: { ...base, database: `${base.database}_test` },
  production: {
    ...base,
    dialectOptions: { ssl: process.env.DATABASE_SSL === "true" ? {} : undefined },
  },
};
