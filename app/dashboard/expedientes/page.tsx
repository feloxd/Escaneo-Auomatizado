import type { Metadata } from "next";
import { getPageUser } from "@/src/middlewares/auth";
import CaseManagement from "./case-management";

export const metadata: Metadata = { title: "Expedientes" };

export default async function CasesPage() {
  const user = await getPageUser();
  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <h1>Expedientes</h1>
          <p>Busca titulares, crea expedientes y consulta sus documentos asociados.</p>
        </div>
        <span className="date-chip">Acceso: {user?.role}</span>
      </div>
      <CaseManagement />
    </div>
  );
}
