"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AuthLoading } from "@/components/auth/AuthLoading";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { buttonClasses } from "@/components/ui/Button";
import { AlertTriangleIcon } from "@/components/ui/icons";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Proteção de experiência para as rotas administrativas. A autorização real
 * continua sendo feita pelo backend em todas as requisições.
 */
export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/admin")}`);
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <AuthLoading label="Verificando sua sessão administrativa..." />
      </div>
    );
  }

  if (user?.status === "BLOCKED") {
    return <AdminAccessDenied blocked />;
  }

  if (user?.role !== "ADMIN") {
    return <AdminAccessDenied />;
  }

  return <>{children}</>;
}

function AdminAccessDenied({ blocked = false }: { blocked?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-4 py-10 text-center">
      <Link href="/" aria-label="AdoteJá — página inicial">
        <BrandLogo className="h-16" />
      </Link>
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <AlertTriangleIcon className="h-7 w-7" />
      </span>
      <div className="max-w-md space-y-2">
        <h1 className="text-2xl font-extrabold text-brand-950">Acesso negado</h1>
        <p className="text-sm text-slate-600">
          {blocked
            ? "Sua conta está bloqueada e não pode acessar a área administrativa."
            : "Esta área é restrita a administradores do AdoteJá. Sua conta não possui permissão administrativa."}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonClasses({ variant: "outline", size: "sm" })}>
          Voltar ao site
        </Link>
        <Link href="/perfil" className={buttonClasses({ size: "sm" })}>
          Ver meu perfil
        </Link>
      </div>
    </div>
  );
}
