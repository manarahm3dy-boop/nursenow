import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();
  if (user.roleName === "CUSTOMER") {
    redirect("/profile");
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#EEF9F0]/40" />}>
      <AdminShell user={user}>{children}</AdminShell>
    </Suspense>
  );
}
