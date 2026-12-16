import { db } from "@/db";
import { notifications } from "@/db/schema";

interface CreateNotificationInput {
  userId?: string | null;
  type: string;
  titleAr: string;
  titleEn: string;
  messageAr: string;
  messageEn: string;
  link?: string | null;
}

export async function createNotification(input: CreateNotificationInput): Promise<void> {
  try {
    await db.insert(notifications).values({
      userId: input.userId ?? null,
      type: input.type,
      titleAr: input.titleAr,
      titleEn: input.titleEn,
      messageAr: input.messageAr,
      messageEn: input.messageEn,
      link: input.link ?? null,
      isRead: false,
    });
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}
