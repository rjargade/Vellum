import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-12 w-full rounded-2xl px-4 py-2 text-sm transition-all duration-150 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground/70 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          // Light: Clean glass / recessed feel
          "bg-white/70 border border-slate-200/80 shadow-[inset_1px_1px_3px_rgba(0,0,0,0.06)] focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary/50 text-slate-900",
          // Dark: Claymorphism pressed in
          "dark:bg-[#151722] dark:border-black/30 dark:shadow-clay-input dark:text-foreground dark:focus-visible:ring-primary/80 dark:focus-visible:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.8)]",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
