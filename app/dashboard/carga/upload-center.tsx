"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";

type CaseOption = { id: number; caseNumber: string; holderName: string };
type UploadResult = { name: string; state: "enviando" | "aceptado" | "rechazado"; message?: string };

const accepted = ".pdf,.jpg,.jpeg,.png";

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
        setResults([{ name: files[0].name, state: "aceptado", message: "En cola para OCR." }]);
        setFiles([]);
      } else {
        setResults(body.data.results.map((result: {
          success: boolean;
          fileName?: string;
          error?: string;
          document?: { originalName: string };
        }) => ({
          name: result.document?.originalName ?? result.fileName ?? "Archivo",
          state: result.success ? "aceptado" : "rechazado",
          message: result.success ? "En cola para OCR." : result.error,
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
        <div className="panel-head"><h2>Cola de carga</h2><span>{files.length} seleccionados</span></div>
        <div className="upload-list">
          {!files.length && !results.length && <div className="empty-state">Selecciona archivos para comenzar.</div>}
          {files.map((file) => (
            <div className="upload-row" key={`${file.name}-${file.size}`}>
              <span className="file-kind">{file.name.split(".").pop()?.toUpperCase()}</span>
              <div><strong>{file.name}</strong><small>{(file.size / 1_048_576).toFixed(2)} MB</small></div>
              <button onClick={() => setFiles((current) => current.filter((item) => item !== file))}>×</button>
            </div>
          ))}
          {results.map((result) => (
            <div className="upload-row" key={`result-${result.name}`}>
              <span className={`queue-dot ${result.state}`} />
              <div><strong>{result.name}</strong><small>{result.message ?? result.state}</small></div>
              <span className={`case-status ${result.state === "aceptado" ? "completado" : result.state === "rechazado" ? "rechazado" : "pendiente"}`}>{result.state}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

