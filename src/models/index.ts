import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
  NonAttribute,
  Sequelize,
} from "sequelize";
import { getSequelize } from "@/src/database/sequelize";

export type RoleCode = "admin" | "operador";
export type DocumentStatus =
  | "pendiente"
  | "procesando"
  | "requiere_revision"
  | "aprobado"
  | "rechazado"
  | "subiendo"
  | "completado"
  | "error";

export class Role extends Model<
  InferAttributes<Role>,
  InferCreationAttributes<Role>
> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare code: RoleCode;
  declare description: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class User extends Model<
  InferAttributes<User, { omit: "role" }>,
  InferCreationAttributes<User, { omit: "role" }>
> {
  declare id: CreationOptional<number>;
  declare roleId: ForeignKey<Role["id"]>;
  declare name: string;
  declare username: string;
  declare email: string;
  declare passwordHash: string;
  declare isActive: CreationOptional<boolean>;
  declare lastLoginAt: Date | null;
  declare deletedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare role?: NonAttribute<Role>;
}

export class RefreshToken extends Model<
  InferAttributes<RefreshToken>,
  InferCreationAttributes<RefreshToken>
> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<User["id"]>;
  declare tokenHash: string;
  declare expiresAt: Date;
  declare revokedAt: Date | null;
  declare replacedByTokenHash: string | null;
  declare ipAddress: string | null;
  declare userAgent: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class DocumentType extends Model<
  InferAttributes<DocumentType>,
  InferCreationAttributes<DocumentType>
> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare code: string;
  declare description: string | null;
  declare keywords: string[];
  declare expectedFields: string[];
  declare namingTemplate: string;
  declare destinationFolder: string;
  declare validationRules: Record<string, unknown> | null;
  declare isActive: CreationOptional<boolean>;
  declare deletedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class NamingRule extends Model<
  InferAttributes<NamingRule>,
  InferCreationAttributes<NamingRule>
