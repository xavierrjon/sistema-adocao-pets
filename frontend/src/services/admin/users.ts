import { request } from "../api";
import { buildAdminQuery } from "./query";
import type {
  AdminUser,
  AdminUserDetails,
  AdminUsersQuery,
  Paginated,
} from "@/types/admin";

export function listAdminUsers(query: AdminUsersQuery = {}): Promise<Paginated<AdminUser>> {
  return request<Paginated<AdminUser>>(`/admin/users${buildAdminQuery({ ...query })}`);
}

export function getAdminUser(id: string): Promise<AdminUserDetails> {
  return request<AdminUserDetails>(`/admin/users/${encodeURIComponent(id)}`);
}

export function blockAdminUser(id: string): Promise<AdminUser> {
  return request<AdminUser>(`/admin/users/${encodeURIComponent(id)}/block`, {
    method: "PATCH",
  });
}

export function unblockAdminUser(id: string): Promise<AdminUser> {
  return request<AdminUser>(`/admin/users/${encodeURIComponent(id)}/unblock`, {
    method: "PATCH",
  });
}
