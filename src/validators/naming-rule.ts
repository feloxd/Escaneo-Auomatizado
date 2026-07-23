import { z } from "zod";

export const namingRuleSchema = z.object({
  documentTypeId: z.number().int().positive().nullable().optional().default(null),
  name: z.string().trim().min(3).max(120),
  template: z.string().trim().min(3).max(500)
    .refine((value) => !/[<>:"/\\|?*\u0000-\u001F]/.test(value.replace(/\{[^}]+\}/g, "")), {
      message: "La plantilla contiene caracteres no permitidos fuera de los campos.",
    }),
  uppercase: z.boolean().default(true),
  stripAccents: z.boolean().default(true),
  spacesReplacement: z.string().min(1).max(3)
    .regex(/^[-_.]+$/, "Usa guion, guion bajo o punto como separador.")
    .default("_"),
  isActive: z.boolean().default(true),
});

export const updateNamingRuleSchema = namingRuleSchema.partial();

export const namingPreviewSchema = namingRuleSchema.pick({
  template: true,
  uppercase: true,
  stripAccents: true,
  spacesReplacement: true,
}).extend({
  fields: z.record(z.string(), z.union([z.string(), z.number(), z.null()])),
  extension: z.string().trim().regex(/^[a-zA-Z0-9]{2,10}$/).default("pdf"),
});
