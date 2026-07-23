"use client";

import { useCallback, useEffect, useState } from "react";

type DocumentRow = {
  id: number;
  originalName: string;
  storedName: string | null;
  status: string;
  confidence: number | null;
  size: number;
  createdAt: string;
  errorMessage: string | null;
  documentType?: { id: number; name: string; code: string };
  case?: { id: number; caseNumber: string; holderName: string };
};

type DocumentDetail = DocumentRow & {
  ocrText: string | null;
  classificationReason: string | null;
  extractedFields: Array<{
    id: number;
    fieldName: string;
    fieldValue: string | null;
    confidence: number | null;
    correctedByUser: boolean;
  }>;
  processingLogs: Array<{ id: number; stage: string; status: string; message: string; createdAt: string }>;
};

export default function DocumentInbox() {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [selected, setSelected] = useState<DocumentDetail | null>(null);
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/documents${filter ? `?status=${filter}` : ""}`, { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "No fue posible cargar documentos.");
      setDocuments(body.data);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error de consulta.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), 3000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

  async function openDocument(id: number) {
    const response = await fetch(`/api/documents/${id}`, { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible abrir el documento.");
    else setSelected(body.data);
  }

  async function retry(id: number) {
    const response = await fetch(`/api/documents/${id}/retry`, { method: "POST" });
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible reintentar.");
    else {
      setMessage("Documento agregado nuevamente a la cola.");
      setSelected(null);
      await load();
    }
  }

  return (
    <>
      {message && <div className="notice compact" role="status">{message}</div>}
      <section className="panel">
        <div className="panel-head document-toolbar">
          <h2>Documentos recientes</h2>
          <select aria-label="Filtrar por estado" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendientes</option>
            <option value="procesando">Procesando</option>
            <option value="requiere_revision">Requieren revisión</option>
            <option value="error">Con error</option>
          </select>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Documento</th><th>Clasificación</th><th>Expediente</th><th>Confianza</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {documents.map((document) => (
                <tr key={document.id}>
                  <td className="stacked-cell"><strong>{document.originalName}</strong><span>{(document.size / 1_048_576).toFixed(2)} MB · {new Date(document.createdAt).toLocaleString("es-MX")}</span></td>
                  <td>{document.documentType?.name ?? "Sin clasificar"}</td>
                  <td>{document.case?.caseNumber ?? "Por detectar"}</td>
                  <td><span className="confidence-meter"><i style={{ width: `${document.confidence ?? 0}%` }} />{document.confidence ?? 0}%</span></td>
                  <td><span className={`case-status ${document.status}`}>{document.status.replaceAll("_", " ")}</span></td>
                  <td><button className="link-button" onClick={() => openDocument(document.id)}>Ver detalle</button></td>
                </tr>
              ))}
              {!documents.length && !loading && <tr><td colSpan={6}><div className="empty-state">Todavía no hay documentos con este filtro.</div></td></tr>}
              {loading && <tr><td colSpan={6}><div className="empty-state">Cargando documentos…</div></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {selected && (
        <section className="panel document-detail">
          <div className="panel-head">
            <div><h2>{selected.originalName}</h2><span>Nombre propuesto: {selected.storedName ?? "pendiente"}</span></div>
            <button className="close-button" onClick={() => setSelected(null)}>×</button>
          </div>
          <div className="document-detail-grid">
            <div>
              <h3>Campos detectados</h3>
              <div className="detected-fields">
                {selected.extractedFields.map((field) => (
                  <div key={field.id}><span>{field.fieldName.replaceAll("_", " ")}</span><strong>{field.fieldValue || "—"}</strong><small>{field.confidence}%</small></div>
                ))}
                {!selected.extractedFields.length && <div className="empty-inline">No hay campos detectados.</div>}
              </div>
            </div>
            <div>
              <h3>Bitácora de procesamiento</h3>
              <div className="processing-timeline">
                {selected.processingLogs.map((entry) => (
                  <div key={entry.id}><span className={`queue-dot ${entry.status}`} /><div><strong>{entry.stage}</strong><p>{entry.message}</p></div></div>
                ))}
              </div>
              {selected.status === "error" && <button className="primary-button" onClick={() => retry(selected.id)}>Reintentar OCR</button>}
            </div>
          </div>
          <details className="ocr-preview"><summary>Ver texto OCR</summary><pre>{selected.ocrText || selected.errorMessage || "Texto todavía no disponible."}</pre></details>
        </section>
      )}
    </>
  );
}
