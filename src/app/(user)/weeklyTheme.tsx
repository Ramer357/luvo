import { ActivityIndicator, StyleSheet, Dimensions, Image, FlatList, ScrollView, TouchableOpacity, TouchableWithoutFeedback, Animated, Easing, RefreshControl, Modal } from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { AntDesign, Feather, Ionicons, MaterialIcons, Octicons } from '@expo/vector-icons';
import post from '../post';
import useSavePost, { useGetSaved, useUnSavePost } from '@/api/saved';
import * as Haptics from 'expo-haptics';
import WeeklyThemePopup from '../weeklyPopUp';
import { getCurrentTheme } from '@/constants/weeklyThemes';
import { BlurView } from 'expo-blur';
import LottieView from 'lottie-react-native';
import Post from '@/components/Post';
import Colors from '@/constants/Colors';
import UserComponent from '@/components/UserComponent';
import { Tables } from '@/types/types';
import { LinearGradient } from 'expo-linear-gradient';

type Profile = Tables<'profiles'>;
type PostType = Tables<"posts">
type PostWithProfile = PostType & {profiles: Profile};

export default function WeeklyTheme() {
  const router = useRouter();
  const { session, profile, isAdmin } = useAuth();
  const [posts, setPosts] = useState<PostWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [swiperKey, setSwiperKey] = useState(0);
  const supabaseUrl = 'https://dnypqbxkdjvxgnxykhia.supabase.co';
  const [likedPosts, setLikedPosts] = useState<{ [key: string]: boolean }>({});
  const [upvotedPosts, setUpvotedPosts] = useState<{ [key: string]: boolean }>({});
  const [downvotedPosts, setDownvotedPosts] = useState<{ [key: string]: boolean }>({});
  // const [savedPosts, setSavedPosts] = useState<{ [key: string]: boolean }>({});
  const [updatePending, setUpdatePending] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const { mutate: savePost } = useSavePost();
  const { mutate: unsavePost } = useUnSavePost();
  const { data: savedPosts, error } = useGetSaved();
  const [refreshing, setRefreshing] = useState(false);
  const [leaderboardVisible, setLeaderboardVisible] = useState(false);
  const lastThemeRef = useRef(getCurrentTheme());

  useEffect(() => {
    const channel = supabase
      .channel('public:posts')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'posts',
        },
        (payload) => {
          setPosts(prev =>
            prev.map(post =>
              post.id === payload.new.id
                ? { ...post, upVote: payload.new.upVote, downVote: payload.new.downVote }
                : post
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const getAvatarUrl = (avatarPath: string) => {
    if (!avatarPath) return 'https://ui-avatars.com/api/?name=User';
    if (avatarPath.startsWith('http')) return avatarPath;
    return `${supabaseUrl}/storage/v1/object/public/avatars/${avatarPath}`;
  };

  const DOUBLE_TAP_DELAY = 300; // milliseconds
  let lastTap = 0;

  const handleDoubleTapLike = (postId: string, currentLikes: number | null) => {
    const now = Date.now();
    if (now - lastTap < DOUBLE_TAP_DELAY) {
      triggerHeartAnimation(); // show animation
      handleLike(postId, currentLikes); // like logic
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    lastTap = now;
  };


  const cards = useMemo(() => {
    return posts.map((post, index) => ({
      ...post,
      uniqueKey: post.id ? `post-${post.id}` : `fallback-${index}`,
    }));
  }, [posts]);

  const triggerHeartAnimation = () => {
    scaleAnim.setValue(0);
    opacityAnim.setValue(1);

    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 700,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleUpvote = async (postId: string, currentCount: number | null) => {
    if (updatePending) return;

    const alreadyUpvoted = upvotedPosts[postId];
    const safeCount = currentCount ?? 0;
    const newCount = alreadyUpvoted ? Math.max(safeCount - 1, 0) : safeCount + 1;

    const updatedUpvotedPosts = { ...upvotedPosts, [postId]: !alreadyUpvoted };
    setUpvotedPosts(updatedUpvotedPosts);
    await AsyncStorage.setItem('upvotedPosts', JSON.stringify(updatedUpvotedPosts));

    setPosts(prev =>
      prev.map(post =>
        post.id === postId ? { ...post, upVote: newCount } : post
      )
    );

    setUpdatePending(true);
    const { error } = await supabase
      .from('posts')
      .update({ upVote: newCount })
      .eq('id', postId);
    setUpdatePending(false);

    if (error) {
      setUpvotedPosts(prev => ({ ...prev, [postId]: alreadyUpvoted }));
      setPosts(prev =>
        prev.map(post =>
          post.id === postId ? { ...post, upVote: safeCount } : post
        )
      );
      await AsyncStorage.setItem('upvotedPosts', JSON.stringify({ ...upvotedPosts, [postId]: alreadyUpvoted }));
    }
  };

  const leaderboard = useMemo(() => {
    const userMap: { [userId: string]: {profile: Profile, score: number } } = {};
    posts.forEach(post => {
      const userId = post.profiles?.id || 'unknown';
      if (!userMap[userId]) {
        userMap[userId] = {
          profile: post.profiles,
          score: 0,
        };
      }
      userMap[userId].score += post.likes_count ? post.likes_count : 0;
    });
    return Object.values(userMap)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10); // top 10
  }, [posts]);

  const handleDownvote = async (postId: string, currentCount: number | null) => {
    if (updatePending) return;

    const alreadyDownvoted = downvotedPosts[postId];
    const safeCount = currentCount ?? 0;
    const newCount = alreadyDownvoted ? Math.max(safeCount - 1, 0) : safeCount + 1;

    const updatedDownvotedPosts = { ...downvotedPosts, [postId]: !alreadyDownvoted };
    setDownvotedPosts(updatedDownvotedPosts);
    await AsyncStorage.setItem('downvotedPosts', JSON.stringify(updatedDownvotedPosts));

    setPosts(prev =>
      prev.map(post =>
        post.id === postId ? { ...post, downVote: newCount } : post
      )
    );

    setUpdatePending(true);
    const { error } = await supabase
      .from('posts')
      .update({ downVote: newCount })
      .eq('id', postId);
    setUpdatePending(false);

    if (error) {
      setDownvotedPosts(prev => ({ ...prev, [postId]: alreadyDownvoted }));
      setPosts(prev =>
        prev.map(post =>
          post.id === postId ? { ...post, downVote: safeCount } : post
        )
      );
      await AsyncStorage.setItem('downvotedPosts', JSON.stringify({ ...downvotedPosts, [postId]: alreadyDownvoted }));
    }
  };

  function timeSince(dateString: string): string {
    if (!dateString) return 'unknown date';

    const createdAt = new Date(dateString);
    if (isNaN(createdAt.getTime())) return 'invalid date';

    const now = new Date();
    const seconds = Math.floor((now.getTime() - createdAt.getTime()) / 1000);

    const intervals = [
      { label: 'year', seconds: 31536000 },
      { label: 'month', seconds: 2592000 },
      { label: 'day', seconds: 86400 },
      { label: 'hour', seconds: 3600 },
      { label: 'minute', seconds: 60 },
      { label: 'second', seconds: 1 },
    ];

    for (let interval of intervals) {
      const count = Math.floor(seconds / interval.seconds);
      if (count >= 1) {
        const plural = count > 1 ? 's' : '';
        return `${count} ${interval.label}${plural} ago`;
      }
    }

    return 'just now';
  }

  useEffect(() => {
  const checkAndResetWeeklyTheme = async () => {
    const currentTheme = getCurrentTheme();
    if (lastThemeRef.current !== currentTheme) {
      // Week has changed, delete all weekly theme posts
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('is_weekly_theme', true);
      if (!error) {
        setPosts([]); // Clear posts in UI
        lastThemeRef.current = currentTheme;
        Toast.show({ type: 'success', text1: 'Weekly theme reset!' });
      } else {
        Toast.show({ type: 'error', text1: 'Failed to reset weekly theme.' });
      }
    }
  };

  // Check on mount and whenever the theme changes
  checkAndResetWeeklyTheme();
  // Optionally, check periodically (e.g., every hour)
  const interval = setInterval(checkAndResetWeeklyTheme, 60 * 60 * 1000); // every hour
  return () => clearInterval(interval);
}, []);

  useEffect(() => {
    const loadLikedPosts = async () => {
      const stored = await AsyncStorage.getItem('likedPosts');
      if (stored) {
        setLikedPosts(JSON.parse(stored));
      }
    };

    loadLikedPosts();
  }, []);

  useEffect(() => {
  const deleteOldPosts = async () => {
    // Get ISO string for 7 days ago
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { error } = await supabase
      .from('posts')
      .delete()
      .lt('created_at', sevenDaysAgo); // delete where created_at < 7 days ago
    if (error) {
      console.error('Failed to delete old posts:', error.message);
    }
  };

  deleteOldPosts();
}, []);

  function shuffleArray(array: any[]) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  const fetchPosts = async () => {
    const { data, error } = await supabase
      .from('posts')
      .select('*, profiles(id,username, avatar_url)')
      .eq('is_weekly_theme', true)
      .order('created_at', { ascending: false });

    if (!error) {
      setPosts(shuffleArray(data || []));
      // setPosts(data || []);
      setLoading(false);
    } else {
      console.log('Error fetching posts:', error);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPosts()
      .then(() => setRefreshing(false))
      .catch(() => setRefreshing(false));
  }, []);

  const handleLike = async (postId: string, currentCount: number | null) => {
    if (updatePending) return;

    const alreadyLiked = likedPosts[postId];
    const safeCount = currentCount ?? 0;
    const newCount = alreadyLiked ? Math.max(safeCount - 1, 0) : safeCount + 1;

    const updatedLikedPosts = { ...likedPosts, [postId]: !alreadyLiked };
    setLikedPosts(updatedLikedPosts);
    await AsyncStorage.setItem('likedPosts', JSON.stringify(updatedLikedPosts));

    setPosts(prev =>
      prev.map(post =>
        post.id === postId ? { ...post, likes: newCount } : post
      )
    );

    setUpdatePending(true);
    const { error } = await supabase
      .from('posts')
      .update({ likes_count: newCount })
      .eq('id', postId);
    setUpdatePending(false);

    if (error) {
      console.error('Failed to update likes:', error.message);
      // Revert
      setLikedPosts(prev => ({ ...prev, [postId]: alreadyLiked }));
      setPosts(prev =>
        prev.map(post =>
          post.id === postId ? { ...post, likes: safeCount } : post
        )
      );
      await AsyncStorage.setItem('likedPosts', JSON.stringify({ ...likedPosts, [postId]: alreadyLiked }));
    }
  };


  const handleSave = (post: any) => {
    if (savedPosts?.some((item) => item.post_id === post.id)) {
      unsavePost({ post_id: post.id });
    };
    savePost({ post_id: post.id });

  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#8900b9" />
      </View>
    );
  }

  if (!posts.length) {
    return (
      <View style={styles.center}>
        <Text style={{ color: 'white' }}>No posts found.</Text>
      </View>
    );
  }
  console.warn(leaderboard[0]);
  return (

    <View style={styles.container}>
      <Modal
        visible={leaderboardVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setLeaderboardVisible(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'transparent',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <View style={{
            backgroundColor: '#222',
            borderRadius: 20,
            padding: 24,
            width: '85%',
            maxHeight: '80%',
            alignItems: 'center',
            shadowColor: '#8900b9',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.5,
            shadowRadius: 10
          }}>
            <Text style={{ color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 16 }}>
              Top Snatchers
            </Text>
            {leaderboard.map((user, idx) => (
              <View
                key={user.profile.username}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: 12,
                  backgroundColor: 'transparent',
                  position: 'relative',
                }}
              >
                <Text style={{ color: '#fff', fontSize: 18, width: 28 }}>{idx + 1}.</Text>
                <View style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent' }}>
                  {idx === 0 && (
                    <LottieView
                      source={require('@assets/animations/sparkleAnimation.json')}
                      autoPlay
                      loop
                      style={{
                        position: 'absolute',
                        width: 90,
                        height: 90,
                        left: -28,
                        top: -23,
                        zIndex: 1,
                      }}
                    />
                  )}
                  <Image
                    source={{ uri: user.profile.avatar_url || '' }}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      marginRight: 10,
                      borderWidth: idx === 0 ? 2 : 0,
                      borderColor: idx === 0 ? 'gold' : 'transparent',
                      zIndex: 2,
                    }}
                  />
                </View>
                <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold', marginRight: 10 }}>{user.profile.username}</Text>
                <Text style={{ color: '#fff', fontSize: 18 }}>{user.score} points</Text>
              </View>
            ))}
            <TouchableOpacity onPress={() => setLeaderboardVisible(false)} style={{ marginTop: 18 }}>
              <Text style={{ color: '#8900b9', fontSize: 18, fontWeight: 'bold' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <WeeklyThemePopup />
      {/* <BlurView
        intensity={75}
        tint="dark"
        style={{
          position: 'absolute',
          top: 0,
          width: '107%',
          height: '7%',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          paddingVertical: 10,
          borderRadius: 18,
          overflow: 'hidden',
          backgroundColor: 'rgba(201, 59, 252, 0.59)',
          zIndex: 2,
        }}
      >
        <TouchableOpacity style={{ justifyContent: 'center', alignItems: 'center', marginTop: 13 }}
          onPress={() => setLeaderboardVisible(true)}>
          <Feather name='menu' color={'white'} />
          <Text style={{
            color: '#fff',
            fontSize: 15,
            fontWeight: 'bold',
            letterSpacing: 1,
            marginTop: 2,
          }}>
            This week's themes: {getCurrentTheme()}
          </Text>
        </TouchableOpacity>
      </BlurView> */}
        <View style={styles.themeContainer}>
          <LinearGradient
            colors={[Colors.light.tint, 'rgba(0, 102, 204, 0.4)' ]}
            end ={{x: 0.2, y: 2}}
            style={{...StyleSheet.absoluteFillObject, borderRadius: 20}}
          />
        <View style={styles.themeHeader}>
          <View style={styles.themeWeek}>
            <Feather name='calendar' color={'white'} size={18} style={{marginRight: 12, fontWeight: '600'}} />
            <Text style={{fontSize: 16, fontWeight: '600'}}>Week 24</Text>
          </View>
          <View style={{backgroundColor: 'transparent', flexDirection: 'row', justifyContent: 'center', alignItems: "center", height: 24, alignSelf: 'center'}}>
            <Ionicons name='trophy-outline' color={'yellow'} size={18} style={{marginRight: 8}} />
            <Text style={{fontSize: 16, fontWeight: '500'}}>OOTW</Text>
          </View>
        </View>
        <View style={styles.themeTitle}>
          <Text style={{fontSize: 24, fontWeight: '500', marginTop: 16}}>{getCurrentTheme()}</Text>
          <Text style={{marginTop: 16, fontSize: 15}}>Share your best {getCurrentTheme()} outfits and compete for outfit of the week!</Text>
        </View>
        <View style={styles.currentWinner}>
          <UserComponent user={leaderboard[0].profile } avatarSize={40} usernameFontSize={24} weeklyTheme likes={leaderboard[0].score} />
          <Ionicons name='trophy-outline' color={'yellow'} size={24} style={{marginRight: 8}} />
        </View>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingTop: 65, paddingBottom: 90, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {posts.map((post) => (
          <Post key={post.id} post={post} avatarSize={56} usernameFontSize={24}  />
          // <View key={post.id?.toString() ?? Math.random().toString()} style={styles.card}>
          //   <View style={styles.cardHeader}>
          //     <Image
          //       source={{ uri: getAvatarUrl(post.profiles?.avatar_url) }}
          //       style={styles.avatar}
          //     />
          //     <Text style={styles.profileName}>{post.profiles?.username || 'Unknown'}</Text>
          //   </View>
          //   <TouchableWithoutFeedback onPress={() => handleDoubleTapLike(post.id, post.likes ?? 0)}>
          //     <Image
          //       source={{ uri: post.photo_url }}
          //       style={styles.image}
          //       resizeMode="cover"
          //     />
          //   </TouchableWithoutFeedback>
          //   <Text style={styles.bio}>{post.bio}</Text>
          //   <View style={{
          //     flexDirection: 'row',
          //     justifyContent: 'center',
          //     alignItems: 'center',
          //     width: '100%',
          //     height: 30,
          //     marginVertical: 10,
          //     backgroundColor: "transparent"
          //   }}>
          //     {/* Upvote Button */}
          //     <TouchableOpacity
          //       onPress={() => {
          //         Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          //         handleUpvote(post.id, post.upvotes);
          //       }}
          //       style={[styles.voteButton, { backgroundColor: 'green' }]}
          //     >
          //       <Ionicons name="arrow-up" size={30} color="#fff" />
          //     </TouchableOpacity>

          //     <Text style={[styles.voteCount, { color: 'green', marginHorizontal: 8 }]}>
          //       {post.upVote ?? 0}
          //     </Text>

          //     {/* Downvote Button */}
          //     <TouchableOpacity
          //       onPress={() => {
          //         Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          //         handleDownvote(post.id, post.downvotes);
          //       }}
          //       style={[styles.voteButton, { backgroundColor: 'red', marginLeft: 20 }]}
          //     >
          //       <Ionicons name="arrow-down" size={30} color="#fff" />
          //     </TouchableOpacity>

          //     <Text style={[styles.voteCount, { color: 'red', marginHorizontal: 8 }]}>
          //       {post.downVote ?? 0}
          //     </Text>

          //     {/* Save Button */}
          //     <TouchableOpacity onPress={() => handleSave(post)} style={{ marginLeft: 20 }}>
          //       <MaterialIcons
          //         name={savedPosts?.some(item => item.post_id === post.id) ? 'bookmark' : 'bookmark-outline'}
          //         size={30}
          //         color={savedPosts?.some(item => item.post_id === post.id) ? '#8900b9' : '#fff'}
          //       />
          //     </TouchableOpacity>
          //   </View>
          //   <Text style={styles.timeText}>{timeSince(post.created_at)}</Text>
          // </View>
        ))}
      </ScrollView>
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    marginTop: 105,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent'
  },
  currentWinner:{
    backgroundColor: 'rgba(204, 204, 204, 0.2)',
    padding: 12,
    borderRadius: 12,
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  themeContainer:{
    top: 40,
    backgroundColor: Colors.light.tint,
    width: '90%',
    aspectRatio: 1.35,
    borderRadius: 20,
    padding: 24,
  },
  themeTitle:{
    backgroundColor: 'transparent',
  },
  themeWeek:{
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    // margin: 24,
    height: '100%'
  },
  themeHeader:{
    backgroundColor: 'transparent',
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: 'auto',
    // padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  separator: {
    marginVertical: 30,
    height: 1,
    width: '80%',
  },
  center: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    marginBottom: 50,
    backgroundColor: '#222',
    borderRadius: 16,
    alignItems: 'center',
    padding: 20,
    width: width * 1,
    height: width * 1.9,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  image: {
    width: '105%',
    height: '90%',
    borderRadius: 12,
    marginBottom: 16,
  },
  bio: {
    color: 'white',
    fontSize: 18,
    alignSelf: "flex-start"
  },
  link: {
    color: '#8900b9',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
    marginTop: 30,
    left: 25,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 10,
    backgroundColor: '#ccc',
  },
  profileName: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 26,
  },
  timeText: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '500',
    fontStyle: 'italic',
    bottom: 80,
  },
  badgeWrapper: {
    alignSelf: 'flex-start',
    backgroundColor: '#222',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.5,
    shadowRadius: 2,
    elevation: 3,
    marginLeft: 55,
    marginRight: 20,
  },
  voteButton: {
    width: 40,
    height: 40,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  voteCount: {
    fontSize: 20,
    fontWeight: 'bold',
    marginHorizontal: 8,
  },
});
