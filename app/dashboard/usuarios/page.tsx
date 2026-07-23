import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPageUser } from "@/src/middlewares/auth";
import UserManagement from "./user-management";

export const metadata: Metadata = { title: "Usuarios" };

export default async function UsersPage() {
  const user = await getPageUser(["admin"]);
  if (!user) redirect("/dashboard");
  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <h1>Usuarios</h1>
          <p>Administra accesos y responsabilidades dentro del sistema.</p>
        </div>
        <span className="date-chip">Solo administradores</span>
      </div>
      <UserManagement currentUserId={Number(user.sub)} />
    </div>
  );
}
