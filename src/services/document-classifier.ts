import type { DocumentType } from "@/src/models";

export type ClassificationResult = {
  documentType: DocumentType | null;
  confidence: number;
  matches: string[];
  reason: string;
};

export interface DocumentClassifier {
  classify(text: string, types: DocumentType[]): ClassificationResult;
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export class KeywordDocumentClassifier implements DocumentClassifier {
  classify(text: string, types: DocumentType[]) {
    const normalizedText = normalize(text);
    const candidates = types.map((documentType) => {
      const keywords = documentType.keywords.filter(Boolean);
      const matches = keywords.filter((keyword) => normalizedText.includes(normalize(keyword)));
      const ratio = keywords.length ? matches.length / keywords.length : 0;
      const confidence = matches.length
        ? Math.min(98, Math.round(45 + ratio * 45 + Math.min(matches.length, 4) * 2))
        : 0;
      return { documentType, confidence, matches };
    }).sort((left, right) => right.confidence - left.confidence);

    const winner = candidates[0];
    if (!winner || winner.confidence < 55) {
      return {
        documentType: null,
        confidence: winner?.confidence ?? 0,
        matches: winner?.matches ?? [],
        reason: "No se encontraron palabras clave suficientes para clasificar.",
      };
    }
    return {
      ...winner,
      reason: `Coincidencias: ${winner.matches.join(", ")}.`,
    };
  }
}

export const documentClassifier: DocumentClassifier = new KeywordDocumentClassifier();

