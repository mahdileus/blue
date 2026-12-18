import { NOTIFICATION_TYPES } from "../constants/notification-types";

const ORDER_STATUS_MESSAGES = {
  pending: {
    title: "سفارش شما ثبت شد",
    message: "سفارش شما با موفقیت ثبت شده و در انتظار بررسی است.",
  },
  processing: {
    title: "سفارش شما در حال پردازش است",
    message: "سفارش شما توسط تیم ما در حال آماده‌سازی است.",
  },
  shipped: {
    title: "سفارش شما ارسال شد",
    message: "سفارش شما ارسال شده و به‌زودی به دستتان می‌رسد.",
  },
  delivered: {
    title: "سفارش شما تحویل داده شد",
    message: "سفارش شما با موفقیت تحویل داده شد.",
  },
  cancelled: {
    title: "سفارش شما لغو شد",
    message: "سفارش شما لغو شده است.",
  },
};

const PARTNER_STATUS_MESSAGES = {
  approved: {
    title: "درخواست همکاری شما تایید شد",
    message: "درخواست همکاری شما با موفقیت تایید شده است.",
  },
  rejected: {
    title: "درخواست همکاری شما رد شد",
    message: "متأسفانه درخواست همکاری شما رد شده است.",
  },
  pending: {
    title: "درخواست همکاری شما ثبت شد",
    message: "درخواست همکاری شما ثبت شده و در انتظار بررسی است.",
  },
};

export function createOrderStatusNotification({ userId, orderId, status }) {
  const content = ORDER_STATUS_MESSAGES[status] || {
    title: "وضعیت سفارش شما تغییر کرد",
    message: "وضعیت سفارش شما به‌روزرسانی شده است.",
  };

  return {
    recipient: userId,
    type: NOTIFICATION_TYPES.ORDER,
    title: content.title,
    message: content.message,
    link: `/p-user/orders/${orderId}`,
    metadata: {
      orderId,
      status,
    },
  };
}

export function createTicketReplyNotification({ userId, ticketId }) {
  return {
    recipient: userId,
    type: NOTIFICATION_TYPES.TICKET,
    title: "پاسخ جدید برای تیکت شما",
    message: "تیکت شما توسط پشتیبانی پاسخ داده شده است.",
    link: `/p-user/tickets/${ticketId}`,
    metadata: {
      ticketId,
    },
  };
}

export function createPartnerStatusNotification({ userId, status }) {
  const content = PARTNER_STATUS_MESSAGES[status] || {
    title: "وضعیت درخواست همکاری تغییر کرد",
    message: "وضعیت درخواست همکاری شما به‌روزرسانی شده است.",
  };

  return {
    recipient: userId,
    type: NOTIFICATION_TYPES.PARTNER,
    title: content.title,
    message: content.message,
    link: `/p-user/partner`,
    metadata: {
      status,
    },
  };
}

export function createSystemNotification({ userId, title, message, link }) {
  return {
    recipient: userId,
    type: NOTIFICATION_TYPES.SYSTEM,
    title,
    message,
    link: link || "/p-user/notifications",
    metadata: {},
  };
}
