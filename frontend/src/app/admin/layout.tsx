import type { Metadata } from "next";
import { AdminRoute } from "@/components/admin/AdminRoute";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "Área administrativa | AdoteJá",
  description: "Painel administrativo do AdoteJá para gestão de usuários, anúncios e denúncias.",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminRoute>
      <AdminShell>{children}</AdminShell>
    </AdminRoute>
  );
}
