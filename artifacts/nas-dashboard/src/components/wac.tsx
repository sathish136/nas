import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

export function PageToolbar({
  description,
  children,
  className,
}: {
  description?: string;
  children?: ReactNode;
  className?: string;
}) {
  if (!description && !children) return null;
  return (
    <div className={cn("flex flex-col sm:flex-row sm:items-center justify-between gap-3", className)}>
      {description ? (
        <p className="text-[13px] text-muted-foreground leading-relaxed max-w-3xl">{description}</p>
      ) : (
        <div />
      )}
      {children ? <div className="flex items-center gap-2 flex-shrink-0">{children}</div> : null}
    </div>
  );
}

export function PageLoading({ message = "Loading…" }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      <p className="text-[13px] text-muted-foreground">{message}</p>
    </div>
  );
}

export function PageEmpty({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-16 px-6 rounded-xl border border-dashed border-border bg-muted/20">
      {Icon ? <Icon className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" /> : null}
      <p className="text-[14px] font-semibold text-foreground">{title}</p>
      {description ? <p className="text-[13px] text-muted-foreground mt-1.5">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function InfoBanner({
  icon: Icon,
  children,
  className,
}: {
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start gap-3 rounded-xl border border-primary/15 bg-accent/60 px-4 py-3.5", className)}>
      {Icon ? <Icon className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" /> : null}
      <div className="text-[13px] text-muted-foreground leading-relaxed">{children}</div>
    </div>
  );
}

export function SectionLabel({
  icon: Icon,
  children,
  className,
}: {
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2 text-[13px] font-semibold text-foreground", className)}>
      {Icon ? (
        <span className="nas-icon nas-icon-blue h-7 w-7 rounded-lg">
          <Icon className="h-3.5 w-3.5" />
        </span>
      ) : null}
      {children}
    </div>
  );
}

export function DataPanel({
  title,
  icon: Icon,
  children,
  actions,
  contentClassName,
  noPadding,
}: {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  actions?: ReactNode;
  contentClassName?: string;
  noPadding?: boolean;
}) {
  return (
    <div className="nas-card">
      <div className="nas-card-header">
        <div className="nas-card-title">
          {Icon ? (
            <span className="nas-icon nas-icon-blue h-7 w-7 rounded-lg">
              <Icon className="h-3.5 w-3.5" />
            </span>
          ) : null}
          {title}
        </div>
        {actions}
      </div>
      <div className={cn(noPadding ? "p-0" : "nas-card-body", contentClassName)}>{children}</div>
    </div>
  );
}

const iconColorMap = {
  blue: "nas-icon-blue",
  green: "nas-icon-green",
  orange: "nas-icon-orange",
  purple: "nas-icon-purple",
  red: "nas-icon-red",
  slate: "nas-icon-slate",
} as const;

export function StatTile({
  label,
  value,
  subtext,
  icon: Icon,
  footer,
  accent = "blue",
}: {
  label: string;
  value: ReactNode;
  subtext?: ReactNode;
  icon?: LucideIcon;
  footer?: ReactNode;
  accent?: keyof typeof iconColorMap;
}) {
  return (
    <div className="nas-stat">
      <div className="flex items-start justify-between gap-2">
        {Icon ? (
          <span className={cn("nas-icon", iconColorMap[accent])}>
            <Icon className="h-[18px] w-[18px]" />
          </span>
        ) : null}
        <span className="text-[11px] font-medium text-muted-foreground text-right leading-tight">{label}</span>
      </div>
      <div className="text-2xl font-bold text-foreground tracking-tight leading-none">{value}</div>
      {subtext ? <p className="text-[12px] text-muted-foreground">{subtext}</p> : null}
      {footer}
    </div>
  );
}

export function KpiBox({
  label,
  value,
  variant = "neutral",
}: {
  label: string;
  value: ReactNode;
  variant?: "success" | "danger" | "info" | "neutral";
}) {
  const variantClass = {
    success: "border-emerald-200 bg-emerald-50/80 dark:border-emerald-800/50 dark:bg-emerald-900/20",
    danger: "border-red-200 bg-red-50/80 dark:border-red-800/50 dark:bg-red-900/20",
    info: "border-sky-200 bg-sky-50/80 dark:border-sky-800/50 dark:bg-sky-900/20",
    neutral: "border-border bg-muted/40",
  }[variant];

  const textClass = {
    success: "text-emerald-700 dark:text-emerald-400",
    danger: "text-red-700 dark:text-red-400",
    info: "text-sky-700 dark:text-sky-400",
    neutral: "text-foreground",
  }[variant];

  return (
    <div className={cn("flex flex-col gap-1.5 p-4 rounded-xl border", variantClass)}>
      <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">{label}</span>
      <span className={cn("text-2xl font-bold tracking-tight", textClass)}>{value}</span>
    </div>
  );
}

export function ActivityRow({
  icon: Icon,
  iconClassName,
  title,
  meta,
}: {
  icon: LucideIcon;
  iconClassName?: string;
  title: string;
  meta: ReactNode;
}) {
  return (
    <div className="nas-activity-row">
      <span className={cn("nas-icon h-8 w-8 rounded-lg", iconClassName ?? "nas-icon-blue")}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="flex-1 min-w-0 space-y-0.5">
        <p className="text-[13px] font-medium leading-snug text-foreground">{title}</p>
        <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-2">{meta}</div>
      </div>
    </div>
  );
}

export function FormField({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-[13px] font-medium">{label}</Label>
      {children}
      {hint ? <p className="text-[11px] text-muted-foreground leading-snug">{hint}</p> : null}
    </div>
  );
}

export function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 border-b border-border/40 last:border-0">
      <span className="nas-detail-label">{label}</span>
      <span className="nas-detail-value">{value}</span>
    </div>
  );
}

export function HealthBadge({ status }: { status: "ok" | "warn" | "error" }) {
  const cfg = {
    ok: {
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50",
      dot: "bg-emerald-500",
      label: "Healthy",
    },
    warn: {
      cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50",
      dot: "bg-amber-500",
      label: "Warning",
    },
    error: {
      cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800/50",
      dot: "bg-red-500",
      label: "Critical",
    },
  }[status];

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[12px] font-semibold border px-2.5 py-1 rounded-full", cfg.cls)}>
      <span className={cn("h-1.5 w-1.5 rounded-full animate-pulse", cfg.dot)} />
      {cfg.label}
    </span>
  );
}

export function SettingRow({
  label,
  description,
  control,
}: {
  label: string;
  description?: string;
  control: ReactNode;
}) {
  return (
    <div className="nas-setting-row">
      <div className="space-y-0.5">
        <div className="text-[13px] font-medium text-foreground">{label}</div>
        {description ? <p className="text-[12px] text-muted-foreground">{description}</p> : null}
      </div>
      {control}
    </div>
  );
}
