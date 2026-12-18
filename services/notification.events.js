import {
  createNotification,
  createBulkNotifications,
} from "./notification.service";

import {
  createOrderStatusNotification,
  createTicketReplyNotification,
  createPartnerStatusNotification,
  createSystemNotification,
} from "../factories/notification.factory";

import User from "@/models/User";

/**
 * این wrapper باعث می‌شود اگر ساخت نوتیفیکیشن خطا داشت،
 * عملیات اصلی پروژه مثل ثبت سفارش، تغییر وضعیت سفارش یا همکاری خراب نشود.
 */
async function safelyCreateNotification(callback) {
  try {
    return await callback();
  } catch (error) {
    console.error("Notification creation failed:", error);
    return null;
  }
}

/**
 * نوتیف تغییر وضعیت سفارش برای کاربر
 */
export async function notifyOrderStatusChanged({ userId, orderId, status }) {
  if (!userId || !orderId || !status) return null;

  return safelyCreateNotification(async () => {
    const payload = createOrderStatusNotification({
      userId,
      orderId,
      status,
    });

    return createNotification(payload);
  });
}

/**
 * نوتیف پاسخ تیکت برای کاربر
 */
export async function notifyTicketReplied({ userId, ticketId }) {
  if (!userId || !ticketId) return null;

  return safelyCreateNotification(async () => {
    const payload = createTicketReplyNotification({
      userId,
      ticketId,
    });

    return createNotification(payload);
  });
}

/**
 * نوتیف برای ادمین‌ها بعد از ثبت درخواست همکاری توسط کاربر
 *
 * وقتی کاربر درخواست همکاری ثبت می‌کند،
 * تمام کاربران ADMIN یک notification دریافت می‌کنند.
 */
export async function notifyPartnerRequestSubmitted({
  userId,
  userName,
  companyName,
}) {
  if (!userId) return null;

  return safelyCreateNotification(async () => {
    const admins = await User.find({ role: "ADMIN" }).select("_id").lean();

    if (!admins.length) return [];

    const title = "درخواست همکاری جدید";

    const message = `${userName || "یک کاربر"} درخواست همکاری ثبت کرده${
      companyName ? ` (${companyName})` : ""
    }.`;

    const payloads = admins.map((admin) =>
      createSystemNotification({
        userId: admin._id,
        title,
        message,
        link: "/admin/partner-requests",
      })
    );

    return createBulkNotifications(payloads);
  });
}

/**
 * نوتیف تغییر وضعیت همکاری برای کاربر
 *
 * status می‌تواند:
 * APPROVED
 * REJECTED
 * PENDING
 * NONE
 */
export async function notifyPartnerStatusChanged({ userId, status }) {
  if (!userId || !status) return null;

  return safelyCreateNotification(async () => {
    const payload = createPartnerStatusNotification({
      userId,
      status,
    });

    return createNotification(payload);
  });
}

/**
 * نوتیف تایید درخواست همکاری برای کاربر
 */
export async function notifyPartnerApproved({ userId }) {
  if (!userId) return null;

  return notifyPartnerStatusChanged({
    userId,
    status: "APPROVED",
  });
}

/**
 * نوتیف رد درخواست همکاری برای کاربر
 *
 * اگر factory فعلی تو reason را پشتیبانی نکند،
 * از createSystemNotification استفاده می‌کنیم تا دلیل رد هم داخل پیام بیاید.
 */
export async function notifyPartnerRejected({ userId, reason = "" }) {
  if (!userId) return null;

  return safelyCreateNotification(async () => {
    const payload = createSystemNotification({
      userId,
      title: "درخواست همکاری شما رد شد",
      message: reason
        ? `درخواست همکاری شما رد شد. دلیل: ${reason}`
        : "درخواست همکاری شما توسط مدیر رد شد.",
      link: "/profile",
    });

    return createNotification(payload);
  });
}

/**
 * نوتیف سیستمی برای یک کاربر
 */
export async function notifySystemMessage({ userId, title, message, link = "" }) {
  if (!userId || !title || !message) return null;

  return safelyCreateNotification(async () => {
    const payload = createSystemNotification({
      userId,
      title,
      message,
      link,
    });

    return createNotification(payload);
  });
}

/**
 * نوتیف دلخواه ادمین برای یک کاربر
 *
 * این همان قابلیتی است که گفتی:
 * مدیر بتواند نوتیف دلخواه برای کاربر بفرستد.
 */
export async function notifyCustomToUser({
  userId,
  title,
  message,
  link = "",
}) {
  if (!userId || !title || !message) return null;

  return notifySystemMessage({
    userId,
    title,
    message,
    link,
  });
}

/**
 * نوتیف سیستمی برای چند کاربر
 */
export async function notifyUsersSystemMessage({
  userIds,
  title,
  message,
  link = "",
}) {
  if (!Array.isArray(userIds) || !userIds.length || !title || !message) {
    return null;
  }

  return safelyCreateNotification(async () => {
    const payloads = userIds.map((userId) =>
      createSystemNotification({
        userId,
        title,
        message,
        link,
      })
    );

    return createBulkNotifications(payloads);
  });
}
/**
 * نوتیف پرداخت موفق برای کاربر
 */
export async function notifyUserPaymentSucceeded(order) {
  const userId = order?.user?._id || order?.user;
  const orderId = order?._id;

  if (!userId || !orderId) return null;

  return safelyCreateNotification(async () => {
    const payload = createSystemNotification({
      userId,
      title: "پرداخت سفارش موفق بود",
      message: "سفارش شما با موفقیت پرداخت شد و در حال پردازش است.",
      link: `/profile/orders/${orderId}`,
    });

    return createNotification({
      ...payload,
      type: "success",
      metadata: {
        ...(payload.metadata || {}),
        orderId,
      },
    });
  });
}
/**
 * نوتیف برای ادمین‌ها بعد از پرداخت موفق سفارش
 */
export async function notifyAdminsNewPaidOrder(order) {
  const orderId = order?._id;
  if (!orderId) return null;

  return safelyCreateNotification(async () => {
    const admins = await User.find({ role: "ADMIN" }).select("_id").lean();

    if (!admins.length) return [];

    const customerName =
      order?.user?.name ||
      [order?.user?.firstName, order?.user?.lastName]
        .filter(Boolean)
        .join(" ") ||
      "کاربر";

    const customerPhone = order?.user?.phone || "";

    const payloads = admins.map((admin) => ({
      ...createSystemNotification({
        userId: admin._id,
        title: "سفارش پرداخت‌شده جدید",
        message: `یک سفارش جدید توسط ${customerName}${
          customerPhone ? ` (${customerPhone})` : ""
        } پرداخت شد.`,
        link: `/p-admin/orders/${orderId}`,
      }),
      type: NOTIFICATION_TYPES.ORDER,
      metadata: {
        orderId,
      },
    }));

    return createBulkNotifications(payloads);
  });
}


