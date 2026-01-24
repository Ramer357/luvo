import {
  ActivityIndicator,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
  TextInput,
  Alert,
  ListRenderItem
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { Redirect, useNavigation } from 'expo-router';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useAuth } from '@/providers/AuthProvider';
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import Post from '@/components/Post';
import { Tables } from '@/types/types';
import { useTheme } from '@react-navigation/native';
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import useReportPost from '@/api/reports';
import Toast from 'react-native-toast-message';
import { useGetAllPosts } from '@/api/posts';
import { FlashList, FlashListRef } from '@shopify/flash-list';
import { ListRenderItem as ListRenderItemFlashList } from '@shopify/flash-list';
import useGetCurrentTheme, { useGetWeeklyWinner } from '@/api/current_weekly_theme';
import { useGetFollowingListById } from '@/api/follows';

type PostType = Tables<'posts'>;
type ShortProfile = {
  id: string,
  username: string,
  avatar_url: string | null,
  influence_score: number | null
} | null
type PostWithProfile = PostType & { profiles: ShortProfile; isStar?: boolean };

const REPORT_REASONS = [
  { text: "I don't like it", value: "I don't like it" },
  { text: 'Inappropriate content ( NSFW )', value: 'Inappropriate content(NSFW)' },
  { text: 'Spam or scam', value: 'Spam or scam' },
  { text: 'Impersonation or identity theft', value: 'Impersonation or identity theft' },
  { text: 'Offensive language, bullying or threats', value: 'Offensive language, bullying or threats' },
  { text: 'Violence or hate', value: 'Violence or hate' },
] as const;

const CHARACTER_LIMIT = 50;

// FlatList performance constants
const FLATLIST_CONFIG = {
  MAX_TO_RENDER_PER_BATCH: 10,
  INITIAL_NUM_TO_RENDER: 10,
  WINDOW_SIZE: 5,
  UPDATE_CELLS_BATCHING_PERIOD: 50,
} as const;

// Layout constants
const LAYOUT_CONFIG = {
  PADDING_TOP: 110,
  PADDING_BOTTOM: 120,
  REFRESH_OFFSET: 110,
} as const;

type ReportReasonProps = {
  text: string,
  onPress: () => void
}

export function ReportReason({ text, onPress }: ReportReasonProps) {
  const { colors } = useTheme();

  const containerStyle = React.useMemo(() => ({
    borderTopWidth: 0.4,
    borderColor: colors.cardElement,
    padding: 16,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const
  }), [colors.cardElement]);

  const textStyle = React.useMemo(() => ({ fontSize: 16 }), []);

  return (
    <Pressable onPress={onPress} style={containerStyle}>
      <Text style={textStyle}>{text}</Text>
      <Ionicons name='chevron-forward' size={20} color={colors.cardElement} />
    </Pressable>
  )
}

// 🎯 MEMOIZED POST CARD - Prevents unnecessary re-renders
const MemoizedPost = React.memo(
  ({ post, onReport, isVisible }: { post: PostWithProfile; onReport: () => void; isVisible: boolean }) => {
    return (
      <Post
        post={post}
        onReport={onReport}
        isVisible={isVisible}
      />
    );
  },
  (prevProps, nextProps) => {
    // Re-render if post ID, user ID, or visibility changes
    // This ensures FlashList view recycling shows correct user data
    return prevProps.post.id === nextProps.post.id &&
      prevProps.post.profiles?.id === nextProps.post.profiles?.id &&
      prevProps.post.profiles?.username === nextProps.post.profiles?.username &&
      prevProps.isVisible === nextProps.isVisible;
  }
);

