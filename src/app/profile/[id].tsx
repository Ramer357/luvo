import { StyleSheet, Image, TouchableOpacity, useColorScheme, Alert, Pressable, Modal, Platform, Appearance, ActivityIndicator, FlatList, ScrollView, Dimensions, Animated, Linking } from 'react-native';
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
import * as Haptic from 'expo-haptics';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Tables } from '@/types/database.types';
import { useGetFashionDNA, useGetCompatibility, generateFashionDNAForUser } from '@/api/fashionDNA';
import FashionCompatibility from '@/components/FashionCompatibility';
import { NotificationHelpers } from '@/api/notificationAPI';
import Toast from 'react-native-toast-message';

const { width, height } = Dimensions.get('window');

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

type Profile = Tables<'profiles'>;

export default function ProfilePage() {
  const { id: idString } = useLocalSearchParams();
  const id = typeof idString === 'string' ? idString : Array.isArray(idString) ? idString[0] : ''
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

  useEffect(() => {
    setIsFriend(!!isFriendQuery);
  }, [isFriendQuery])

  useEffect(() => {
    setBothFollow((!!iFollowTarget && !!targetFollowsMe));
  }, [iFollowTarget, targetFollowsMe]);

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
        .select('id, user_id, upVote, downVote, profiles(username, avatar_url)');

      if (!error && Array.isArray(data)) {
        setAllPosts(
          data.map((post) => ({
            ...post,
            user_id: post.user_id ?? '', // <-- ensure it's always a string
            upVote: post.upVote ?? 0,
            downVote: post.downVote ?? 0,
            profiles: Array.isArray(post.profiles) ? post.profiles[0] : post.profiles,
          }))
        );
      }
    };

    fetchAllPosts();
  }, []);

  const totalLikes = posts?.reduce((sum, post) => sum + (post.likes_count ?? 0), 0) ?? 0;
  const followersCount = followers?.length ?? 0;
  const numberOfPosts = posts?.length ?? 1;

  const followers1 = followers?.length ?? 0;

  // Average likes per post
  const avgLikes = numberOfPosts > 0 ? totalLikes / numberOfPosts : 0;

  // Engagement rate = avgLikes / followers (if any followers)
  const engagementRate = followers1 > 0 ? avgLikes / followers1 : avgLikes;

  // Influence score balances reach (followers) with engagement
  const influenceScore = (engagementRate * 0.6 + avgLikes * 0.4) * Math.log10(followers1 + 10);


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

  const handleAddFriend = () => {
    if (bothFollow) {
      Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Rigid);

      // Animate button
      Animated.sequence([
        Animated.timing(buttonScaleAnim, {
          toValue: 0.9,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(buttonScaleAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();

      setIsFriend((prev) => !prev);
      if (isFriend) {
        try {
          removeFriend({ userId: id });
        } catch (e) {
          console.warn(e);
          setIsFriend(true);
        }
      }
      else {
        try {
          addFriend({ userId: id });
        } catch (e) {
          console.warn(e);
          setIsFriend(false);
        }
      }
    }
    else {
      Alert.alert('You do not both follow each other!', 'In order to be close friends, you both need to follow each other.');
    }
  }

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
            router.push({ pathname: '/(user)/account/[id]', params: { id: item.id } });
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
            headerBackVisible: true,
            headerBackButtonDisplayMode: 'minimal',
            headerTitle: 'Profile',
            headerTitleStyle: { fontSize: 20, fontWeight: 'bold' },
            headerStyle: { backgroundColor: "black" },
          }}
        />

        <Animated.FlatList
          data={Array.isArray(posts) ? posts : []}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => <PostItem item={item} index={index} />}
          numColumns={3}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={[styles.container, { backgroundColor: "black"}]}>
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
                    <View style={styles.leaderBadge}>
                      <TouchableOpacity
                        onPress={() => {
                          Toast.show({
                            type: 'info',
                            text1: 'Outfit Clash Winner',
                            text2: "This is the winner of this week's outfit clash.",
                            position: 'bottom',
                            visibilityTime: 2000,
                          });
                        }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <MaterialIcons name="emoji-events" size={20} color="#FFD700" />
                      </TouchableOpacity>
                    </View>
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

                    {/*linked accounts*/}
                    <View style={{ flexDirection: 'row', marginBottom: 10, }}>
                      {profile.instagram && (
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

                    {/* Action Buttons */}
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

                      {/* <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                        <Pressable
                          onPress={handleAddFriend}
                          style={[
                            styles.friendButton,
                            isFriend ? styles.friendActiveButton : styles.friendInactiveButton
                          ]}
                        >
                          <LinearGradient
                            colors={isFriend ? ['transparent', 'transparent'] : ['rgba(106, 0, 205, 1)', '#b347d1']}
                            style={styles.buttonGradient}
                          >
                            {isFriend ? (
                              <FontAwesome5 name='user-friends' size={22} color={'rgba(106, 0, 205, 1)'} />
                            ) : (
                              <Octicons name='person-add' size={22} color={'white'} />
                            )}
                          </LinearGradient>
                        </Pressable>
                      </Animated.View> */}
                    </View>
                  </View>
                </BlurView>
              </Animated.View>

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
                      {followers?.length || 0}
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
            </View>
          }
          contentContainerStyle={styles.flatListContent}
        />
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
});