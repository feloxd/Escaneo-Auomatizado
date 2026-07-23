import { createHash } from "node:crypto";
import path from "node:path";
import { AppError } from "@/src/lib/errors";

const allowed = {
  pdf: { mime: "application/pdf", signatures: [[0x25, 0x50, 0x44, 0x46]] },
  jpg: { mime: "image/jpeg", signatures: [[0xff, 0xd8, 0xff]] },
  jpeg: { mime: "image/jpeg", signatures: [[0xff, 0xd8, 0xff]] },
  png: { mime: "image/png", signatures: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]] },
} as const;

export type ValidatedUpload = {
  originalName: string;
  extension: keyof typeof allowed;
  mimeType: string;
  size: number;
  sha256: string;
  buffer: Buffer;
};

function matchesSignature(buffer: Buffer, signatures: readonly (readonly number[])[]) {
  return signatures.some((signature) =>
    signature.every((byte, index) => buffer[index] === byte),
  );
}

export function validateUpload(
  input: { name: string; type: string; size: number; buffer: Buffer },
  maxSize: number,
): ValidatedUpload {
  const originalName = path.basename(input.name).replace(/[\u0000-\u001f]/g, "").slice(0, 255);
  const extension = path.extname(originalName).slice(1).toLowerCase() as keyof typeof allowed;
  const rule = allowed[extension];
  if (!originalName || !rule) {
    throw new AppError(415, "UNSUPPORTED_FILE", "Solo se permiten archivos PDF, JPG, JPEG o PNG.");
  }
  if (input.size === 0 || input.buffer.length === 0) {
    throw new AppError(422, "EMPTY_FILE", "El archivo está vacío.");
  }
  if (input.size > maxSize || input.buffer.length > maxSize) {
    throw new AppError(413, "FILE_TOO_LARGE", `El archivo supera el límite de ${Math.ceil(maxSize / 1_048_576)} MB.`);
  }
  if (input.type && input.type !== rule.mime) {
    throw new AppError(415, "MIME_MISMATCH", "La extensión y el tipo MIME no coinciden.");
  }
  if (!matchesSignature(input.buffer, rule.signatures)) {
    throw new AppError(415, "INVALID_SIGNATURE", "La firma binaria del archivo no es válida.");
  }
  return {
    originalName,
    extension,
    mimeType: rule.mime,
    size: input.buffer.length,
    sha256: createHash("sha256").update(input.buffer).digest("hex"),
    buffer: input.buffer,
  };
}

