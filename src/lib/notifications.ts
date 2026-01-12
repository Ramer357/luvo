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

/**
 * Updates in-memory preferences
 */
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

/**
 * Persists notification settings and updates memory
 */
export async function saveNotificationSettings(settings: {
  notifications: boolean;
  likesNotifications: boolean;
  commentsNotifications: boolean;
  followsNotifications: boolean;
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
 * Schedule a one-off local notification at the given Date (device local time).
 * Stores the scheduled id and the date (YYYY-MM-DD) in AsyncStorage under 'ootdReminder'.
 */
export async function scheduleOOTDReminderFor(triggerDate: Date) {
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Don't forget to post your OOTD!`,
        body: 'Post your outfit of the day to keep the streak alive 🔥',
        data: { type: 'ootd_reminder' },
      },
      // Expo accepts a Date for trigger on iOS/Android
      trigger: triggerDate as any,
    });

    await AsyncStorage.setItem('ootdReminder', JSON.stringify({ id, date: triggerDate.toISOString().split('T')[0] }));
    console.log('Scheduled OOTD reminder for', triggerDate.toISOString(), 'id:', id);
    return id;
  } catch (err) {
    console.error('Failed to schedule OOTD reminder', err);
    throw err;
  }
}

/**
 * Cancel the scheduled OOTD reminder (if any) and remove stored metadata
 */
export async function cancelOOTDReminder() {
  try {
    const stored = await AsyncStorage.getItem('ootdReminder');
    if (!stored) return;
    const { id } = JSON.parse(stored);
    if (id) await Notifications.cancelScheduledNotificationAsync(id);
    await AsyncStorage.removeItem('ootdReminder');
    console.log('Cancelled OOTD reminder', id);
  } catch (err) {
    console.warn('Failed to cancel OOTD reminder', err);
  }
}

/**
 * Returns stored reminder metadata if present
 */
export async function getScheduledOOTDReminder() {
  const stored = await AsyncStorage.getItem('ootdReminder');
  return stored ? JSON.parse(stored) : null;
}
