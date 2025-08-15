import { StyleSheet, Image, TouchableOpacity, useColorScheme, Alert, Pressable, Modal, Platform, Appearance, ActivityIndicator, FlatList, ScrollView, Animated, Dimensions } from 'react-native';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/providers/AuthProvider';
import Colors from '@/constants/Colors';
import { Feather, FontAwesome5, Ionicons, MaterialIcons } from '@expo/vector-icons';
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

const { width, height } = Dimensions.get('window');

export default function TabTwoScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { session } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [postCountData, setPostCountData] = useState<any[]>([]);
  const [postCountError, setPostCountError] = useState<any>(null);
  const [totalLikes, setTotalLikes] = useState(0);
  const [numberOfPosts, setNumberOfPosts] = useState(0);
  const [has5Posts, setHas5Posts] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(3);
  const [scrollY] = useState(new Animated.Value(0));

  // Fashion-themed animated background
  const FashionBackground = () => {
    // Fashion elements: hangers, dress silhouettes, jewelry, accessories
    const fashionElements = Array.from({ length: 15 }, (_, i) => ({
      id: i,
      left: Math.random() * width,
      top: Math.random() * height,
      size: Math.random() * 30 + 20,
      animatedValue: new Animated.Value(0),
      animatedOpacity: new Animated.Value(Math.random() * 0.2 + 0.1),
      animatedRotation: new Animated.Value(0),
      type: ['hanger', 'dress', 'jewelry', 'bow', 'heart'][Math.floor(Math.random() * 5)],
      color: ['#8900b9', '#EC4899', '#8B5CF6', '#F59E0B', '#EF4444'][Math.floor(Math.random() * 5)],
      duration: Math.random() * 5000 + 8000,
      delay: Math.random() * 3000,
    }));

    // Floating fashion runway lines
    const runwayLines = Array.from({ length: 6 }, (_, i) => ({
      id: i,
      animatedValue: new Animated.Value(0),
      delay: i * 500,
      width: Math.random() * 100 + 50,
    }));

    React.useEffect(() => {
      // Animate fashion elements
      fashionElements.forEach((element) => {
        // Float animation
        const floatAnimation = Animated.loop(
          Animated.sequence([
            Animated.timing(element.animatedValue, {
              toValue: 1,
              duration: element.duration,
              useNativeDriver: true,
            }),
            Animated.timing(element.animatedValue, {
              toValue: 0,
              duration: element.duration,
              useNativeDriver: true,
            }),
          ]),
          { iterations: -1 }
        );

        // Opacity pulse
        const opacityAnimation = Animated.loop(
          Animated.sequence([
            Animated.timing(element.animatedOpacity, {
              toValue: 0.4,
              duration: 4000,
              useNativeDriver: true,
            }),
            Animated.timing(element.animatedOpacity, {
              toValue: 0.1,
              duration: 4000,
              useNativeDriver: true,
            }),
          ]),
          { iterations: -1 }
        );

        // Rotation animation
        const rotateAnimation = Animated.loop(
          Animated.timing(element.animatedRotation, {
            toValue: 1,
            duration: 15000,
            useNativeDriver: true,
          }),
          { iterations: -1 }
        );

        setTimeout(() => {
          floatAnimation.start();
          opacityAnimation.start();
          rotateAnimation.start();
        }, element.delay);
      });

      // Animate runway lines
      runwayLines.forEach((line) => {
        const lineAnimation = Animated.loop(
          Animated.sequence([
            Animated.timing(line.animatedValue, {
              toValue: 1,
              duration: 8000,
              useNativeDriver: true,
            }),
            Animated.timing(line.animatedValue, {
              toValue: 0,
              duration: 2000,
              useNativeDriver: true,
            }),
          ]),
          { iterations: -1 }
        );

        setTimeout(() => lineAnimation.start(), line.delay);
      });
    }, []);

    // Fashion element renderer
    const renderFashionElement = (element: {
      id: number;
      left: number;
      top: number;
      size: number;
      animatedValue: Animated.Value;
      animatedOpacity: Animated.Value;
      animatedRotation: Animated.Value;
      type: string;
      color: string;
      duration: number;
      delay: number;
    }) => {
      let elementContent;

      switch (element.type) {
        case 'hanger':
          elementContent = '🧥';
          break;
        case 'dress':
          elementContent = '👗';
          break;
        case 'jewelry':
          elementContent = '💎';
          break;
        case 'bow':
          elementContent = '🎀';
          break;
        case 'heart':
          elementContent = '💕';
          break;
        default:
          elementContent = '✨';
      }

      return (
        <Animated.View
          key={element.id}
          style={{
            position: 'absolute',
            left: element.left,
            top: element.top,
            width: element.size,
            height: element.size,
            opacity: element.animatedOpacity,
            transform: [
              {
                translateY: element.animatedValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -50],
                }),
              },
              {
                translateX: element.animatedValue.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [0, 20, -10],
                }),
              },
              {
                rotate: element.animatedRotation.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '360deg'],
                }),
              },
              {
                scale: element.animatedValue.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [1, 1.2, 1],
                }),
              },
            ],
          }}
        >
          <Text style={{ fontSize: element.size * 0.6, textAlign: 'center' }}>
            {elementContent}
          </Text>
        </Animated.View>
      );
    };

    return (
      <View style={StyleSheet.absoluteFill}>
        {/* Runway lines */}
        {runwayLines.map((line) => (
          <Animated.View
            key={`line-${line.id}`}
            style={{
              position: 'absolute',
              left: '20%',
              right: '20%',
              top: `${20 + line.id * 12}%`,
              height: 2,
              backgroundColor: '#8900b9',
              opacity: line.animatedValue.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [0, 0.3, 0],
              }),
              transform: [
                {
                  scaleX: line.animatedValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 1],
                  }),
                },
              ],
            }}
          />
        ))}

        {/* Fashion elements */}
        {fashionElements.map(renderFashionElement)}

        {/* Subtle sparkle overlay */}
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'transparent',
        }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <Animated.View
              key={`sparkle-${i}`}
              style={{
                position: 'absolute',
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                width: 3,
                height: 3,
                backgroundColor: '#EC4899',
                borderRadius: 1.5,
                opacity: 0.6,
                transform: [
                  {
                    scale: new Animated.Value(0),
                  },
                ],
              }}
            />
          ))}
        </View>

        {/* Fashion runway gradient lines */}
        {/* Replace with expo-linear-gradient for gradient background */}
        {/* Install expo-linear-gradient if not already: expo install expo-linear-gradient */}
        <Animated.View style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 100,
          opacity: 0.3,
        }}>
          <LinearGradient
            colors={['rgba(137, 0, 185, 0.1)', 'rgba(236, 72, 153, 0.1)']}
            start={[0, 0]}
            end={[1, 1]}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
    );
  };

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
    profiles: {
      username: string;
      avatar_url: string | null;
    };
  };
  const [allPosts, setAllPosts] = useState<PostWithProfile[]>([]);

  type ProfileType = {
    avatar_url?: string | null;
    bio?: string | null;
    display_name?: string;
    email?: string | null;
    group?: string;
    id?: string;
    updated_at?: string;
    username?: string;
    influence_score?: number | null;
  };

  const { data: profile, isLoading: profileLoading } = useGetUserById(session?.user.id ?? '') as { data: ProfileType, isLoading: boolean };
  const { data: posts, isLoading: postsLoading, error: postsError } = useGetPostsByUser(session?.user.id ?? '');

  if (postsError) {
    return <Text>Error loading posts: {postsError.message}</Text>;
  }
  const queryClient = useQueryClient();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['posts', session?.user.id] });
    setRefreshing(false);
  }, [queryClient, session?.user.id]);

  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    }
  }, [profile])

  useEffect(() => {
    const fetchAllPosts = async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('id, user_id, upVote, downVote, profiles(username, avatar_url)');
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

  if (!session) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'black' }}>
        <ActivityIndicator size="large" color="#8900b9" />
        <Text style={{ color: 'white', marginTop: 20, fontSize: 16 }}>Loading your profile...</Text>
      </View>
    );
  }

  if (!session.user.id) return null;
  const { data: followers } = useGetFollowerListById(session.user.id);
  const { data: following } = useGetFollowingListById(session.user.id);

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

  const leaderboard = useMemo(() => {
    if (!allPosts) return [];
    type UserMapValue = {
      userId: string;
      username: string;
      avatar: string;
      score: number;
    };
    const userMap: { [key: string]: UserMapValue } = {};
    allPosts.forEach(post => {
      const userId = post.user_id || 'unknown';
      if (!userMap[userId]) {
        userMap[userId] = {
          userId,
          username: post.profiles?.username || 'Unknown',
          avatar: post.profiles?.avatar_url || '',
          score: 0,
        };
      }
      userMap[userId].score += (post.upVote ?? 0) - (post.downVote ?? 0);
    });
    return Object.values(userMap)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }, [allPosts]);

  const isNumberOne = leaderboard.length > 0 && leaderboard[0].userId === profile?.id;

  const handleFollowingList = () => {
    router.push('/(user)/account/following');
  }
  const handleFollowerList = () => {
    router.push('/(user)/account/followers');
  }
  const colorScheme = useColorScheme();
  const [scheme, setScheme] = useState(colorScheme);


  const influenceScore = (totalLikes + (followers?.length ?? 0)) / numberOfPosts;

  useEffect(() => {
    const updateInfluenceScore = async () => {
      if (
        session?.user?.id &&
        typeof influenceScore === 'number' &&
        !isNaN(influenceScore)
      ) {

        const updateData: ProfileType = {
          influence_score: influenceScore,
        };

        const { error } = await supabase
          .from('profiles')
          .update(updateData)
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
    const pulseAnim = new Animated.Value(1);

    React.useEffect(() => {
      if (unreadNotifications > 0) {
        const pulse = Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1.1,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            }),
          ])
        );
        pulse.start();
        return () => pulse.stop();
      }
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
          { transform: [{ scale: pulseAnim }] }
        ]}>
          <Ionicons name='notifications' size={20} color="white" />
          {unreadNotifications > 0 && (
            <Animated.View style={[
              styles.notificationBadge,
              {
                transform: [{
                  scale: pulseAnim.interpolate({
                    inputRange: [1, 1.1],
                    outputRange: [1, 1.2],
                  })
                }]
              }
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

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <FashionBackground />

      <Stack.Screen options={{
        headerShown: true,
        headerTitle: 'Profile',
        headerTitleStyle: { fontSize: 20, color: 'white' },
        headerStyle: { backgroundColor: 'black' },
        headerLeft: () => (
          <TouchableOpacity
            onPress={() => router.push('/(user)/account/fashionDNA')}
            style={styles.fashionDnaButton}
          >
            <View style={styles.fashionDnaContainer}>
              <Text style={styles.fashionDnaText}>🧬 DNA</Text>
            </View>
          </TouchableOpacity>
        ),
        headerRight: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent' }}>
            <NotificationButton />
            <TouchableOpacity onPress={() => router.push('/account/settings')} style={styles.headerButton}>
              <View style={styles.headerButtonContainer}>
                <Feather name='settings' size={20} color="white" />
              </View>
            </TouchableOpacity>
          </View>
        ),
      }} />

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
              onPress={() => router.push({ pathname: '/(user)/account/[id]', params: { id: post.item.id } })}
              activeOpacity={0.8}
            >
              <Image source={{ uri: post.item.photo_url || '' }} style={styles.postImage} />
              <View style={styles.postOverlay}>
                <View style={styles.postStats}>
                  <Ionicons name="heart" size={12} color="#EC4899" />
                  <Text style={styles.postStatsText}>{post.item.likes_count || 0}</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        numColumns={3}
        refreshing={refreshing}
        onRefresh={onRefresh}
        showsVerticalScrollIndicator={false}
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
                    {isNumberOne && (
                      <View style={styles.leaderBadge}>
                        <MaterialIcons name="emoji-events" size={20} color="#FFD700" />
                      </View>
                    )}
                  </View>
                </View>

                {/* Profile Info */}
                <View style={styles.profileInfo}>
                  <Text style={styles.displayName}>{profile?.display_name}</Text>
                  <Text style={styles.username}>@{profile?.username}</Text>

                  {/* Influence Score */}
                  <View style={styles.scoreContainer}>
                    {has5Posts ? (
                      <View style={styles.scoreBadge}>
                        <Ionicons name="trending-up" size={16} color="#F59E0B" />
                        <Text style={styles.scoreText}>
                          {influenceScore.toFixed(1)} Influence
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

                    <TouchableOpacity
                      onPress={() => router.push('/(user)/account/close-friends')}
                      style={styles.closeFriendsButton}
                    >
                      <View style={styles.friendsButtonContent}>
                        <FontAwesome5 name="user-friends" size={16} color="white" />
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </BlurView>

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

                  <AnimatedStat value={totalLikes} label="Likes" delay={400} />
                </View>
              </View>
            </BlurView>

            {/* Posts Header */}
            <View style={styles.postsHeader}>
              <Text style={styles.postsHeaderText}>Your Outfits ✨</Text>
              <Text style={styles.postsSubtext}>Tap to view details</Text>
            </View>
          </View>
        }
      />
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
    shadowColor: '#8900b9',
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
    backgroundColor: '#7800a3ff',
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
    width: 35,
    height: 35,
    borderRadius: 17.5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  fashionDnaButton: {
    marginLeft: 10,
  },
  fashionDnaContainer: {
    paddingHorizontal: 15,
    paddingVertical: 8,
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
    backgroundColor: '#FF6B9D',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'white',
  },
  notificationBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
});