import Link from "next/link";
import { redirect } from "next/navigation";
import { getPageUser } from "@/src/middlewares/auth";
import LogoutButton from "./logout-button";

const baseNav = [
  { href: "/dashboard", icon: "⌂", label: "Resumen" },
  { href: "#", icon: "▤", label: "Documentos" },
  { href: "#", icon: "⇧", label: "Carga" },
  { href: "#", icon: "▱", label: "Expedientes" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getPageUser();
  if (!user) redirect("/login");
  const initials = user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">▰</span>
          <span>Expediente Digital</span>
        </div>
        <span className="nav-label">Operación</span>
        <nav className="nav-list" aria-label="Navegación principal">
          {baseNav.map((item) => (
            <Link className={`nav-item ${item.href === "/dashboard" ? "active" : ""}`} href={item.href} key={item.label}>
              <span className="nav-icon">{item.icon}</span>{item.label}
            </Link>
          ))}
        </nav>
        {user.role === "admin" && (
          <>
            <span className="nav-label">Administración</span>
            <nav className="nav-list" aria-label="Administración">
              <Link className="nav-item" href="/dashboard/usuarios"><span className="nav-icon">♙</span>Usuarios</Link>
              <Link className="nav-item" href="#"><span className="nav-icon">◫</span>Tipos de documento</Link>
              <Link className="nav-item" href="#"><span className="nav-icon">⚙</span>Configuración</Link>
            </nav>
          </>
        )}
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <span className="avatar">{initials}</span>
            <div><strong>{user.name}</strong><span>{user.role}</span></div>
          </div>
          <LogoutButton />
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <span className="breadcrumb">Sistema / <strong>Panel principal</strong></span>
          <span className="status-pill">Sistema disponible</span>
        </header>
        {children}
      </main>
    </div>
  );
}