> {
  declare id: CreationOptional<number>;
  declare documentTypeId: ForeignKey<DocumentType["id"]> | null;
  declare name: string;
  declare template: string;
  declare uppercase: CreationOptional<boolean>;
  declare stripAccents: CreationOptional<boolean>;
  declare spacesReplacement: CreationOptional<string>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class CaseFile extends Model<
  InferAttributes<CaseFile>,
  InferCreationAttributes<CaseFile>
> {
  declare id: CreationOptional<number>;
  declare caseNumber: string;
  declare holderName: string;
  declare registrationNumber: string | null;
  declare curp: string | null;
  declare rfc: string | null;
  declare email: string | null;
  declare phone: string | null;
  declare status: CreationOptional<"activo" | "inactivo" | "cerrado">;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class StorageDestination extends Model<
  InferAttributes<StorageDestination>,
  InferCreationAttributes<StorageDestination>
> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare provider: "local" | "s3" | "google_drive" | "onedrive" | "dropbox" | "external_api";
  declare configuration: Record<string, unknown>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class Document extends Model<
  InferAttributes<Document, { omit: "uploadedBy" | "reviewedBy" | "case" | "documentType" | "extractedFields" | "processingLogs" }>,
  InferCreationAttributes<Document, { omit: "uploadedBy" | "reviewedBy" | "case" | "documentType" | "extractedFields" | "processingLogs" }>
> {
  declare id: CreationOptional<number>;
  declare uploadedById: ForeignKey<User["id"]>;
  declare reviewedById: ForeignKey<User["id"]> | null;
  declare caseId: ForeignKey<CaseFile["id"]> | null;
  declare documentTypeId: ForeignKey<DocumentType["id"]> | null;
  declare storageDestinationId: ForeignKey<StorageDestination["id"]> | null;
  declare originalName: string;
  declare storedName: string | null;
  declare mimeType: string;
  declare extension: string;
  declare size: number;
  declare sha256: string;
  declare status: CreationOptional<DocumentStatus>;
  declare ocrText: string | null;
  declare confidence: number | null;
  declare classificationReason: string | null;
  declare storageKey: string | null;
  declare errorMessage: string | null;
  declare reviewedAt: Date | null;
  declare reviewNotes: string | null;
  declare deletedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare uploadedBy?: NonAttribute<User>;
  declare reviewedBy?: NonAttribute<User>;
  declare case?: NonAttribute<CaseFile>;
  declare documentType?: NonAttribute<DocumentType>;
  declare extractedFields?: NonAttribute<DocumentExtractedField[]>;
  declare processingLogs?: NonAttribute<DocumentProcessingLog[]>;

  override toJSON() {
    const values = { ...this.get({ plain: true }) } as Record<string, unknown>;
    delete values.storageKey;
    delete values.sha256;
    return values;
  }
}

export class DocumentExtractedField extends Model<
  InferAttributes<DocumentExtractedField>,
  InferCreationAttributes<DocumentExtractedField>
> {
  declare id: CreationOptional<number>;
  declare documentId: ForeignKey<Document["id"]>;
  declare fieldName: string;
  declare fieldValue: string | null;
  declare confidence: number | null;
  declare correctedByUser: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class DocumentProcessingLog extends Model<
  InferAttributes<DocumentProcessingLog>,
  InferCreationAttributes<DocumentProcessingLog>
> {
  declare id: CreationOptional<number>;
  declare documentId: ForeignKey<Document["id"]>;
  declare stage: string;
  declare status: "iniciado" | "completado" | "error";
  declare message: string | null;
  declare metadata: Record<string, unknown> | null;
  declare startedAt: Date;
  declare finishedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class AuditLog extends Model<
  InferAttributes<AuditLog, { omit: "user" | "document" }>,
  InferCreationAttributes<AuditLog, { omit: "user" | "document" }>
> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<User["id"]> | null;
  declare documentId: ForeignKey<Document["id"]> | null;
  declare action: string;
  declare previousValue: Record<string, unknown> | null;
  declare newValue: Record<string, unknown> | null;
  declare ipAddress: string | null;
  declare result: "exito" | "error";
  declare errorMessage: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare user?: NonAttribute<User>;
  declare document?: NonAttribute<Document>;
}

let initialized = false;

export function initializeModels(sequelize: Sequelize = getSequelize()) {
  if (initialized) return;
  const timestamps = { createdAt: "created_at", updatedAt: "updated_at" };

  Role.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      name: { type: DataTypes.STRING(80), allowNull: false },
      code: { type: DataTypes.ENUM("admin", "operador"), allowNull: false, unique: true },
      description: DataTypes.STRING(255),
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "roles", underscored: true, ...timestamps },
  );
  User.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      roleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      name: { type: DataTypes.STRING(120), allowNull: false },
      username: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      email: { type: DataTypes.STRING(190), allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING(255), allowNull: false },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      lastLoginAt: DataTypes.DATE,
      deletedAt: DataTypes.DATE,
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "users", underscored: true, paranoid: true, deletedAt: "deleted_at", ...timestamps },
  );
  RefreshToken.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      tokenHash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
      expiresAt: { type: DataTypes.DATE, allowNull: false },
      revokedAt: DataTypes.DATE,
      replacedByTokenHash: DataTypes.STRING(64),
      ipAddress: DataTypes.STRING(45),
      userAgent: DataTypes.STRING(500),
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "refresh_tokens", underscored: true, ...timestamps },
  );
  DocumentType.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      code: { type: DataTypes.STRING(60), allowNull: false, unique: true },
      description: DataTypes.TEXT,
      keywords: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
      expectedFields: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
      namingTemplate: { type: DataTypes.STRING(500), allowNull: false },
      destinationFolder: { type: DataTypes.STRING(255), allowNull: false },
      validationRules: DataTypes.JSON,
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      deletedAt: DataTypes.DATE,
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "document_types", underscored: true, paranoid: true, deletedAt: "deleted_at", ...timestamps },
  );
  NamingRule.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      documentTypeId: DataTypes.INTEGER.UNSIGNED,
      name: { type: DataTypes.STRING(120), allowNull: false },
      template: { type: DataTypes.STRING(500), allowNull: false },
      uppercase: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      stripAccents: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      spacesReplacement: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "_" },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "naming_rules", underscored: true, ...timestamps },
  );
  CaseFile.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      caseNumber: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      holderName: { type: DataTypes.STRING(180), allowNull: false },
      registrationNumber: DataTypes.STRING(80),
      curp: DataTypes.STRING(18),
      rfc: DataTypes.STRING(13),
      email: DataTypes.STRING(190),
      phone: DataTypes.STRING(30),
      status: { type: DataTypes.ENUM("activo", "inactivo", "cerrado"), allowNull: false, defaultValue: "activo" },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "cases", underscored: true, ...timestamps },
  );
  StorageDestination.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      provider: { type: DataTypes.ENUM("local", "s3", "google_drive", "onedrive", "dropbox", "external_api"), allowNull: false },
      configuration: { type: DataTypes.JSON, allowNull: false, defaultValue: {} },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "storage_destinations", underscored: true, ...timestamps },
  );
  Document.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      uploadedById: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      reviewedById: DataTypes.INTEGER.UNSIGNED,
      caseId: DataTypes.INTEGER.UNSIGNED,
      documentTypeId: DataTypes.INTEGER.UNSIGNED,
      storageDestinationId: DataTypes.INTEGER.UNSIGNED,
      originalName: { type: DataTypes.STRING(255), allowNull: false },
      storedName: DataTypes.STRING(255),
      mimeType: { type: DataTypes.STRING(120), allowNull: false },
      extension: { type: DataTypes.STRING(12), allowNull: false },
      size: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      sha256: { type: DataTypes.STRING(64), allowNull: false },
      status: { type: DataTypes.ENUM("pendiente", "procesando", "requiere_revision", "aprobado", "rechazado", "subiendo", "completado", "error"), allowNull: false, defaultValue: "pendiente" },
      ocrText: DataTypes.TEXT("long"),
      confidence: DataTypes.DECIMAL(5, 2),
      classificationReason: DataTypes.TEXT,
      storageKey: DataTypes.STRING(500),
      errorMessage: DataTypes.TEXT,
      reviewedAt: DataTypes.DATE,
      reviewNotes: DataTypes.TEXT,
      deletedAt: DataTypes.DATE,
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "documents", underscored: true, paranoid: true, deletedAt: "deleted_at", ...timestamps },
  );
  DocumentExtractedField.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      documentId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      fieldName: { type: DataTypes.STRING(100), allowNull: false },
      fieldValue: DataTypes.TEXT,
      confidence: DataTypes.DECIMAL(5, 2),
      correctedByUser: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "document_extracted_fields", underscored: true, ...timestamps },
  );
  DocumentProcessingLog.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      documentId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      stage: { type: DataTypes.STRING(80), allowNull: false },
      status: { type: DataTypes.ENUM("iniciado", "completado", "error"), allowNull: false },
      message: DataTypes.TEXT,
      metadata: DataTypes.JSON,
      startedAt: { type: DataTypes.DATE, allowNull: false },
      finishedAt: DataTypes.DATE,
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "document_processing_logs", underscored: true, ...timestamps },
  );
  AuditLog.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      userId: DataTypes.INTEGER.UNSIGNED,
      documentId: DataTypes.INTEGER.UNSIGNED,
      action: { type: DataTypes.STRING(100), allowNull: false },
      previousValue: DataTypes.JSON,
      newValue: DataTypes.JSON,
      ipAddress: DataTypes.STRING(45),
      result: { type: DataTypes.ENUM("exito", "error"), allowNull: false },
      errorMessage: DataTypes.TEXT,
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    { sequelize, tableName: "audit_logs", underscored: true, ...timestamps },
  );

  Role.hasMany(User, { foreignKey: "roleId", as: "users" });
  User.belongsTo(Role, { foreignKey: "roleId", as: "role" });
  User.hasMany(RefreshToken, { foreignKey: "userId", as: "refreshTokens" });
  RefreshToken.belongsTo(User, { foreignKey: "userId", as: "user" });
  DocumentType.hasMany(NamingRule, { foreignKey: "documentTypeId", as: "namingRules" });
  NamingRule.belongsTo(DocumentType, { foreignKey: "documentTypeId", as: "documentType" });
  User.hasMany(Document, { foreignKey: "uploadedById", as: "documents" });
  Document.belongsTo(User, { foreignKey: "uploadedById", as: "uploadedBy" });
  User.hasMany(Document, { foreignKey: "reviewedById", as: "reviewedDocuments" });
  Document.belongsTo(User, { foreignKey: "reviewedById", as: "reviewedBy" });
  CaseFile.hasMany(Document, { foreignKey: "caseId", as: "documents" });
  Document.belongsTo(CaseFile, { foreignKey: "caseId", as: "case" });
  DocumentType.hasMany(Document, { foreignKey: "documentTypeId", as: "documents" });
  Document.belongsTo(DocumentType, { foreignKey: "documentTypeId", as: "documentType" });
  StorageDestination.hasMany(Document, { foreignKey: "storageDestinationId", as: "documents" });
  Document.belongsTo(StorageDestination, { foreignKey: "storageDestinationId", as: "storageDestination" });
  Document.hasMany(DocumentExtractedField, { foreignKey: "documentId", as: "extractedFields" });
  Document.hasMany(DocumentProcessingLog, { foreignKey: "documentId", as: "processingLogs" });
  DocumentProcessingLog.belongsTo(Document, { foreignKey: "documentId", as: "document" });
  Document.hasMany(AuditLog, { foreignKey: "documentId", as: "auditLogs" });
  AuditLog.belongsTo(Document, { foreignKey: "documentId", as: "document" });
  User.hasMany(AuditLog, { foreignKey: "userId", as: "auditLogs" });
  AuditLog.belongsTo(User, { foreignKey: "userId", as: "user" });

  initialized = true;
}

initializeModels();
