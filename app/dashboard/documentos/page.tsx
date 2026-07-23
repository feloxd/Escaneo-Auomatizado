import type { Metadata } from "next";
import DocumentInbox from "./document-inbox";

export const metadata: Metadata = { title: "Documentos" };

export default function DocumentsPage() {
  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <h1>Bandeja documental</h1>
          <p>Revisa el OCR, corrige metadatos y aprueba el resguardo definitivo de cada documento.</p>
        </div>
        <span className="date-chip">Actualización automática</span>
      </div>
      <DocumentInbox />
    </div>
  );
}
