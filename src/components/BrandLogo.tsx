import React from "react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  dark = false,
  size = "md",
  className,
}: {
  dark?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const heightClass =
    size === "sm" ? "h-9" : size === "lg" ? "h-16" : "h-11";

  return (
    <div
      className={cn(
        "inline-flex items-center select-none",
        dark && "rounded-xl bg-white px-2.5 py-1 shadow-xs",
        className
      )}
    >
      <img
        src="/logo.jpg"
        alt="Nurse Now — Professional Nursing Care at Home"
        className={cn("w-auto object-contain", heightClass)}
      />
    </div>
  );
}
