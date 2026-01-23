import { StyleSheet, TouchableOpacity, useColorScheme, Alert, Pressable, Modal, Platform, Appearance, ActivityIndicator, FlatList, ScrollView, Dimensions, Animated, Linking } from 'react-native';
import { Text, View } from '@/components/Themed';
import { useAuth } from '@/providers/AuthProvider';
import { FontAwesome5, Ionicons, Octicons, MaterialIcons, Entypo } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import { useEffect, useMemo, useState, useRef } from 'react';
import Avatar from '@/components/Avatar';
import { supabase } from '@/lib/supabase';
import { useGetUserById, useUpdateProfile } from '@/api/profiles';
import { useQueryClient } from '@tanstack/react-query';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import useFollowUser, { useGetFollowerListById, useGetFollowing, useGetFollowingById, useGetFollowingListById, useUnFollowUser } from '@/api/follows';
import { useGetPostsByUser } from '@/api/posts';
import LottieView from 'lottie-react-native';
import React from 'react';
import { colors } from 'react-native-elements';
import { useAddFriend, useGetIsFriend, useRemoveFriend } from '@/api/close-friends';
import { useBlockUser, useUnblockUser, useIsBlocked, useIsBlockedBy } from '@/api/blocks';
import * as Haptic from 'expo-haptics';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Tables } from '@/types/database.types';
import { useGetFashionDNA, useGetCompatibility, generateFashionDNAForUser } from '@/api/fashionDNA';
import FashionCompatibility from '@/components/FashionCompatibility';
import { NotificationHelpers } from '@/api/notificationAPI';
import Toast from 'react-native-toast-message';
import { Image } from 'expo-image';

const { width, height } = Dimensions.get('window');

type PostWithProfile = {
  id: string;
  user_id: string;
  profiles: {
    username: string;
    avatar_url: string | null;
  };
};

type Profile = Tables<'profiles'>;

