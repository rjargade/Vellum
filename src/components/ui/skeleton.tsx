import * as React from "react";
import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-2xl bg-slate-200/60 dark:bg-card/60 dark:shadow-clay-input",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
