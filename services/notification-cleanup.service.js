import Notification from "@/models/Notification";

/**
 * Delete expired notifications
 */
export async function deleteExpiredNotifications() {
  const result = await Notification.deleteMany({
    expiresAt: { $lt: new Date() },
  });

  return result.deletedCount;
}

/**
 * Delete old notifications (e.g. older than X days)
 */
export async function deleteOldNotifications(days = 90) {
  const date = new Date();
  date.setDate(date.getDate() - days);

  const result = await Notification.deleteMany({
    createdAt: { $lt: date },
  });

  return result.deletedCount;
}
