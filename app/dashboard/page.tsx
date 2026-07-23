import type { Metadata } from "next";
import { Op } from "sequelize";
import { getPageUser } from "@/src/middlewares/auth";
import { Document } from "@/src/models";

export const metadata: Metadata = { title: "Panel principal" };

export default async function DashboardPage() {
  const user = await getPageUser();
  const today = new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(new Date());
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const [uploadedToday, pending, completed, errors] = await Promise.all([
    Document.count({ where: { createdAt: { [Op.gte]: startOfDay } } }),
    Document.count({ where: { status: { [Op.in]: ["pendiente", "procesando", "requiere_revision"] } } }),
    Document.count({ where: { status: { [Op.in]: ["aprobado", "completado"] } } }),
    Document.count({ where: { status: "error" } }),
  ]);
  const stats = [
    { label: "Cargados hoy", value: String(uploadedToday), icon: "⇧", caption: "Ingresados desde medianoche" },
    { label: "Pendientes", value: String(pending), icon: "◷", caption: "En cola o por revisar" },
    { label: "Completados", value: String(completed), icon: "✓", caption: "Aprobados o resguardados" },
    { label: "Con error", value: String(errors), icon: "!", caption: "Disponibles para reintento" },
  ];
  const phases = [
    ["1", "Base segura y acceso", "Modelos, migraciones, usuarios y JWT", "Terminada"],
    ["2", "Catálogos y expedientes", "Tipos, reglas de nombre y titulares", "Terminada"],
    ["3", "Digitalización inteligente", "Carga, OCR y clasificación", "Terminada"],
    ["4", "Revisión y resguardo", "Aprobación, renombrado y almacenamiento", "Terminada"],
    ["5", "Operación a escala", "Métricas, cola persistente y cobertura", "Siguiente"],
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
              <div className={`phase-item ${index < 4 ? "done" : ""}`} key={phase[0]}>
                <span className="phase-number">{index < 4 ? "✓" : phase[0]}</span>
                <div><strong>{phase[1]}</strong><p>{phase[2]}</p></div>
                <span className={`tag ${index < 4 ? "ready" : ""}`}>{phase[3]}</span>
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
        <strong>Fases 1 a 4 listas.</strong> El flujo ya permite cargar, procesar, corregir, aprobar, renombrar y resguardar documentos con trazabilidad en MySQL.
      </div>
    </div>
  );
}
