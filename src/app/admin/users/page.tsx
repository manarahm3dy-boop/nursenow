import React from "react";
import { requirePagePermission } from "@/lib/auth";
import { UsersManager } from "@/components/admin/UsersManager";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const user = await requirePagePermission(["users.view", "users.manage"]);
  return (
    <UsersManager
      permissions={user.permissions}
      isAdmin={user.roleName === "ADMIN"}
    />
  );
}
