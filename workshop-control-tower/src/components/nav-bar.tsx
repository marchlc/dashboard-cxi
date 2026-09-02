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
  { href: "/", label: "Overview", icon: Gauge, exact: true },
  { href: "/portal", label: "Customer Portal", icon: Smartphone },
];

const STAFF_LINKS: NavLink[] = [
  { href: "/tower", label: "Control Tower", icon: LayoutDashboard },
  { href: "/integrations", label: "Integrations", icon: Plug },
];

export default function NavBar({ isStaff }: { isStaff: boolean }) {
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const isSetup = pathname.startsWith("/setup");
  const links = isStaff ? [...PUBLIC_LINKS, ...STAFF_LINKS] : PUBLIC_LINKS;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href={isSetup ? "/setup" : "/"}
          className="flex items-center gap-2.5 font-semibold text-ink"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Gauge size={18} />
          </span>
          <span className="hidden sm:inline">Service Control Tower</span>
        </Link>

        {!isSetup && (
          <nav className="flex items-center gap-1">
            {links.map(({ href, label, icon: Icon, exact }) => {
              const active = exact ? pathname === href : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={clsx(
                    "flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors sm:px-3",
                    active
                      ? "bg-brand-50 text-brand-700"
                      : "text-ink-soft hover:bg-canvas hover:text-ink"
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
                className="ml-1 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink disabled:opacity-60 sm:px-3"
              >
                <LogOut size={16} />
                <span className="hidden md:inline">Sign out</span>
              </button>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
