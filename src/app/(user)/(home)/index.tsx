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
import { Redirect, router, useNavigation } from 'expo-router';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useAuth } from '@/providers/AuthProvider';
import React, { useEffect, useRef, useState, useCallback } from 'react';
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

type PostType = Tables<'posts'>;
type ShortProfile = {
  id: string,
  username: string,
  avatar_url: string | null,
  influence_score: number | null
} | null
type PostWithProfile = PostType & { profiles: ShortProfile; isStar?: boolean };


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


// 🎯 MEMOIZED POST CARD - Prevents unnecessary re-renders
const MemoizedPost = React.memo(
  ({ post, isVisible, isWinner = false }: { post: PostWithProfile; isVisible: boolean; isWinner?: boolean }) => {
    return (
      <Post
        post={post}
        isVisible={isVisible}
        isWeeklyWinner={isWinner}
      />
    );
  },
  (prevProps, nextProps) => {
    // Re-render if post ID, user ID, visibility, or winner status changes
    // This ensures FlashList view recycling shows correct user data
    return prevProps.post.id === nextProps.post.id &&
           prevProps.post.profiles?.id === nextProps.post.profiles?.id &&
           prevProps.post.profiles?.username === nextProps.post.profiles?.username &&
           prevProps.isVisible === nextProps.isVisible &&
           prevProps.isWinner === nextProps.isWinner;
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

  // ♻️ MEMOIZED CALLBACKS - Prevents recreating functions on every render
  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // 🔍 VIEWABILITY STATE - Track which posts are visible for battery optimization
  const [visiblePosts, setVisiblePosts] = useState<Set<any>>(new Set());

  // 📊 VIEWABILITY CONFIG - Determines when a post is considered "visible"
  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50, // Post is visible when 50% is on screen
    minimumViewTime: 100, // Must be visible for 100ms
  }).current;

  // 👁️ VIEWABILITY CHANGE HANDLER - Updates which posts should animate
  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    const visibleIds = new Set(viewableItems.map((item: any) => item.key));
    setVisiblePosts(visibleIds);
  }).current;

  // 📜 FLATLIST RENDER ITEM - Stable reference
  const renderItem: ListRenderItemFlashList<PostWithProfile> = useCallback(({ item }) => {
    return (
      <View key={item.id} style={{ alignItems: 'center', width: '100%' }}>
        <MemoizedPost
          post={item}
          isVisible={visiblePosts.has(item.id)} // Pass visibility state
          isWinner={item.id === topWeeklyPost?.id}
        />
      </View>
    );
  }, [visiblePosts, topWeeklyPost]);

  // 🔑 KEY EXTRACTOR - Stable reference
  const keyExtractor = useCallback((item: PostWithProfile) => item.id, []);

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
      if(data.terms_accepted_at === null) setTermsAccepted(false);
      else setTermsAccepted(true);
    } catch (error) {
      console.error('Error checking terms accepted:', error);
      setTermsAccepted(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    checkAcceptedTerms();
  }, [checkAcceptedTerms]);

  if(termsAccepted === false){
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

            ListHeaderComponent={() => topWeeklyPost ? (
              <View style={{ alignItems: 'center', width: '100%', paddingTop: 20, paddingBottom: 20, position: 'relative' }}>
                <View style={{ position: 'absolute', top: 20, left: 0, right: 0, alignItems: 'center', zIndex: 20, elevation: 6 }}>
                  <View style={{ backgroundColor: 'rgba(137, 0, 185, 0.98)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 6 }}>
                    <Text style={{ color: 'white', fontWeight: '700', fontSize: 12 }}>Outfit Clash Winner</Text>
                  </View>
                </View>

                <MemoizedPost
                  post={topWeeklyPost}
                  onReport={() => handleReportPost(topWeeklyPost)}
                  isVisible={true}
                  isWinner={true}
                />
              </View>
            ) : null}

            maxItemsInRecyclePool={10}

            // 🔋 BATTERY OPTIMIZATION - Pause animations on off-screen posts
            // onViewableItemsChanged={onViewableItemsChanged}
            // onViewableItemsChanged={onViewableItemsChanged}
          />
        </View>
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