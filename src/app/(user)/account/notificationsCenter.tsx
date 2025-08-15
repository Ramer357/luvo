import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    SafeAreaView,
    RefreshControl,
    Dimensions,
    Animated,
    Alert,
    Image,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons, Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { supabase } from '@/lib/supabase';
import { NotificationService, Notification } from '@/api/notificationAPI';
import Toast from 'react-native-toast-message';
import { useNotificationCount } from '@/providers/NotificationCountContext';

const { width } = Dimensions.get('window');

const NotificationsCenter = () => {
    const router = useRouter();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'unread'>('all');
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const scaleAnim = new Animated.Value(1);
    const { decrementCount, refreshUnreadCount } = useNotificationCount();
    const updateTabBarNotificationCount = () => {
        // Refresh the global count to ensure accuracy
        refreshUnreadCount();
    };

    const getFullAvatarUrl = (avatarFileName?: string) => {
        if (!avatarFileName) return null;

        // If it's already a full URL, return as is
        if (avatarFileName.startsWith('http')) {
            return avatarFileName;
        }

        // Construct the full Supabase storage URL
        const supabaseUrl = 'https://dnypqbxkdjvxgnxykhia.supabase.co';
        return `${supabaseUrl}/storage/v1/object/public/avatars/${avatarFileName}`;
    };

    useEffect(() => {
        getCurrentUser();
    }, []);

    useEffect(() => {
        if (currentUserId) {
            loadNotifications();

            // Subscribe to real-time notifications
            const subscription = NotificationService.subscribeToNotifications(
                currentUserId,
                (newNotification: Notification) => {
                    setNotifications(prev => [newNotification, ...prev]);

                    // Show toast for new notification
                    Toast.show({
                        type: 'info',
                        text1: newNotification.title,
                        text2: newNotification.message,
                        visibilityTime: 4000,
                    });
                }
            );

            return () => {
                subscription.unsubscribe();
            };
        }
    }, [currentUserId]);

    const getCurrentUser = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setCurrentUserId(user.id);
            }
        } catch (error) {
            console.error('Error getting current user:', error);
        }
    };

    const loadNotifications = async () => {
        if (!currentUserId) return;

        try {
            setLoading(true);

            const data = await NotificationService.getNotifications(currentUserId);

            setNotifications(data);
        } catch (error) {
            console.error('Error loading notifications:', error);
            Toast.show({
                type: 'error',
                text1: 'Failed to load notifications',
                text2: 'Please try again',
                visibilityTime: 3000,
            });
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadNotifications();
        setRefreshing(false);
    };

    const markAsRead = async (notificationId: string) => {
        try {
            await NotificationService.markAsRead(notificationId);

            // Update local state
            setNotifications(prev =>
                prev.map(notif =>
                    notif.id === notificationId
                        ? { ...notif, is_read: true }
                        : notif
                )
            );

            // Decrement the global count immediately
            decrementCount();
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    const markAllAsRead = async () => {
        if (!currentUserId) return;

        try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            await NotificationService.markAllAsRead(currentUserId);

            // Update local state
            setNotifications(prev =>
                prev.map(notif => ({ ...notif, is_read: true }))
            );

            // Refresh the global count (will set to 0)
            refreshUnreadCount();

            Toast.show({
                type: 'success',
                text1: 'All notifications marked as read',
                visibilityTime: 2000,
            });
        } catch (error) {
            console.error('Error marking all as read:', error);
            Toast.show({
                type: 'error',
                text1: 'Failed to mark all as read',
                visibilityTime: 3000,
            });
        }
    };

    const deleteNotification = async (id: string) => {
        try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

            // Check if the notification being deleted is unread
            const notificationToDelete = notifications.find(notif => notif.id === id);
            const wasUnread = notificationToDelete && !notificationToDelete.is_read;

            await NotificationService.deleteNotification(id);
            setNotifications(prev => prev.filter(notif => notif.id !== id));

            // If deleted notification was unread, decrement count
            if (wasUnread) {
                decrementCount();
            }

            Toast.show({
                type: 'success',
                text1: 'Notification deleted',
                visibilityTime: 2000,
            });
        } catch (error) {
            console.error('Error deleting notification:', error);
            Toast.show({
                type: 'error',
                text1: 'Failed to delete notification',
                visibilityTime: 3000,
            });
        }
    };

    const navigateToProfile = (userId: string) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push({
            pathname: '/profile/[id]',
            params: { id: userId }
        });
    };

    const navigateToPost = (postId: string) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push({
            pathname: '/account/[id]',
            params: { id: postId, }
        });
    };

    const handleNotificationPress = async (item: Notification) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        // Mark as read
        if (!item.is_read) {
            await markAsRead(item.id);
        }

        // Navigate based on notification type
        if (item.action_data) {
            switch (item.type) {
                case 'like':
                case 'comment':
                case 'reaction':
                    // These notification types should redirect to the specific post
                    if (item.action_data.type === 'post' && item.action_data.post_id) {
                        navigateToPost(item.action_data.post_id);
                    }
                    break;
                case 'follow':
                    // Follow notifications redirect to the follower's profile
                    if (item.action_data.type === 'profile' && item.action_data.user_id) {
                        navigateToProfile(item.action_data.user_id);
                    } else if (item.sender_id) {
                        // Fallback: use sender_id if action_data doesn't have user_id
                        navigateToProfile(item.sender_id);
                    }
                    break;
                case 'system':
                    // System notifications might not need navigation
                    Toast.show({
                        type: 'info',
                        text1: 'System Notification',
                        text2: item.message,
                        visibilityTime: 3000,
                    });
                    break;
                default:
                    break;
            }
        } else {
            console.log('No action data found for notification:', item.id);

            // Fallback for notifications without proper action_data
            if (item.type === 'follow' && item.sender_id) {
                navigateToProfile(item.sender_id);
            } else if ((item.type === 'like' || item.type === 'comment' || item.type === 'reaction') && item.sender_id) {
                // If no post_id in action_data, go to sender's profile as fallback
                navigateToProfile(item.sender_id);
            } else {
                Toast.show({
                    type: 'info',
                    text1: 'Notification viewed',
                    text2: item.message,
                    visibilityTime: 2000,
                });
            }
        }
    };

    const getNotificationIcon = (type: string) => {
        const iconSize = 12; // Smaller for overlay
        switch (type) {
            case 'like':
                return <Ionicons name="heart" size={iconSize} color="#FF6B9D" />;
            case 'comment':
                return <Ionicons name="chatbubble" size={iconSize} color="#4ECDC4" />;
            case 'follow':
                return <Ionicons name="person-add" size={iconSize} color="#45B7D1" />;
            case 'friend_request':
                return <Ionicons name="people" size={iconSize} color="#9B59B6" />;
            case 'outfit_shared':
                return <Ionicons name="share" size={iconSize} color="#96CEB4" />;
            case 'reaction':
                return <Ionicons name="happy" size={iconSize} color="#FFA726" />;
            case 'system':
                return <Ionicons name="information-circle" size={iconSize} color="#FECA57" />;
            default:
                return <Ionicons name="notifications" size={iconSize} color="#9B59B6" />;
        }
    };

    const getTimeAgo = (timestamp: string) => {
        const now = new Date();
        const notificationTime = new Date(timestamp);
        const diff = now.getTime() - notificationTime.getTime();
        const minutes = Math.floor(diff / (1000 * 60));
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        return `${days}d ago`;
    };

    const filteredNotifications = notifications.filter(notif =>
        filter === 'all' || !notif.is_read
    );

    const unreadCount = notifications.filter(notif => !notif.is_read).length;

    const renderNotification = ({ item, index }: { item: Notification; index: number }) => (
        <Animated.View
            style={[
                styles.notificationItem,
                { transform: [{ scale: scaleAnim }] }
            ]}
        >
            <TouchableOpacity
                onPress={() => handleNotificationPress(item)}
                style={styles.notificationContent}
                activeOpacity={0.7}
            >
                <BlurView intensity={item.is_read ? 10 : 20} tint="light" style={styles.notificationBlur}>
                    <LinearGradient
                        colors={
                            item.is_read
                                ? ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']
                                : ['rgba(139,0,185,0.15)', 'rgba(45,183,209,0.15)']
                        }
                        style={styles.notificationGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    >
                        <View style={styles.notificationHeader}>
                            {/* User Avatar - Left Side */}
                            <TouchableOpacity
                                onPress={(e) => {
                                    e.stopPropagation();
                                    if (item.sender_id) {
                                        navigateToProfile(item.sender_id);
                                    }
                                }}
                                style={styles.avatarContainer}
                            >
                                {(() => {
                                    const fullAvatarUrl = getFullAvatarUrl(item.sender?.avatar_url);

                                    return fullAvatarUrl ? (
                                        <Image
                                            source={{ uri: fullAvatarUrl }}
                                            style={styles.avatar}
                                            onError={(e) => {
                                                console.log('❌ Avatar load error for user:', item.sender?.username);
                                                console.log('🔗 Failed URL:', fullAvatarUrl);
                                                console.log('📄 Error details:', e.nativeEvent.error);
                                            }}
                                            onLoad={() => {
                                            }}
                                            resizeMode="cover"
                                        />
                                    ) : (
                                        <View style={styles.defaultAvatar}>
                                            <Text style={styles.avatarLetter}>
                                                {item.sender?.username?.charAt(0)?.toUpperCase() || '?'}
                                            </Text>
                                        </View>
                                    );
                                })()}
                                {/* Notification type icon overlay */}
                                <View style={styles.typeIconOverlay}>
                                    {getNotificationIcon(item.type)}
                                </View>
                            </TouchableOpacity>

                            {/* Notification Content - Center */}
                            <View style={styles.notificationBody}>
                                <Text style={[styles.notificationTitle, !item.is_read && styles.unreadTitle]}>
                                    {item.title}
                                </Text>
                                <Text style={[styles.notificationMessage, !item.is_read && styles.unreadMessage]}>
                                    {item.message}
                                </Text>
                                <Text style={styles.timestamp}>
                                    {getTimeAgo(item.created_at)}
                                </Text>
                            </View>

                            {/* Post Image - Right Side (for like/comment notifications) */}
                            {(item.type === 'like' || item.type === 'comment') && item.post?.image_url && (
                                <TouchableOpacity
                                    onPress={(e) => {
                                        e.stopPropagation();
                                        if (item.action_data?.post_id) {
                                            navigateToPost(item.action_data.post_id);
                                        }
                                    }}
                                    style={styles.postImageContainer}
                                >
                                    <Image
                                        source={{ uri: item.post.image_url }}
                                        style={styles.postImage}
                                    />
                                    <View style={styles.postImageOverlay}>
                                        <Ionicons name="image" size={16} color="white" />
                                    </View>
                                </TouchableOpacity>
                            )}

                            {/* Actions - Far Right */}
                            <View style={styles.notificationActions}>
                                {!item.is_read && <View style={styles.unreadDot} />}
                                <TouchableOpacity
                                    onPress={(e) => {
                                        e.stopPropagation();
                                        Alert.alert(
                                            'Delete Notification',
                                            'Are you sure you want to delete this notification?',
                                            [
                                                { text: 'Cancel', style: 'cancel' },
                                                { text: 'Delete', style: 'destructive', onPress: () => deleteNotification(item.id) }
                                            ]
                                        );
                                    }}
                                    style={styles.deleteButton}
                                >
                                    <Feather name="x" size={18} color="rgba(255,255,255,0.6)" />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </LinearGradient>
                </BlurView>
            </TouchableOpacity>
        </Animated.View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <LinearGradient
                colors={['#46005fff', '#2a0039ff', '#000000ff']}
                style={styles.background}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            />
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        router.back();
                    }}
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>


                <Text style={styles.headerTitle}>Notifications</Text>
                {unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                        <Text style={styles.unreadBadgeText}>{unreadCount}</Text>
                    </View>
                )}


                <TouchableOpacity
                    onPress={markAllAsRead}
                    style={styles.markAllButton}
                    disabled={unreadCount === 0}
                >
                    <BlurView intensity={20} tint="light" style={[
                        styles.markAllButtonBlur,
                        unreadCount === 0 && styles.disabledButton
                    ]}>
                        <MaterialIcons name="done-all" size={24} color={unreadCount > 0 ? "white" : "rgba(255,255,255,0.5)"} />
                    </BlurView>
                </TouchableOpacity>
            </View>

            {/* Filter Tabs */}
            <View style={styles.filterContainer}>
                <TouchableOpacity
                    onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setFilter('all');
                    }}
                    style={[styles.filterTab, filter === 'all' && styles.activeFilterTab]}
                >
                    <BlurView intensity={filter === 'all' ? 25 : 15} tint="light" style={styles.filterTabBlur}>
                        <Text style={[styles.filterTabText, filter === 'all' && styles.activeFilterTabText]}>
                            All ({notifications.length})
                        </Text>
                    </BlurView>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setFilter('unread');
                    }}
                    style={[styles.filterTab, filter === 'unread' && styles.activeFilterTab]}
                >
                    <BlurView intensity={filter === 'unread' ? 25 : 15} tint="light" style={styles.filterTabBlur}>
                        <Text style={[styles.filterTabText, filter === 'unread' && styles.activeFilterTabText]}>
                            Unread ({unreadCount})
                        </Text>
                    </BlurView>
                </TouchableOpacity>
            </View>

            {/* Notifications List */}
            <FlatList
                data={filteredNotifications}
                renderItem={renderNotification}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="white"
                        colors={['white']}
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>

                        <Ionicons name="notifications-off" size={64} color="rgba(255,255,255,0.6)" />
                        <Text style={styles.emptyTitle}>No notifications</Text>
                        <Text style={styles.emptyMessage}>
                            {filter === 'unread' ? 'All caught up! 🎉' : 'You\'ll see your notifications here'}
                        </Text>

                    </View>
                }
            />
        </SafeAreaView>
    );
};

