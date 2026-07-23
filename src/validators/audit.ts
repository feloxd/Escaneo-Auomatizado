import { z } from "zod";

const optionalPositiveId = z.preprocess(
  (value) => value === "" || value === undefined ? undefined : Number(value),
  z.number().int().positive().optional(),
);

const optionalDate = z.preprocess(
  (value) => value === "" || value === undefined ? undefined : value,
  z.coerce.date().optional(),
);

export const auditLogListSchema = z.object({
  search: z.string().trim().max(120).default(""),
  action: z.string().trim().max(100).optional(),
  result: z.enum(["exito", "error"]).optional(),
  userId: optionalPositiveId,
  documentId: optionalPositiveId,
  from: optionalDate,
  to: optionalDate,
  limit: z.coerce.number().int().min(1).max(500).default(100),
});
