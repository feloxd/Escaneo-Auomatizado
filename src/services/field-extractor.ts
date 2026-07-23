export type ExtractedField = { name: string; value: string; confidence: number };

export interface FieldExtractor {
  extract(text: string): ExtractedField[];
}

const patterns: Array<[string, RegExp, number]> = [
  ["curp", /\b[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d\b/i, 96],
  ["rfc", /\b[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}\b/i, 94],
  ["numero_expediente", /(?:expediente|exp\.?)\s*(?:n[uú]m(?:ero)?\.?|no\.?|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/.]{3,30})/i, 88],
  ["matricula", /(?:matr[ií]cula)\s*(?:n[uú]m(?:ero)?\.?|no\.?|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/.]{2,30})/i, 88],
  ["folio", /(?:folio)\s*(?:n[uú]m(?:ero)?\.?|no\.?|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/.]{2,30})/i, 88],
  ["numero_identificacion", /(?:identificaci[oó]n|id)\s*(?:n[uú]m(?:ero)?\.?|no\.?|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/.]{3,30})/i, 82],
  ["fecha_documento", /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/, 86],
  ["nombre", /(?:nombre(?:s)?|titular)\s*[:\-]\s*([A-ZÁÉÍÓÚÜÑ][A-ZÁÉÍÓÚÜÑ' -]{2,80}?)(?=\s+(?:CURP|RFC|EXPEDIENTE|MATR[IÍ]CULA|FOLIO|FECHA|APELLIDO)\b|$)/i, 76],
  ["apellido_paterno", /apellido\s+paterno\s*[:\-]\s*([A-ZÁÉÍÓÚÜÑ][A-ZÁÉÍÓÚÜÑ' -]{1,40})/i, 82],
  ["apellido_materno", /apellido\s+materno\s*[:\-]\s*([A-ZÁÉÍÓÚÜÑ][A-ZÁÉÍÓÚÜÑ' -]{1,40})/i, 82],
];

export class RegexFieldExtractor implements FieldExtractor {
  extract(text: string) {
    const normalized = text.replace(/\s+/g, " ").trim();
    const fields: ExtractedField[] = [];
    for (const [name, pattern, confidence] of patterns) {
      const match = normalized.match(pattern);
      const value = (match?.[1] ?? match?.[0])?.trim().replace(/[.,;:]$/, "");
      if (value) fields.push({ name, value: value.toUpperCase(), confidence });
    }
    const fullName = fields.find((field) => field.name === "nombre");
    const hasSurnames = fields.some((field) => field.name.startsWith("apellido_"));
    const nameParts = fullName?.value.split(/\s+/).filter(Boolean) ?? [];
    if (fullName && !hasSurnames && nameParts.length >= 3) {
      fullName.value = nameParts.slice(0, -2).join(" ");
      fields.push(
        { name: "apellido_paterno", value: nameParts.at(-2) ?? "", confidence: 72 },
        { name: "apellido_materno", value: nameParts.at(-1) ?? "", confidence: 72 },
      );
    }
    return fields;
  }
}

export const fieldExtractor: FieldExtractor = new RegexFieldExtractor();