export default function ProfilePage() {
  const { userId: idString } = useLocalSearchParams();
  const id = typeof idString === 'string' ? idString : Array.isArray(idString) ? idString[0] : '';
  const { colors } = useTheme();
  const router = useRouter();
  const { session } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const { data: following } = useGetFollowingListById(id);
  const { data: followers } = useGetFollowerListById(id);
  const { data: isFollowingQuery } = useGetFollowing(id);
  const [isFollowing, setIsFollowing] = useState<boolean>(false);

  const { data: iFollowTarget } = useGetFollowingById(session?.user.id ?? '', id);
  const { data: targetFollowsMe } = useGetFollowingById(id, session?.user.id ?? '');

  const { data: targetUserDNA } = useGetFashionDNA(id);
  const { data: compatibility, isLoading: compatibilityLoading } = useGetCompatibility(
    session?.user?.id || '',
    id
  );

  const [bothFollow, setBothFollow] = useState<boolean>(false);

  const { mutate: followUser } = useFollowUser();
  const { mutate: unfollowUser } = useUnFollowUser();

  const { mutate: addFriend } = useAddFriend();
  const { mutate: removeFriend } = useRemoveFriend();

  const { data: isFriendQuery } = useGetIsFriend(id);
  const [isFriend, setIsFriend] = useState<boolean>(false);

  const [allPosts, setAllPosts] = useState<PostWithProfile[]>([]);
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [isBlockingUser, setIsBlockingUser] = useState(false);

  const { mutate: blockUser } = useBlockUser();
  const { mutate: unblockUser } = useUnblockUser();
  const { data: isBlockedQuery } = useIsBlocked(id);
  const { data: isBlockedByQuery } = useIsBlockedBy(id);
  const [isBlocked, setIsBlocked] = useState<boolean>(false);
  const [isBlockedByThem, setIsBlockedByThem] = useState<boolean>(false);

  const { data: profile, isLoading: profileLoading } = useGetUserById(id);
  const { data: posts, isLoading: postsLoading, error: postsError } = useGetPostsByUser(id);

  // Animation refs
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const profileScaleAnim = useRef(new Animated.Value(1)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;
  const followButtonAnim = useRef(new Animated.Value(1)).current;

  function formatCount(n: number): string {
    if (n < 1000) return n.toString();
    if (n < 1_000_000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'K';
    return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + 'M';
  }
  useEffect(() => {
    setIsFollowing(!!isFollowingQuery);
  }, [isFollowingQuery])

  if (postsError) {
    return <Text>Error loading posts: {postsError.message}</Text>;
  }
  const queryClient = useQueryClient();

  // useEffect(() => {
  //   setIsFriend(!!isFriendQuery);
  // }, [isFriendQuery])

  useEffect(() => {
    setBothFollow((!!iFollowTarget && !!targetFollowsMe));
  }, [iFollowTarget, targetFollowsMe]);

  useEffect(() => {
    setIsBlocked(!!isBlockedQuery);
  }, [isBlockedQuery]);

  useEffect(() => {
    setIsBlockedByThem(!!isBlockedByQuery);
  }, [isBlockedByQuery]);

  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    }
    // Animate stats when profile loads
    if (profile) {
      Animated.spring(statsAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }).start();
    }
  }, [profile])

  useEffect(() => {
    const fetchAllPosts = async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('id, user_id, profiles(username, avatar_url)');

      if (!error && Array.isArray(data)) {
        setAllPosts(
          data.map((post) => ({
            ...post,
            user_id: post.user_id ?? '', // <-- ensure it's always a string
            profiles: Array.isArray(post.profiles) ? post.profiles[0] : post.profiles,
          }))
        );
      }
    };

    fetchAllPosts();
  }, []);

  const totalLikes = posts?.reduce((sum, post) => sum + (post.likes_count ?? 0), 0) ?? 0;
  // const followersCount = followers?.length ?? 0;
  const numberOfPosts = posts?.length ?? 1;

  const followersCount = followers?.length ?? 0;

  // Average likes per post
  const avgLikes = numberOfPosts > 0 ? totalLikes / numberOfPosts : 0;

  // Engagement rate = avgLikes / followers (if any followers)
  const engagementRate = followersCount > 0 ? avgLikes / followersCount : avgLikes / 10;

  // Improved influence score calculation
  // Uses total engagement (not just averages) and rewards consistent posting
  const baseEngagement = Math.sqrt(totalLikes); // Square root to prevent extreme values
  const postConsistency = Math.log10(numberOfPosts + 1); // Rewards having more posts with diminishing returns
  const reachFactor = Math.log10(followersCount + 10); // Logarithmic follower impact
  const engagementBonus = Math.min(engagementRate * 50, 100); // Capped engagement rate bonus
  
  const influenceScore = Number(
    ((baseEngagement * postConsistency * reachFactor) + engagementBonus).toFixed(2)
  );

  if (!session) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="rgba(106, 0, 205, 1)" />
      </View>
    );
  }

  const showDetailedCompatibility = () => {
    if (!compatibility) return;

    Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Medium);

    router.push({
      pathname: '/(user)/compatibility/[userId1]/[userId2]',
      params: {
        userId1: session?.user?.id,
        userId2: id
      }
    });
  };

  const handleGenerateTargetUserDNA = async () => {
    try {
      Alert.alert(
        'Generate Fashion DNA',
        `Generate fashion DNA for ${profile?.display_name}? This will analyze their style based on their posts.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Generate',
            onPress: async () => {
              try {
                console.log('🚀 Generating DNA for target user:', id);
                await generateFashionDNAForUser(id);

                // Refresh the data
                queryClient.invalidateQueries({ queryKey: ['fashion-dna', id] });
                queryClient.invalidateQueries({ queryKey: ['compatibility', session?.user?.id, id] });

                Alert.alert('Success!', 'Fashion DNA generated successfully!');
              } catch (error: any) {
                console.error('Error generating DNA:', error);
                Alert.alert('Error', error.message || 'Failed to generate fashion DNA');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error in handleGenerateTargetUserDNA:', error);
    }
  };


  const handleFollowingList = () => {
    Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
    router.push(`/following/${id}`);
  }

  const handleFollowerList = () => {
    Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
    router.push(`/followers/${id}`);
  }

  const colorScheme = useColorScheme();
  const [scheme, setScheme] = useState(colorScheme);

  function toggleColorScheme() {
    if (Platform.OS !== 'web') {
      Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Medium);
      const newScheme = scheme === 'dark' ? 'light' : 'dark';
      Appearance.setColorScheme(newScheme);
      setScheme(newScheme);
    }
  }

  const checkTargetUserPosts = async () => {
    const { data: targetPosts, error } = await supabase
      .from('posts')
      .select('styles')
      .eq('user_id', id)
      .not('styles', 'is', null);

    console.log('Target user posts with styles:', targetPosts);
    console.log('Target user posts error:', error);

    if (targetPosts && targetPosts.length > 0) {
      console.log('Target user has posts with styles, they should be able to generate DNA');
    } else {
      console.log('Target user has no posts with styles');
    }
  };

  const handleFollow = async () => {
    // Prevent following blocked users
    if (isBlocked || isBlockedByThem) {
      Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Heavy);
      Alert.alert(
        'Cannot Follow',
        isBlocked
          ? 'You cannot follow a user you have blocked. Unblock them first.'
          : 'You cannot follow this user.',
        [{ text: 'OK' }]
      );
      return;
    }

    Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Rigid);

    // Animate button
    Animated.sequence([
      Animated.timing(followButtonAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(followButtonAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    const currentUserId = session?.user?.id;

    if (!currentUserId) {
      console.log('No user session found');
      return;
    }

    try {
      if (isFollowing) {
        // Unfollowing logic
        if (isFriend) {
          setIsFriend(false);
          try {
            removeFriend({ userId: id });
          } catch (e) {
            setIsFriend(true);
            console.warn(e);
          }
        }

        // Unfollow the user
        unfollowUser({ following_id: id });

        // Optional: Remove the follow notification when unfollowing
        // This is up to you - some apps keep the notification history
        try {
          await supabase
            .from('notifications')
            .delete()
            .eq('user_id', id)
            .eq('sender_id', currentUserId)
            .eq('type', 'follow');

          console.log('🗑️ Follow notification removed');
        } catch (error) {
          console.error('Error removing follow notification:', error);
          // Don't fail the unfollow if notification removal fails
        }

      } else {
        // Following logic
        followUser({ following_id: id });

        // Create follow notification ONLY if it's not the user's own profile
        if (id !== currentUserId) {
          console.log('🔔 Creating follow notification for user:', id);

          try {
            await NotificationHelpers.createFollowNotification(
              id,           // Target user (recipient)
              currentUserId // Current user (sender/follower)
            );
            console.log('✅ Follow notification created successfully');
          } catch (notificationError) {
            console.error('❌ Failed to create follow notification:', notificationError);
            // Don't fail the follow action if notification fails
          }
        }
      }
    } catch (error) {
      console.error('Error in follow/unfollow process:', error);
    }
  };

  const handleBlockUser = () => {
    setShowOptionsModal(false);
    Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Heavy);

    if (isBlocked) {
      // Unblock flow
      Alert.alert(
        'Unblock User',
        `Unblock @${profile?.username}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Unblock',
            onPress: () => {
              setIsBlockingUser(true); // Show loading screen
              try {
                unblockUser({ blockedUserId: id }, {
                  onSuccess: async () => {
                    // Optimistic UI update
                    setIsBlocked(false);
                    setIsBlockingUser(false); // Hide loading screen
                    // Note: The blocks API will refetch posts query automatically

                    Toast.show({
                      type: 'success',
                      text1: 'User Unblocked',
                      text2: `@${profile?.username} has been unblocked`,
                      position: 'bottom',
                    });
                  },
                  onError: (error) => {
                    setIsBlockingUser(false); // Hide loading screen
                    console.error('Error unblocking user:', error);
                    Toast.show({
                      type: 'error',
                      text1: 'Error',
                      text2: 'Failed to unblock user',
                      position: 'bottom',
                    });
                  }
                });
              } catch (error) {
                setIsBlockingUser(false); // Hide loading screen
                console.error('Error in unblock handler:', error);
              }
            }
          }
        ]
      );
    } else {
      // Block flow
      Alert.alert(
        'Block User',
        `Are you sure you want to block @${profile?.username}? This will notify the moderation team which will review the user and you won't see any content from this user.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Block',
            style: 'destructive',
            onPress: () => {
              setIsBlockingUser(true); // Show loading screen
              try {
                blockUser({ blockedUserId: id }, {
                  onSuccess: async () => {
                    // Optimistic UI updates for immediate feedback
                    setIsBlocked(true);
                    setIsFollowing(false); // Blocking unfollows
                    setIsFriend(false);
                    setIsBlockingUser(false); // Hide loading screen

                    // The blocks API will refetch queries to sync with server state

                    Toast.show({
                      type: 'success',
                      text1: 'User Blocked',
                      text2: `@${profile?.username} has been blocked.`,
                      position: 'bottom',
                    });
                  },
                  onError: (error) => {
                    setIsBlockingUser(false); // Hide loading screen
                    console.error('Error blocking user:', error);
                    Toast.show({
                      type: 'error',
                      text1: 'Error',
                      text2: 'Failed to block user',
                      position: 'bottom',
                    });
                  },
                });
              } catch (error) {
                setIsBlockingUser(false); // Hide loading screen
                console.error('Error in block handler:', error);
              }
            }
          }
        ]
      );
    }
  };

  const handleReportUser = () => {
    setShowOptionsModal(false);
    Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Medium);

    Alert.alert(
      'Report User',
      `Report @${profile?.username}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          style: 'destructive',
          onPress: () => {
            // TODO: Implement report user functionality
            console.log('Reporting user:', id);
            Toast.show({
              type: 'success',
              text1: 'Report Submitted',
              text2: 'Thank you for helping keep Luvo safe',
              position: 'bottom',
            });
          }
        }
      ]
    );
  };

  const handleShareProfile = async () => {
    setShowOptionsModal(false);
    Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);

    // TODO: Implement share profile functionality
    // For now, just show a toast
    console.log('Sharing profile:', id);
    Toast.show({
      type: 'info',
      text1: 'Share Profile',
      text2: `Share @${profile?.username}'s profile`,
      position: 'bottom',
    });
  };

  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: false }
  );

  // Enhanced Post Item Component
  const PostItem = ({ item, index }: { item: any, index: number }) => {
    const postAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    useEffect(() => {
      Animated.parallel([
        Animated.timing(postAnim, {
          toValue: 1,
          duration: 400,
          delay: index * 50,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          delay: index * 50,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }),
      ]).start();
    }, []);

    return (
      <Animated.View
        style={[
          styles.postItem,
          {
            opacity: postAnim,
            transform: [
              { scale: scaleAnim },
              {
                translateY: postAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Pressable
          style={styles.postPressable}
          onPress={() => {
            Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
            router.push({
              pathname: '/profile/[userId]/[postId]',
              params: { userId: id, postId: item.id }
            });
          }}
        >
          <Image source={{ uri: item.photo_url || '' }} style={styles.postImage} />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.postGradient}
          />
        </Pressable>
      </Animated.View>
    );
  };

  return (
    <>
      <View style={styles.postsContainer}>
        <Stack.Screen
          options={{
            headerShown: true,
            headerBackButtonDisplayMode: 'minimal',
            headerTitle: 'Profile',
            headerTitleStyle: { fontSize: 20, fontWeight: 'bold' },
            headerStyle: { backgroundColor: "black" },
            headerLeft: () => (
              <Pressable 
                onPress={() => {
                  Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
                  // Always try to go back, if can't go back, go to home
                  if (router.canGoBack()) {
                    router.back();
                  } else {
                    router.replace('/(user)');
                  }
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="chevron-back" size={28} color={colors.text} />
              </Pressable>
            ),
            headerRight: () => (
              <Pressable onPress={() => {
                Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
                setShowOptionsModal(true);
              }}>
                <Entypo name='dots-three-horizontal' size={35} color={colors.text}/>
              </Pressable>
            ),
          }}
        />

        <Animated.FlatList
          data={isBlocked ? null : Array.isArray(posts) ? posts : []}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => <PostItem item={item} index={index} />}
          numColumns={3}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={[styles.container, { backgroundColor: "black" }]}>
              {/* Show blocked warning if blocked by profile owner */}
              {isBlockedByThem && (
                <View style={styles.blockedWarning}>
                  <Ionicons name="ban" size={48} color="#FF3B30" />
                  <Text style={[styles.blockedWarningText, { color: colors.text }]}>
                    You cannot view this profile
                  </Text>
                  <Text style={[styles.blockedWarningSubtext, { color: colors.text }]}>
                    This user has restricted access to their profile
                  </Text>
                </View>
              )}

              {/* Hide profile content if blocked by them */}
              {!isBlockedByThem && (
                <>
              {/* Profile Section */}
              <Animated.View
                style={[
                  styles.topStats,
                  {
                    transform: [{ scale: statsAnim }],
                    opacity: statsAnim,
                  }
                ]}
              >
                <BlurView intensity={20} tint="dark" style={styles.profileBlur}>
                  {profileLoading && (<ActivityIndicator color="rgba(106, 0, 205, 1)" />)}

                  <View style={styles.avatarContainer}>
                    <Avatar
                      size={120}
                      url={avatarUrl}
                      showButton={false}
                      onUpload={() => { }}
                    />
                  </View>

                  <View style={styles.credentials}>
                    <View style={styles.userInfo}>
                      <Text style={[styles.displayName, { color: colors.text }]}>
                        {profile?.display_name}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent' }}>
                        <Text style={[styles.username, { color: colors.text }]}>
                          @{profile?.username}
                        </Text>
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
                              resizeMode="contain"
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                      {/* Only show influence score if user has at least 5 posts */}
                      {posts && posts.length >= 5 && (
                        <Text style={styles.scoreText}>
                          {formatCount(influenceScore)} Influence
                        </Text>
                      )}
                      {profile?.bio && (
                        <View style={styles.bioContainer}>
                          <Text style={[styles.bio, { color: colors.text }]}>
                            {profile.bio}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* linked accounts */}
                    <View style={{ flexDirection: 'row', marginBottom: 10, }}>
                      {profile?.instagram && (
                        <TouchableOpacity
                          onPress={() => Linking.openURL(profile.instagram!)}
                          style={{ alignSelf: "flex-start", marginBottom: 12 }}
                        >
                          <Entypo name="instagram" size={26} color="#E1306C" />
                        </TouchableOpacity>
                      )}

                      {profile?.tiktok && (
                        <TouchableOpacity
                          onPress={() => Linking.openURL(profile.tiktok!)}
                          style={{ marginBottom: 12, marginLeft: profile.instagram ? 12 : 0, }}
                        >
                          <Ionicons name="logo-tiktok" size={26} color="#ffffffff" />
                        </TouchableOpacity>
                      )}
                    </View>
                    
                    {!isBlocked && (
                      <View style={styles.actionButtons}>
                        <Animated.View style={{ transform: [{ scale: followButtonAnim }] }}>
                          <Pressable
                            onPress={handleFollow}
                            style={[
                              styles.followButton,
                              isFollowing ? styles.followingButton : styles.notFollowingButton
                            ]}
                          >
                            <LinearGradient
                              colors={isFollowing ? ['transparent', 'transparent'] : ['rgba(106, 0, 205, 1)', '#b347d1']}
                              style={styles.buttonGradient}
                            >
                              <Text style={[
                                styles.followButtonText,
                                { color: isFollowing ? colors.text : 'white' }
                              ]}>
                                {isFollowing ? 'Following' : 'Follow'}
                              </Text>
                            </LinearGradient>
                          </Pressable>
                        </Animated.View>
                      </View>
                    )}
                    {/* Follow Button */}

                  </View>
                </BlurView>
              </Animated.View>
              
              {isBlocked ? (
                <Text style={{color:colors.text, alignSelf: 'center'}}>You blocked this user and cannot view their profile</Text>
              ) : (
                <>

              {/* Stats Section */}
              <Animated.View
                style={[
                  styles.followContainer,
                  {
                    transform: [{
                      translateY: statsAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [30, 0],
                      })
                    }],
                    opacity: statsAnim,
                  }
                ]}
              >
                <BlurView intensity={15} tint="dark" style={styles.statsBlur}>
                  <Pressable style={styles.statItem} onPress={handleFollowerList}>
                    <Text style={[styles.statNumber, { color: colors.text }]}>
                      {followersCount}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.text }]}>
                      Followers
                    </Text>
                  </Pressable>

                  <View style={[styles.statDivider, { backgroundColor: colors.text }]} />

                  <Pressable style={styles.statItem} onPress={handleFollowingList}>
                    <Text style={[styles.statNumber, { color: colors.text }]}>
                      {following?.length || 0}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.text }]}>
                      Following
                    </Text>
                  </Pressable>

                  <View style={[styles.statDivider, { backgroundColor: colors.text }]} />

                  <View style={styles.statItem}>
                    <Text style={[styles.statNumber, { color: colors.text }]}>
                      {posts?.length || 0}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.text }]}>
                      Posts
                    </Text>
                  </View>
                </BlurView>
              </Animated.View>

              {/* Fashion Compatibility Section */}
              {session?.user?.id !== id && (
                <Animated.View
                  style={[
                    {
                      transform: [{
                        translateY: statsAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [30, 0],
                        })
                      }],
                      opacity: statsAnim,
                    }
                  ]}
                >
                  {/* Loading state */}
                  {compatibilityLoading && (
                    <BlurView intensity={15} tint="dark" style={styles.compatibilityCard}>
                      <View style={styles.compatibilityLoading}>
                        <ActivityIndicator size="small" color="rgba(106, 0, 205, 1)" />
                        <Text style={[styles.loadingText, { color: colors.text }]}>
                          Analyzing fashion compatibility...
                        </Text>
                      </View>
                    </BlurView>
                  )}

                  {!compatibilityLoading && compatibility && (
                    <FashionCompatibility
                      score={compatibility.score}
                      breakdown={compatibility.breakdown}
                      insights={compatibility.insights}
                      onPress={showDetailedCompatibility}
                    />
                  )}

                  {/* Show when NO compatibility data */}
                  {!compatibilityLoading && !compatibility && (
                    <BlurView intensity={15} tint="dark" style={styles.compatibilityCard}>
                      <View style={styles.noCompatibilityContainer}>
                        <Ionicons name="shirt-outline" size={40} color="rgba(106, 0, 205, 1)" />
                        <Text style={[styles.noCompatibilityTitle, { color: colors.text }]}>
                          Fashion DNA Missing
                        </Text>
                        <Text style={[styles.noCompatibilityText, { color: colors.text }]}>
                          {!targetUserDNA
                            ? `${profile?.display_name} needs fashion DNA to see compatibility`
                            : "You need to analyze your fashion DNA first"
                          }
                        </Text>

                        <View style={styles.ctaButtons}>
                          {!targetUserDNA ? (
                            <View style={styles.targetUserActions}>
                              <Text style={[styles.noCompatibilityText, { color: colors.text, marginBottom: 15 }]}>
                                {profile?.display_name} has {posts?.length || 0} posts with style tags
                              </Text>

                              <TouchableOpacity
                                style={styles.ctaButton}
                                onPress={handleGenerateTargetUserDNA}
                              >
                                <LinearGradient
                                  colors={['rgba(106, 0, 205, 1)', '#b347d1']}
                                  style={styles.ctaButtonGradient}
                                >
                                  <Text style={styles.ctaButtonText}>
                                    Generate {profile?.display_name}'s Fashion DNA
                                  </Text>
                                </LinearGradient>
                              </TouchableOpacity>

                              <Text style={[styles.helperText, { color: colors.text }]}>
                                This will analyze their style based on their posts
                              </Text>
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={styles.ctaButton}
                              onPress={() => {
                                Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
                                router.push('/(user)/account/fashionDNA');
                              }}
                            >
                              <LinearGradient
                                colors={['rgba(106, 0, 205, 1)', '#b347d1']}
                                style={styles.ctaButtonGradient}
                              >
                                <Text style={styles.ctaButtonText}>Analyze My Style</Text>
                              </LinearGradient>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    </BlurView>
                  )}
                </Animated.View>
              )}

              {/* Posts Header */}
              <View style={styles.postsHeader}>
                <MaterialIcons name="grid-on" size={24} color={colors.text} />
                <Text style={[styles.postsHeaderText, { color: colors.text }]}>
                  Posts
                </Text>
              </View>
                </>
              )}
              </>
              )}
            </View>
          }
          contentContainerStyle={styles.flatListContent}
        />

        {/* Options Modal */}
        <Modal
          visible={showOptionsModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowOptionsModal(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => {
              Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
              setShowOptionsModal(false);
            }}
          >
            <BlurView intensity={80} tint="dark" style={styles.modalContainer}>
              <Pressable onPress={(e) => e.stopPropagation()}>
                <View style={styles.modalContent}>
                  <View style={styles.modalHeader}>
                    <Text style={[styles.modalTitle, { color: colors.text }]}>
                      @{profile?.username}
                    </Text>
                  </View>

                  {/* Share Option */}
                  {/* <TouchableOpacity
                    style={styles.modalOption}
                    onPress={handleShareProfile}
                  >
                    <Ionicons name="share-outline" size={24} color={colors.text} />
                    <Text style={[styles.modalOptionText, { color: colors.text }]}>
                      Share Profile
                    </Text>
                  </TouchableOpacity> */}

                  {/* Report Option */}
                  {/* <TouchableOpacity
                    style={styles.modalOption}
                    onPress={handleReportUser}
                  >
                    <Ionicons name="flag-outline" size={24} color="#FFA500" />
                    <Text style={[styles.modalOptionText, { color: '#FFA500' }]}>
                      Report
                    </Text>
                  </TouchableOpacity> */}

                  {/* Block/Unblock Option */}
                  <TouchableOpacity
                    style={styles.modalOption}
                    onPress={handleBlockUser}
                  >
                    <Ionicons
                      name={isBlocked ? "checkmark-circle-outline" : "ban-outline"}
                      size={24}
                      color={isBlocked ? "#4CAF50" : "#FF3B30"}
                    />
                    <Text style={[styles.modalOptionText, {
                      color: isBlocked ? "#4CAF50" : "#FF3B30"
                    }]}>
                      {isBlocked ? 'Unblock' : 'Block'}
                    </Text>
                  </TouchableOpacity>

                  {/* Cancel Button */}
                  <TouchableOpacity
                    style={[styles.modalOption, styles.modalCancelOption]}
                    onPress={() => {
                      Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
                      setShowOptionsModal(false);
                    }}
                  >
                    <Text style={[styles.modalCancelText, { color: colors.text }]}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                </View>
              </Pressable>
            </BlurView>
          </Pressable>
        </Modal>

        {/* Loading Modal */}
        <Modal
          visible={isBlockingUser}
          transparent={true}
          animationType="fade"
        >
          <View style={styles.loadingOverlay}>
            <BlurView intensity={90} tint="dark" style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#b347d1" />
            </BlurView>
          </View>
        </Modal>
      </View >
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: 'transparent'
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 300,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 0,
    backgroundColor: 'transparent'
  },
  crownContainer: {
    position: 'absolute',
    alignSelf: 'center',
    top: -20,
    zIndex: 1,
    backgroundColor: 'transparent',
  },
  crownAnimation: {
    width: 180,
    height: 180,
    backgroundColor: 'transparent',
  },
  crownImage: {
    width: 180,
    height: 180,
    resizeMode: 'contain',
    backgroundColor: 'transparent',
  },
  topStats: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 40,
    marginTop: 70,
    backgroundColor: 'transparent',
  },
  profileBlur: {
    borderRadius: 25,
    overflow: 'hidden',
    padding: 25,
    alignItems: 'center',
    minWidth: width * 0.9,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 20,
    backgroundColor: 'transparent',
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
  credentials: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    width: '100%',
  },
  userInfo: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    marginBottom: 20,
  },
  displayName: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
    backgroundColor: 'transparent',
  },
  username: {
    fontSize: 18,
    fontWeight: '500',
    opacity: 0.7,
    marginBottom: 12,
  },
  bioContainer: {
    backgroundColor: 'transparent',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  bio: {
    fontSize: 16,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 22,
    backgroundColor: 'transparent',
  },
  actionButtons: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    alignItems: 'center',
    gap: 15,
  },
  followButton: {
    borderRadius: 15,
    overflow: 'hidden',
    minWidth: 120,
    backgroundColor: 'transparent',
  },
  notFollowingButton: {
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  followingButton: {
    borderWidth: 2,
    borderColor: 'rgba(106, 0, 205, 1)',
    backgroundColor: 'transparent',
  },
  buttonGradient: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderRadius: 25,
  },
  followButtonText: {
    fontSize: 16,
    fontWeight: '600',
    backgroundColor: 'transparent',
  },
  friendButton: {
    borderRadius: 25,
    overflow: 'hidden',
    width: 70,
    height: 50,
    backgroundColor: 'transparent',
  },
  friendActiveButton: {
    borderWidth: 2,
    borderColor: 'rgba(106, 0, 205, 1)',
    backgroundColor: 'transparent',
  },
  friendInactiveButton: {
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    width: 70,
    height: 50,
    backgroundColor: 'transparent',
  },
  followContainer: {
    backgroundColor: 'transparent',
    marginVertical: 25,
  },
  statsBlur: {
    borderRadius: 20,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 10,
    backgroundColor: 'transparent',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.7,
    backgroundColor: 'transparent',
  },
  statDivider: {
    width: 1,
    height: 30,
    opacity: 0.3,
  },
  postsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 15,
    paddingHorizontal: 5,
    backgroundColor: 'transparent',
  },
  postsHeaderText: {
    fontSize: 18,
    fontWeight: '600',
  },
  topButton: {
    marginHorizontal: 10,
    padding: 5,
  },
  postsContainer: {
    flex: 1,
    backgroundColor: "black"
  },
  flatListContent: {
    paddingBottom: 100,
  },
  postItem: {
    width: '33.33%',
    aspectRatio: 0.75,
    padding: 1,
  },
  postPressable: {
    flex: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  postGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '30%',
  },
  compatibilityCard: {
    borderRadius: 20,
    overflow: 'hidden',
    padding: 20,
    marginVertical: 15,
    alignItems: 'center',
  },
  compatibilityLoading: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    opacity: 0.7,
  },
  noCompatibilityContainer: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  noCompatibilityTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 15,
    marginBottom: 8,
    textAlign: 'center',
  },
  noCompatibilityText: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 15,
  },
  ctaButtons: {
    backgroundColor: 'transparent',
    width: '100%',
  },
  targetUserActions: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    width: '100%',
  },
  ctaButton: {
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 10,
    width: '100%',
  },
  ctaButtonGradient: {
    paddingVertical: 15,
    paddingHorizontal: 25,
    alignItems: 'center',
  },
  ctaButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  helperText: {
    fontSize: 12,
    opacity: 0.6,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  scoreText: {
    color: '#F59E0B',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    borderRadius: 20,
    overflow: 'hidden',
    width: width * 0.85,
    maxWidth: 400,
  },
  modalContent: {
    backgroundColor: 'transparent',
    padding: 20,
  },
  modalHeader: {
    backgroundColor: 'transparent',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  modalOptionText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 15,
  },
  modalCancelOption: {
    marginTop: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  blockedWarning: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: 'transparent',
  },
  blockedWarningText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    textAlign: 'center',
  },
  blockedWarningSubtext: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 8,
    textAlign: 'center',
  },
  loadingOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  loadingContainer: {
    padding: 30,
    borderRadius: 32,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 150,
  },
  blockLoadingText: {
    marginTop: 15,
    fontSize: 16,
    fontWeight: '600',
  },
});