import { z } from "zod";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().nullable()
    .transform((value) => value || null);

const optionalEmail = z.union([z.literal(""), z.email("Ingresa un correo válido.")])
  .optional()
  .nullable()
  .transform((value) => value || null);

const optionalCurp = z.string().trim().toUpperCase().optional().nullable()
  .transform((value) => value || null)
  .refine(
    (value) => !value || /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/.test(value),
    "La CURP debe contener 18 caracteres y tener un formato válido.",
  );

const optionalRfc = z.string().trim().toUpperCase().optional().nullable()
  .transform((value) => value || null)
  .refine(
    (value) => !value || /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(value),
    "El RFC debe tener un formato válido.",
  );

export const createCaseSchema = z.object({
  caseNumber: z.string().trim().toUpperCase().min(3).max(80)
    .regex(/^[A-Z0-9][A-Z0-9._/-]+$/, "El número de expediente contiene caracteres no permitidos."),
  holderName: z.string().trim().min(3).max(180),
  registrationNumber: optionalText(80),
  curp: optionalCurp,
  rfc: optionalRfc,
  email: optionalEmail,
  phone: z.string().trim().max(30).optional().nullable()
    .transform((value) => value || null)
    .refine(
      (value) => !value || /^[+\d() -]{7,30}$/.test(value),
      "El teléfono contiene caracteres no permitidos.",
    ),
  status: z.enum(["activo", "inactivo", "cerrado"]).default("activo"),
});

export const updateCaseSchema = createCaseSchema.partial();

export const caseQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  status: z.enum(["activo", "inactivo", "cerrado"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
