import { ActivityIndicator, StyleSheet, Dimensions, Image, FlatList, ScrollView, TouchableOpacity, TouchableWithoutFeedback, Animated, Easing, RefreshControl } from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useAuth } from '@/providers/AuthProvider';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import post from '../post';
import useSavePost, { useGetSaved, useUnSavePost } from '@/api/saved';
import * as Haptics from 'expo-haptics';
import Post from '@/components/Post';
import { Tables } from '@/types/types';
import LottieView from 'lottie-react-native';
import { useHeartAnimation } from '@components/useHeartAnimation';

type PostType = Tables<'posts'>;
type Profile = Tables<'profiles'>
type PostWithProfile = PostType & { profiles: Profile };

export default function TabOneScreen() {
  const router = useRouter();
  // const { session, profile, isAdmin } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [swiperKey, setSwiperKey] = useState(0);
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const [likedPosts, setLikedPosts] = useState<{ [key: string]: boolean }>({});
  // const [savedPosts, setSavedPosts] = useState<{ [key: string]: boolean }>({});
  const [updatePending, setUpdatePending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const { mutate: savePost } = useSavePost();
  const { mutate: unsavePost } = useUnSavePost();
  const { data: savedPosts, error } = useGetSaved();
  const navigation = useNavigation() as BottomTabNavigationProp<any>;
  const scrollRef = useRef<ScrollView>(null);
  const { showHeartAnimation, setShowHeartAnimation } = useHeartAnimation();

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
    const loadLikedPosts = async () => {
      const stored = await AsyncStorage.getItem('likedPosts');
      if (stored) {
        setLikedPosts(JSON.parse(stored));
      }
    };

    loadLikedPosts();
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
      .select('*, profiles(username, avatar_url, id)')
      .order('created_at', { ascending: false });

    if (!error) {
      setPosts(data || []);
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

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', (e) => {
      onRefresh();
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: -5, animated: false });
      }, 300); // after animation duration
    });
    return unsubscribe;
  }, [navigation, onRefresh]);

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

    if (!alreadyLiked) {
      setShowHeartAnimation(true);
    }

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


  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingBottom: 120, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {posts.map((post: PostWithProfile) => {
          if(!post.is_close_friends)
          return (
          <Post key={post.id} post={post} avatarSize={56} usernameFontSize={24} />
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
          //   <Text style={styles.caption}>{post.bio}</Text>
          //   <View style={{ flexDirection: 'row', backgroundColor: "transparent", top: -53, marginRight: 270 }}>
          //     {/* Like Button */}
          //     <TouchableOpacity
          //       onPress={() => {
          //         Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          //         handleLike(post.id, post.likes ?? 0);
          //       }}
          //       style={{ marginRight: 20 }}
          //     >
          //       <Ionicons
          //         name={likedPosts[post.id] ? 'heart' : 'heart-outline'}
          //         size={28}
          //         color={likedPosts[post.id] ? '#FF0000' : '#fff'}
          //       />
          //     </TouchableOpacity>

          //     <Text style={{ color: '#fff', fontSize: 20, right: 16, top: 1 }}>
          //       {post.likes || 0}
          //     </Text>
          //     {/* Save Button */}
          //     <TouchableOpacity onPress={() => handleSave(post)}>
          //       <MaterialIcons
          //         name={savedPosts?.some(item => item.post_id === post.id) ? 'bookmark' : 'bookmark-outline'}
          //         size={28}
          //         color={savedPosts?.some(item => item.post_id === post.id) ? '#8900b9' : '#fff'}
          //       />
          //     </TouchableOpacity>
          //   </View>
          //   <Text style={styles.timeText}>{timeSince(post.created_at)}</Text>
          // </View>
        )})}
      </ScrollView>
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    marginTop: 90,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    marginBottom: 30,
    backgroundColor: '#222',
    borderRadius: 16,
    alignItems: 'center',
    padding: 20,
    width: width * 1,
    height: width * 1.7,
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
  caption: {
    color: 'white',
    fontSize: 18,
    marginTop: 25,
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
});
