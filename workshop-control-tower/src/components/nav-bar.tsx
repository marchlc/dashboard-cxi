"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { Gauge, LayoutDashboard, LogOut, Plug, Smartphone } from "lucide-react";
import clsx from "clsx";
import { logoutAction } from "@/server/actions";

interface NavLink {
  href: string;
  label: string;
  icon: typeof Gauge;
  exact?: boolean;
}

const PUBLIC_LINKS: NavLink[] = [
  { href: "/", label: "Visão Geral", icon: Gauge, exact: true },
  { href: "/portal", label: "Portal do Cliente", icon: Smartphone },
];

const STAFF_LINKS: NavLink[] = [
  { href: "/tower", label: "Torre de Controle", icon: LayoutDashboard },
  { href: "/integrations", label: "Integrações", icon: Plug },
];

export default function NavBar({ isStaff }: { isStaff: boolean }) {
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const links = isStaff ? [...PUBLIC_LINKS, ...STAFF_LINKS] : PUBLIC_LINKS;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Gauge size={18} />
          </span>
          <span className="hidden sm:inline">Torre de Controle</span>
        </Link>
        <nav className="flex items-center gap-1">
          {links.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-3",
                  active
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon size={16} />
                <span className="hidden md:inline">{label}</span>
              </Link>
            );
          })}
          {isStaff && (
            <button
              onClick={() => startTransition(() => logoutAction())}
              disabled={isPending}
              className="ml-1 flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-60 sm:px-3"
            >
              <LogOut size={16} />
              <span className="hidden md:inline">Sair</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