export default function TabOneScreen() {
  const { colors } = useTheme();
  const { session } = useAuth();
  const [onboardingComplete, setOnboardingComplete] = useState<boolean | null>(null);
  const [termsAccepted, setTermsAccepted] = useState<boolean | null>(null);
  const [selectedPost, setSelectedPost] = useState<PostWithProfile>();
  const [topWeeklyPost, setTopWeeklyPost] = useState<PostWithProfile | null>(null);
  const [reportStep, setReportStep] = useState<'select' | 'details'>('select');
  const [additionalReason, setAdditionalReason] = useState<string>('');
  const [reportReason, setReportReason] = useState<string>('');
  const navigation = useNavigation() as BottomTabNavigationProp<any>;
  const flatListRef = useRef<FlashListRef<PostWithProfile>>(null);
  const bottomSheetRef = useRef<BottomSheet>(null);

  const { mutate: reportPost } = useReportPost();

  const {
    data: posts = [],
    isLoading: loading,
    error,
    refetch,
    isRefetching: refetching
  } = useGetAllPosts();

  const { data: currentTheme } = useGetCurrentTheme();
  const { data: weeklyWinner } = useGetWeeklyWinner();
  const { data: followingList = [] } = useGetFollowingListById(session?.user?.id ?? '');

  // ♻️ MEMOIZED CALLBACKS - Prevents recreating functions on every render
  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleReportPost = useCallback((post: PostWithProfile) => {
    bottomSheetRef.current?.snapToIndex(0);
    setSelectedPost(post);
    setReportStep('select');
  }, []);

  const handleSendReport = useCallback(() => {
    if (additionalReason.length > CHARACTER_LIMIT) {
      return Alert.alert(`Please do not use more than ${CHARACTER_LIMIT} characters on the additional reason!`);
    }
    reportPost({
      reason: reportReason,
      post_id: selectedPost?.id ?? '',
      additional: additionalReason
    }, {
      onSuccess: () => {
        setAdditionalReason('');
        setReportReason('');
        bottomSheetRef.current?.close();
        Toast.show({
          type: 'success',
          text1: 'Successfully reported post!',
          text2: 'Admins will review your report and will act accordingly'
        });
      },
      onError: (error) => {
        Toast.show({
          type: 'error',
          text1: 'Failed to report post',
          text2: error instanceof Error ? error.message : 'Please try again'
        });
      }
    });
  }, [additionalReason, reportReason, selectedPost, reportPost]);

  // 🔍 VIEWABILITY STATE - Track which posts are visible for battery optimization
  const [visiblePosts, setVisiblePosts] = useState<Set<any>>(new Set());
  const visiblePostsRef = useRef<Set<any>>(new Set());
  useEffect(() => {
    visiblePostsRef.current = visiblePosts;
  }, [visiblePosts]);

  // 📊 VIEWABILITY CONFIG - Determines when a post is considered "visible"
  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50, // Post is visible when 50% is on screen
    minimumViewTime: 100, // Must be visible for 100ms
  }).current;

  // 👁️ VIEWABILITY CHANGE HANDLER - Updates which posts should animate
  const lastViewabilityUpdateRef = useRef(0);
  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    const now = Date.now();
    // Throttle updates to avoid frequent state churn
    if (now - lastViewabilityUpdateRef.current < 200) return;
    lastViewabilityUpdateRef.current = now;

    const visibleIds = new Set(viewableItems.map((item: any) => item.key));
    // Skip state update if the set hasn't changed
    const current = visiblePostsRef.current;
    if (visibleIds.size === current.size) {
      let equal = true;
      for (const id of visibleIds) {
        if (!current.has(id)) { equal = false; break; }
      }
      if (equal) return;
    }
    setVisiblePosts(visibleIds);
  }).current;

  // 📜 FLATLIST RENDER ITEM - Stable reference
  const renderItem: ListRenderItemFlashList<PostWithProfile> = useCallback(({ item }) => {
    return (
      <View key={item.id} style={{ alignItems: 'center', width: '100%' }}>
        <MemoizedPost
          post={item}
          onReport={() => handleReportPost(item)}
          isVisible={visiblePosts.has(item.id)} // Pass visibility state
        />
      </View>
    );
  }, [handleReportPost, visiblePosts]);

  // 🔑 KEY EXTRACTOR - Stable reference
  const keyExtractor = useCallback((item: PostWithProfile) => item.id, []);

  // 🧠 FEED RANKING: Compute a personalized score per post
  const followingSet = useMemo(() => new Set<string>(followingList.map((f: any) => f.following_id)), [followingList]);

  const rankedPosts = useMemo(() => {
    if (!posts || posts.length === 0) return [] as PostWithProfile[];
    const now = Date.now();

    const calcScore = (post: PostWithProfile) => {
      const createdAt = new Date(post.created_at).getTime();
      const hoursOld = Math.max(0, (now - createdAt) / (1000 * 60 * 60));
      const recencyDecay = Math.exp(-hoursOld / 24); // decays over 1 day

      const likes = post.likes_count || 0;
      const likesScore = Math.sqrt(likes + 1); // diminishing returns

      const authorInfluence = post.profiles?.influence_score ?? 0;
      const influenceScore = Math.log10(authorInfluence + 10); // stable boost

      const isOOTD = !!post.is_ootd;
      const ootdBoost = isOOTD ? 0.6 : 0;

      // let shoppingLinks = 0;
      // try {
      //   const arr = Array.isArray(post.product_link)
      //     ? (post.product_link as any[])
      //     : JSON.parse((post.product_link as any) || '[]');
      //   shoppingLinks = Array.isArray(arr) ? Math.min(arr.length, 3) : 0;
      // } catch {
      //   shoppingLinks = 0;
      // }
      // const shoppingScore = shoppingLinks * 0.25;

      const followingBoost = followingSet.has(post.user_id ?? '') ? 1.2 : 0;

      // Final score: recency-weighted engagement + contextual boosts
      const base = (likesScore * 0.8 + influenceScore * 0.6);
      return base * (0.6 + 0.4 * recencyDecay) + ootdBoost + followingBoost;
    };

    return [...posts]
      .map(p => ({ p, s: calcScore(p) }))
      .sort((a, b) => b.s - a.s)
      .map(({ p }) => p);
  }, [posts, followingSet]);

  // 🏆 FETCH TOP WEEKLY POST - For end of week display
  useEffect(() => {
    if (weeklyWinner && 'top_post_id' in weeklyWinner && weeklyWinner.top_post_id) {
      const fetchTopPost = async () => {
        try {
          const { data, error } = await supabase
            .from('posts')
            .select('*, profiles(id, username, avatar_url)')
            .eq('id', weeklyWinner.top_post_id as string)
            .single();

          if (error) {
            console.error('Error fetching top post:', error);
            return;
          }

          setTopWeeklyPost(data as PostWithProfile);
        } catch (error) {
          console.error('Error:', error);
        }
      };

      fetchTopPost();
    }
  }, [weeklyWinner]);

  // 🔐 ONBOARDING CHECK
  const checkOnboardingStatus = useCallback(async () => {
    if (!session?.user?.id) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('onboarding_completed')
        .eq('id', session.user.id)
        .single();

      if (error) throw error;
      setOnboardingComplete(data?.onboarding_completed || false);
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      setOnboardingComplete(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    checkOnboardingStatus();
  }, [checkOnboardingStatus]);

  const checkAcceptedTerms = useCallback(async () => {
    if (!session?.user?.id) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('terms_accepted_at')
        .eq('id', session.user.id)
        .single();

      if (error) throw error;
      if (data.terms_accepted_at === null) setTermsAccepted(false);
      else setTermsAccepted(true);
    } catch (error) {
      console.error('Error checking terms accepted:', error);
      setTermsAccepted(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    checkAcceptedTerms();
  }, [checkAcceptedTerms]);

  if (termsAccepted === false) {
    return <Redirect href={"/(auth)/terms"} />
  }

  // 🚪 REDIRECT TO ONBOARDING
  if (session && onboardingComplete === false) {
    return <Redirect href="/(auth)/questions" />;
  }

  // ⏳ LOADING STATE
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#ffffffff" />
      </View>
    );
  }

  // ❌ ERROR STATE
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={{ color: 'white' }}>Error loading posts</Text>
        <Pressable onPress={() => refetch()} style={{ marginTop: 10 }}>
          <Text style={{ color: '#8900b9' }}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  // 📭 EMPTY STATE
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
          {/* 🚀 OPTIMIZED FLATLIST - Replaces ScrollView */}
          {/* <FlatList
            ref={flatListRef}
            data={posts}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            
            // 🎨 STYLING
            contentContainerStyle={styles.flatListContent}
            showsVerticalScrollIndicator={false}
            
            // ♻️ REFRESH CONTROL
            refreshControl={
              <RefreshControl
                refreshing={refetching}
                onRefresh={onRefresh}
                tintColor={'transparent'}
                progressViewOffset={LAYOUT_CONFIG.REFRESH_OFFSET}
              />
            }

            // ⚡ PERFORMANCE OPTIMIZATIONS
            removeClippedSubviews={true}
            maxToRenderPerBatch={FLATLIST_CONFIG.MAX_TO_RENDER_PER_BATCH}
            initialNumToRender={FLATLIST_CONFIG.INITIAL_NUM_TO_RENDER}
            windowSize={FLATLIST_CONFIG.WINDOW_SIZE}
            updateCellsBatchingPeriod={FLATLIST_CONFIG.UPDATE_CELLS_BATCHING_PERIOD}

            // 🔋 BATTERY OPTIMIZATION - Pause animations on off-screen posts
            viewabilityConfig={viewabilityConfig}
            onViewableItemsChanged={onViewableItemsChanged}

            // 🎯 OPTIMIZATION: Uncomment if posts have consistent height
            getItemLayout={getItemLayout}
          /> */}

          <FlashList
            ref={flatListRef}
            data={rankedPosts}
            renderItem={renderItem}
            keyExtractor={keyExtractor}

            // 🎨 STYLING
            contentContainerStyle={styles.flatListContent}
            showsVerticalScrollIndicator={false}

            // ♻️ REFRESH CONTROL
            refreshControl={
              <RefreshControl
                refreshing={refetching}
                onRefresh={onRefresh}
                tintColor={'transparent'}
                progressViewOffset={LAYOUT_CONFIG.REFRESH_OFFSET}
              />
            }

            ListHeaderComponent={() => (
              <View style={{ width: '100%' }}>
                {topWeeklyPost ? (
              <View style={{ alignItems: 'center', width: '100%', paddingTop: 20, paddingBottom: 20, position: 'relative' }}>
                {/* Badge overlay (positioned on top of the post) */}
                <View style={{ position: 'absolute', top: 40, left: 0, right: 0, alignItems: 'center', zIndex: 20, elevation: 6, backgroundColor: 'transparent' }}>
                  <View style={{ backgroundColor: 'transparent', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 6 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center',backgroundColor: 'transparent' }}>
                      <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 22 }}>
                        Outfit Clash{' '}
                      </Text>
                      <Text style={{ color: 'gold', fontWeight: 'bold', fontSize: 22 }}>
                        Winner
                      </Text>
                    </View>

                  </View>
                </View>

                <View style={{ width: '97%', borderRadius: 54, backgroundColor: 'rgba(84, 0, 153, 0.37)', padding: -1, alignItems: 'center', marginTop: 20 }}>
                  <MemoizedPost
                    post={topWeeklyPost}
                    onReport={() => handleReportPost(topWeeklyPost)}
                    isVisible={true}
                  />
                </View>
              </View>
                ) : null}
              </View>
            )}

            maxItemsInRecyclePool={10}

          // 🔋 BATTERY OPTIMIZATION - Pause animations on off-screen posts
          // onViewableItemsChanged={onViewableItemsChanged}
          // viewabilityConfig={viewabilityConfig}
          />
        </View>

        {/* 📋 REPORT BOTTOM SHEET */}
        <BottomSheet
          ref={bottomSheetRef}
          snapPoints={['80%']}
          index={-1}
          enablePanDownToClose
          enableDynamicSizing={false}
          backgroundStyle={{ backgroundColor: colors.background }}
          handleIndicatorStyle={{
            backgroundColor: colors.cardElement,
            height: 2,
            width: 32
          }}
        >
          <BottomSheetView style={{
            ...styles.modalContent,
            backgroundColor: colors.background
          }}>
            {reportStep === 'select' && (
              <>
                <Text style={styles.reportTitle}>Report</Text>
                <Text style={styles.reportQuestion}>
                  Why do you want to report this post?
                </Text>
                <Text style={styles.reportSubtext}>
                  Your report is anonymous and the user won't be notified about your identity.
                </Text>
                {REPORT_REASONS.map((reason) => (
                  <ReportReason
                    key={reason.value}
                    text={reason.text}
                    onPress={() => {
                      setReportStep('details');
                      setReportReason(reason.value);
                    }}
                  />
                ))}
              </>
            )}

            {reportStep === 'details' && (
              <>
                <Text style={styles.reportTitle}>Report</Text>
                <Pressable
                  style={styles.backButton}
                  onPress={() => setReportStep('select')}
                >
                  <MaterialIcons
                    name='arrow-back-ios-new'
                    size={16}
                    color={colors.text}
                  />
                </Pressable>
                <Text style={styles.reportQuestion}>
                  Would you like to add any additional details?
                </Text>
                <View style={[styles.textInputContainer, { backgroundColor: colors.card }]}>
                  <TextInput
                    value={additionalReason}
                    onChangeText={setAdditionalReason}
                    placeholder='Optional details'
                    textAlignVertical='top'
                    placeholderTextColor={colors.cardElement}
                    style={{ height: 32, color: colors.text }}
                  />
                  <Text style={[
                    styles.characterCount,
                    { color: additionalReason.length <= CHARACTER_LIMIT ? colors.cardElement : 'red' }
                  ]}>
                    {additionalReason.length}/{CHARACTER_LIMIT}
                  </Text>
                </View>
                <Pressable
                  style={styles.sendReportButton}
                  onPress={handleSendReport}
                >
                  <Text style={styles.sendReportText}>Send Report</Text>
                </Pressable>
              </>
            )}
          </BottomSheetView>
        </BottomSheet>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
  },
  flatListContent: {
    paddingTop: LAYOUT_CONFIG.PADDING_TOP,
    paddingBottom: LAYOUT_CONFIG.PADDING_BOTTOM,
  },
  modalContent: {
    paddingVertical: 5,
  },
  reportTitle: {
    fontSize: 16,
    marginBottom: 50,
    textAlign: 'center',
    fontWeight: '700'
  },
  reportQuestion: {
    fontSize: 20,
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 10
  },
  reportSubtext: {
    fontSize: 16,
    textAlign: 'center',
    fontWeight: '500',
    marginBottom: 20,
    padding: 10,
    color: '#888'
  },
  backButton: {
    position: 'absolute',
    top: 8,
    left: 8
  },
  textInputContainer: {
    width: '92%',
    alignSelf: 'center',
    borderRadius: 16,
    height: '64%',
    padding: 10,
    paddingBottom: 0
  },
  characterCount: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    marginRight: 8
  },
  sendReportButton: {
    alignSelf: "flex-end",
    marginRight: 20,
    top: 32
  },
  sendReportText: {
    color: 'red',
    fontWeight: '600',
    fontSize: 16
  }
});