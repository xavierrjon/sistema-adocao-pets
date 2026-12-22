import type { ReactNode } from "react";

export type AdminTableColumn<T> = {
  key: string;
  header: string;
  render: (item: T) => ReactNode;
  className?: string;
  mobileLabel?: string;
};

type AdminTableProps<T> = {
  items: T[];
  columns: AdminTableColumn<T>[];
  getRowKey: (item: T) => string;
  caption: string;
};

/**
 * Tabela administrativa com adaptação para cards em telas pequenas usando o
 * mesmo DOM (sem duplicar conteúdo ou gerar rolagem horizontal na página).
 */
export function AdminTable<T>({ items, columns, getRowKey, caption }: AdminTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-100">
      <table className="w-full border-collapse text-left max-md:block">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-slate-100 bg-slate-50/70 max-md:hidden">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500 ${column.className ?? ""}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 max-md:block max-md:space-y-3 max-md:divide-y-0 max-md:p-3">
          {items.map((item) => (
            <tr
              key={getRowKey(item)}
              className="align-middle transition hover:bg-slate-50/60 max-md:block max-md:rounded-2xl max-md:border max-md:border-slate-100 max-md:bg-white max-md:p-4"
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-4 py-3 align-middle text-sm text-slate-600 max-md:flex max-md:items-start max-md:justify-between max-md:gap-4 max-md:px-0 max-md:py-1.5 ${column.className ?? ""}`}
                >
                  <span className="hidden shrink-0 text-xs font-bold uppercase tracking-wide text-slate-400 max-md:block">
                    {column.mobileLabel ?? column.header}
                  </span>
                  <div className="min-w-0 max-md:flex-1 max-md:text-right">{column.render(item)}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
