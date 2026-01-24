import { supabase } from '@/lib/supabase';

export interface Notification {
    id: string;
    user_id: string;
    sender_id?: string;
    type: 'like' | 'comment' | 'follow' | 'friend_request' | 'outfit_shared' | 'system' | 'reaction' | 
          'ootd_streak_reminder' | 'ootd_winner' | 'ootd_leaderboard' | 
          'trending_post' | 'milestone' | 'friend_activity' | 'post_saved' | 'fashion_match';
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
        console.log('📤 Push notification sent:', result);
        return result;
    } catch (error) {
        console.error('❌ Error sending push notification:', error);
    }
};

export class NotificationService {
    // Get notifications for current user
    static async getNotifications(userId: string): Promise<Notification[]> {
        try {
            const { data, error } = await supabase
                .from('notifications')
                .select(`
                    *,
                    sender:profiles!sender_id(id, username, avatar_url)
                `)
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (error) {
                console.log('Relationship error, using manual joins...');

                // Fallback to manual joins
                const { data: notificationsData, error: notificationsError } = await supabase
                    .from('notifications')
                    .select('*')
                    .eq('user_id', userId)
                    .order('created_at', { ascending: false });

                if (notificationsError) throw notificationsError;

                // Manually fetch sender and post details
                const enrichedNotifications = await Promise.all(
                    (notificationsData || []).map(async (notification) => {
                        const enriched = { ...notification };

                        // Fetch sender details
                        if (notification.sender_id) {
                            const { data: senderData } = await supabase
                                .from('profiles')
                                .select('id, username, avatar_url')
                                .eq('id', notification.sender_id)
                                .single();
                            enriched.sender = senderData;
                        }

                        // Fetch post details for like/comment notifications
                        if ((notification.type === 'like' || notification.type === 'comment') &&
                            notification.action_data?.post_id) {
                            const { data: postData } = await supabase
                                .from('posts')
                                .select('id, image_url')
                                .eq('id', notification.action_data.post_id)
                                .single();
                            enriched.post = postData;
                        }

                        return enriched;
                    })
                );

                return enrichedNotifications;
            }

            // Manually enrich post data for like/comment notifications
            const enrichedNotifications = await Promise.all(
                (data || []).map(async (notification: any) => {
                    const enriched = { ...notification };

                    if ((notification.type === 'like' || notification.type === 'comment') &&
                        notification.action_data?.post_id) {
                        const { data: postData } = await supabase
                            .from('posts')
                            .select('id, image_url')
                            .eq('id', notification.action_data.post_id)
                            .single();
                        enriched.post = postData;
                    }

                    return enriched;
                })
            );

            return enrichedNotifications;
        } catch (error) {
            console.error('Error fetching notifications:', error);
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
            // ⚠️ CRITICAL FIX: Validate user_id to prevent crashes
            if (!notification.user_id || typeof notification.user_id !== 'string') {
                console.error('❌ Invalid user_id in notification:', notification.user_id);
                throw new Error('Invalid user_id: must be a non-empty string');
            }

            // Create database notification
            const { data, error } = await supabase
                .from('notifications')
                .insert([notification])
                .select()
                .single();

            if (error) throw error;

            // Get user's push token and send push notification
            // ⚠️ CRITICAL FIX: Use maybeSingle() instead of single() to avoid crash if user profile doesn't exist
            const { data: userProfile, error: profileError } = await supabase
                .from('profiles')
                .select('expo_push_token')
                .eq('id', notification.user_id)
                .maybeSingle();

            if (!profileError && userProfile?.expo_push_token) {
                try {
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
                } catch (pushErr) {
                    console.warn('⚠️ Push notification failed, but notification was created:', pushErr);
                }
            } else if (profileError) {
                console.warn('⚠️ Warning: Profile not found for user', notification.user_id);
            }

            console.log('✅ Notification created');
            return data;
        } catch (error) {
            console.error('❌ Error creating notification:', error);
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
                    table: 'notifications', // Make sure this is the correct table name
                    filter: `user_id=eq.${userId}`,
                },
                async (payload) => {
                    console.log('🔔 Real-time notification payload:', payload);

                    try {
                        // Fetch the full notification with sender details
                        const { data, error } = await supabase
                            .from('notifications')
                            .select(`
                            *,
                            sender:profiles!sender_id(id, username, avatar_url)
                        `)
                            .eq('id', payload.new.id)
                            .single();

                        if (error) {
                            console.error('❌ Error fetching notification details:', error);

                            // Fallback: try manual join
                            const { data: notificationData, error: notifError } = await supabase
                                .from('notifications')
                                .select('*')
                                .eq('id', payload.new.id)
                                .single();

                            if (notifError) {
                                console.error('❌ Error fetching basic notification:', notifError);
                                return;
                            }

                            // Manually fetch sender details
                            let senderData = null;
                            if (notificationData.sender_id) {
                                const { data: sender, error: senderError } = await supabase
                                    .from('profiles')
                                    .select('id, username, avatar_url')
                                    .eq('id', notificationData.sender_id)
                                    .single();

                                if (!senderError) {
                                    senderData = sender;
                                }
                            }

                            const enrichedNotification: Notification = {
                                ...notificationData,
                                sender: senderData
                            };

                            callback(enrichedNotification);
                        } else {
                            // Fetch post details if needed
                            if ((data.type === 'like' || data.type === 'comment' || data.type === 'reaction') &&
                                data.action_data?.post_id) {
                                const { data: postData } = await supabase
                                    .from('posts')
                                    .select('id, image_url')
                                    .eq('id', data.action_data.post_id)
                                    .single();

                                if (postData) {
                                    data.post = postData;
                                }
                            }

                            callback(data as Notification);
                        }
                    } catch (fetchError) {
                        console.error('❌ Error in subscription callback:', fetchError);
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

            const reactionEmoji = REACTIONS.find(r => r.key === reactionKey)?.icon || '❤️';

            return NotificationService.createNotification({
                user_id: postOwnerId,
                sender_id: reacterId,
                type: 'reaction', // New dedicated type
                title: `New Reaction`,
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
    },

    createLikeNotification: async (postOwnerId: string, likerId: string, postId: string) => {
        try {
            if (postOwnerId === likerId) {
                return; // Don't notify yourself
            }

            const { data: liker } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', likerId)
                .single();

            return NotificationService.createNotification({
                user_id: postOwnerId,    // Post owner receives the notification
                sender_id: likerId,      // Person who liked sends the notification
                type: 'like',            // Notification type
                title: 'New Like ❤️',    // Title with heart emoji
                message: `${liker?.username || 'Someone'} liked your post`,
                action_data: {
                    post_id: postId,
                    type: 'post'
                }
            });
        } catch (error) {
            console.error('Error creating like notification:', error);
            throw error;
        }
    },

    async getUnreadCount(userId: string): Promise<number> {
        try {
            const { count, error } = await supabase
                .from('notifications')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', userId)
                .eq('is_read', false);

            if (error) {
                console.error('Error fetching unread count:', error);
                return 0;
            }

            return count || 0;
        } catch (error) {
            console.error('Error fetching unread count:', error);
            return 0;
        }
    },

    // 🔥 NEW: OOTD Streak Reminder - Remind users to post OOTD
    createOOTDStreakReminder: async (userId: string, currentStreak: number) => {
        try {
            return NotificationService.createNotification({
                user_id: userId,
                type: 'ootd_streak_reminder',
                title: `Don't break your ${currentStreak}-day streak! 🔥`,
                message: `You haven't posted your OOTD today. Keep your streak alive!`,
                action_data: { type: 'ootd', streak: currentStreak }
            });
        } catch (error) {
            console.error('Error creating OOTD streak reminder:', error);
        }
    },

    // 🏆 NEW: OOTD Winner Notification
    createOOTDWinnerNotification: async (winnerId: string, totalLikes: number, date: string) => {
        try {
            return NotificationService.createNotification({
                user_id: winnerId,
                type: 'ootd_winner',
                title: '🏆 You won OOTD!',
                message: `Congratulations! Your outfit got ${totalLikes} likes and won today's OOTD challenge!`,
                action_data: { type: 'ootd_winner', date, total_likes: totalLikes }
            });
        } catch (error) {
            console.error('Error creating OOTD winner notification:', error);
        }
    },

    // 📊 NEW: OOTD Leaderboard Position
    createOOTDLeaderboardNotification: async (userId: string, position: number, totalLikes: number) => {
        try {
            const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : '🏅';
            return NotificationService.createNotification({
                user_id: userId,
                type: 'ootd_leaderboard',
                title: `${medal} You're #${position} in today's OOTD!`,
                message: `Your outfit is trending with ${totalLikes} likes. Keep it up!`,
                action_data: { type: 'ootd_leaderboard', position, total_likes: totalLikes }
            });
        } catch (error) {
            console.error('Error creating OOTD leaderboard notification:', error);
        }
    },

    //  NEW: Trending Post Notification
    createTrendingPostNotification: async (userId: string, postId: string, likesCount: number) => {
        try {
            return NotificationService.createNotification({
                user_id: userId,
                type: 'trending_post',
                title: '🚀 Your post is trending!',
                message: `Your post just hit ${likesCount} likes and is going viral!`,
                action_data: { type: 'post', post_id: postId, likes_count: likesCount }
            });
        } catch (error) {
            console.error('Error creating trending post notification:', error);
        }
    },

    // 🎉 NEW: Milestone Celebration
    createMilestoneNotification: async (userId: string, milestoneType: 'followers' | 'likes' | 'posts', count: number) => {
        try {
            const milestoneEmojis = {
                followers: '👥',
                likes: '❤️',
                posts: '📸'
            };
            const milestoneText = {
                followers: 'followers',
                likes: 'total likes',
                posts: 'posts shared'
            };
            
            return NotificationService.createNotification({
                user_id: userId,
                type: 'milestone',
                title: `${milestoneEmojis[milestoneType]} ${count} ${milestoneText[milestoneType]}!`,
                message: `Congratulations on reaching ${count} ${milestoneText[milestoneType]}! Keep shining! ✨`,
                action_data: { type: 'milestone', milestone_type: milestoneType, count }
            });
        } catch (error) {
            console.error('Error creating milestone notification:', error);
        }
    },

    // 👯 NEW: Friend Activity Notification
    createFriendActivityNotification: async (userId: string, friendId: string, activityType: 'ootd', postId?: string) => {
        try {
            const { data: friend } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', friendId)
                .single();

            return NotificationService.createNotification({
                user_id: userId,
                sender_id: friendId,
                type: 'friend_activity',
                title: `📸 ${friend?.username || 'Your friend'} posted their OOTD`,
                message: `Check out what ${friend?.username || 'they'} posted!`,
                action_data: { type: activityType, post_id: postId, friend_id: friendId }
            });
        } catch (error) {
            console.error('Error creating friend activity notification:', error);
        }
    },

    //  NEW: Post Saved Notification
    createPostSavedNotification: async (postOwnerId: string, saverId: string, postId: string) => {
        try {
            if (postOwnerId === saverId) {
                return; // Don't notify yourself
            }

            const { data: saver } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', saverId)
                .single();

            return NotificationService.createNotification({
                user_id: postOwnerId,
                sender_id: saverId,
                type: 'post_saved',
                title: '💾 Someone saved your post!',
                message: `${saver?.username || 'Someone'} saved your post to their collection`,
                action_data: { post_id: postId, type: 'post' }
            });
        } catch (error) {
            console.error('Error creating post saved notification:', error);
        }
    },

    // ✨ NEW: Fashion DNA Match Notification
    createFashionMatchNotification: async (userId: string, matchUserId: string, compatibility: number) => {
        try {
            const { data: matchUser } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', matchUserId)
                .single();

            return NotificationService.createNotification({
                user_id: userId,
                sender_id: matchUserId,
                type: 'fashion_match',
                title: '✨ Fashion DNA Match!',
                message: `${matchUser?.username || 'Someone'} with ${compatibility}% style compatibility started following you!`,
                action_data: { type: 'profile', user_id: matchUserId, compatibility }
            });
        } catch (error) {
            console.error('Error creating fashion match notification:', error);
        }
    },
};