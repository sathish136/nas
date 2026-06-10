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
      {description ? <p className="ds-page-desc max-w-3xl">{description}</p> : <div />}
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
    <div className="ds-empty">
      {Icon ? <Icon className="h-10 w-10 text-muted-foreground/50 mx-auto mb-3" /> : null}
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
    <div className={cn("ds-info-banner", className)}>
      {Icon ? <Icon className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" /> : null}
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
        <span className="ds-icon-circle ds-icon-blue h-7 w-7 rounded-lg">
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
    <div className="ds-widget">
      <div className="ds-widget-header">
        <div className="ds-widget-title">
          {Icon ? (
            <span className="ds-icon-circle ds-icon-blue h-8 w-8 rounded-lg">
              <Icon className="h-4 w-4" />
            </span>
          ) : null}
          {title}
        </div>
        {actions}
      </div>
      <div className={cn(noPadding ? "p-0" : "ds-widget-body", contentClassName)}>{children}</div>
    </div>
  );
}

const iconColorMap = {
  blue: "ds-icon-blue",
  green: "ds-icon-green",
  orange: "ds-icon-orange",
  purple: "ds-icon-purple",
  red: "ds-icon-red",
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
    <div className="ds-stat-card">
      <div className="flex items-start justify-between gap-2">
        {Icon ? (
          <span className={cn("ds-icon-circle", iconColorMap[accent])}>
            <Icon className="h-5 w-5" />
          </span>
        ) : null}
        <span className="text-[12px] font-medium text-muted-foreground text-right leading-tight">{label}</span>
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
    success: "ds-kpi-success",
    danger: "ds-kpi-danger",
    info: "ds-kpi-info",
    neutral: "ds-kpi-neutral",
  }[variant];

  return (
    <div className={cn("ds-kpi", variantClass)}>
      <span className="text-[12px] text-muted-foreground font-medium">{label}</span>
      <span className="text-2xl font-bold tracking-tight">{value}</span>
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
    <div className="ds-activity-row">
      <span className={cn("ds-icon-circle h-8 w-8 rounded-lg", iconClassName ?? "ds-icon-blue")}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="flex-1 min-w-0 space-y-0.5">
        <p className="text-[13px] font-medium leading-snug">{title}</p>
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
    <div className="ds-detail-row">
      <span className="ds-detail-label">{label}</span>
      <span className="ds-detail-value">{value}</span>
    </div>
  );
}

export function HealthBadge({ status }: { status: "ok" | "warn" | "error" }) {
  const cls = status === "ok" ? "ds-health-ok" : status === "warn" ? "ds-health-warn" : "text-destructive text-[12px] font-medium inline-flex items-center gap-1.5";
  const label = status === "ok" ? "Healthy" : status === "warn" ? "Warning" : "Critical";
  return (
    <span className={cls}>
      <span className={cn("h-2 w-2 rounded-full", status === "ok" ? "bg-emerald-500" : status === "warn" ? "bg-amber-500" : "bg-destructive")} />
      {label}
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
    <div className="ds-setting-row">
      <div className="space-y-0.5">
        <div className="text-[13px] font-medium">{label}</div>
        {description ? <p className="text-[12px] text-muted-foreground">{description}</p> : null}
      </div>
      {control}
    </div>
  );
}
