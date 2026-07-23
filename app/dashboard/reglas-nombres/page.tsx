import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPageUser } from "@/src/middlewares/auth";
import NamingRuleManagement from "./naming-rule-management";

export const metadata: Metadata = { title: "Reglas de nombres" };

export default async function NamingRulesPage() {
  if (!await getPageUser(["admin"])) redirect("/dashboard");
  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <h1>Reglas de nombres</h1>
          <p>Configura plantillas seguras y revisa el resultado antes de aplicarlas.</p>
        </div>
        <span className="date-chip">Vista previa en tiempo real</span>
      </div>
      <NamingRuleManagement />
    </div>
  );
}
