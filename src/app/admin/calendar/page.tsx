import React from "react";
import { requirePagePermission } from "@/lib/auth";
import { CalendarManager } from "@/components/admin/CalendarManager";

export const dynamic = "force-dynamic";

export default async function AdminCalendarPage() {
  await requirePagePermission("orders.view");
  return <CalendarManager />;
}
