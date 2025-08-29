import { ActivityIndicator, StyleSheet, Dimensions, Image, FlatList, ScrollView, TouchableOpacity, TouchableWithoutFeedback, Animated, Easing, RefreshControl, Modal, Pressable, TextInput, Alert } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { Redirect, useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useAuth } from '@/providers/AuthProvider';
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
import { useHeartAnimation } from '@/components/useHeartAnimation';
import { useTheme } from '@react-navigation/native';
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import useReportPost from '@/api/reports';
import Toast from 'react-native-toast-message';


type PostType = Tables<'posts'>;
type Profile = Tables<'profiles'>
type PostWithProfile = PostType & { profiles: Profile };

type ReportReasonProps = {
  text: string,
  onPress: () => void
}
export function ReportReason({ text, onPress }: ReportReasonProps) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} style={{ borderTopWidth: 0.4, borderColor: colors.cardElement, padding: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={{ fontSize: 16 }}>{text}</Text>
      <Ionicons name='chevron-forward' size={20} color={colors.cardElement} />
    </Pressable>
  )
}

export default function TabOneScreen() {
  const router = useRouter();
  // const { session, profile, isAdmin } = useAuth();
  const { colors } = useTheme();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [swiperKey, setSwiperKey] = useState(0);
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const [likedPosts, setLikedPosts] = useState<{ [key: string]: boolean }>({});
  const { session } = useAuth();
  const [onboardingComplete, setOnboardingComplete] = useState<boolean | null>(null);
  // const [savedPosts, setSavedPosts] = useState<{ [key: string]: boolean }>({});
  const [selectedPost, setSelectedPost] = useState<PostWithProfile>();
  const [reportStep, setReportStep] = useState<'select' | 'details'>('select');
  const [additionalReason, setAdditionalReason] = useState<string>('');
  const [reportReason, setReportReason] = useState<string>('');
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
  const bottomSheetRef = useRef<BottomSheet>(null);

  async function diagnoseSupabaseAuth() {
    try {
      // 1. Check Network Connection
      const netInfo = await NetInfo.fetch();
      console.log('Network Connected:', netInfo.isConnected);

      // 2. Verify Supabase Credentials
      console.log('Supabase URL:', process.env.EXPO_PUBLIC_SUPABASE_URL);
      console.log('Anon Key Present:', !!process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);

      // 3. Test Authentication
      const { data, error } = await supabase.auth.getUser();
      if (error) console.error('User Retrieval Error:', error);

      // 4. Check Stored Session
      const { data: sessionData } = await supabase.auth.getSession();
      console.log('Session Exists:', !!sessionData.session);

    } catch (err) {
      console.error('Supabase Diagnosis Failed:', err);
    }
  }
  useEffect(() => {
    diagnoseSupabaseAuth();
  }, [session]);

  const { mutate: reportPost } = useReportPost();

  const getAvatarUrl = (avatarPath: string) => {
    if (!avatarPath) return 'https://ui-avatars.com/api/?name=User';
    if (avatarPath.startsWith('http')) return avatarPath;
    return `${supabaseUrl}/storage/v1/object/public/avatars/${avatarPath}`;
  };

  const DOUBLE_TAP_DELAY = 300; // milliseconds
  let lastTap = 0;

  const handleReportPost = (post: PostWithProfile) => {
    bottomSheetRef.current?.snapToIndex(0);
    setSelectedPost(post);
    setReportStep('select');
  }

  const handleSendReport = () => {
    if (additionalReason.length > 50) {
      return Alert.alert('Please do not use more than 50 characters on the additional reason!');
    }
    reportPost({ reason: reportReason, post_id: selectedPost?.id ?? '', additional: additionalReason });
    setAdditionalReason('');
    setReportReason('');
    bottomSheetRef.current?.close();
    Toast.show({ type: 'success', text1: 'Succesfully reported post!', text2: 'Admins will review your report and will act accordingly' });
  }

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

  // function timeSince(dateString: string): string {
  //   if (!dateString) return 'unknown date';

  //   const createdAt = new Date(dateString);
  //   if (isNaN(createdAt.getTime())) return 'invalid date';

  //   const now = new Date();
  //   const seconds = Math.floor((now.getTime() - createdAt.getTime()) / 1000);

  //   const intervals = [
  //     { label: 'year', seconds: 31536000 },
  //     { label: 'month', seconds: 2592000 },
  //     { label: 'day', seconds: 86400 },
  //     { label: 'hour', seconds: 3600 },
  //     { label: 'minute', seconds: 60 },
  //     { label: 'second', seconds: 1 },
  //   ];

  //   for (let interval of intervals) {
  //     const count = Math.floor(seconds / interval.seconds);
  //     if (count >= 1) {
  //       const plural = count > 1 ? 's' : '';
  //       return `${count} ${interval.label}${plural} ago`;
  //     }
  //   }

  //   return 'just now';
  // }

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

  async function checkTokenValidity() {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error) {
        console.error('Session Error:', error);
        return;
      }

      if (session) {
        console.log('Token Expiration:', session.expires_at);
        console.log('Current Timestamp:', Date.now());

        // Manual token refresh if close to expiration
        if (session.expires_at && session.expires_at < Date.now() + (5 * 60 * 1000)) {
          console.log('Token near expiration, attempting refresh');
          const { data, error } = await supabase.auth.refreshSession();
          if (error) {
            console.error('Token Refresh Failed:', error);
          }
        }
      } else {
        console.log('No active session');
      }
    } catch (err) {
      console.error('Token Validation Error:', err);
    }
  }

  const fetchPosts = async () => {
    try {
      setLoading(true);

      const userId = session?.user?.id;

      // 1. Fetch all posts, most recent first
      let { data: posts, error } = await supabase
        .from('posts')
        .select('*, profiles(username, avatar_url, id)')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Supabase error:', error);
        setLoading(false);
        return;
      }

      if (!userId) {
        setPosts(posts || []);
        setLoading(false);
        return;
      }

      // 2. Fetch user's liked/saved/reported posts
      const { data: liked } = await supabase
        .from('likes')
        .select('post_id')
        .eq('user_id', userId);

      const { data: saved } = await supabase
        .from('saved')
        .select('post_id')
        .eq('user_id', userId);

      const { data: reported } = await supabase
        .from('post-reports')
        .select('post_id')
        .eq('user_id', userId);

      // 3. Fetch users the current user follows
      const { data: following } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', userId);

      const followedIds = following?.map(f => f.following_id) || [];
      const interactedPostIds = [
        ...(liked?.map(l => l.post_id) || []),
        ...(saved?.map(s => s.post_id) || []),
        ...(reported?.map(r => r.post_id) || []),
      ];

      // 4. Fetch close friends user IDs
      const { data: closeFriends } = await supabase
        .from('close-friends')
        .select('user_id')
        .eq('friend_id', userId);

      const closeFriendUserIds = closeFriends?.map(f => f.user_id) || [];

      // 5. Filter posts from close friends with is_close_friends true
      const closeFriendsPosts = (posts || []).filter(
        post =>
          post.is_close_friends === true &&
          closeFriendUserIds.includes(post.user_id)
      );

      // 6. Score posts for boosting
      const scoredPosts = (posts || []).map(post => {
        let score = 0;
        if (!interactedPostIds.includes(post.id)) score += 2; // boost not interacted
        if (followedIds.includes(post.profiles?.id)) score += 1; // boost followed users
        if (
          post.is_close_friends === true &&
          closeFriendUserIds.includes(post.user_id)
        )
          score += 4; // extra boost for close friends
        score += Math.max(0, 10000 - (Date.now() - new Date(post.created_at).getTime()) / 1000); // boost recent
        return { ...post, _score: score };
      });

      // 7. Sort by score (descending), then by recency
      scoredPosts.sort((a, b) => b._score - a._score);

      setPosts(scoredPosts);
      setLoading(false);
    } catch (err) {
      console.error('💥 Unexpected error:', err);
      setLoading(false);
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

  useEffect(() => {
    if (session?.user?.id) {
      checkOnboardingStatus();
    }
  }, [session]);

  const checkOnboardingStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('onboarding_completed')
        .eq('id', session?.user?.id ?? '')
        .single();

      if (error) throw error;

      setOnboardingComplete(data?.onboarding_completed || false);
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      setOnboardingComplete(false);
    }
  };

  // In your render logic
  if (session && onboardingComplete === false) {
    return <Redirect href="/(auth)/questions" />;
  }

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
        <ActivityIndicator size="large" color="#ffffffff" />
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
    <>
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <View style={styles.container}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={{ paddingTop: 110, paddingBottom: 120, alignItems: 'center' }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >

            {posts.map((post: PostWithProfile) => (
              <Post
                key={post.id}
                post={post}
                avatarSize={46}
                usernameFontSize={22}
                onReport={() => handleReportPost(post)}
                isSnatchCircle={!!post.is_close_friends}
              />
            ))}
          </ScrollView>
        </View>

        <BottomSheet
          ref={bottomSheetRef}
          snapPoints={['80%']}
          index={-1}
          enablePanDownToClose
          enableDynamicSizing={false}
          backgroundStyle={{ backgroundColor: colors.background }}
          handleIndicatorStyle={{ backgroundColor: colors.cardElement, height: 2, width: 32 }}
        >
          <BottomSheetView style={{ ...styles.modalContent, backgroundColor: colors.background }}>
            {reportStep === 'select' && (
              <>
                <Text style={{ color: colors.text, fontSize: 16, marginBottom: 50, textAlign: 'center', fontWeight: '700' }}>Report</Text>
                <Text style={{ color: colors.text, fontSize: 20, textAlign: 'center', fontWeight: '600', marginBottom: 10 }}>
                  Why do you want to report this post?
                </Text>
                <Text style={{ color: colors.gray, fontSize: 16, textAlign: 'center', fontWeight: '500', marginBottom: 20, padding: 10 }}>
                  Your report is anonymous and the user won't be notified about your identity.
                </Text>
                <ReportReason text="I don't like it" onPress={() => { setReportStep('details'); setReportReason("I don't like it") }} />
                <ReportReason text='Inappropiate content ( NSFW )' onPress={() => { setReportStep('details'); setReportReason('Inappropiate content(NSFW)') }} />
                <ReportReason text='Spam or scam' onPress={() => { setReportStep('details'); setReportReason('Spam or scam') }} />
                <ReportReason text='Impersonation or identity theft' onPress={() => { setReportStep('details'); setReportReason('Impersonation or identity theft') }} />
                <ReportReason text='Offensive language, bullying or threats' onPress={() => { setReportStep('details'); setReportReason('Offensive language, bullying or threats') }} />
                <ReportReason text='Violence or hate' onPress={() => { setReportStep('details'); setReportReason('Violence or hate') }} />
              </>
            )}

            {reportStep === 'details' && (
              <>
                {/* <View style={{flexDirection: "row", justifyContent: 'center', alignContent: 'center', alignItems: 'center', backgroundColor: 'transparent', marginBottom: 32}}> */}
                <Text style={{ color: colors.text, fontSize: 16, marginBottom: 32, textAlign: 'center', fontWeight: '700' }}>Report</Text>
                <Pressable style={{ position: 'absolute', top: 8, left: 8 }} onPress={() => setReportStep('select')}>
                  <MaterialIcons name='arrow-back-ios-new' size={16} color={colors.text} />
                </Pressable>
                {/* </View> */}
                <Text style={{ color: colors.text, fontSize: 20, textAlign: 'center', fontWeight: '600', marginBottom: 24 }}>
                  Would you like to add any additional details?
                </Text>
                <View style={{ backgroundColor: colors.card, width: '92%', alignSelf: 'center', borderRadius: 16, height: '70%', padding: 10, paddingBottom: 0 }}>
                  <TextInput value={additionalReason} onChangeText={setAdditionalReason} placeholder='Optional details' textAlignVertical='top' placeholderTextColor={colors.cardElement} multiline style={{ height: 200, color: colors.text }} />
                  <Text style={{ alignSelf: "flex-end", marginRight: 8, color: additionalReason.length <= 50 ? colors.cardElement : 'red' }}>{additionalReason.length}/50</Text>
                </View>
                <Pressable style={{ alignSelf: "flex-end", marginRight: 20, top: 32 }} onPress={handleSendReport}>
                  <Text style={{ color: 'red', fontWeight: '600', fontSize: 16 }}>Send Report</Text>
                </Pressable>
              </>
            )}

          </BottomSheetView>
        </BottomSheet>
      </View>
    </>
  );
}

const { width } = Dimensions.get('window');
const styles = StyleSheet.create({

  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end'
  },
  modalContent: {
    // position: 'absolute',
    // bottom: 0,
    paddingVertical: 5,
  },
  container: {
    // marginTop: 110,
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
