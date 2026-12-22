import type { SelectHTMLAttributes } from "react";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export function Select({ className = "", children, ...props }: SelectProps) {
  return (
    <select
      className={`w-full appearance-none rounded-full border border-slate-200 bg-white px-5 py-3 text-sm text-slate-800 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}
