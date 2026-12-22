type QueryValue = string | number | boolean | undefined | null;

/** Monta a query string ignorando valores vazios, sem codificar duas vezes. */
export function buildAdminQuery(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && value.trim() === "") continue;
    search.set(key, String(value));
  }

  const query = search.toString();
  return query ? `?${query}` : "";
}