export default NotificationsCenter;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingBottom: 0,
    },
    background: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        paddingBottom: 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 15,
    },
    backButton: {
        borderRadius: 15,
        overflow: 'hidden',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: 'white',
        borderRadius: 40,
    },
    unreadBadge: {
        backgroundColor: '#FF6B9D',
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 2,
        minWidth: 20,
        alignItems: 'center',
    },
    unreadBadgeText: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    markAllButton: {
        borderRadius: 25,
        overflow: 'hidden',
    },
    markAllButtonBlur: {
        padding: 12,
    },
    disabledButton: {
        opacity: 0.5,
    },
    filterContainer: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginBottom: 20,
        gap: 10,
    },
    filterTab: {
        flex: 1,
        overflow: 'hidden',
        borderRadius: 40,
    },
    activeFilterTab: {
        shadowColor: 'white',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 5,
    },
    filterTabBlur: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        alignItems: 'center',
    },
    filterTabText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 14,
        fontWeight: '600',
    },
    activeFilterTabText: {
        color: 'white',
        fontWeight: 'bold',
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 100,
    },
    notificationItem: {
        marginBottom: 15,
    },
    notificationContent: {
        borderRadius: 35,
        overflow: 'hidden',
    },
    notificationBlur: {
        overflow: 'hidden',
    },
    notificationGradient: {
        padding: 20,
    },
    notificationHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 15,
    },
    notificationTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.8)',
        marginBottom: 4,
    },
    unreadTitle: {
        color: 'white',
        fontWeight: 'bold',
    },
    notificationMessage: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.7)',
        lineHeight: 20,
        marginBottom: 8,
    },
    unreadMessage: {
        color: 'rgba(255,255,255,0.9)',
    },
    timestamp: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.5)',
    },
    notificationActions: {
        alignItems: 'center',
        marginLeft: 10,
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FF6B9D',
        marginBottom: 8,
    },
    deleteButton: {
        padding: 8,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        borderRadius: 30
    },
    emptyTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: 'white',
        marginTop: 20,
        marginBottom: 10,
    },
    emptyMessage: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.7)',
        textAlign: 'center',
    },
    avatarContainer: {
        position: 'relative',
        marginRight: 15,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    defaultAvatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    typeIconOverlay: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 1)',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: 'white',
    },
    postImageContainer: {
        position: 'relative',
        marginLeft: 10,
    },
    postImage: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    postImageOverlay: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: 'rgba(0,0,0,0.8)',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'white',
    },
    notificationBody: {
        flex: 1,
        paddingRight: 10,
    },
    avatarLetter: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
    },
});