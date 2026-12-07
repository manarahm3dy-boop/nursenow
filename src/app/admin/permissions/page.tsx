import React from "react";
import { requirePagePermission } from "@/lib/auth";
import { PermissionsManager } from "@/components/admin/PermissionsManager";

export const dynamic = "force-dynamic";

export default async function AdminPermissionsPage() {
  await requirePagePermission("permissions.manage");
  return <PermissionsManager />;
}
