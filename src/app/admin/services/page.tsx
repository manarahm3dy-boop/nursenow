import React from "react";
import { requirePagePermission } from "@/lib/auth";
import { ServicesManager } from "@/components/admin/ServicesManager";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const user = await requirePagePermission([
    "services.manage",
    "services.create",
    "services.edit",
    "services.delete",
    "services.edit_price",
  ]);
  return (
    <ServicesManager
      permissions={user.permissions}
      isAdmin={user.roleName === "ADMIN"}
    />
  );
}
