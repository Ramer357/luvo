import { PropsWithChildren, useEffect, useRef, useState } from "react";
import { likesNotifications, registerForPushNotificationsAsync, scheduleOOTDReminderFor, cancelOOTDReminder } from "@/lib/notifications";
import { ExpoPushToken } from "expo-notifications";
import * as Notifications from "expo-notifications";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCheckUserPostedOOTDToday } from "@/api/ootd";

type NotificationSettings = {
    notifications: boolean;
    likesNotifications: boolean;
    commentsNotifications: boolean;
    followsNotifications: boolean;
};

const NotificationProvider = ({ children }: PropsWithChildren) => {
    const { profile } = useAuth();
    const [expoPushToken, setExpoPushToken] = useState<ExpoPushToken>();
    const [notification, setNotification] = useState<Notifications.Notification>();
    const notificationListener = useRef<Notifications.EventSubscription | null>(null);
    const responseListener = useRef<Notifications.EventSubscription | null>(null);
    const [settings, setSettings] = useState<NotificationSettings>({
        notifications: true,
        likesNotifications: true,
        commentsNotifications: true,
        followsNotifications: true,
    });

    // Save push token
    const savePushToken = async (token?: string) => {
        if (!token || !profile?.id) return;
        setExpoPushToken(token as unknown as ExpoPushToken);
        try {
            await supabase
                .from("profiles")
                .upsert(
                    { id: profile.id, username: profile.username, expo_push_token: token },
                    { onConflict: "id" }
                );
        } catch (err) {
            console.error("Failed to save push token:", err);
        }
    };

    // Load settings from AsyncStorage
    useEffect(() => {
        const loadSettings = async () => {
            try {
                const saved = await AsyncStorage.getItem("notificationSettings");
                const defaults: NotificationSettings = {
                    notifications: true,
                    likesNotifications: true,
                    commentsNotifications: true,
                    followsNotifications: true,
                };

                if (saved) {
                    const parsed = JSON.parse(saved);
                    // Merge defaults with saved, so missing keys fall back to defaults
                    setSettings({ ...defaults, ...parsed });
                } else {
                    setSettings(defaults);
                }
            } catch (error) {
                console.error("Failed to load notification settings:", error);
            }
        };
        loadSettings();
    }, []);

    // Persist settings whenever they change
    useEffect(() => {
        AsyncStorage.setItem("notificationSettings", JSON.stringify(settings)).catch(err =>
            console.error("Failed to save notification settings:", err)
        );
    }, [settings]);

    // Set notification handler based on master toggle
    useEffect(() => {
        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowAlert: settings.notifications,
                shouldPlaySound: settings.notifications,
                shouldSetBadge: settings.notifications,
                shouldShowBanner: settings.notifications,
                shouldShowList: settings.notifications,
            }),
        });
    }, [settings.notifications]);

    // Setup notification listeners
    useEffect(() => {
        if (!profile?.id || !settings.notifications) return;

        let active = true;

        const init = async () => {
            const token = await registerForPushNotificationsAsync();
            if (token) await savePushToken(token);

            // Received notifications
            notificationListener.current = Notifications.addNotificationReceivedListener(n => {
                if (!active) return;
                const type = n.request.content.data?.type;
                if (
                    (type === "like" && !settings.likesNotifications) ||
                    (type === "comment" && !settings.commentsNotifications) ||
                    (type === "follow" && !settings.followsNotifications)
                )
                    return;
                setNotification(n);
            });

            // Tapped notifications
            responseListener.current = Notifications.addNotificationResponseReceivedListener(r => {
                if (!active) return;
                const data = r.notification.request.content.data as any;
                const type = data?.type;

                if (
                    (type === "like" && !settings.likesNotifications) ||
                    (type === "comment" && !settings.commentsNotifications) ||
                    (type === "follow" && !settings.followsNotifications)
                )
                    return;

                if (type === "follow") {
                    const userId = data.action_data?.user_id || data.sender_id;
                    if (userId) router.push({ pathname: "/profile/[userId]", params: { userId } });
                } else if ((type === "like" || type === "comment") && data.action_data?.post_id) {
                    // Fetch the post to get the user_id for proper navigation
                    const postId = data.action_data.post_id;
                    supabase
                        .from('posts')
                        .select('user_id')
                        .eq('id', postId)
                        .single()
                        .then(({ data: post }) => {
                            if (post?.user_id) {
                                router.push({
                                    pathname: '/profile/[userId]/[postId]',
                                    params: { userId: post.user_id, postId }
                                });
                            }
                        });
                }
            });
        };

        init();

        return () => {
            active = false;
            notificationListener.current?.remove();
            responseListener.current?.remove();
        };
    }, [profile?.id, settings]);

    // ===== OOTD daily reminder scheduling (client-only) =====
    const { data: hasPostedOOTD } = useCheckUserPostedOOTDToday();

    useEffect(() => {
        if (!profile?.id || !settings.notifications) return;
        if (hasPostedOOTD === undefined) return; // wait for query

        let active = true;

        (async () => {
            try {
                const today = new Date().toISOString().split('T')[0];

                const stored = await AsyncStorage.getItem('ootdReminder');
                if (stored) {
                    const parsed = JSON.parse(stored);

                    // If reminder exists for today
                    if (parsed.date === today) {
                        if (hasPostedOOTD) {
                            await cancelOOTDReminder();
                        }
                        return;
                    } else {
                        // Old reminder - cleanup
                        try {
                            if (parsed.id) await Notifications.cancelScheduledNotificationAsync(parsed.id);
                        } catch (e) {
                            /* ignore */
                        }
                        await AsyncStorage.removeItem('ootdReminder');
                    }
                }

                // If user hasn't posted today, schedule a one-off reminder at a randomized time between 14:00 and 20:00 (local)
                if (!hasPostedOOTD) {
                    const now = new Date();

                    // Helper: pick a random Date between 14:00 and 20:00 for a given base day
                    const pickRandomBetween14and20 = (baseDay: Date) => {
                        const start = new Date(baseDay);
                        start.setHours(14, 0, 0, 0);
                        const end = new Date(baseDay);
                        end.setHours(20, 0, 0, 0);

                        // If base day is today and we're already in the window, ensure we pick a time after now+1min
                        const minAllowed = baseDay.toDateString() === new Date().toDateString() && now > start && now < end
                            ? new Date(now.getTime() + 60 * 1000)
                            : start;

                        const minTs = minAllowed.getTime();
                        const maxTs = end.getTime();

                        if (minTs >= maxTs) {
                            // fallback: pick start of next day window
                            const next = new Date(baseDay);
                            next.setDate(next.getDate() + 1);
                            next.setHours(14, 0, 0, 0);
                            return next;
                        }

                        const randTs = Math.floor(Math.random() * (maxTs - minTs)) + minTs;
                        return new Date(randTs);
                    };

                    // If it's already past today's window, schedule for tomorrow
                    const endToday = new Date(now);
                    endToday.setHours(20, 0, 0, 0);

                    const targetDay = now > endToday ? new Date(now.getTime() + 24 * 60 * 60 * 1000) : now;
                    const trigger = pickRandomBetween14and20(targetDay);

                    await scheduleOOTDReminderFor(trigger);
                }
            } catch (e) {
                console.error('Error ensuring OOTD reminder', e);
            }
        })();

        return () => {
            active = false;
        };
    }, [profile?.id, settings.notifications, hasPostedOOTD]);

    return <>{children}</>;
};

export default NotificationProvider;
