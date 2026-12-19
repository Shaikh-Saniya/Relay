import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead
} from "./service.js";

const handleError = (error, res) => {
  console.error(error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : "Internal server error"
  });
};

export const getNotificationsController = async (req, res) => {
  try {
    const notifications = await getNotifications(
      req.user.id,
      req.query.page
    );

    res.json({ success: true, notifications });
  } catch (error) {
    handleError(error, res);
  }
};

export const getUnreadCountController = async (req, res) => {
  try {
    const unreadCount = await getUnreadCount(req.user.id);

    res.json({ success: true, unreadCount });
  } catch (error) {
    handleError(error, res);
  }
};

export const markNotificationReadController = async (req, res) => {
  try {
    const notification = await markNotificationRead(
      req.user.id,
      req.params.notificationId
    );

    res.json({ success: true, notification });
  } catch (error) {
    handleError(error, res);
  }
};

export const markAllNotificationsReadController = async (req, res) => {
  try {
    const result = await markAllNotificationsRead(req.user.id);

    res.json({ success: true, ...result });
  } catch (error) {
    handleError(error, res);
  }
};
