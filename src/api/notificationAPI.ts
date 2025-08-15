import { supabase } from '@/lib/supabase';

export interface Notification {
    id: string;
    user_id: string;
    sender_id?: string;
    type: 'like' | 'comment' | 'follow' | 'friend_request' | 'outfit_shared' | 'system' | 'reaction'; // Add 'reaction'
    title: string;
    message: string;
    is_read: boolean;
    action_data?: any;
    created_at: string;
    updated_at: string;
    sender?: {
        id: string;
        username: string;
        avatar_url?: string;
    };
    post?: {
        id: string;
        image_url?: string;
    };
}

// Helper function to send push notifications via Expo's API
const sendExpoPushNotification = async (
    expoPushToken: string,
    title: string,
    body: string,
    data?: any
) => {
    try {
        const message = {
            to: expoPushToken,
            sound: 'default',
            title,
            body,
            data: data || {},
            badge: 1,
        };

        const response = await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Accept-encoding': 'gzip, deflate',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(message),
        });

        const result = await response.json();
        return result;
    } catch (error) {
        console.error('❌ Error sending push notification:', error);
    }
};

export class NotificationService {
    static async getNotifications(userId: string): Promise<Notification[]> {
        try {
            // First, get notifications
            const { data: notificationsData, error: notificationsError } = await supabase
                .from('notifications')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (notificationsError) {
                console.error('❌ Error fetching notifications:', notificationsError);
                throw notificationsError;
            }

            // Manually fetch sender and post details for each notification
            const enrichedNotifications = await Promise.all(
                (notificationsData || []).map(async (notification) => {
                    const enriched = { ...notification };

                    // Fetch sender details if sender_id exists
                    if (notification.sender_id) {
                        const { data: senderData, error: senderError } = await supabase
                            .from('profiles')
                            .select('id, username, avatar_url')
                            .eq('id', notification.sender_id)
                            .single();

                        if (senderError) {
                            console.error('❌ Error fetching sender:', senderError);
                        } else {
                            enriched.sender = senderData;
                        }
                    }

                    // Fetch post details for like/comment/reaction notifications
                    if ((notification.type === 'like' || notification.type === 'comment' || notification.type === 'reaction') &&
                        notification.action_data?.post_id) {

                        const { data: postData, error: postError } = await supabase
                            .from('posts')
                            .select('id')
                            .eq('id', notification.action_data.post_id)
                            .single();

                        if (postError) {
                            console.error('❌ Error fetching post:', postError);
                        } else {
                            enriched.post = postData;
                        }
                    }

                    return enriched;
                })
            );
            return enrichedNotifications;
        } catch (error) {
            console.error('💥 Error fetching notifications:', error);
            return [];
        }
    }

    // Create a new notification
    static async createNotification(notification: {
        user_id: string;
        sender_id?: string;
        type: string;
        title: string;
        message: string;
        action_data?: any;
    }) {
        try {
            // Create database notification
            const { data, error } = await supabase
                .from('notifications')
                .insert([notification])
                .select()
                .single();

            if (error) throw error;

            // Get user's push token and send push notification
            const { data: userProfile, error: profileError } = await supabase
                .from('profiles')
                .select('expo_push_token')
                .eq('id', notification.user_id)
                .single();

            if (!profileError && userProfile?.expo_push_token) {
                await sendExpoPushNotification(
                    userProfile.expo_push_token,
                    notification.title,
                    notification.message,
                    {
                        type: notification.type,
                        action_data: notification.action_data,
                        notification_id: data.id,
                    }
                );
            }
            return data;
        } catch (error) {
            console.error('Error creating notification:', error);
            throw error;
        }
    }

    // Mark notification as read
    static async markAsRead(notificationId: string) {
        try {
            const { error } = await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('id', notificationId);

            if (error) throw error;
        } catch (error) {
            console.error('Error marking notification as read:', error);
            throw error;
        }
    }

    // Mark all notifications as read for user
    static async markAllAsRead(userId: string) {
        try {
            const { error } = await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('user_id', userId)
                .eq('is_read', false);

            if (error) throw error;
        } catch (error) {
            console.error('Error marking all notifications as read:', error);
            throw error;
        }
    }

    // Delete notification
    static async deleteNotification(notificationId: string) {
        try {
            const { error } = await supabase
                .from('notifications')
                .delete()
                .eq('id', notificationId);

            if (error) throw error;
        } catch (error) {
            console.error('Error deleting notification:', error);
            throw error;
        }
    }

