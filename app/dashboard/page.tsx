import type { Metadata } from "next";
import { getPageUser } from "@/src/middlewares/auth";

export const metadata: Metadata = { title: "Panel principal" };

export default async function DashboardPage() {
  const user = await getPageUser();
  const today = new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(new Date());
  const stats = [
    { label: "Cargados hoy", value: "0", icon: "⇧", caption: "Listo para la Fase 3" },
    { label: "Pendientes", value: "0", icon: "◷", caption: "Sin documentos en espera" },
    { label: "Completados", value: "0", icon: "✓", caption: "Histórico disponible en Fase 4" },
    { label: "Con error", value: "0", icon: "!", caption: "Sin incidencias registradas" },
  ];
  const phases = [
    ["1", "Base segura y acceso", "Modelos, migraciones, usuarios y JWT", "Terminada"],
    ["2", "Catálogos y expedientes", "Tipos, reglas de nombre y titulares", "Siguiente"],
    ["3", "Digitalización inteligente", "Carga, OCR y clasificación", "Pendiente"],
    ["4", "Revisión y resguardo", "Aprobación, renombrado y almacenamiento", "Pendiente"],
    ["5", "Operación a escala", "Carga masiva, métricas y cobertura", "Pendiente"],
  ];
  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <h1>Buenos días, {user?.name.split(" ")[0]}</h1>
          <p>Este es el estado general del sistema de gestión documental.</p>
        </div>
        <span className="date-chip">{today}</span>
      </div>
      <section className="stats-grid" aria-label="Indicadores">
        {stats.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <div className="stat-top"><span>{stat.label}</span><span className="stat-icon">{stat.icon}</span></div>
            <h3>{stat.value}</h3>
            <span className="stat-caption">{stat.caption}</span>
          </article>
        ))}
      </section>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head"><h2>Avance de implementación</h2><span>MVP · 5 fases</span></div>
          <div className="phase-list">
            {phases.map((phase, index) => (
              <div className={`phase-item ${index === 0 ? "done" : ""}`} key={phase[0]}>
                <span className="phase-number">{index === 0 ? "✓" : phase[0]}</span>
                <div><strong>{phase[1]}</strong><p>{phase[2]}</p></div>
                <span className={`tag ${index === 0 ? "ready" : ""}`}>{phase[3]}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Controles activos</h2><span>Fase 1</span></div>
          <div className="security-list">
            {[
              "Contraseñas protegidas con bcrypt.",
              "Access token y refresh token rotatorio.",
              "Cookies seguras y tokens no persistidos en texto plano.",
              "Permisos diferenciados por rol.",
              "Límite de intentos en inicio de sesión.",
              "Auditoría de accesos y gestión de usuarios.",
            ].map((item) => <div className="security-row" key={item}><span className="check">✓</span><span>{item}</span></div>)}
          </div>
        </section>
      </div>
      <div className="notice">
        <strong>Fase 1 lista.</strong> Los indicadores documentales se activarán cuando se implemente la carga y el procesamiento OCR.
      </div>
    </div>
  );
}
