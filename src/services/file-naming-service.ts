export type NamingOptions = {
  template: string;
  uppercase: boolean;
  stripAccents: boolean;
  spacesReplacement: string;
  extension: string;
};

export interface FileNamingService {
  generate(fields: Record<string, string | number | null>, options: NamingOptions): string;
  availableTokens(): string[];
}

const invalidCharacters = /[<>:"/\\|?*\u0000-\u001F]/g;

export class ConfigurableFileNamingService implements FileNamingService {
  generate(fields: Record<string, string | number | null>, options: NamingOptions) {
    const normalizedFields = Object.fromEntries(
      Object.entries(fields).map(([key, value]) => [key.toLowerCase(), value]),
    );
    let result = options.template.replace(/\{([^}]+)\}/g, (_, token: string) => {
      const value = normalizedFields[token.trim().toLowerCase()];
      return value === undefined || value === null || String(value).trim() === ""
        ? "SIN_DATO"
        : String(value).trim();
    });

    result = result.replace(invalidCharacters, options.spacesReplacement);
    if (options.stripAccents) {
      result = result.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    result = result.replace(/\s+/g, options.spacesReplacement);
    const escapedSeparator = options.spacesReplacement.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    result = result.replace(new RegExp(`${escapedSeparator}{2,}`, "g"), options.spacesReplacement);
    result = result.replace(/^[._ -]+|[._ -]+$/g, "");
    if (options.uppercase) result = result.toUpperCase();

    const requestedExtension = options.extension.toLowerCase();
    const currentExtension = result.match(/\.([a-zA-Z0-9]{2,10})$/)?.[1]?.toLowerCase();
    if (!currentExtension) result += `.${requestedExtension}`;
    else {
      result = result.slice(0, -(currentExtension.length + 1)) + `.${requestedExtension}`;
    }

    if (result.length > 240) {
      const suffix = `.${requestedExtension}`;
      result = result.slice(0, 240 - suffix.length).replace(/[._ -]+$/g, "") + suffix;
    }
    return result || `DOCUMENTO.${requestedExtension}`;
  }

  availableTokens() {
    return [
      "apellido_paterno",
      "apellido_materno",
      "nombre",
      "tipo_documento",
      "fecha",
      "fecha_documento",
      "folio",
      "numero_expediente",
      "matricula",
      "curp",
      "rfc",
      "numero_identificacion",
    ];
  }
}

export const fileNamingService: FileNamingService = new ConfigurableFileNamingService();
