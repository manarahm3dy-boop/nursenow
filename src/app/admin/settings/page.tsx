import React from "react";
import { requirePagePermission } from "@/lib/auth";
import { SettingsManager } from "@/components/admin/SettingsManager";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requirePagePermission("settings.manage");
  const sp = await searchParams;
  return <SettingsManager initialTab={sp.tab} />;
}
