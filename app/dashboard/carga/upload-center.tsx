"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";

type CaseOption = { id: number; caseNumber: string; holderName: string };
type ProcessingState =
  | "enviando"
  | "pendiente"
  | "procesando"
  | "requiere_revision"
  | "completado"
  | "error"
  | "rechazado";
type UploadResult = {
  name: string;
  state: ProcessingState;
  message?: string;
  documentId?: number;
  confidence?: number | null;
};

const accepted = ".pdf,.jpg,.jpeg,.png";
const terminalStates: ProcessingState[] = ["requiere_revision", "completado", "error", "rechazado"];

function stateMessage(state: ProcessingState, confidence?: number | null) {
  if (state === "pendiente") return "Esperando turno en la cola.";
  if (state === "procesando") return "Ejecutando OCR y clasificación.";
  if (state === "requiere_revision") return `Listo para revisión${confidence != null ? ` · ${confidence}%` : ""}.`;
  if (state === "completado") return "Documento resguardado.";
  if (state === "error") return "El procesamiento falló; puedes reintentarlo.";
  return state;
}

export default function UploadCenter() {
  const [files, setFiles] = useState<File[]>([]);
  const [cases, setCases] = useState<CaseOption[]>([]);
  const [caseId, setCaseId] = useState("");
  const [results, setResults] = useState<UploadResult[]>([]);
  const [pending, setPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/cases?limit=100")
      .then((response) => response.json())
      .then((body) => { if (active && body.success) setCases(body.data); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const tracked = results.filter((item) => item.documentId && !terminalStates.includes(item.state));
    if (!tracked.length) return;
    const timer = window.setInterval(() => {
      void Promise.all(tracked.map(async (item) => {
        const response = await fetch(`/api/documents/${item.documentId}`, { cache: "no-store" });
        const body = await response.json();
        if (!response.ok) return item;
        const state = body.data.status as ProcessingState;
        return {
          ...item,
          name: body.data.originalName,
          state,
          confidence: body.data.confidence == null ? null : Number(body.data.confidence),
          message: body.data.errorMessage ?? stateMessage(state, body.data.confidence),
        };
      })).then((updates) => {
        setResults((current) => current.map((item) => (
          updates.find((updated) => updated.documentId === item.documentId) ?? item
        )));
      }).catch(() => undefined);
    }, 1500);
    return () => window.clearInterval(timer);
  }, [results]);

  function select(incoming: File[]) {
    setFiles(incoming.slice(0, 20));
    setResults([]);
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    select(Array.from(event.dataTransfer.files));
  }

  async function upload() {
    if (!files.length) return;
    setPending(true);
    setResults(files.map((file) => ({ name: file.name, state: "enviando" })));
    const form = new FormData();
    files.forEach((file) => form.append(files.length === 1 ? "file" : "files", file));
    if (caseId) form.append("caseId", caseId);
    const route = files.length === 1 ? "/api/documents/upload" : "/api/documents/bulk-upload";
    try {
      const response = await fetch(route, { method: "POST", body: form });
      const body = await response.json();
      if (!response.ok) {
        setResults(files.map((file) => ({
          name: file.name,
          state: "rechazado",
          message: body.error?.message ?? "No fue posible cargar.",
        })));
      } else if (files.length === 1) {
        setResults([{
          name: body.data.originalName,
          documentId: body.data.id,
          state: body.data.status,
          message: stateMessage(body.data.status),
        }]);
        setFiles([]);
      } else {
        setResults(body.data.results.map((result: {
          success: boolean;
          fileName?: string;
          error?: string;
          document?: { id: number; originalName: string; status: ProcessingState };
        }) => ({
          name: result.document?.originalName ?? result.fileName ?? "Archivo",
          documentId: result.document?.id,
          state: result.success ? result.document?.status ?? "pendiente" : "rechazado",
          message: result.success
            ? stateMessage(result.document?.status ?? "pendiente")
            : result.error,
        })));
        if (body.data.accepted) setFiles([]);
      }
    } catch {
      setResults(files.map((file) => ({ name: file.name, state: "rechazado", message: "Error de red." })));
    } finally {
      setPending(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function retry(item: UploadResult) {
    if (!item.documentId) return;
    setResults((current) => current.map((entry) => (
      entry.documentId === item.documentId
        ? { ...entry, state: "pendiente", message: "Reintento enviado a la cola." }
        : entry
    )));
    try {
      const response = await fetch(`/api/documents/${item.documentId}/retry`, { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "No fue posible reintentar.");
    } catch (error) {
      setResults((current) => current.map((entry) => (
        entry.documentId === item.documentId
          ? { ...entry, state: "error", message: error instanceof Error ? error.message : "No fue posible reintentar." }
          : entry
      )));
    }
  }

  return (
    <div className="upload-grid">
      <section className="panel upload-panel">
        <div
          className="drop-zone"
          onDragOver={(event) => event.preventDefault()}
          onDrop={drop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => { if (event.key === "Enter") inputRef.current?.click(); }}
        >
          <span className="drop-icon">⇧</span>
          <h2>Arrastra documentos aquí</h2>
          <p>o haz clic para elegir hasta 20 archivos</p>
          <small>Se valida contenido real, tamaño, extensión y duplicados SHA-256.</small>
          <input
            ref={inputRef}
            type="file"
            accept={accepted}
            multiple
            hidden
            onChange={(event) => select(Array.from(event.target.files ?? []))}
          />
        </div>
        <div className="upload-options">
          <div className="field">
            <label htmlFor="upload-case">Expediente opcional</label>
            <select id="upload-case" value={caseId} onChange={(event) => setCaseId(event.target.value)}>
              <option value="">Detectar automáticamente</option>
              {cases.map((item) => <option key={item.id} value={item.id}>{item.caseNumber} · {item.holderName}</option>)}
            </select>
          </div>
          <button className="primary-button" disabled={!files.length || pending} onClick={upload}>
            {pending ? "Cargando…" : `Cargar ${files.length || ""} documento${files.length === 1 ? "" : "s"}`}
          </button>
        </div>
      </section>
      <section className="panel">
        <div className="panel-head"><h2>Cola de carga</h2><span>Seguimiento automático</span></div>
        <div className="upload-list">
          {!files.length && !results.length && <div className="empty-state">Selecciona archivos para comenzar.</div>}
          {files.map((file) => (
            <div className="upload-row" key={`${file.name}-${file.size}`}>
              <span className="file-kind">{file.name.split(".").pop()?.toUpperCase()}</span>
              <div><strong>{file.name}</strong><small>{(file.size / 1_048_576).toFixed(2)} MB</small></div>
              <button onClick={() => setFiles((current) => current.filter((item) => item !== file))}>×</button>
            </div>
          ))}
          {results.map((result, index) => (
            <div className="upload-row upload-result-row" key={`result-${result.documentId ?? index}-${result.name}`}>
              <span className={`queue-dot ${result.state}`} />
              <div><strong>{result.name}</strong><small>{result.message ?? stateMessage(result.state, result.confidence)}</small></div>
              <div className="upload-result-actions">
                <span className={`case-status ${result.state}`}>{result.state.replaceAll("_", " ")}</span>
                {result.state === "error" && result.documentId && (
                  <button className="link-button" onClick={() => retry(result)}>Reintentar</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
