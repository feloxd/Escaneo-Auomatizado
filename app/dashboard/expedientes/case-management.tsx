"use client";

import { useEffect, useState, type FormEvent } from "react";

type CaseRow = {
  id: number;
  caseNumber: string;
  holderName: string;
  registrationNumber: string | null;
  curp: string | null;
  rfc: string | null;
  email: string | null;
  phone: string | null;
  status: "activo" | "inactivo" | "cerrado";
  documentCount?: number;
};

type CaseDetail = CaseRow & {
  documents: Array<{
    id: number;
    originalName: string;
    storedName: string | null;
    status: string;
    confidence: number | null;
    createdAt: string;
    documentType?: { name: string; code: string };
  }>;
};

export default function CaseManagement() {
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<CaseDetail | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/cases")
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error?.message ?? "No fue posible cargar expedientes.");
        if (active) setCases(body.data);
      })
      .catch((error) => {
        if (active) setMessage(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function loadCases(term = search) {
    setLoading(true);
    const response = await fetch(`/api/cases?search=${encodeURIComponent(term)}`);
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible buscar.");
    else setCases(body.data);
    setLoading(false);
  }

  async function createCase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const response = await fetch("/api/cases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        caseNumber: data.get("caseNumber"),
        holderName: data.get("holderName"),
        registrationNumber: data.get("registrationNumber"),
        curp: data.get("curp"),
        rfc: data.get("rfc"),
        email: data.get("email"),
        phone: data.get("phone"),
        status: "activo",
      }),
    });
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible crear el expediente.");
    else {
      setMessage("Expediente creado correctamente.");
      form.reset();
      await loadCases("");
    }
    setPending(false);
  }

  async function openCase(id: number) {
    setMessage("");
    const response = await fetch(`/api/cases/${id}`);
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible consultar el expediente.");
    else setSelected(body.data);
  }

  async function updateStatus(status: CaseRow["status"]) {
    if (!selected) return;
    const response = await fetch(`/api/cases/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible actualizar.");
    else {
      setSelected({ ...selected, status });
      await loadCases();
    }
  }

  return (
    <>
      <div className="phase2-grid">
        <section className="panel form-panel">
          <h2>Nuevo expediente</h2>
          <p>Los campos CURP, RFC y matrícula son opcionales.</p>
          {message && <div className={message.includes("correctamente") ? "notice compact" : "form-error"} role="status">{message}</div>}
          <form onSubmit={createCase}>
            <div className="field"><label htmlFor="caseNumber">Número de expediente</label><input id="caseNumber" name="caseNumber" placeholder="EXP-2026-0003" required /></div>
            <div className="field"><label htmlFor="holderName">Nombre del titular</label><input id="holderName" name="holderName" required /></div>
            <div className="form-row">
              <div className="field"><label htmlFor="registrationNumber">Matrícula</label><input id="registrationNumber" name="registrationNumber" /></div>
              <div className="field"><label htmlFor="phone">Teléfono</label><input id="phone" name="phone" /></div>
            </div>
            <div className="field"><label htmlFor="curp">CURP</label><input id="curp" name="curp" maxLength={18} /></div>
            <div className="field"><label htmlFor="rfc">RFC</label><input id="rfc" name="rfc" maxLength={13} /></div>
            <div className="field"><label htmlFor="caseEmail">Correo</label><input id="caseEmail" name="email" type="email" /></div>
            <button className="primary-button" disabled={pending} type="submit">{pending ? "Creando…" : "Crear expediente"}</button>
          </form>
        </section>
        <section className="panel">
          <div className="panel-head phase2-panel-head">
            <div><h2>Expedientes registrados</h2><span>{cases.length} resultados</span></div>
            <form className="search-bar" onSubmit={(event) => { event.preventDefault(); loadCases(); }}>
              <input aria-label="Buscar expedientes" onChange={(event) => setSearch(event.target.value)} placeholder="Número, titular, CURP…" value={search} />
              <button type="submit">Buscar</button>
            </form>
          </div>
          {loading ? <div className="empty-state">Cargando expedientes…</div> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Expediente</th><th>Titular</th><th>Identificadores</th><th>Docs.</th><th>Estado</th><th /></tr></thead>
                <tbody>
                  {cases.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.caseNumber}</strong></td>
                      <td><div className="stacked-cell"><strong>{item.holderName}</strong><span>{item.email || "Sin correo"}</span></div></td>
                      <td><div className="stacked-cell"><span>{item.registrationNumber || "Sin matrícula"}</span><span>{item.curp || item.rfc || "Sin CURP/RFC"}</span></div></td>
                      <td><span className="count-badge">{item.documentCount ?? 0}</span></td>
                      <td><span className={`case-status ${item.status}`}>{item.status}</span></td>
                      <td><button className="link-button" onClick={() => openCase(item.id)}>Ver expediente</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!cases.length && <div className="empty-state">No se encontraron expedientes.</div>}
            </div>
          )}
        </section>
      </div>
      {selected && (
        <section className="panel detail-panel">
          <div className="panel-head">
            <div><h2>{selected.caseNumber} · {selected.holderName}</h2><span>Detalle del expediente</span></div>
            <button className="close-button" onClick={() => setSelected(null)} aria-label="Cerrar detalle">×</button>
          </div>
          <div className="detail-grid">
            <div className="detail-facts">
              <div><span>Matrícula</span><strong>{selected.registrationNumber || "—"}</strong></div>
              <div><span>CURP</span><strong>{selected.curp || "—"}</strong></div>
              <div><span>RFC</span><strong>{selected.rfc || "—"}</strong></div>
              <div><span>Contacto</span><strong>{selected.email || selected.phone || "—"}</strong></div>
              <div className="status-actions">
                <span>Estado</span>
                <select aria-label="Estado del expediente" onChange={(event) => updateStatus(event.target.value as CaseRow["status"])} value={selected.status}>
                  <option value="activo">Activo</option><option value="inactivo">Inactivo</option><option value="cerrado">Cerrado</option>
                </select>
              </div>
            </div>
            <div>
              <h3 className="section-title">Documentos asociados</h3>
              {selected.documents?.length ? selected.documents.map((document) => (
                <div className="document-line" key={document.id}>
                  <div><strong>{document.storedName || document.originalName}</strong><span>{document.documentType?.name || "Sin clasificar"}</span></div>
                  <span className={`case-status ${document.status}`}>{document.status}</span>
                </div>
              )) : <div className="empty-inline">Este expediente todavía no tiene documentos.</div>}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
