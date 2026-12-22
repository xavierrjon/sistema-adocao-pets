import Link from "next/link";
import type { ReactNode } from "react";

export type AdminStatTone = "brand" | "success" | "warning" | "danger" | "neutral";

const TONES: Record<AdminStatTone, string> = {
  brand: "bg-brand-50 text-brand-700",
  success: "bg-green-50 text-green-700",
  warning: "bg-amber-50 text-amber-700",
  danger: "bg-red-50 text-red-700",
  neutral: "bg-slate-100 text-slate-600",
};

type AdminStatCardProps = {
  label: string;
  value: number;
  hint?: string;
  tone?: AdminStatTone;
  icon?: ReactNode;
  href?: string;
};

export function AdminStatCard({ label, value, hint, tone = "brand", icon, href }: AdminStatCardProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
        {icon ? (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${TONES[tone]}`}>
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-3xl font-extrabold tracking-tight text-brand-950">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </>
  );

  const classes = "block rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100";

  if (href) {
    return (
      <Link
        href={href}
        className={`${classes} transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600`}
      >
        {content}
      </Link>
    );
  }

  return <div className={classes}>{content}</div>;
}
