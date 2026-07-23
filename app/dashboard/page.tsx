import type { Metadata } from "next";
import { getPageUser } from "@/src/middlewares/auth";
import { dashboardMetricsService } from "@/src/services/dashboard-metrics-service";

export const metadata: Metadata = { title: "Panel principal" };

function formatDuration(seconds: number) {
  if (!seconds) return "—";
  if (seconds < 60) return `${seconds} s`;
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

export default async function DashboardPage() {
  const user = await getPageUser();
  if (!user) return null;
  const metrics = await dashboardMetricsService.get(user);
  const today = new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(new Date());
  const stats = [
    { label: "Cargados hoy", value: metrics.stats.uploadedToday, icon: "↑", caption: "Ingresados desde medianoche" },
    { label: "Pendientes", value: metrics.stats.pending, icon: "◷", caption: "En cola o por revisar" },
    { label: "Completados", value: metrics.stats.completed, icon: "✓", caption: "Resguardados definitivamente" },
    { label: "Con error", value: metrics.stats.errors, icon: "!", caption: "Disponibles para reintento" },
    { label: "Tiempo promedio", value: formatDuration(metrics.averageProcessingSeconds), icon: "◴", caption: "OCR y clasificación" },
  ];
  const maxStatus = Math.max(...metrics.statusCounts.map((item) => item.count), 1);
  const maxType = Math.max(...metrics.commonClassifications.map((item) => item.count), 1);

  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <h1>Buenos días, {user.name.split(" ")[0]}</h1>
          <p>Operación documental, rendimiento y actividad reciente en una sola vista.</p>
        </div>
        <span className="date-chip">{today}</span>
      </div>
      <section className="stats-grid phase5-stats" aria-label="Indicadores">
        {stats.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <div className="stat-top"><span>{stat.label}</span><span className="stat-icon">{stat.icon}</span></div>
            <h3>{stat.value}</h3>
            <span className="stat-caption">{stat.caption}</span>
          </article>
        ))}
      </section>
      <div className="operations-grid">
        <section className="panel">
          <div className="panel-head"><h2>Distribución por estado</h2><span>{metrics.stats.total} documentos</span></div>
          <div className="metric-bars">
            {metrics.statusCounts.map((item) => (
              <div className="metric-bar" key={item.status}>
                <div><span>{item.status.replaceAll("_", " ")}</span><strong>{item.count}</strong></div>
                <i><b style={{ width: `${(item.count / maxStatus) * 100}%` }} /></i>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Clasificaciones frecuentes</h2><span>Top 5</span></div>
          <div className="metric-bars classifications">
            {metrics.commonClassifications.map((item) => (
              <div className="metric-bar" key={item.name}>
                <div><span>{item.name}</span><strong>{item.count}</strong></div>
                <i><b style={{ width: `${(item.count / maxType) * 100}%` }} /></i>
              </div>
            ))}
            {!metrics.commonClassifications.length && <div className="empty-state">Aún no hay clasificaciones.</div>}
          </div>
        </section>
      </div>
      <section className="panel activity-panel">
        <div className="panel-head"><h2>Actividad reciente</h2><span>Últimos {metrics.recentActivity.length} eventos</span></div>
        <div className="activity-list">
          {metrics.recentActivity.map((item) => (
            <div className="activity-row" key={item.id}>
              <span className={`activity-mark ${item.result}`} />
              <div><strong>{item.action.replaceAll("_", " ")}</strong><p>{item.userName}{item.documentName ? ` · ${item.documentName}` : ""}</p></div>
              <time>{new Intl.DateTimeFormat("es-MX", { dateStyle: "short", timeStyle: "short" }).format(new Date(item.createdAt))}</time>
            </div>
          ))}
          {!metrics.recentActivity.length && <div className="empty-state">La actividad aparecerá aquí.</div>}
        </div>
      </section>
      <div className="notice">
        <strong>MVP · Fases 1 a 5 terminadas.</strong> Carga masiva, OCR, revisión, resguardo, auditoría y métricas operan sobre MySQL.
      </div>
    </div>
  );
}
