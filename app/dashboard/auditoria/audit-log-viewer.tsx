"use client";

import { useCallback, useEffect, useState } from "react";

type AuditItem = {
  id: number;
  action: string;
  result: "exito" | "error";
  ipAddress: string | null;
  errorMessage: string | null;
  previousValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  createdAt: string;
  user?: { id: number; name: string; email: string };
  document?: { id: number; originalName: string; storedName: string | null; status: string };
};

function readableAction(value: string) {
  return value.replaceAll("_", " ");
}

export default function AuditLogViewer() {
  const [items, setItems] = useState<AuditItem[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [result, setResult] = useState("");
  const [selected, setSelected] = useState<AuditItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (action) params.set("action", action);
    if (result) params.set("result", result);
    try {
      const response = await fetch(`/api/audit-logs?${params}`, { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "No fue posible cargar la auditoría.");
      setItems(body.data.items);
      setActions(body.data.actions);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No fue posible cargar la auditoría.");
    } finally {
      setLoading(false);
    }
  }, [action, result, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <>
      {message && <div className="notice compact" role="status">{message}</div>}
      <section className="panel">
        <div className="panel-head audit-toolbar">
          <div><h2>Bitácora del sistema</h2><span>{items.length} eventos visibles</span></div>
          <div className="audit-filters">
            <input
              aria-label="Buscar evento"
              placeholder="Buscar acción o error"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select aria-label="Filtrar por acción" value={action} onChange={(event) => setAction(event.target.value)}>
              <option value="">Todas las acciones</option>
              {actions.map((item) => <option value={item} key={item}>{readableAction(item)}</option>)}
            </select>
            <select aria-label="Filtrar por resultado" value={result} onChange={(event) => setResult(event.target.value)}>
              <option value="">Todos los resultados</option>
              <option value="exito">Éxito</option>
              <option value="error">Error</option>
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Fecha</th><th>Acción</th><th>Usuario</th><th>Documento</th><th>Resultado</th><th>IP</th><th /></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="stacked-cell"><strong>{new Date(item.createdAt).toLocaleDateString("es-MX")}</strong><span>{new Date(item.createdAt).toLocaleTimeString("es-MX")}</span></td>
                  <td><span className="audit-action">{readableAction(item.action)}</span></td>
                  <td className="stacked-cell"><strong>{item.user?.name ?? "Sistema"}</strong><span>{item.user?.email ?? "Sin usuario"}</span></td>
                  <td className="stacked-cell"><strong>{item.document?.storedName ?? item.document?.originalName ?? "—"}</strong><span>{item.document ? `Documento #${item.document.id}` : "Evento general"}</span></td>
                  <td><span className={`case-status ${item.result === "exito" ? "completado" : "error"}`}>{item.result}</span></td>
                  <td><code className="audit-ip">{item.ipAddress ?? "—"}</code></td>
                  <td><button className="link-button" onClick={() => setSelected(item)}>Detalle</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !items.length && <div className="empty-state">No hay eventos con estos filtros.</div>}
          {loading && <div className="empty-state">Consultando bitácora…</div>}
        </div>
      </section>
      {selected && (
        <section className="panel audit-detail">
          <div className="panel-head"><div><h2>Detalle del evento #{selected.id}</h2><span>{readableAction(selected.action)}</span></div><button className="close-button" onClick={() => setSelected(null)}>×</button></div>
          <div className="audit-detail-grid">
            <div><h3>Valor anterior</h3><pre>{JSON.stringify(selected.previousValue, null, 2) ?? "Sin valor anterior"}</pre></div>
            <div><h3>Valor nuevo</h3><pre>{JSON.stringify(selected.newValue, null, 2) ?? "Sin valor nuevo"}</pre></div>
          </div>
          {selected.errorMessage && <div className="audit-error"><strong>Error registrado:</strong> {selected.errorMessage}</div>}
        </section>
      )}
    </>
  );
}
