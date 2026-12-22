import { request } from "../api";
import { buildAdminQuery } from "./query";
import type { AdminActivitiesQuery, AdminActivity, Paginated } from "@/types/admin";

export function listAdminActivities(
  query: AdminActivitiesQuery = {},
): Promise<Paginated<AdminActivity>> {
  return request<Paginated<AdminActivity>>(`/admin/activities${buildAdminQuery({ ...query })}`);
}