    // Get unread count
    static async getUnreadCount(userId: string): Promise<number> {
        try {
            const { count, error } = await supabase
                .from('notifications')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', userId)
                .eq('is_read', false);

            if (error) throw error;
            return count || 0;
        } catch (error) {
            console.error('Error getting unread count:', error);
            return 0;
        }
    }

    // Subscribe to real-time notifications
    static subscribeToNotifications(userId: string, callback: (notification: Notification) => void) {
        const subscription = supabase
            .channel(`notifications:${userId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${userId}`,
                },
                async (payload) => {
                    // Fetch the full notification with sender details
                    const { data } = await supabase
                        .from('notifications')
                        .select(`
              *,
              sender:profiles!sender_id(id, username, avatar_url)
            `)
                        .eq('id', payload.new.id)
                        .single();

                    if (data) {
                        callback(data);
                    }
                }
            )
            .subscribe();

        return subscription;
    }
}

// Helper functions to create specific notification types
export const NotificationHelpers = {
    // When someone likes a post
    createReactionNotification: async (postOwnerId: string, reacterId: string, postId: string, reactionKey: string) => {
        try {
            if (postOwnerId === reacterId) {
                return; // Don't notify yourself
            }

            const { data: reacter } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', reacterId)
                .single();

            // Get the emoji for the reaction
            const REACTIONS = [
                { key: 'love', icon: '😍' },
                { key: 'fire', icon: '🔥' },
                { key: 'skull', icon: '💀' },
                { key: 'laugh', icon: '😂' },
            ];

            const reactionEmoji = REACTIONS.find(r => r.key === reactionKey)?.icon;

            return NotificationService.createNotification({
                user_id: postOwnerId,
                sender_id: reacterId,
                type: 'reaction', // New dedicated type
                title: `New Reaction ${reactionEmoji}`,
                message: `${reacter?.username || 'Someone'} reacted ${reactionEmoji} to your post`,
                action_data: {
                    post_id: postId,
                    type: 'post',
                    reaction: reactionKey
                }
            });
        } catch (error) {
            console.error('Error creating reaction notification:', error);
        }
    },

    // When someone comments on a post
    createCommentNotification: async (postOwnerId: string, commenterId: string, postId: string, comment: string) => {
        try {
            if (postOwnerId === commenterId) {
                return;
            }

            const { data: commenter } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', commenterId)
                .single();

            return NotificationService.createNotification({
                user_id: postOwnerId,
                sender_id: commenterId,
                type: 'comment',
                title: 'New Comment',
                message: `${commenter?.username || 'Someone'} commented: "${comment.substring(0, 50)}${comment.length > 50 ? '...' : ''}"`,
                action_data: { post_id: postId, type: 'post' }
            });
        } catch (error) {
            console.error('Error creating comment notification:', error);
        }
    },

    // When someone follows you
    createFollowNotification: async (followedUserId: string, followerId: string) => {
        try {
            if (followedUserId === followerId) {
                return;
            }

            const { data: follower } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', followerId)
                .single();

            return NotificationService.createNotification({
                user_id: followedUserId,
                sender_id: followerId,
                type: 'follow',
                title: 'New Follower',
                message: `${follower?.username || 'Someone'} started following you`,
                action_data: { user_id: followerId, type: 'profile' }
            });
        } catch (error) {
            console.error('Error creating follow notification:', error);
        }
    },

    // When someone sends a friend request
    createFriendRequestNotification: async (receiverId: string, senderId: string) => {
        try {
            if (receiverId === senderId) {
                return;
            }

            const { data: sender } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', senderId)
                .single();

            return NotificationService.createNotification({
                user_id: receiverId,
                sender_id: senderId,
                type: 'friend_request',
                title: 'Friend Request 🤝',
                message: `${sender?.username || 'Someone'} sent you a friend request`,
                action_data: { user_id: senderId, type: 'friend_request' }
            });
        } catch (error) {
            console.error('Error creating friend request notification:', error);
        }
    },

    // When someone shares your outfit
    createShareNotification: async (outfitOwnerId: string, sharerId: string, outfitId: string) => {
        try {
            if (outfitOwnerId === sharerId) {
                return;
            }

            const { data: sharer } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', sharerId)
                .single();

            return NotificationService.createNotification({
                user_id: outfitOwnerId,
                sender_id: sharerId,
                type: 'outfit_shared',
                title: 'Outfit Shared 📤',
                message: `${sharer?.username || 'Someone'} shared your outfit`,
                action_data: { outfit_id: outfitId, type: 'outfit' }
            });
        } catch (error) {
            console.error('Error creating share notification:', error);
        }
    }
};