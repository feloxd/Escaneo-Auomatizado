import { redirect } from "next/navigation";
import { getPageUser } from "@/src/middlewares/auth";
import LogoutButton from "./logout-button";
import { AdminNav, OperationNav } from "./nav-links";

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
          <OperationNav />
        </nav>
        {user.role === "admin" && (
          <>
            <span className="nav-label">Administración</span>
            <nav className="nav-list" aria-label="Administración">
              <AdminNav />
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
