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
  const iconDim = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-12 w-12" : "h-10 w-10";
  const textSize = size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)} dir="ltr">
      <div
        className={cn(
          "relative flex items-center justify-center rounded-xl bg-[#087FF5] text-white shadow-[0_0_16px_rgba(54,182,255,0.45)]",
          iconDim
        )}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path
            d="M16 27.5C16 27.5 4.5 20.2 4.5 11.8C4.5 7.9 7.6 4.8 11.4 4.8C13.6 4.8 15.5 5.9 16 7.4C16.5 5.9 18.4 4.8 20.6 4.8C24.4 4.8 27.5 7.9 27.5 11.8C27.5 20.2 16 27.5 16 27.5Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 14.5H11.5L13.5 10.5L16.2 18.5L18.5 13L20.5 14.5H24.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex items-baseline gap-1 font-extrabold tracking-tight">
        <span className={cn("text-[#087FF5]", textSize)}>Nurse</span>
        <span className={cn(dark ? "text-white" : "text-[#111827]", textSize)}>
          Now
        </span>
      </div>
    </div>
  );
}
