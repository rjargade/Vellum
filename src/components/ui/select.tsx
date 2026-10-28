import * as React from "react";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <select
          ref={ref}
          className={cn(
            "flex h-12 w-full appearance-none rounded-2xl px-4 py-2 pr-10 text-sm transition-all duration-150 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
            // Light glass
            "bg-white/70 border border-slate-200/80 shadow-[inset_1px_1px_3px_rgba(0,0,0,0.06)] focus-visible:ring-2 focus-visible:ring-primary text-slate-900",
            // Dark clay
            "dark:bg-[#151722] dark:border-black/30 dark:shadow-clay-input dark:text-foreground dark:focus-visible:ring-primary/80",
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
      </div>
    );
  }
);
Select.displayName = "Select";

export { Select };
