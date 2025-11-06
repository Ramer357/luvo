export let notifications = true;
export let likesNotifications = true;
export let commentsNotifications = true;
export let followsNotifications = true;

export const setNotificationSettings = (settings: {
  notifications?: boolean;
  likesNotifications?: boolean;
  commentsNotifications?: boolean;
  followsNotifications?: boolean;
}) => {
  if (settings.notifications !== undefined)
    notifications = settings.notifications;
  if (settings.likesNotifications !== undefined)
    likesNotifications = settings.likesNotifications;
  if (settings.commentsNotifications !== undefined)
    commentsNotifications = settings.commentsNotifications;
  if (settings.followsNotifications !== undefined)
    followsNotifications = settings.followsNotifications;
};