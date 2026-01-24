export let notifications = true;
export let likesNotifications = true;
export let commentsNotifications = true;
export let followsNotifications = true;
export let ootdNotifications = true;
export let milestoneNotifications = true;
export let friendActivityNotifications = true;
export let trendingNotifications = true;

export const setNotificationSettings = (settings: {
  notifications?: boolean;
  likesNotifications?: boolean;
  commentsNotifications?: boolean;
  followsNotifications?: boolean;
  ootdNotifications?: boolean;
  milestoneNotifications?: boolean;
  friendActivityNotifications?: boolean;
  trendingNotifications?: boolean;
}) => {
  if (settings.notifications !== undefined)
    notifications = settings.notifications;
  if (settings.likesNotifications !== undefined)
    likesNotifications = settings.likesNotifications;
  if (settings.commentsNotifications !== undefined)
    commentsNotifications = settings.commentsNotifications;
  if (settings.followsNotifications !== undefined)
    followsNotifications = settings.followsNotifications;
  if (settings.ootdNotifications !== undefined)
    ootdNotifications = settings.ootdNotifications;
  if (settings.milestoneNotifications !== undefined)
    milestoneNotifications = settings.milestoneNotifications;
  if (settings.friendActivityNotifications !== undefined)
    friendActivityNotifications = settings.friendActivityNotifications;
  if (settings.trendingNotifications !== undefined)
    trendingNotifications = settings.trendingNotifications;
};