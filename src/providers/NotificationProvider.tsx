import { PropsWithChildren, useEffect, useRef, useState } from "react";
import { registerForPushNotificationsAsync } from '@/lib/notifications';
import { ExpoPushToken } from "expo-notifications";
import * as Notifications from 'expo-notifications';
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";
import React from "react";

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

const NotificationProvider = ({ children }: PropsWithChildren) => {
    const [expoPushToken, setExpoPushToken] = useState<ExpoPushToken>();
    const [notification, setNotification] = useState<Notifications.Notification>();
    const notificationListener = useRef<Notifications.EventSubscription>(null);
    const responseListener = useRef<Notifications.EventSubscription>(null);

    const { profile } = useAuth();

    const savePushToken = async (newToken: string | undefined) => {
        setExpoPushToken(newToken as unknown as ExpoPushToken);
        if (!newToken || !profile?.id) return;

        try {
            const { data, error } = await supabase
                .from('profiles')
                .update({ expo_push_token: newToken })
                .eq('id', profile.id)
                .select();

            if (error) {
                console.error("Database error:", error);
                // Try with upsert as fallback
                const { data: upsertData, error: upsertError } = await supabase
                    .from('profiles')
                    .upsert({
                        id: profile.id,
                        username: profile.username,
                        expo_push_token: newToken,
                    }, {
                        onConflict: 'id'
                    });

                if (upsertError) {
                    console.error("Upsert also failed:", upsertError);
                } else {
                    console.log("Upsert successful:", upsertData);
                }
            }
        } catch (err) {
            console.error("Catch block error:", err);
        }
    };

    useEffect(() => {
        // Only run when profile is available
        if (!profile?.id) {
            return;
        }

        const setupNotifications = async () => {
            try {
                const token = await registerForPushNotificationsAsync();
                if (token) {
                    await savePushToken(token);
                }
            } catch (error) {
                console.error('Error setting up notifications:', error);
            }
        };

        setupNotifications();

        notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
            setNotification(notification);
        });

        responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
            console.log("Notification response received:", response);
        });

        return () => {
            if (notificationListener.current) {
                notificationListener.current.remove();
            }
            if (responseListener.current) {
                responseListener.current.remove();
            }
        };
    }, [profile?.id]); // Add profile.id as dependency

    return <>{children}</>;
};

export default NotificationProvider;