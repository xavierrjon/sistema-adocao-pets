"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "@/components/ui/BrandLogo";
import {
  CloseIcon,
  DashboardIcon,
  ExternalLinkIcon,
  FlagIcon,
  HistoryIcon,
  LogOutIcon,
  MenuIcon,
  PawIcon,
  ShieldIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { useAuth } from "@/contexts/AuthContext";
import { getUserInitials } from "@/lib/admin-labels";

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
};

const PRIMARY_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: <DashboardIcon className="h-5 w-5" /> },
  { href: "/admin/users", label: "Usuários", icon: <UsersIcon className="h-5 w-5" /> },
  { href: "/admin/animals", label: "Anúncios", icon: <PawIcon className="h-5 w-5" /> },
  { href: "/admin/moderation", label: "Moderação", icon: <ShieldIcon className="h-5 w-5" /> },
  { href: "/admin/reports", label: "Denúncias", icon: <FlagIcon className="h-5 w-5" /> },
];

const SECONDARY_NAV: NavItem[] = [
  { href: "/admin/activity", label: "Histórico de atividades", icon: <HistoryIcon className="h-5 w-5" /> },
];

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children }: { children: ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsMobileMenuOpen(false);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  async function handleLogout() {
    if (isLoggingOut) return;

    setLogoutError(null);
    setIsLoggingOut(true);

    try {
      await logout();
      setIsMobileMenuOpen(false);
      router.push("/");
    } catch {
      setLogoutError("Não foi possível encerrar a sessão. Tente novamente.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  function renderSidebar(mobile: boolean) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="border-b border-slate-100 px-5 pb-4 pt-5">
          <Link
            href="/admin"
            onClick={() => setIsMobileMenuOpen(false)}
            className="inline-flex flex-col gap-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            aria-label="AdoteJá — dashboard administrativo"
          >
            <BrandLogo className="h-21" />
            <span className="text-[11px] font-bold uppercase tracking-widest text-brand-600">
              Painel administrativo
            </span>
          </Link>
        </div>

        <nav
          aria-label={mobile ? "Navegação administrativa (mobile)" : "Navegação administrativa"}
          className="min-h-0 flex-1 overflow-y-auto px-3 py-4"
        >
          <ul className="space-y-1">
            {PRIMARY_NAV.map((item) => (
              <li key={item.href}>
                <SidebarLink item={item} pathname={pathname} onNavigate={() => setIsMobileMenuOpen(false)} />
              </li>
            ))}
          </ul>

          <p className="mb-2 mt-6 px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">
            Auditoria
          </p>
          <ul className="space-y-1">
            {SECONDARY_NAV.map((item) => (
              <li key={item.href}>
                <SidebarLink item={item} pathname={pathname} onNavigate={() => setIsMobileMenuOpen(false)} />
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-slate-100 px-4 py-4">
          <Link
            href="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-slate-600 transition hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            <ExternalLinkIcon className="h-4 w-4" />
            Ver site público
          </Link>

          <div className="rounded-2xl bg-slate-50 p-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-extrabold text-brand-700"
              >
                {getUserInitials(user?.name ?? "Administrador")}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-brand-950">{user?.name ?? "Administrador"}</p>
                <p className="truncate text-xs text-slate-500">{user?.email ?? ""}</p>
                <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-600">
                  Administrador
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOutIcon className="h-4 w-4" />
              {isLoggingOut ? "Saindo..." : "Sair"}
            </button>

            {logoutError ? (
              <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
                {logoutError}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-100 bg-white lg:block">
        {renderSidebar(false)}
      </aside>

      {isMobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu administrativo"
            className="absolute inset-0 h-full w-full bg-slate-900/50"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div
            id="admin-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu administrativo"
            className="absolute inset-y-0 left-0 w-[min(18rem,85vw)] bg-white shadow-xl"
          >
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Fechar menu"
              className="absolute right-3 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
            {renderSidebar(true)}
          </div>
        </div>
      ) : null}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-100 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="admin-mobile-menu"
            aria-label="Abrir menu administrativo"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            <MenuIcon className="h-6 w-6" />
          </button>
          <Link
            href="/admin"
            className="flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            aria-label="AdoteJá — dashboard administrativo"
          >
            <BrandLogo className="h-12" />
          </Link>
          <span className="ml-auto rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
            Admin
          </span>
        </header>

        <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarLink({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  onNavigate: () => void;
}) {
  const active = isActivePath(pathname, item.href);

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${
        active
          ? "bg-brand-50 text-brand-700"
          : "text-slate-600 hover:bg-slate-50 hover:text-brand-800"
      }`}
    >
      <span className={active ? "text-brand-600" : "text-slate-400"}>{item.icon}</span>
      {item.label}
    </Link>
  );
}
