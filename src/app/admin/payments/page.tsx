import React from "react";
import { hasPermission, requirePagePermission } from "@/lib/auth";
import { PaymentsManager } from "@/components/admin/PaymentsManager";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const user = await requirePagePermission(["payments.view", "payments.verify"]);
  return <PaymentsManager canVerify={hasPermission(user, "payments.verify")} />;
}
