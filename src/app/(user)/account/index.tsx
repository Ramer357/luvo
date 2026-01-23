import { StyleSheet, TouchableOpacity, useColorScheme, Alert, Pressable, Modal, Platform, Appearance, ActivityIndicator, FlatList, ScrollView, Animated, Dimensions, TextInput } from 'react-native';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/providers/AuthProvider';
import Colors from '@/constants/Colors';
import { AntDesign, Entypo, Feather, FontAwesome5, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Avatar from '@/components/Avatar';
import { supabase } from '@/lib/supabase';
import { useGetUserById, useUpdateProfile } from '@/api/profiles';
import { useQueryClient } from '@tanstack/react-query';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useGetFollowerListById, useGetFollowingListById } from '@/api/follows';
import { useGetPostsByUser } from '@/api/posts';
import LottieView from 'lottie-react-native';
import React from 'react';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { NotificationService } from '@/api/notificationAPI';
import Toast from 'react-native-toast-message';
import { Tables } from '@/types/types';
import QRCode from 'react-native-qrcode-svg';
import { opacity } from 'react-native-reanimated/lib/typescript/Colors';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';
import * as Linking from 'expo-linking';
import QRCodeStyled from 'react-native-qrcode-styled';
import { Image } from 'expo-image';


const { width, height } = Dimensions.get('window');

