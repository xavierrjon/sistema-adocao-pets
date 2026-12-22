import { request } from "../api";
import { buildAdminQuery } from "./query";
import type { AdminReport, AdminReportsQuery, Paginated } from "@/types/admin";

export function listAdminReports(query: AdminReportsQuery = {}): Promise<Paginated<AdminReport>> {
  return request<Paginated<AdminReport>>(`/admin/reports${buildAdminQuery({ ...query })}`);
}

export function getAdminReport(id: string): Promise<AdminReport> {
  return request<AdminReport>(`/admin/reports/${encodeURIComponent(id)}`);
}

export function reviewAdminReport(id: string): Promise<AdminReport> {
  return request<AdminReport>(`/admin/reports/${encodeURIComponent(id)}/review`, {
    method: "PATCH",
  });
}

export function resolveAdminReport(id: string): Promise<AdminReport> {
  return request<AdminReport>(`/admin/reports/${encodeURIComponent(id)}/resolve`, {
    method: "PATCH",
  });
}

export function rejectAdminReport(id: string): Promise<AdminReport> {
  return request<AdminReport>(`/admin/reports/${encodeURIComponent(id)}/reject`, {
    method: "PATCH",
  });
}
