"use client";

import type { ChangeEvent, ReactNode } from "react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { SearchIcon } from "@/components/ui/icons";

type AdminSearchFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function AdminSearchField({ id, label, value, onChange, placeholder }: AdminSearchFieldProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-slate-600">
        {label}
      </label>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          id={id}
          type="search"
          value={value}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
          placeholder={placeholder}
          className="pl-10"
        />
      </div>
    </div>
  );
}

type AdminSelectFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
};

export function AdminSelectField({ id, label, value, onChange, children }: AdminSelectFieldProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-slate-600">
        {label}
      </label>
      <Select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </Select>
    </div>
  );
}

type AdminDateFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export function AdminDateField({ id, label, value, onChange }: AdminDateFieldProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-slate-600">
        {label}
      </label>
      <Input
        id={id}
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

type AdminFilterBarProps = {
  children: ReactNode;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
};

export function AdminFilterBar({ children, hasActiveFilters, onClearFilters }: AdminFilterBarProps) {
  return (
    <section aria-label="Filtros" className="mb-5 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
      {hasActiveFilters ? (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-full px-3 py-1.5 text-xs font-bold text-brand-700 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            Limpar filtros
          </button>
        </div>
      ) : null}
    </section>
  );
}
