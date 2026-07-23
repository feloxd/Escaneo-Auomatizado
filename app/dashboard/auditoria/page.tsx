import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPageUser } from "@/src/middlewares/auth";
import AuditLogViewer from "./audit-log-viewer";

export const metadata: Metadata = { title: "Auditoría" };

export default async function AuditPage() {
  const user = await getPageUser(["admin"]);
  if (!user) redirect("/dashboard");
  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <h1>Auditoría</h1>
          <p>Consulta quién realizó cada operación, cuándo ocurrió y cuál fue su resultado.</p>
        </div>
        <span className="date-chip">Solo administradores</span>
      </div>
      <AuditLogViewer />
    </div>
  );
}
