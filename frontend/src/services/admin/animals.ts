import { request } from "../api";
import { buildAdminQuery } from "./query";
import type {
  AdminAnimal,
  AdminAnimalDetails,
  AdminAnimalsQuery,
  AdminModerationQuery,
  Paginated,
} from "@/types/admin";

export function listAdminAnimals(query: AdminAnimalsQuery = {}): Promise<Paginated<AdminAnimal>> {
  return request<Paginated<AdminAnimal>>(`/admin/animals${buildAdminQuery({ ...query })}`);
}

export function getAdminAnimal(id: string): Promise<AdminAnimalDetails> {
  return request<AdminAnimalDetails>(`/admin/animals/${encodeURIComponent(id)}`);
}

export function removeAdminAnimal(id: string): Promise<void> {
  return request<void>(`/admin/animals/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function listPendingModeration(
  query: AdminModerationQuery = {},
): Promise<Paginated<AdminAnimal>> {
  return request<Paginated<AdminAnimal>>(`/admin/moderation${buildAdminQuery({ ...query })}`);
}

export function approveAdminAnimal(id: string): Promise<AdminAnimal> {
  return request<AdminAnimal>(`/admin/animals/${encodeURIComponent(id)}/approve`, {
    method: "PATCH",
  });
}

export function rejectAdminAnimal(id: string, reason: string): Promise<AdminAnimal> {
  return request<AdminAnimal>(`/admin/animals/${encodeURIComponent(id)}/reject`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });
}
