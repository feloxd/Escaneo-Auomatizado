"use client";

import { useEffect, useState, type FormEvent } from "react";

type DocumentTypeOption = { id: number; name: string; code: string };
type NamingRuleRow = {
  id: number;
  documentTypeId: number | null;
  name: string;
  template: string;
  uppercase: boolean;
  stripAccents: boolean;
  spacesReplacement: string;
  isActive: boolean;
  documentType?: DocumentTypeOption | null;
};

const sampleFields = {
  apellido_paterno: "López",
  apellido_materno: "García",
  nombre: "Juan",
  tipo_documento: "Acta de nacimiento",
  fecha: "2026-07-23",
  fecha_documento: "2026-07-23",
  folio: "A-1042",
  numero_expediente: "EXP-2026-0001",
  matricula: "MAT-10001",
  curp: "LOGJ900101HDFPRN01",
  rfc: "LOGJ900101ABC",
  numero_identificacion: "INE-12345",
};

export default function NamingRuleManagement() {
  const [rules, setRules] = useState<NamingRuleRow[]>([]);
  const [documentTypes, setDocumentTypes] = useState<DocumentTypeOption[]>([]);
  const [editing, setEditing] = useState<NamingRuleRow | null>(null);
  const [template, setTemplate] = useState("{numero_expediente}_{tipo_documento}_{folio}.pdf");
  const [uppercase, setUppercase] = useState(true);
  const [stripAccents, setStripAccents] = useState(true);
  const [separator, setSeparator] = useState("_");
  const [preview, setPreview] = useState("EXP-2026-0001_ACTA_DE_NACIMIENTO_A-1042.pdf");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/naming-rules"), fetch("/api/document-types?active=true")])
      .then(async ([rulesResponse, typesResponse]) => {
        const [rulesBody, typesBody] = await Promise.all([rulesResponse.json(), typesResponse.json()]);
        if (!rulesResponse.ok) throw new Error(rulesBody.error?.message ?? "No fue posible cargar las reglas.");
        if (!typesResponse.ok) throw new Error(typesBody.error?.message ?? "No fue posible cargar los tipos.");
        if (active) {
          setRules(rulesBody.data);
          setDocumentTypes(typesBody.data);
        }
      })
      .catch((error) => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, []);

  async function loadRules() {
    const response = await fetch("/api/naming-rules");
    const body = await response.json();
    if (response.ok) setRules(body.data);
  }

  async function updatePreview() {
    const response = await fetch("/api/naming-rules/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        template,
        uppercase,
        stripAccents,
        spacesReplacement: separator,
        fields: sampleFields,
        extension: "pdf",
      }),
    });
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible generar la vista previa.");
    else setPreview(body.data.filename);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const documentTypeValue = String(data.get("documentTypeId") || "");
    const payload = {
      documentTypeId: documentTypeValue ? Number(documentTypeValue) : null,
      name: data.get("name"),
      template,
      uppercase,
      stripAccents,
      spacesReplacement: separator,
      isActive: editing?.isActive ?? true,
    };
    const response = await fetch(editing ? `/api/naming-rules/${editing.id}` : "/api/naming-rules", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible guardar la regla.");
    else {
      setMessage(editing ? "Regla actualizada correctamente." : "Regla creada correctamente.");
      resetForm();
      await loadRules();
    }
    setPending(false);
  }

  function startEdit(rule: NamingRuleRow) {
    setEditing(rule);
    setTemplate(rule.template);
    setUppercase(rule.uppercase);
    setStripAccents(rule.stripAccents);
    setSeparator(rule.spacesReplacement);
    setPreview(rule.template);
  }

  function resetForm() {
    setEditing(null);
    setTemplate("{numero_expediente}_{tipo_documento}_{folio}.pdf");
    setUppercase(true);
    setStripAccents(true);
    setSeparator("_");
  }

  async function toggle(rule: NamingRuleRow) {
    const response = await fetch(`/api/naming-rules/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible actualizar la regla.");
    else await loadRules();
  }

  const tokens = Object.keys(sampleFields);

  return (
    <div className="phase2-grid">
      <section className="panel form-panel">
        <h2>{editing ? "Editar regla" : "Nueva regla"}</h2>
        <p>Inserta campos con llaves; por ejemplo, {"{folio}"}.</p>
        {message && <div className={message.includes("correctamente") ? "notice compact" : "form-error"} role="status">{message}</div>}
        <form key={editing?.id ?? "new"} onSubmit={save}>
          <div className="field"><label htmlFor="ruleName">Nombre de la regla</label><input id="ruleName" name="name" defaultValue={editing?.name} required /></div>
          <div className="field">
            <label htmlFor="documentTypeId">Tipo documental</label>
            <select id="documentTypeId" name="documentTypeId" defaultValue={editing?.documentTypeId ?? ""}>
              <option value="">Regla general</option>
              {documentTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="template">Plantilla</label><textarea id="template" name="template" onChange={(event) => setTemplate(event.target.value)} rows={3} value={template} required /></div>
          <div className="token-list">{tokens.map((token) => <button key={token} onClick={() => setTemplate((current) => `${current}{${token}}`)} type="button">{"{"}{token}{"}"}</button>)}</div>
          <div className="option-grid">
            <label><input checked={uppercase} onChange={(event) => setUppercase(event.target.checked)} type="checkbox" /> Convertir a mayúsculas</label>
            <label><input checked={stripAccents} onChange={(event) => setStripAccents(event.target.checked)} type="checkbox" /> Eliminar acentos</label>
          </div>
          <div className="field">
            <label htmlFor="separator">Separador de espacios</label>
            <select id="separator" onChange={(event) => setSeparator(event.target.value)} value={separator}>
              <option value="_">Guion bajo (_)</option><option value="-">Guion (-)</option><option value=".">Punto (.)</option>
            </select>
          </div>
          <div className="live-preview">
            <div><small>Vista previa</small><strong>{preview}</strong></div>
            <button onClick={updatePreview} type="button">Actualizar</button>
          </div>
          <div className="button-row">
            {editing && <button className="secondary-button" onClick={resetForm} type="button">Cancelar</button>}
            <button className="primary-button" disabled={pending} type="submit">{pending ? "Guardando…" : editing ? "Guardar cambios" : "Crear regla"}</button>
          </div>
        </form>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>Reglas configuradas</h2><span>{rules.length} reglas</span></div></div>
        <div className="rule-list">
          {rules.map((rule) => (
            <article className={`rule-card ${!rule.isActive ? "disabled" : ""}`} key={rule.id}>
              <div className="rule-card-head">
                <div><h3>{rule.name}</h3><span>{rule.documentType?.name || "Todos los tipos documentales"}</span></div>
                <span className={rule.isActive ? "active-badge" : "inactive-badge"}>{rule.isActive ? "● Activa" : "● Inactiva"}</span>
              </div>
              <code>{rule.template}</code>
              <div className="rule-options">
                <span>{rule.uppercase ? "Mayúsculas" : "Formato original"}</span>
                <span>{rule.stripAccents ? "Sin acentos" : "Con acentos"}</span>
                <span>Separador “{rule.spacesReplacement}”</span>
              </div>
              <div className="card-actions">
                <button className="link-button" onClick={() => startEdit(rule)}>Editar</button>
                <button className="link-button" onClick={() => toggle(rule)}>{rule.isActive ? "Desactivar" : "Activar"}</button>
              </div>
            </article>
          ))}
          {!rules.length && <div className="empty-state">No hay reglas configuradas.</div>}
        </div>
      </section>
    </div>
  );
}
