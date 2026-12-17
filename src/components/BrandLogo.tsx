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
    size === "sm" ? "h-8" : size === "lg" ? "h-14" : "h-10";

  return (
    <div
      className={cn(
        "inline-flex items-center select-none",
        dark && "rounded-xl bg-white px-2.5 py-1 shadow-xs",
        className
      )}
    >
      <img
        src="/logo.png"
        alt="Nurse Now"
        className={cn("w-auto object-contain", heightClass)}
      />
    </div>
  );
}