export default function TabTwoScreen() {
  const [showQr, setShowQr] = useState(false);
  const { colors } = useTheme();
  const router = useRouter();
  const { session, isAdmin } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [postCountData, setPostCountData] = useState<any[]>([]);
  const [postCountError, setPostCountError] = useState<any>(null);
  const [totalLikes, setTotalLikes] = useState(0);
  const [numberOfPosts, setNumberOfPosts] = useState(0);
  const [has5Posts, setHas5Posts] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(3);
  const [scrollY] = useState(new Animated.Value(0));

  useEffect(() => {
    const fetchStats = async () => {
      // Number of posts
      const { count: postCount } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', session?.user?.id ?? '');
      setNumberOfPosts(postCount ?? 0);

      if (postCount !== null && postCount >= 5) setHas5Posts(true);

      // Total likes
      let postsData: { likes_count?: number | null }[] = [];
      if (session?.user?.id) {
        const { data } = await supabase
          .from('posts')
          .select('likes_count')
          .eq('user_id', session.user.id);
        postsData = data ?? [];
      }
      setTotalLikes(
        Array.isArray(postsData)
          ? postsData.reduce((sum, posts) => sum + (posts.likes_count ?? 0), 0)
          : 0
      );
    };
    if (session?.user.id) fetchStats();
  }, [session?.user.id]);

  type PostWithProfile = {
    id: string;
    user_id: string;
    upVote: number | null;
    downVote: number | null;
    likes_count: number | null;
    is_weekly_theme: boolean | null;
    profiles: {
      username: string;
      avatar_url: string | null;
      isVerified?: boolean;
      isCEO?: boolean;
    };
  };
  const [allPosts, setAllPosts] = useState<PostWithProfile[]>([]);

  type ProfileType = Tables<'profiles'>

  // ALL HOOKS MUST BE DECLARED BEFORE ANY CONDITIONAL RETURNS
  const { data: profile, isLoading: profileLoading } = useGetUserById(session?.user.id ?? '') as { data: ProfileType, isLoading: boolean };
  const { data: posts, isLoading: postsLoading, error: postsError } = useGetPostsByUser(session?.user.id ?? '');
  const { data: followers } = useGetFollowerListById(session?.user.id ?? '');
  const { data: following } = useGetFollowingListById(session?.user.id ?? '');
  const queryClient = useQueryClient();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['posts', session?.user.id] });
    const { data: postsData, error } = await supabase
      .from('posts')
      .select('likes_count')
      .eq('user_id', session?.user.id ?? '');
    setTotalLikes(Array.isArray(postsData) ?
      postsData.reduce((sum, posts) => sum + (posts.likes_count ?? 0), 0)
      : 0
    )
    setRefreshing(false);
  }, [queryClient, session?.user.id]);

  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    }
  }, [profile?.avatar_url]);

  useEffect(() => {
    const fetchAllPosts = async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('id, user_id, upVote, downVote, likes_count, is_weekly_theme, profiles(username, avatar_url)');
      if (!error && Array.isArray(data)) {
        setAllPosts(
          data.map((post: any) => ({
            ...post,
            profiles: Array.isArray(post.profiles) ? post.profiles[0] : post.profiles,
          }))
        );
      }
    };
    fetchAllPosts();
  }, []);

  useEffect(() => {
    const channels = supabase.channel('profiles-subscribtion')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${session?.user.id}` },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ['profiles'] });
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channels);
    }
  }, [])

  function formatCount(n: number): string {
    if (n < 1000) return n.toString();
    if (n < 1_000_000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'K';
    return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + 'M';
  }

  useEffect(() => {
    const fetchUnreadCount = async () => {
      if (!session?.user?.id) return;

      try {
        const count = await NotificationService.getUnreadCount(session.user.id);
        setUnreadNotifications(count);
      } catch (error) {
        console.error('❌ Error fetching unread count:', error);
      }
    };

    fetchUnreadCount();
  }, [session?.user?.id]);

  // Add real-time updates for notification count
  useEffect(() => {
    if (!session?.user?.id) return;

    const subscription = NotificationService.subscribeToNotifications(
      session.user.id,
      (notification) => {
        // Increment unread count
        setUnreadNotifications(prev => prev + 1);
      }
    );

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [session?.user?.id]);

  // Add this function to refresh count when returning from notifications center
  useFocusEffect(
    useCallback(() => {
      const refreshUnreadCount = async () => {
        if (!session?.user?.id) return;

        try {
          const count = await NotificationService.getUnreadCount(session.user.id);
          setUnreadNotifications(count);
        } catch (error) {
          console.error('❌ Error refreshing unread count:', error);
        }
      };

      refreshUnreadCount();
    }, [session?.user?.id])
  );

  const weeklyThemePosts = allPosts.filter(
    post => post.is_weekly_theme === true
  );

  const mostLikedWeeklyThemePost = weeklyThemePosts.reduce((max, post) => {
    return (post.likes_count ?? 0) > (max.likes_count ?? 0) ? post : max;
  }, weeklyThemePosts[0]);

  const isWeeklyThemeLeader =
    mostLikedWeeklyThemePost &&
    mostLikedWeeklyThemePost.user_id === profile?.id;

  const handleFollowingList = () => {
    router.push('/(user)/account/following');
  }
  const handleFollowerList = () => {
    router.push('/(user)/account/followers');
  }
  const colorScheme = useColorScheme();
  const [scheme, setScheme] = useState(colorScheme);


  const followers1 = followers?.length ?? 0;

  // Average likes per post
  const avgLikes = numberOfPosts > 0 ? totalLikes / numberOfPosts : 0;

  // Engagement rate = avgLikes / followers (if any followers)
  const engagementRate = followers1 > 0 ? avgLikes / followers1 : avgLikes / 10;

  // Improved influence score calculation
  // Uses total engagement (not just averages) and rewards consistent posting
  const baseEngagement = Math.sqrt(totalLikes); // Square root to prevent extreme values
  const postConsistency = Math.log10(numberOfPosts + 1); // Rewards having more posts with diminishing returns
  const reachFactor = Math.log10(followers1 + 10); // Logarithmic follower impact
  const engagementBonus = Math.min(engagementRate * 50, 100); // Capped engagement rate bonus
  
  const influenceScore = (baseEngagement * postConsistency * reachFactor) + engagementBonus;


  useEffect(() => {
    const updateInfluenceScore = async () => {
      if (
        session?.user?.id &&
        typeof influenceScore === 'number' &&
        !isNaN(influenceScore)
      ) {

        const { error } = await supabase
          .from('profiles')
          .update({ influence_score: influenceScore })
          .eq('id', session.user.id);

        if (error) {
          console.error('Failed to update influence_score:', error.message);
        } else {
          queryClient.invalidateQueries({ queryKey: ['profiles', session.user.id] });
        }
      }
    };
    updateInfluenceScore();
  }, [influenceScore, session?.user?.id]);

  // Animated stats component
  const AnimatedStat = ({ value, label, delay = 0 }: { value: number | string, label: string, delay?: number }) => {
    const animatedValue = new Animated.Value(0);

    React.useEffect(() => {
      setTimeout(() => {
        Animated.spring(animatedValue, {
          toValue: 1,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }).start();
      }, delay);
    }, []);

    return (
      <Animated.View style={{
        alignItems: 'center',
        opacity: animatedValue,
        transform: [{
          translateY: animatedValue.interpolate({
            inputRange: [0, 1],
            outputRange: [20, 0],
          })
        }]
      }}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </Animated.View>
    );
  };

  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const currentUserId = session?.user?.id;

  const hasInstagram = !!profile?.instagram &&
    /^(https?:\/\/)?(www\.)?instagram\.com\/[A-Za-z0-9._]+(\/)?(\?.*)?$/.test(profile.instagram);
  const hasTikTok = !!profile?.tiktok &&
    /^(https?:\/\/)?(www\.)?tiktok\.com\/@[\w.-]+(\/)?(\?.*)?$/.test(profile.tiktok);


  const updateUnreadCount = async () => {
    if (!currentUserId) return;

    try {
      const count = await NotificationService.getUnreadCount(currentUserId);
      // You can emit this to parent or use a global state manager
    } catch (error) {
      console.error('❌ Error updating unread count:', error);
    }
  };

  // Update your markAllAsRead function:
  const markAllAsRead = async () => {
    if (!currentUserId) return;

    try {
      setLoading(true);
      await NotificationService.markAllAsRead(currentUserId);

      // Update local state
      setNotifications(prev =>
        prev.map(notif => ({ ...notif, is_read: true }))
      );

      // Update parent count
      await updateUnreadCount();

      Toast.show({
        type: 'success',
        text1: 'All notifications marked as read',
        visibilityTime: 2000,
      });
    } catch (error) {
      console.error('Error marking all as read:', error);
      Toast.show({
        type: 'error',
        text1: 'Failed to mark notifications as read',
        visibilityTime: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  // Update your markAsRead function:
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

      // Update parent count
      await updateUnreadCount();
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const NotificationButton = () => {

    React.useEffect(() => {

    }, [unreadNotifications]);

    return (
      <TouchableOpacity
        onPress={() => {
          router.push('/(user)/account/notificationsCenter');
        }}
        style={styles.headerButton}
      >
        <Animated.View style={[
          styles.headerButtonContainer,
        ]}>
          <Ionicons name='notifications' size={20} color="white" />
          {unreadNotifications > 0 && (
            <Animated.View style={[
              styles.notificationBadge,
            ]}>
              <Text style={styles.notificationBadgeText}>
                {unreadNotifications > 99 ? '99+' : unreadNotifications}
              </Text>
            </Animated.View>
          )}
        </Animated.View>
      </TouchableOpacity>
    );
  };

  // CONDITIONAL RETURNS AFTER ALL HOOKS
  if (postsError) {
    return <Text>Error loading posts: {postsError.message}</Text>;
  }

  if (!session) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'black' }}>
        <ActivityIndicator size="large" color="rgba(106, 0, 205, 1)" />
        <Text style={{ color: 'white', marginTop: 20, fontSize: 16 }}>Loading your profile...</Text>
      </View>
    );
  }

  if (!session.user.id) return null;

  return (
    <View style={[styles.container, { backgroundColor: 'black' }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: 'Profile',
          headerTitleStyle: { fontSize: 20, color: 'white' },
          headerStyle: { backgroundColor: 'black' },
          headerShadowVisible: false,
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.push('/(user)/account/fashionDNA')}
              style={styles.fashionDnaButton}
            >
              <BlurView intensity={20} tint="dark" style={styles.tryButtonBlur}>
                <LinearGradient
                  colors={[
                    'rgba(137, 0, 185, 0.4)',
                    // 'rgba(255, 255, 255, 0.1)',
                    Colors.light.tint,
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.tryButtonGradient}
                >
                  <View style={styles.fashionDnaContainer}>
                    <Text style={styles.fashionDnaText}>🧬 DNA</Text>
                  </View>
                </LinearGradient>
              </BlurView>
            </TouchableOpacity>
          ),
          headerRight: () => (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: 'transparent',
              }}
            >
              <NotificationButton />
              <TouchableOpacity
                onPress={() => setShowQr(true)}
                style={[styles.headerButton, { marginRight: 6 }]}
                accessibilityLabel="Show profile QR"
              >
                <View style={styles.headerButtonContainer}>
                  <Ionicons name="qr-code" size={18} color={colors.text} />
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push('/account/settings')}
                style={styles.headerButton}
              >
                <View style={styles.headerButtonContainer}>
                  <Feather name="settings" size={20} color={colors.text} />
                </View>
              </TouchableOpacity>
            </View>
          ),
        }}
      />

      {/* QR Modal */}
      <Modal
        visible={showQr}
        transparent
        animationType="slide"
        onRequestClose={() => setShowQr(false)}
      >
        <BlurView style={styles.qrModalBackdrop} intensity={20} tint={'dark'}>
          <TouchableOpacity
            style={styles.qrBackdropTouchable}
            activeOpacity={1}
            onPress={() => setShowQr(false)}
          />
          <View style={styles.qrModalContent}>
            <TouchableOpacity style={styles.qrCloseBtn} onPress={() => setShowQr(false)}>
              <AntDesign name="close-circle" size={28} color="#fff" />
            </TouchableOpacity>
            <ProfileQR
              username={(profile?.username ?? session?.user?.email?.split?.('@')?.[0]) || 'user'}
            />
          </View>
        </BlurView>
      </Modal>

      <Animated.FlatList
        data={Array.isArray(posts) ? posts : []}
        keyExtractor={(item) => item.id}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        renderItem={(post) => {
          return (
            <TouchableOpacity
              style={styles.postItem}
              onPress={() => router.push({
                pathname: '/profile/[userId]/[postId]',
                params: { userId: session?.user.id ?? '', postId: post.item.id }
              })}
              activeOpacity={0.8}
            >
              <Image source={{ uri: post.item.photo_url || '' }} style={styles.postImage} />
              <View style={styles.postOverlay}>
                <View style={styles.postStats}>
                  <Ionicons name="heart" size={12} color="#EC4899" />
                  <Text style={styles.postStatsText}>{formatCount(post.item.likes_count || 0)}</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        numColumns={3}
        refreshing={refreshing}
        onRefresh={onRefresh}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 90,
          paddingTop: 0,
        }}
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            {/* Profile Section */}
            <BlurView intensity={20} tint="dark" style={styles.profileCard}>
              <View style={styles.profileContent}>
                {/* Avatar with glow effect */}
                <View style={styles.avatarContainer}>
                  <View style={styles.avatarGlow}>
                    <Avatar
                      size={120}
                      url={avatarUrl}
                      showButton={false}
                      onUpload={() => { }}
                    />
                    {isWeeklyThemeLeader && (
                      <View style={styles.leaderBadge}>
                        <MaterialIcons name="emoji-events" size={20} color="#FFD700" />
                      </View>
                    )}
                  </View>
                </View>

                {/* Profile Info */}
                <View style={styles.profileInfo}>
                  <Text style={styles.displayName}>{profile?.display_name}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.username}>@{profile?.username}</Text>

                    {profile?.isVerified && (
                      <TouchableOpacity
                        onPress={() => {
                          Toast.show({
                            type: 'info',
                            text1: 'Verified Account',
                            text2: 'This account is verified',
                            position: 'bottom',
                            visibilityTime: 2000,
                          });
                        }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <MaterialIcons name="verified" size={20} color="#0af" style={{ marginLeft: 4, marginBottom: 14 }} />
                      </TouchableOpacity>
                    )}
                    {profile?.isCEO && (
                      <TouchableOpacity
                        onPress={() => {
                          Toast.show({
                            type: 'info',
                            text1: 'CO-FOUNDER',
                            text2: 'This is one of the co-founders of Luvo',
                            position: 'bottom',
                            visibilityTime: 2000,
                          });
                        }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Image
                          source={require('@assets/images/L.png')}
                          style={{ width: 35, height: 35, marginBottom: 12, marginLeft: -5 }}
                          contentFit="contain"
                        />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Influence Score */}
                  <View style={styles.scoreContainer}>
                    {has5Posts ? (
                      <View style={styles.scoreBadge}>
                        <Ionicons name="trending-up" size={16} color="#F59E0B" />
                        <Text style={styles.scoreText}>
                          {parseFloat(formatCount(influenceScore)).toFixed(2)} Influence
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.lockedBadge}>
                        <Ionicons name="lock-closed" size={16} color="#888" />
                        <Text style={styles.lockedText}>
                          {5 - numberOfPosts} posts to unlock
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Bio */}
                  {profile?.bio && (
                    <Text style={styles.bio}>{profile.bio}</Text>
                  )}

                  {/*linked accounts*/}
                  <View style={{ flexDirection: 'row',marginBottom:10,}}>
                    {hasInstagram && profile.instagram && (
                      <TouchableOpacity
                        onPress={() => Linking.openURL(profile.instagram!)}
                        style={{ alignSelf: "flex-start", marginBottom: 12 }}
                      >
                        <Entypo name="instagram" size={26} color="#E1306C" />
                      </TouchableOpacity>
                    )}
                
                  {hasTikTok && profile?.tiktok && (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(profile.tiktok!)}
                      style={{marginBottom: 12, marginLeft: hasInstagram ? 12 : 0, }}
                    >
                      <Ionicons name="logo-tiktok" size={26} color="#ffffffff" />
                    </TouchableOpacity>
                  )}
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      onPress={() => router.push('/account/editprofile')}
                      style={styles.editButton}
                    >
                      <View style={styles.buttonContent}>
                        <Feather name="edit-3" size={16} color="white" />
                        <Text style={styles.buttonText}>Edit Profile</Text>
                      </View>
                    </TouchableOpacity>

                    {/* <TouchableOpacity
                      onPress={() => router.push('/(user)/account/close-friends')}
                      style={styles.closeFriendsButton}
                    >
                      <View style={styles.friendsButtonContent}>
                        <FontAwesome5 name="user-friends" size={16} color="white" />
                      </View>
                    </TouchableOpacity> */}
                  </View>
                </View>
              </View>
            </BlurView>
            {isAdmin && (
              <View style={styles.adminSection}>
                <Text style={styles.sectionTitle}>Admin</Text>

                <Pressable
                  style={styles.adminButton}
                  onPress={() => router.push('/(admin)')}
                >
                  <MaterialIcons name="admin-panel-settings" size={24} color="#8900b9" />
                  <Text style={styles.adminButtonText}>Admin Dashboard</Text>
                  <MaterialIcons name="chevron-right" size={24} color="#666" />
                </Pressable>
              </View>
            )}

            {/* Stats Section */}
            <BlurView intensity={15} tint="dark" style={styles.statsCard}>
              <View style={styles.statsContent}>
                <View style={styles.statsContainer}>
                  <TouchableOpacity onPress={handleFollowerList}>
                    <AnimatedStat value={followers?.length || 0} label="Followers" delay={100} />
                  </TouchableOpacity>

                  <TouchableOpacity onPress={handleFollowingList}>
                    <AnimatedStat value={following?.length || 0} label="Following" delay={200} />
                  </TouchableOpacity>

                  <AnimatedStat value={numberOfPosts} label="Posts" delay={300} />

                  <AnimatedStat value={formatCount(totalLikes)} label="Likes" delay={400} />
                </View>
              </View>
            </BlurView>

            {/* Posts Header */}
            <View style={styles.postsHeader}>
              <Text style={styles.postsHeaderText}>Your Outfits</Text>
              <Text style={styles.postsSubtext}>Tap to view details</Text>
            </View>
          </View>
        }
      />
    </View >
  );
}

export function ProfileQR({ username }: { username: string }) {
  const qrRef = React.useRef<any>(null);
  const [sharing, setSharing] = useState(false);
  //const profileUrl = `luvo://u/${username}`;
  const profileUrl = Linking.createURL(`(user)/u/${username}`); //testing only

  const shareQRCode = async () => {
    if (!qrRef.current) return;
    try {
      setSharing(true);
      // toDataURL returns either "data:image/png;base64,..." or base64 string depending on platform/version
      qrRef.current.toDataURL(async (dataURL: string) => {
        let base64 = dataURL;
        if (dataURL?.startsWith?.('data:')) {
          base64 = dataURL.split(',')[1];
        }
        const filename = `profile-qr-${username}-${Date.now()}.png`;
        const filepath = `${FileSystem.cacheDirectory}${filename}`;

        await FileSystem.writeAsStringAsync(filepath, base64, {
          encoding: FileSystem.EncodingType.Base64,
        });

        // Use expo-sharing if available, fallback to React Native Share
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(filepath);
        } else {
          // Android fallback: share via RN Share with file:// URI
          await Share.share({
            url: filepath.startsWith('file://') ? filepath : `file://${filepath}`,
            title: `Follow @${username}`,
            message: `Follow @${username} on luvo: ${profileUrl}`,
          });
        }

        // Optional: cleanup file after sharing
        // await FileSystem.deleteAsync(filepath, { idempotent: true });
        setSharing(false);
      });
    } catch (err) {
      console.error('QR share error:', err);
      setSharing(false);
    }
  };

  return (
    <View style={{ alignItems: 'center', marginTop: 20, backgroundColor: "transparent" }}>
      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>
        Scan to follow @{username}
      </Text>

      <QRCode
        getRef={(c) => (qrRef.current = c)}
        value={profileUrl}
        size={200}
        color="#000"
        backgroundColor="white"
      />

      <TouchableOpacity
        onPress={shareQRCode}
        style={styles.qrShareButton}
        disabled={sharing}
      >
        {sharing ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.qrShareText}>Share QR</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    padding: 20,
    backgroundColor: 'transparent',
  },
  profileCard: {
    borderRadius: 25,
    marginTop: 60,
    marginBottom: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'transparent',
  },
  profileContent: {
    padding: 25,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  avatarContainer: {
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  avatarGlow: {
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 20,
    backgroundColor: 'transparent',
  },
  profileInfo: {
    alignItems: 'center',
    width: '100%',
    backgroundColor: 'transparent',
  },
  displayName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
    textAlign: 'center',
  },
  username: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 15,
    backgroundColor: 'transparent',
  },
  scoreContainer: {
    marginBottom: 15,
    backgroundColor: 'transparent',
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 5,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  scoreText: {
    color: '#F59E0B',
    fontSize: 14,
    fontWeight: '600',
  },
  lockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    gap: 5,
  },
  lockedText: {
    color: '#888',
    fontSize: 14,
  },
  bio: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  editButton: {
    flex: 1,
    maxWidth: 150,
    backgroundColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 25,
  },
  closeFriendsButton: {
    width: 60,
    backgroundColor: '#10B981',
    borderRadius: 25,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: 'transparent',
  },
  friendsButtonContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'transparent',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  statsCard: {
    borderRadius: 20,
    marginBottom: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'transparent',
  },
  statsContent: {
    padding: 20,
    backgroundColor: 'transparent',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  postsHeader: {
    alignItems: 'center',
    marginBottom: 15,
    backgroundColor: 'transparent',
  },
  postsHeaderText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  postsSubtext: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    backgroundColor: 'transparent',
  },
  postItem: {
    width: '33%',
    aspectRatio: 0.75,
    margin: 1,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  postOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '30%',
    justifyContent: 'flex-end',
    padding: 8,
    backgroundColor: 'transparent',
  },
  postStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'transparent',
  },
  postStatsText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  headerButton: {
    marginHorizontal: 5,
  },
  headerButtonContainer: {
    width: 30,
    height: 30,
    borderRadius: 17.5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  fashionDnaButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  fashionDnaContainer: {
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(137, 0, 185, 0.3)',
  },
  fashionDnaText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  leaderBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#1a1a1a',
    borderRadius: 15,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'white',
  },
  notificationBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  adminSection: {
    marginTop: 20,
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
    paddingHorizontal: 5,
  },
  adminButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(137, 0, 185, 0.1)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(137, 0, 185, 0.3)',
  },
  adminButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginLeft: 12,
  },
  qrModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  qrBackdropTouchable: {
    flex: 1,
  },
  qrModalContent: {
    backgroundColor: '#8800b932',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  qrCloseBtn: {
    position: 'absolute',
    top: 10,
    right: 12,
    zIndex: 10,
  },
  qrShareButton: {
    marginTop: 16,
    backgroundColor: 'rgba(106,0,205,1)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  qrShareText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  tryButtonWrapper: {
    borderRadius: 20,
    overflow: 'hidden',
    // marginLeft: 16,
    // marginRight: 24,
  },

  tryButtonBlur: {
    overflow: 'hidden',
    borderRadius: 20,
  },

  tryButtonGradient: {
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },

  tryButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    backgroundColor: 'rgba(255, 0, 195, 0.0005)'
  },

  tryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});