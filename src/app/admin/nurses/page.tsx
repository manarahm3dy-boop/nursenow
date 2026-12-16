import React from "react";
import { asc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { services } from "@/db/schema";
import { hasPermission, requirePagePermission } from "@/lib/auth";
import { NursesManager } from "@/components/admin/NursesManager";

export const dynamic = "force-dynamic";

export default async function AdminNursesPage() {
  const user = await requirePagePermission(["nurses.view", "nurses.manage"]);
  const allServices = await db
    .select({ id: services.id, name: services.name, nameEn: services.nameEn })
    .from(services)
    .where(isNull(services.deletedAt))
    .orderBy(asc(services.sortOrder));

  return (
    <NursesManager
      canManage={hasPermission(user, "nurses.manage")}
      services={allServices}
    />
  );
}
