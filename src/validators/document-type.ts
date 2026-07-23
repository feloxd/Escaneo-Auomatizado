import { z } from "zod";

const stringArray = z.array(z.string().trim().min(1).max(100))
  .min(1)
  .max(50)
  .transform((values) => [...new Set(values.map((value) => value.toUpperCase()))]);

export const documentTypeSchema = z.object({
  name: z.string().trim().min(3).max(120),
  code: z.string().trim().toUpperCase().min(2).max(60)
    .regex(/^[A-Z0-9_]+$/, "El código solo admite letras, números y guiones bajos."),
  description: z.string().trim().max(2_000).optional().nullable()
    .transform((value) => value || null),
  keywords: stringArray,
  expectedFields: z.array(z.string().trim().min(1).max(100))
    .min(1)
    .max(50)
    .transform((values) => [...new Set(values.map((value) => value.toLowerCase().replace(/\s+/g, "_")))]),
  namingTemplate: z.string().trim().min(3).max(500),
  destinationFolder: z.string().trim().min(1).max(255)
    .regex(/^[a-zA-Z0-9_-]+(?:[\\/][a-zA-Z0-9_-]+)*$/, "La carpeta debe ser una ruta relativa segura.")
    .refine((value) => !value.includes(".."), "No se permiten recorridos de ruta."),
  validationRules: z.record(z.string(), z.unknown()).optional().nullable().default({}),
  isActive: z.boolean().default(true),
});

export const updateDocumentTypeSchema = documentTypeSchema.partial();
