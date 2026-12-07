import React from "react";
import { asc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { services } from "@/db/schema";
import { requirePagePermission } from "@/lib/auth";
import { OrdersManager } from "@/components/admin/OrdersManager";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const user = await requirePagePermission("orders.view");
  const allServices = await db
    .select({ id: services.id, name: services.name, price: services.price })
    .from(services)
    .where(isNull(services.deletedAt))
    .orderBy(asc(services.sortOrder));

  return (
    <OrdersManager
      permissions={user.permissions}
      isAdmin={user.roleName === "ADMIN"}
      services={allServices}
    />
  );
}
