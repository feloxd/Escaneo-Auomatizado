import { AppError } from "@/src/lib/errors";

export function parseNumericId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "INVALID_ID", "El identificador no es válido.");
  }
  return id;
}
