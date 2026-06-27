import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function SectionCard({
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <Card className={cn("flex flex-col gap-0 p-4", className)}>
      <div className="mb-3 flex min-h-7 items-center justify-between gap-2">
        <h3 className="text-[11px] font-extrabold uppercase tracking-wide text-primary">
          {title}
        </h3>
        {action}
      </div>
      <div className={cn("flex-1", bodyClassName)}>{children}</div>
    </Card>
  );
}

/** Barra de progreso simple y coloreable. */
export function Meter({
  value,
  color,
  className,
}: {
  /** 0..1 */
  value: number;
  color: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "h-2.5 w-full overflow-hidden rounded-full bg-muted",
        className,
      )}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{
          width: `${Math.min(100, Math.max(0, value * 100)).toFixed(0)}%`,
          background: color,
        }}
      />
    </div>
  );
}
