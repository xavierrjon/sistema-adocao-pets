import { request } from "../api";
import type { AdminDashboard } from "@/types/admin";

export function getAdminDashboard(): Promise<AdminDashboard> {
  return request<AdminDashboard>("/admin/dashboard");
}
