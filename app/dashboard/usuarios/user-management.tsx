"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type UserRow = {
  id: number;
  name: string;
  username: string;
  email: string;
  isActive: boolean;
  role: { code: "admin" | "operador"; name: string };
};

export default function UserManagement({ currentUserId }: { currentUserId: number }) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  const loadUsers = useCallback(async () => {
    const response = await fetch("/api/users");
    const body = await response.json();
    if (!response.ok) throw new Error(body.error?.message ?? "No fue posible cargar usuarios.");
    setUsers(body.data);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/users")
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error?.message ?? "No fue posible cargar usuarios.");
        if (active) setUsers(body.data);
      })
      .catch((error) => {
        if (active) setMessage(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const response = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.get("name"),
        username: data.get("username"),
        email: data.get("email"),
        password: data.get("password"),
        role: data.get("role"),
      }),
    });
    const body = await response.json();
    if (!response.ok) {
      setMessage(body.error?.message ?? "No fue posible crear el usuario.");
    } else {
      form.reset();
      setMessage("Usuario creado correctamente.");
      await loadUsers();
    }
    setPending(false);
  }

  async function toggleUser(user: UserRow) {
    setMessage("");
    const response = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !user.isActive }),
    });
    const body = await response.json();
    if (!response.ok) setMessage(body.error?.message ?? "No fue posible actualizar el usuario.");
    else await loadUsers();
  }

  return (
    <div className="user-grid">
      <section className="panel form-panel">
        <h2>Nuevo usuario</h2>
        <p>Asigna el nivel de acceso mínimo que necesite.</p>
        {message && <div className={message.includes("correctamente") ? "notice" : "form-error"} role="status">{message}</div>}
        <form onSubmit={createUser}>
          <div className="field"><label htmlFor="name">Nombre completo</label><input id="name" name="name" minLength={2} required /></div>
          <div className="field"><label htmlFor="username">Usuario</label><input id="username" name="username" minLength={3} required /></div>
          <div className="field"><label htmlFor="new-email">Correo</label><input id="new-email" name="email" type="email" required /></div>
          <div className="field"><label htmlFor="new-password">Contraseña temporal</label><input id="new-password" name="password" type="password" minLength={10} required /></div>
          <div className="field">
            <label htmlFor="role">Rol</label>
            <select id="role" name="role" defaultValue="operador"><option value="operador">Operador</option><option value="admin">Administrador</option></select>
          </div>
          <button className="primary-button" type="submit" disabled={pending}>{pending ? "Guardando…" : "Crear usuario"}</button>
        </form>
      </section>
      <section className="panel">
        <div className="panel-head"><h2>Usuarios registrados</h2><span>{users.length} cuentas</span></div>
        {loading ? <div className="empty-state">Cargando usuarios…</div> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Acción</th></tr></thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td><div className="user-cell"><span className="avatar">{user.name.slice(0, 2).toUpperCase()}</span><div><strong>{user.name}</strong><span>@{user.username} · {user.email}</span></div></div></td>
                    <td><span className="role-badge">{user.role?.name ?? "Sin rol"}</span></td>
                    <td><span className={user.isActive ? "active-badge" : "inactive-badge"}>{user.isActive ? "● Activo" : "● Inactivo"}</span></td>
                    <td><button className="link-button" disabled={user.id === currentUserId} onClick={() => toggleUser(user)}>{user.id === currentUserId ? "Tu cuenta" : user.isActive ? "Desactivar" : "Activar"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
