import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPageUser } from "@/src/middlewares/auth";
import DocumentTypeManagement from "./document-type-management";

export const metadata: Metadata = { title: "Tipos de documento" };

export default async function DocumentTypesPage() {
  if (!await getPageUser(["admin"])) redirect("/dashboard");
  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <h1>Tipos de documento</h1>
          <p>Define cómo reconocer, validar, nombrar y almacenar cada documento.</p>
        </div>
        <span className="date-chip">Catálogo configurable</span>
      </div>
      <DocumentTypeManagement />
    </div>
  );
}
