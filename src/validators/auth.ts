import { z } from "zod";

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Ingresa tu usuario o correo.").max(190)
    .transform((value) => value.toLowerCase()),
  password: z.string().min(7, "La contraseña debe tener al menos 7 caracteres.").max(128),
});
