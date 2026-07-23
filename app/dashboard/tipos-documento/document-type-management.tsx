"use client";

import { useEffect, useState, type FormEvent } from "react";

type DocumentTypeRow = {
  id: number;
  name: string;
  code: string;
  description: string | null;
  keywords: string[];
  expectedFields: string[];
  namingTemplate: string;
  destinationFolder: string;
  validationRules: Record<string, unknown> | null;
  isActive: boolean;
  namingRules?: Array<{ id: number; name: string; template: string; isActive: boolean }>;
};

export default function DocumentTypeManagement() {
  const [items, setItems] = useState<DocumentTypeRow[]>([]);
  const [editing, setEditing] = useState<DocumentTypeRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/document-types")
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error?.message ?? "No fue posible cargar el catálogo.");
        if (active) setItems(body.data);
      })
      .catch((error) => { if (active) setMessage(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function loadItems() {
    const response = await fetch("/api/document-types");
    const body = await response.json();
    if (response.ok) setItems(body.data);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const form = event.currentTarget;
    const data = new FormData(form);
    let validationRules: Record<string, unknown> = {};
    try {
      const raw = String(data.get("validationRules") || "").trim();
      validationRules = raw ? JSON.parse(raw) : {};
    } catch {
      setMessage("Las reglas de validación deben ser un objeto JSON válido.");
      setPending(false);
      return;
    }
    const payload = {
      name: data.get("name"),
      code: data.get("code"),
      description: data.get("description"),
      keywords: String(data.get("keywords")).split(",").map((value) => value.trim()).filter(Boolean),
      expectedFields: String(data.get("expectedFields")).split(",").map((value) => value.trim()).filter(Boolean),
      namingTemplate: data.get("namingTemplate"),
      destinationFolder: data.get("destinationFolder"),
      validationRules,
      isActive: editing?.isActive ?? true,
    };
    const response = await fetch(editing ? `/api/document-types/${editing.id}` : "/api/document-types", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible guardar el tipo.");
    else {
      setMessage(editing ? "Tipo actualizado correctamente." : "Tipo creado correctamente.");
      setEditing(null);
      form.reset();
      await loadItems();
    }
    setPending(false);
  }

  async function toggle(item: DocumentTypeRow) {
    const response = await fetch(`/api/document-types/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible cambiar el estado.");
    else await loadItems();
  }

  return (
    <div className="phase2-grid">
      <section className="panel form-panel">
        <h2>{editing ? "Editar tipo documental" : "Nuevo tipo documental"}</h2>
        <p>Separa palabras clave y campos esperados con comas.</p>
        {message && <div className={message.includes("correctamente") ? "notice compact" : "form-error"} role="status">{message}</div>}
        <form key={editing?.id ?? "new"} onSubmit={save}>
          <div className="form-row">
            <div className="field"><label htmlFor="typeName">Nombre</label><input id="typeName" name="name" defaultValue={editing?.name} required /></div>
            <div className="field"><label htmlFor="typeCode">Código</label><input id="typeCode" name="code" defaultValue={editing?.code} placeholder="ACTA_NACIMIENTO" required /></div>
          </div>
          <div className="field"><label htmlFor="typeDescription">Descripción</label><textarea id="typeDescription" name="description" defaultValue={editing?.description || ""} rows={2} /></div>
          <div className="field"><label htmlFor="keywords">Palabras clave</label><textarea id="keywords" name="keywords" defaultValue={editing?.keywords.join(", ")} placeholder="ACTA DE NACIMIENTO, REGISTRO CIVIL" rows={2} required /></div>
          <div className="field"><label htmlFor="expectedFields">Campos esperados</label><input id="expectedFields" name="expectedFields" defaultValue={editing?.expectedFields.join(", ")} placeholder="nombre, apellidos, folio" required /></div>
          <div className="field"><label htmlFor="namingTemplate">Plantilla de nombre</label><input id="namingTemplate" name="namingTemplate" defaultValue={editing?.namingTemplate} placeholder="{numero_expediente}_{tipo_documento}_{folio}.pdf" required /></div>
          <div className="field"><label htmlFor="destinationFolder">Carpeta destino</label><input id="destinationFolder" name="destinationFolder" defaultValue={editing?.destinationFolder} placeholder="actas_nacimiento" required /></div>
          <div className="field"><label htmlFor="validationRules">Reglas de validación (JSON)</label><textarea id="validationRules" name="validationRules" defaultValue={JSON.stringify(editing?.validationRules ?? {}, null, 2)} rows={3} /></div>
          <div className="button-row">
            {editing && <button className="secondary-button" type="button" onClick={() => setEditing(null)}>Cancelar</button>}
            <button className="primary-button" disabled={pending} type="submit">{pending ? "Guardando…" : editing ? "Guardar cambios" : "Crear tipo"}</button>
          </div>
        </form>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>Catálogo documental</h2><span>{items.length} tipos configurados</span></div></div>
        {loading ? <div className="empty-state">Cargando catálogo…</div> : (
          <div className="catalog-list">
            {items.map((item) => (
              <article className={`catalog-card ${!item.isActive ? "disabled" : ""}`} key={item.id}>
                <div className="catalog-card-top">
                  <div><span className="code-badge">{item.code}</span><h3>{item.name}</h3></div>
                  <span className={item.isActive ? "active-badge" : "inactive-badge"}>{item.isActive ? "● Activo" : "● Inactivo"}</span>
                </div>
                <p>{item.description || "Sin descripción"}</p>
                <div className="chip-list">{item.keywords.slice(0, 5).map((keyword) => <span key={keyword}>{keyword}</span>)}</div>
                <div className="template-preview"><small>Plantilla</small><code>{item.namingTemplate}</code></div>
                <div className="catalog-meta"><span>Carpeta: <strong>{item.destinationFolder}</strong></span><span>{item.expectedFields.length} campos</span></div>
                <div className="card-actions">
                  <button className="link-button" onClick={() => setEditing(item)}>Editar</button>
                  <button className="link-button" onClick={() => toggle(item)}>{item.isActive ? "Desactivar" : "Activar"}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
