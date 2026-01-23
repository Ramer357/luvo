import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";

/* ======================================
   🔔 Notification Preference Store
   ====================================== */

export let notifications = true;
export let likesNotifications = true;
export let commentsNotifications = true;
export let followsNotifications = true;
export let ootdNotifications = true;
export let milestoneNotifications = true;
export let friendActivityNotifications = true;
export let trendingNotifications = true;

/**
 * Updates in-memory preferences
 */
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

/**
 * Persists notification settings and updates memory
 */
export async function saveNotificationSettings(settings: {
  notifications: boolean;
  likesNotifications: boolean;
  commentsNotifications: boolean;
  followsNotifications: boolean;
  ootdNotifications?: boolean;
  milestoneNotifications?: boolean;
  friendActivityNotifications?: boolean;
  trendingNotifications?: boolean;
}) {
  try {
    // ✅ Save locally so they persist between sessions
    await AsyncStorage.setItem(
      "notificationSettings",
      JSON.stringify(settings)
    );

    // ✅ Update exported state
    setNotificationSettings(settings);
  } catch (error) {
    console.error("Failed to save notification settings:", error);
  }
}

/**
 * Loads settings on app startup (optional, call once in App.tsx)
 */
export async function loadNotificationSettings() {
  try {
    const saved = await AsyncStorage.getItem("notificationSettings");
    if (saved) setNotificationSettings(JSON.parse(saved));
  } catch (error) {
    console.error("Failed to load notification settings:", error);
  }
}

/* ======================================
   📱 Push Notification Registration
   ====================================== */

function handleRegistrationError(errorMessage: string) {
  alert(errorMessage);
  throw new Error(errorMessage);
}

export async function registerForPushNotificationsAsync() {
  if (Platform.OS === "android") {
    Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") {
      handleRegistrationError("Permission not granted to get push token!");
      return;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;
    if (!projectId) {
      handleRegistrationError("Project ID not found");
    }

    try {
      const pushTokenString = (
        await Notifications.getExpoPushTokenAsync({ projectId })
      ).data;
      console.log(pushTokenString);
      return pushTokenString;
    } catch (e: unknown) {
      handleRegistrationError(`${e}`);
    }
  } else {
    handleRegistrationError("Must use physical device for push notifications");
  }
}

/* ======================================
   🚀 Send Notification (respects prefs)
   ====================================== */

export async function sendPushNotification(
  expoPushToken: string,
  type: "like" | "comment" | "follow" | "general",
  title: string,
  body: string,
  data?: Record<string, any>
) {
  // check user preferences
  if (!notifications) return;
  if (type === "like" && !likesNotifications) return;
  if (type === "comment" && !commentsNotifications) return;
  if (type === "follow" && !followsNotifications) return;

  const message = {
    to: expoPushToken,
    sound: "default",
    title,
    body,
    data,
  };

  await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(message),
  });
}

// ======================================
// OOTD local reminder helpers (client-only)
// ======================================

/**
 * Schedule OOTD reminders twice daily (morning and evening).
 * Stores scheduled IDs and date in AsyncStorage under 'ootdReminders'.
 */
export async function scheduleOOTDRemindersForDay() {
  try {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const reminderIds: string[] = [];

    // Morning reminder: random time between 8:00-10:00
    const morningStart = new Date(now);
    morningStart.setHours(8, 0, 0, 0);
    const morningEnd = new Date(now);
    morningEnd.setHours(10, 0, 0, 0);

    let morningTrigger = morningStart;
    if (now > morningEnd) {
      // Morning window passed, schedule for next day
      morningTrigger = new Date(morningStart);
      morningTrigger.setDate(morningTrigger.getDate() + 1);
    } else if (now > morningStart) {
      // In morning window, pick random time after now
      const minTs = now.getTime() + 60 * 1000; // 1 min from now
      const maxTs = morningEnd.getTime();
      morningTrigger = new Date(Math.floor(Math.random() * (maxTs - minTs)) + minTs);
    } else {
      // Before morning window, pick random time in window
      const minTs = morningStart.getTime();
      const maxTs = morningEnd.getTime();
      morningTrigger = new Date(Math.floor(Math.random() * (maxTs - minTs)) + minTs);
    }

    const morningSeconds = Math.max(
      Math.floor((morningTrigger.getTime() - now.getTime()) / 1000),
      1
    );

    const morningId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Don't forget to post your OOTD!`,
        body: 'Post your outfit of the day to keep the streak alive 🔥',
        data: { type: 'ootd_reminder' },
      },
      trigger: {
        type: 'time',
        seconds: morningSeconds,
      },
    });

    reminderIds.push(morningId);
    console.log('📱 Scheduled morning OOTD reminder for', morningTrigger.toISOString(), 'id:', morningId);

    // Evening reminder: random time between 14:00-20:00
    const eveningStart = new Date(now);
    eveningStart.setHours(14, 0, 0, 0);
    const eveningEnd = new Date(now);
    eveningEnd.setHours(20, 0, 0, 0);

    let eveningTrigger = eveningStart;
    if (now > eveningEnd) {
      // Evening window passed, schedule for next day
      eveningTrigger = new Date(eveningStart);
      eveningTrigger.setDate(eveningTrigger.getDate() + 1);
    } else if (now > eveningStart) {
      // In evening window, pick random time after now
      const minTs = now.getTime() + 60 * 1000; // 1 min from now
      const maxTs = eveningEnd.getTime();
      eveningTrigger = new Date(Math.floor(Math.random() * (maxTs - minTs)) + minTs);
    } else {
      // Before evening window, pick random time in window
      const minTs = eveningStart.getTime();
      const maxTs = eveningEnd.getTime();
      eveningTrigger = new Date(Math.floor(Math.random() * (maxTs - minTs)) + minTs);
    }

    const eveningSeconds = Math.max(
      Math.floor((eveningTrigger.getTime() - now.getTime()) / 1000),
      1
    );

    const eveningId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Don't forget to post your OOTD!`,
        body: 'Last chance to post today! Post your outfit to keep the streak alive 🔥',
        data: { type: 'ootd_reminder' },
      },
      trigger: {
        type: 'time',
        seconds: eveningSeconds,
      },
    });

    reminderIds.push(eveningId);
    console.log('🌅 Scheduled evening OOTD reminder for', eveningTrigger.toISOString(), 'id:', eveningId);

    await AsyncStorage.setItem('ootdReminders', JSON.stringify({ ids: reminderIds, date: today }));
    return reminderIds;
  } catch (err) {
    console.error('Failed to schedule OOTD reminders', err);
    throw err;
  }
}

/**
 * Cancel all scheduled OOTD reminders for today
 */
export async function cancelOOTDReminders() {
  try {
    const stored = await AsyncStorage.getItem('ootdReminders');
    if (!stored) return;
    const { ids } = JSON.parse(stored);
    if (Array.isArray(ids)) {
      for (const id of ids) {
        try {
          await Notifications.cancelScheduledNotificationAsync(id);
        } catch (e) {
          /* ignore individual cancellation errors */
        }
      }
      console.log('Cancelled OOTD reminders:', ids);
    }
    await AsyncStorage.removeItem('ootdReminders');
  } catch (err) {
    console.warn('Failed to cancel OOTD reminders', err);
  }
}

/**
 * Returns stored reminder metadata if present
 */
export async function getScheduledOOTDReminder() {
  const stored = await AsyncStorage.getItem('ootdReminder');
  return stored ? JSON.parse(stored) : null;
}
