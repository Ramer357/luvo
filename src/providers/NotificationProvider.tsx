import { PropsWithChildren, useEffect, useRef, useState } from "react";
import { likesNotifications, registerForPushNotificationsAsync } from "@/lib/notifications";
import { ExpoPushToken } from "expo-notifications";
import * as Notifications from "expo-notifications";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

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

    return <>{children}</>;
};

export default NotificationProvider;
