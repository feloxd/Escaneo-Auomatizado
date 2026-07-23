import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPageUser } from "@/src/middlewares/auth";
import LoginForm from "./login-form";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage() {
  if (await getPageUser()) redirect("/dashboard");
  return (
    <main className="login-shell">
      <section className="login-brand" aria-label="Presentación">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">▰</span>
          <span>Expediente Digital</span>
        </div>
        <div className="brand-copy">
          <span className="eyebrow">Gestión documental inteligente</span>
          <h1>Del papel al expediente, con precisión.</h1>
          <p>
            Digitaliza, clasifica y resguarda documentos con un flujo verificable
            que mantiene a las personas en control.
          </p>
        </div>
        <div className="brand-features">
          <span className="brand-feature"><i className="feature-dot" /> Acceso por roles</span>
          <span className="brand-feature"><i className="feature-dot" /> Trazabilidad completa</span>
          <span className="brand-feature"><i className="feature-dot" /> Datos protegidos</span>
        </div>
      </section>
      <section className="login-panel">
        <div className="login-card">
          <div className="brand-lockup mobile-logo">
            <span className="brand-mark" aria-hidden="true">▰</span>
            <span>Expediente Digital</span>
          </div>
          <h2>Bienvenido</h2>
          <p className="login-intro">Ingresa tus credenciales para continuar al sistema.</p>
          <LoginForm />
          <p className="login-foot">Acceso restringido · Todos los eventos quedan registrados</p>
        </div>
      </section>
    </main>
  );
}
