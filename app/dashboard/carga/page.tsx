import type { Metadata } from "next";
import UploadCenter from "./upload-center";

export const metadata: Metadata = { title: "Carga de documentos" };

export default function UploadPage() {
  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <h1>Carga inteligente</h1>
          <p>Sube documentos individuales o lotes; el OCR y la clasificación se ejecutan en segundo plano.</p>
        </div>
        <span className="date-chip">PDF · JPG · PNG · máximo 20 por lote</span>
      </div>
      <UploadCenter />
    </div>
  );
}

