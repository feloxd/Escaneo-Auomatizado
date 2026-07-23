"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

type DocumentRow = {
  id: number;
  originalName: string;
  storedName: string | null;
  mimeType: string;
  status: string;
  confidence: number | null;
  size: number;
  createdAt: string;
  errorMessage: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  documentType?: { id: number; name: string; code: string };
  case?: { id: number; caseNumber: string; holderName: string };
  reviewedBy?: { id: number; name: string };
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

type CaseOption = { id: number; caseNumber: string; holderName: string };
type TypeOption = { id: number; name: string; code: string; expectedFields: string[] };

const commonFields = [
  "nombre", "apellido_paterno", "apellido_materno", "fecha_documento",
  "folio", "numero_expediente", "matricula", "curp", "rfc", "numero_identificacion",
];

export default function DocumentInbox() {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [selected, setSelected] = useState<DocumentDetail | null>(null);
  const [cases, setCases] = useState<CaseOption[]>([]);
  const [types, setTypes] = useState<TypeOption[]>([]);
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [caseId, setCaseId] = useState("");
  const [typeId, setTypeId] = useState("");
  const [fieldDraft, setFieldDraft] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");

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

  const loadCatalogs = useCallback(async () => {
    const [caseResponse, typeResponse] = await Promise.all([
      fetch("/api/cases?limit=100"),
      fetch("/api/document-types?activeOnly=true"),
    ]);
    const [caseBody, typeBody] = await Promise.all([caseResponse.json(), typeResponse.json()]);
    if (caseResponse.ok) setCases(caseBody.data);
    if (typeResponse.ok) setTypes(typeBody.data);
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => {
      void load();
      void loadCatalogs();
    }, 0);
    const timer = window.setInterval(() => void load(), 3000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load, loadCatalogs]);

  const editableFields = useMemo(() => {
    const expected = types.find((item) => String(item.id) === typeId)?.expectedFields ?? [];
    return Array.from(new Set([
      ...commonFields,
      ...expected,
      ...Object.keys(fieldDraft),
    ]));
  }, [fieldDraft, typeId, types]);

  async function openDocument(id: number) {
    setMessage("");
    const response = await fetch(`/api/documents/${id}`, { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) {
      setMessage(body.error?.message ?? "No fue posible abrir el documento.");
      return;
    }
    const detail: DocumentDetail = body.data;
    setSelected(detail);
    setCaseId(detail.case ? String(detail.case.id) : "");
    setTypeId(detail.documentType ? String(detail.documentType.id) : "");
    setFieldDraft(Object.fromEntries(
      detail.extractedFields.map((field) => [field.fieldName, field.fieldValue ?? ""]),
    ));
    setNotes(detail.reviewNotes ?? "");
  }

  async function requestAction(route: string, body: Record<string, unknown>, confirmation: string) {
    if (!selected) return;
    setPending(true);
    setMessage("");
    const response = await fetch(`/api/documents/${selected.id}/${route}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok) {
      setMessage(result.error?.message ?? "No fue posible completar la revisión.");
    } else {
      setSelected(result.data);
      setMessage(confirmation);
      await load();
    }
    setPending(false);
  }

  async function saveCorrections(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setPending(true);
    setMessage("");
    const response = await fetch(`/api/documents/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        caseId: caseId ? Number(caseId) : null,
        documentTypeId: typeId ? Number(typeId) : null,
        fields: fieldDraft,
      }),
    });
    const body = await response.json();
    if (!response.ok) {
      setMessage(body.error?.message ?? "No fue posible guardar las correcciones.");
    } else {
      const detail: DocumentDetail = body.data;
      setSelected(detail);
      setFieldDraft(Object.fromEntries(
        detail.extractedFields.map((field) => [field.fieldName, field.fieldValue ?? ""]),
      ));
      setMessage("Correcciones guardadas y nombre propuesto actualizado.");
      await load();
    }
    setPending(false);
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

  async function removeDocument() {
    if (!selected || !window.confirm("¿Eliminar este documento y su archivo almacenado?")) return;
    setPending(true);
    const response = await fetch(`/api/documents/${selected.id}`, { method: "DELETE" });
    const body = await response.json();
    if (!response.ok) {
      setMessage(body.error?.message ?? "No fue posible eliminar el documento.");
    } else {
      setSelected(null);
      setMessage("Documento eliminado y operación registrada en auditoría.");
      await load();
    }
    setPending(false);
  }

  const reviewable = selected?.status === "requiere_revision";
  const editable = selected && selected.status !== "completado";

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
            <option value="rechazado">Rechazados</option>
            <option value="completado">Resguardados</option>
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
                  <td><button className="link-button" onClick={() => openDocument(document.id)}>Revisar</button></td>
                </tr>
              ))}
              {!documents.length && !loading && <tr><td colSpan={6}><div className="empty-state">Todavía no hay documentos con este filtro.</div></td></tr>}
              {loading && <tr><td colSpan={6}><div className="empty-state">Cargando documentos…</div></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {selected && (
        <section className="panel review-workspace">
          <div className="panel-head review-heading">
            <div>
              <h2>{selected.originalName}</h2>
              <span>Nombre definitivo: {selected.storedName ?? "pendiente de clasificación"}</span>
            </div>
            <div className="button-row">
              <a className="secondary-button download-button" href={`/api/documents/${selected.id}/file?download=1`}>Descargar</a>
              <button className="close-button" onClick={() => setSelected(null)}>×</button>
            </div>
          </div>
          <div className="review-grid">
            <div className="document-preview">
              <div className="review-section-title"><h3>Vista previa</h3><span>{selected.mimeType}</span></div>
              <object
                aria-label={`Vista previa de ${selected.originalName}`}
                data={`/api/documents/${selected.id}/file`}
                type={selected.mimeType}
              >
                <a href={`/api/documents/${selected.id}/file?download=1`}>Descargar documento</a>
              </object>
              {selected.reviewedAt && (
                <div className="review-signature">
                  <span>Última revisión</span>
                  <strong>{selected.reviewedBy?.name ?? "Usuario"} · {new Date(selected.reviewedAt).toLocaleString("es-MX")}</strong>
                  {selected.reviewNotes && <p>{selected.reviewNotes}</p>}
                </div>
              )}
            </div>
            <form className="metadata-editor" onSubmit={saveCorrections}>
              <div className="review-section-title"><h3>Clasificación y metadatos</h3><span>{editable ? "Editable" : "Finalizado"}</span></div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="review-case">Expediente</label>
                  <select id="review-case" disabled={!editable} value={caseId} onChange={(event) => setCaseId(event.target.value)}>
                    <option value="">Seleccionar expediente</option>
                    {cases.map((item) => <option value={item.id} key={item.id}>{item.caseNumber} · {item.holderName}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="review-type">Tipo documental</label>
                  <select id="review-type" disabled={!editable} value={typeId} onChange={(event) => setTypeId(event.target.value)}>
                    <option value="">Seleccionar tipo</option>
                    {types.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="field-editor-grid">
                {editableFields.map((fieldName) => {
                  const detected = selected.extractedFields.find((field) => field.fieldName === fieldName);
                  return (
                    <div className="field compact-field" key={fieldName}>
                      <label htmlFor={`field-${fieldName}`}>
                        {fieldName.replaceAll("_", " ")}
                        {detected && <small>{detected.correctedByUser ? "corregido" : `${detected.confidence}% OCR`}</small>}
                      </label>
                      <input
                        id={`field-${fieldName}`}
                        disabled={!editable}
                        value={fieldDraft[fieldName] ?? ""}
                        onChange={(event) => setFieldDraft((current) => ({ ...current, [fieldName]: event.target.value }))}
                      />
                    </div>
                  );
                })}
              </div>
              {editable && <button className="secondary-button save-metadata" disabled={pending}>Guardar y recalcular nombre</button>}
            </form>
            <div className="review-actions">
              <div className="review-section-title"><h3>Decisión</h3><span className={`case-status ${selected.status}`}>{selected.status.replaceAll("_", " ")}</span></div>
              <div className="field">
                <label htmlFor="review-notes">Notas de revisión</label>
                <textarea id="review-notes" disabled={!editable} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Observaciones o motivo del rechazo" />
              </div>
              {reviewable && (
                <div className="review-buttons">
                  <button
                    className="reject-button"
                    disabled={pending || notes.trim().length < 3}
                    onClick={() => requestAction("reject", { reason: notes }, "Documento rechazado para corrección.")}
                  >
                    Rechazar
                  </button>
                  <button
                    className="approve-button"
                    disabled={pending || !caseId || !typeId}
                    onClick={() => requestAction("approve", { notes: notes || null }, "Documento aprobado, renombrado y resguardado.")}
                  >
                    Aprobar y resguardar
                  </button>
                </div>
              )}
              {selected.status === "rechazado" && <p className="action-help">Corrige los campos y guarda para devolver el documento a revisión.</p>}
              {selected.status === "completado" && <p className="action-help success">El archivo está en su carpeta definitiva y ya no admite cambios.</p>}
              {selected.status === "error" && <button className="primary-button" onClick={() => retry(selected.id)}>Reintentar procesamiento</button>}
              <button className="delete-document-button" disabled={pending} onClick={removeDocument}>Eliminar documento</button>
              <details className="processing-details">
                <summary>Bitácora de procesamiento</summary>
                <div className="processing-timeline">
                  {selected.processingLogs.map((entry) => (
                    <div key={entry.id}><span className={`queue-dot ${entry.status}`} /><div><strong>{entry.stage}</strong><p>{entry.message}</p></div></div>
                  ))}
                </div>
              </details>
              <details className="processing-details">
                <summary>Texto reconocido por OCR</summary>
                <pre>{selected.ocrText || selected.errorMessage || "Texto todavía no disponible."}</pre>
              </details>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
