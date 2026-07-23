"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { href: string; icon: string; label: string };

const operationItems: NavItem[] = [
  { href: "/dashboard", icon: "⌂", label: "Resumen" },
  { href: "/dashboard/expedientes", icon: "▱", label: "Expedientes" },
  { href: "/dashboard/documentos", icon: "▤", label: "Documentos" },
  { href: "/dashboard/carga", icon: "⇧", label: "Carga" },
];

const adminItems: NavItem[] = [
  { href: "/dashboard/auditoria", icon: "◎", label: "Auditoría" },
  { href: "/dashboard/usuarios", icon: "♙", label: "Usuarios" },
  { href: "/dashboard/tipos-documento", icon: "◫", label: "Tipos de documento" },
  { href: "/dashboard/reglas-nombres", icon: "Aa", label: "Reglas de nombres" },
];

function Links({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return items.map((item) => {
    const active = item.href === "/dashboard"
      ? pathname === item.href
      : item.href.startsWith("/") && pathname.startsWith(item.href);
    return (
      <Link className={`nav-item ${active ? "active" : ""}`} href={item.href} key={item.label}>
        <span className="nav-icon">{item.icon}</span>{item.label}
      </Link>
    );
  });
}

export function OperationNav() {
  return <Links items={operationItems} />;
}

export function AdminNav() {
  return <Links items={adminItems} />;
}
