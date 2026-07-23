import { z } from "zod";

const statuses = [
  "pendiente", "procesando", "requiere_revision", "aprobado",
  "rechazado", "subiendo", "completado", "error",
] as const;

const optionalId = z.preprocess(
  (value) => value === "" || value === undefined ? undefined : Number(value),
  z.number().int().positive().optional(),
);

export const documentListSchema = z.object({
  search: z.string().trim().max(120).default(""),
  status: z.enum(statuses).optional(),
  documentTypeId: optionalId,
  caseId: optionalId,
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

export const updateDocumentSchema = z.object({
  caseId: z.number().int().positive().nullable().optional(),
  documentTypeId: z.number().int().positive().nullable().optional(),
  fields: z.record(z.string().min(1).max(100), z.string().trim().max(500).nullable()).optional(),
}).refine((value) => Object.keys(value).length > 0, "Debes enviar al menos un cambio.");

export const approveDocumentSchema = z.object({
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const rejectDocumentSchema = z.object({
  reason: z.string().trim().min(3, "Indica el motivo del rechazo.").max(1000),
});
