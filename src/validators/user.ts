import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  username: z.string().trim().min(3).max(80)
    .regex(/^[a-zA-Z0-9._-]+$/, "El usuario contiene caracteres no permitidos.")
    .transform((value) => value.toLowerCase()),
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(10).max(128)
    .regex(/[A-Z]/, "Debe incluir una mayúscula.")
    .regex(/[a-z]/, "Debe incluir una minúscula.")
    .regex(/\d/, "Debe incluir un número.")
    .regex(/[^A-Za-z0-9]/, "Debe incluir un carácter especial."),
  role: z.enum(["admin", "operador"]),
});

export const updateUserSchema = z.object({
  isActive: z.boolean(),
});
