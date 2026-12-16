import React from "react";
import { requirePagePermission } from "@/lib/auth";
import { NotificationsManager } from "@/components/admin/NotificationsManager";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  await requirePagePermission(["notifications.view", "stats.view", "orders.view"]);
  return <NotificationsManager />;
}
