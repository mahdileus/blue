import Notification from "@/models/Notification";
import { NOTIFICATION_TYPES } from "../constants/notification-types";

export async function createNotification({
  recipient,
  type = NOTIFICATION_TYPES.SYSTEM,
  title,
  message,
  link = null,
  metadata = {},
  priority = "MEDIUM",
  expiresAt = null,
}) {
  if (!recipient) {
    throw new Error("Notification recipient is required");
  }

  if (!title || !message) {
    throw new Error("Notification title and message are required");
  }

  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    link,
    metadata,
    priority,
    expiresAt,
  });

  return notification;
}

export async function createBulkNotifications(notifications = []) {
  if (!Array.isArray(notifications) || !notifications.length) return [];

  const docs = notifications
    .filter((item) => item?.recipient && item?.title && item?.message)
    .map((item) => ({
      recipient: item.recipient,
      type: item.type || NOTIFICATION_TYPES.SYSTEM,
      title: item.title,
      message: item.message,
      link: item.link || null,
      metadata: item.metadata || {},
      priority: item.priority || "MEDIUM",
      expiresAt: item.expiresAt || null,
    }));

  if (!docs.length) return [];

  return Notification.insertMany(docs);
}

export async function deleteExpiredNotifications() {
  return Notification.deleteMany({
    expiresAt: { $lt: new Date() },
  });
}
