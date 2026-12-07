import { headers } from "next/headers";
import { db } from "@/db";
import { activityLogs } from "@/db/schema";

interface LogActivityInput {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}

export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    const hdrs = await headers();
    const ipAddress =
      hdrs.get("x-forwarded-for")?.split(",")[0].trim() ||
      hdrs.get("x-real-ip") ||
      null;

    await db.insert(activityLogs).values({
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      details: input.details ?? {},
      ipAddress,
    });
  } catch (err) {
    console.error("Failed to record activity log:", err);
  }
}
