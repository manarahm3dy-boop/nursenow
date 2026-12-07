import React from "react";
import { requirePagePermission } from "@/lib/auth";
import { PatientsManager } from "@/components/admin/PatientsManager";

export const dynamic = "force-dynamic";

export default async function AdminPatientsPage() {
  const user = await requirePagePermission("patients.view");
  return (
    <PatientsManager
      permissions={user.permissions}
      isAdmin={user.roleName === "ADMIN"}
    />
  );
}
