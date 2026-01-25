import { Animated, FlatList, Image, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import UserComponent from '@/components/UserComponent';
import { useGetUsers } from '@/api/profiles';
import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@react-navigation/native';
import { AntDesign, FontAwesome, Ionicons } from '@expo/vector-icons';
import { Tables } from '@/types/database.types';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Avatar from '@/components/Avatar';
import useFollowUser, { useGetFollowerListById, useGetFollowing, useGetFollowingById, useGetFollowingListById, useUnFollowUser } from '@/api/follows';
import * as Haptic from 'expo-haptics';
import { useRemoveFriend } from '@/api/close-friends';
import { supabase } from '@/lib/supabase';
import { NotificationHelpers } from '@/api/notificationAPI';
import { useGetAllPosts } from '@/api/posts';
import Post from '@/components/Post';
import { LinearGradient } from 'expo-linear-gradient';
import { useGetFashionDNA } from '@/api/fashionDNA';
import { BlurView } from 'expo-blur';

type ShortProfile = {
  id: string,
  username: string,
  avatar_url: string | null,
  influence_score: number | null
} | null
type User = {
  item: ShortProfile
}
type PostType = Tables<'posts'>;
type PostWithProfile = PostType & { profiles: ShortProfile, recommendationScore?: number };

function formatCount(n: number): string {
  if (n < 1000) return n.toString();
  if (n < 1_000_000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'K';
  return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + 'M';
}

export default function FriendList() {

  const { colors } = useTheme();
  const { session } = useAuth();
  const { data: users, error } = useGetUsers();

  const [localFollowing, setLocalFollowing] = useState<string[]>([]);
  const [usersWithPostCounts, setUsersWithPostCounts] = useState<any[]>([]);

  const followButtonAnim = useRef(new Animated.Value(1)).current;
  const [initialFollowingIds, setInitialFollowingIds] = useState<string[]>([]);

  const searchRef = useRef<TextInput>(null);

  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const filteredUsers = users?.filter(user => user.id !== session?.user.id) ?? [];
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [activeTab, setActiveTab] = useState<'explore' | 'tags' | 'trending' | 'star-fits'>('explore');
  const [tabsVisible, setTabsVisible] = useState<boolean>(true);
  const [activeStyle, setActiveStyle] = useState<string | null>(null);
  const filteredUsersBySearch = filteredUsers.filter((item) => item.username.toLowerCase().includes(debouncedSearch.toLowerCase().trim()));
  const [isFollowing, setIsFollowing] = useState<boolean>(false);
  const [posts, setPosts] = useState<PostWithProfile[]>([]);

  // Add these with your existing state
  const [trendingPosts, setTrendingPosts] = useState<PostWithProfile[]>([]);
  const [trendingTimeframe, setTrendingTimeframe] = useState<'today' | 'week' | 'month'>('week');
  const [loadingTrending, setLoadingTrending] = useState(false);

  const [bothFollow, setBothFollow] = useState<boolean>(false);

  const [recommendedPosts, setRecommendedPosts] = useState<PostWithProfile[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  const { data: fashionDNA } = useGetFashionDNA(session?.user?.id ?? '');

  //Outfit recomandations function:
  const generateOutfitRecommendations = (userDNA: any, allPosts: PostWithProfile[]) => {
    if (!userDNA || !allPosts.length) return [];

    // Extract user's preferences from fashion DNA - fix the access
    const userStyles = userDNA.style_data?.map((styleData: any) => {
      return typeof styleData === 'string'
        ? styleData
        : styleData?.style || styleData?.name;
    }).filter(Boolean) || []; // Filter out undefined values
    // const userBrands = userDNA.brand_preferences || [];

    // Filter out user's own posts first
    const otherUsersPosts = allPosts.filter(post => post.user_id !== session?.user?.id);

    // Score posts based on fashion DNA alignment
    const scoredPosts = otherUsersPosts.map(post => {
      let score = 0;

      // Style matching (highest weight)
      if (post.styles && userStyles.length > 0) {
        const postStyles = Array.isArray(post.styles) ? post.styles : [post.styles];
        const styleMatches = postStyles.filter((postStyle: string) =>
          userStyles.some((userStyle: string) =>
            userStyle && postStyle &&
            userStyle.toLowerCase() === postStyle.toLowerCase()
          )
        ).length;
        score += styleMatches * 10;
      }

      // Boost newer posts slightly
      const daysSincePost = (Date.now() - new Date(post.created_at).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSincePost < 7) score += 2;
      if (daysSincePost < 1) score += 3;

      // Boost posts with more engagement
      const totalEngagement = (post.likes_count || 0);
      score += Math.min(totalEngagement * 0.1, 5); // Cap engagement boost

      return { ...post, recommendationScore: score };
    });

    // Filter out posts with very low scores and sort by score
    return scoredPosts
      .filter(post => post.recommendationScore > 3)
      .sort((a, b) => b.recommendationScore - a.recommendationScore)
      .slice(0, 20); // Limit to top 20 recommendations
  };

  const parsePostStyles = (styles: any): string[] => {
    if (!styles) return [];
    if (Array.isArray(styles)) return styles;
    if (typeof styles === 'string') {
      try {
        return JSON.parse(styles);
      } catch {
        return [styles];
      }
    }
    return [];
  };

  // Add this function inside your component
  const calculateTrendingPosts = (allPosts: PostWithProfile[], timeframe: 'today' | 'week' | 'month') => {
    if (!allPosts.length) return [];

    const now = Date.now();
    const timeframeDays = {
      today: 1,
      week: 7,
      month: 30
    };

    // Filter posts by timeframe
    const recentPosts = allPosts.filter(post => {
      const postAge = (now - new Date(post.created_at).getTime()) / (1000 * 60 * 60 * 24);
      return postAge <= timeframeDays[timeframe];
    });

    // Calculate trending score for each post
    const scoredPosts = recentPosts.map(post => {
      let trendingScore = 0;

      // Engagement metrics (weighted by recency)
      const daysSincePost = (now - new Date(post.created_at).getTime()) / (1000 * 60 * 60 * 24);
      const recencyMultiplier = Math.max(0.1, 1 - (daysSincePost / timeframeDays[timeframe]));

      // Likes with recency boost
      const likes = post.likes_count || 0;
      trendingScore += likes * recencyMultiplier * 10;

      // Outfit parts boost (posts with shopping links tend to be more engaging)
      if (post.product_link) {
        try {
          const productLinks = Array.isArray(post.product_link)
            ? post.product_link
            : JSON.parse(post.product_link || '[]');
          if (productLinks.length > 0) {
            trendingScore += productLinks.length * 5;
          }
        } catch (error) {
          console.error(error);
        }
      }

      // Style diversity bonus (popular styles get boosted)
      if (post.styles) {
        const postStyles = parsePostStyles(post.styles);
        // Count how many posts have similar styles (viral style detection)
        const similarStylesCount = recentPosts.filter(p => {
          const pStyles = parsePostStyles(p.styles);
          return postStyles.some(style => pStyles.includes(style));
        }).length;

        if (similarStylesCount > 5) { // If this style is trending
          trendingScore += 20;
        }
      }

      // Velocity bonus (posts gaining engagement quickly)
      if (daysSincePost < 1) {
        trendingScore *= 1.5; // Recent posts get 50% boost
      }

      return { ...post, trendingScore };
    });

    // Sort by trending score and return top results
    return scoredPosts
      .filter(post => post.trendingScore > 5) // Filter out low-engagement posts
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, 50); // Show top 50 trending posts
  };


  const { mutate: followUser } = useFollowUser();
  const { mutate: unfollowUser } = useUnFollowUser();

  const [isFriend, setIsFriend] = useState<boolean>(false);
  const { mutate: removeFriend } = useRemoveFriend();

  const { data: myFollowing } = useGetFollowingListById(session?.user.id ?? '');
  const myFollowingIds = myFollowing?.map(f => f.following_id) ?? [];

  const styleCategories = [
    { emoji: '👔', style: 'Business', color: '#3B82F6' },
    { emoji: '🥂', style: 'Classy', color: '#450064ff' },
    { emoji: '👟', style: 'Casual', color: '#10B981' },
    { emoji: '🔥', style: 'Streetwear', color: '#343434ff' },
    { emoji: '🌟', style: 'Glam', color: '#8B5CF6' },
    { emoji: '🎨', style: 'Artistic', color: '#EF4444' },
    { emoji: '🏖️', style: 'Beach', color: '#d4bc06ff' },
    { emoji: '🎭', style: 'Vintage', color: '#84CC16' },
    { emoji: '🌸', style: 'Soft', color: '#F472B6' },
    { emoji: '🖤', style: 'Gothic', color: '#1F2937' },
    { emoji: '🌼', style: 'Spring', color: '#00FF7F' },
    { emoji: '☀️', style: 'Summer', color: '#FBBF24' },
    { emoji: '🍂', style: 'Autumn', color: '#711100ff' },
    { emoji: '☃️', style: 'Winter', color: '#00fbffff' },
  ];

  const { data: postsQuery } = useGetAllPosts();

  // Memoize transformed posts to avoid recalculating on every render
  const transformedPosts = useMemo(() => {
    if (!postsQuery) return [];
    
    return postsQuery.map((post: PostWithProfile) => ({
      ...post,
      profiles: {
        id: post.profiles?.id ?? '',
        avatar_url: post.profiles?.avatar_url ?? null,
        username: post.profiles?.username ?? '',
        influence_score: post.profiles?.influence_score ?? null,
      },
    }));
  }, [postsQuery]);

  // Update posts state only when transformedPosts actually changes
  useEffect(() => {
    setPosts(transformedPosts);
  }, [transformedPosts]);

  // Generate recommendations only when needed (not on every tab switch)
  useEffect(() => {
    if (fashionDNA && activeTab === 'explore' && transformedPosts.length > 0) {
      setLoadingRecommendations(true);
      // Use requestAnimationFrame to avoid blocking the UI
      requestAnimationFrame(() => {
        const recommendations = generateOutfitRecommendations(fashionDNA, transformedPosts);
        setRecommendedPosts(recommendations);
        setLoadingRecommendations(false);
      });
    }
  }, [fashionDNA, activeTab, transformedPosts]);

  // Calculate trending posts only when on trending tab
  useEffect(() => {
    if (activeTab === 'trending' && transformedPosts.length > 0) {
      setLoadingTrending(true);
      // Use requestAnimationFrame to avoid blocking the UI
      requestAnimationFrame(() => {
        const trending = calculateTrendingPosts(transformedPosts, trendingTimeframe);
        setTrendingPosts(trending);
        setLoadingTrending(false);
      });
    }
  }, [activeTab, trendingTimeframe, transformedPosts]);

  // Fetch post counts for all users to filter those with 5+ posts
  useEffect(() => {
    const fetchUserPostCounts = async () => {
      if (!users || users.length === 0) return;
      
      const usersWithCounts = await Promise.all(
        users.map(async (user) => {
          const { count } = await supabase
            .from('posts')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id);
          return { ...user, postCount: count || 0 };
        })
      );
      
      setUsersWithPostCounts(usersWithCounts);
    };

    fetchUserPostCounts();
  }, [users]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    if (myFollowingIds.length > 0 && initialFollowingIds.length === 0) {
      setInitialFollowingIds(myFollowingIds);
    }
  }, [myFollowingIds]);

  // Memoize recommended users to avoid recalculation on every render
  const recommendedUsers = useMemo(() => {
    return filteredUsers
      .filter(u =>
        //u.influence_score && u.influence_score > 10 &&
        !initialFollowingIds.includes(u.id)
      )
      .slice(0, 50);
  }, [filteredUsers, initialFollowingIds]);

  // Memoize top influencers list to avoid expensive sorting on every render
  const topInfluencers = useMemo(() => {
    return usersWithPostCounts
      .filter(u => u.id !== session?.user.id) // Exclude current user
      .filter(u => (u.postCount || 0) >= 5) // Only users with 5+ posts
      .filter(u => u.influence_score && u.influence_score > 0) // Only users with influence scores
      .sort((a, b) => (b.influence_score || 0) - (a.influence_score || 0)) // Sort by influence score descending
      .slice(0, 20); // Limit to top 20 influencers
  }, [usersWithPostCounts, session?.user.id]);

  // Memoize hot styles from trending posts to avoid recalculation
  const hotStyles = useMemo(() => {
    const uniqueStyles = Array.from(
      new Set(
        trendingPosts
          .flatMap(p => parsePostStyles(p.styles) || [])
          .filter(Boolean)
      )
    ).slice(0, 8);

    return uniqueStyles.map((style) => ({
      style,
      count: trendingPosts.filter(p => p.styles?.includes(style)).length,
      category: styleCategories.find(cat =>
        cat.style.toLowerCase() === style.toLowerCase()
      )
    }));
  }, [trendingPosts]);

  return (
    <View style={{ ...styles.container, backgroundColor: 'black', paddingBottom: 24 }}>
      <Stack.Screen
        options={{
          // headerStyle: { backgroundColor: "black" },
          headerBlurEffect: 'systemThinMaterialDark',
          headerTransparent: true,
          headerSearchBarOptions: {
            placement: 'stacked',
            placeholder: "Search user",
            hideNavigationBar: false,
            hideWhenScrolling: true,
            onSearchButtonPress(e) {
              if (!search) setTabsVisible(false)
            },
            onFocus() {
              setTabsVisible(false);
            },
            onCancelButtonPress() {
              setSearch('');
              setTabsVisible(true);
            },
            onChangeText(e) {
              setSearch(e.nativeEvent.text);
            },
          },
          headerLargeTitle: false,
          headerTitle: 'Discover',
        }}
      />
      {debouncedSearch.trim() && (
        <FlatList
          data={filteredUsersBySearch}
          keyExtractor={(item) => item.id}
          renderItem={({ item }: User) => (
            <UserComponent user={item} avatarSize={48} usernameFontSize={20} />
          )}
          contentContainerStyle={{ gap: 24, marginTop: 24, marginLeft: 16 }}
          showsHorizontalScrollIndicator={false}
          contentInsetAdjustmentBehavior='automatic'
        />
      )}
      {/* <View style={{ paddingHorizontal: 16, marginTop: 20, flexDirection: 'row', paddingBottom: 20 }}>
        <TextInput
          placeholder="Search"
          placeholderTextColor="#aaa"
          value={search}
          onChangeText={(text) => {setSearch(text); setTabsVisible(false)}}
          onFocus={() => setTabsVisible(false)}
          onBlur={() => {if(!search) setTabsVisible(true)}}
          style={{
            backgroundColor: "#1a1a1a",
            padding: 12,
            borderRadius: 12,
            color: "white",
            fontSize: 16,
            marginTop: 100,
            flex: 1,
          }}
        />
        {!search &&
          <Ionicons
            name="search"
            size={20}
            color="#999"
            style={{
              position: 'absolute',
              top: 112,
              marginLeft: 346
            }}
          />
        }
      </View>

      {debouncedSearch.trim() ? (
        <FlatList
          data={filteredUsersBySearch}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <UserComponent user={item} avatarSize={48} usernameFontSize={20} />
          )}
          contentContainerStyle={{ gap: 15, marginTop: 20, marginLeft: 5, paddingBottom: 110 }}
          showsVerticalScrollIndicator={true}
          style={{ marginTop: 50 }}
        />
      ) : ( */}

      <ScrollView
        scrollEnabled={tabsVisible}
        contentContainerStyle={{ paddingBottom: 64 }}
        showsVerticalScrollIndicator={true}
        contentInsetAdjustmentBehavior='automatic'
      >
        {tabsVisible && (
          <>
            <View style={styles.premiumTabsContainer}>
              {/* <BlurView intensity={25} tint="dark" style={styles.tabsBlur}> */}
              <View style={styles.tabsRowPremium}>
                {['Explore', 'Tags', 'Trending'].map((label: string) => (
                  <Pressable
                    key={label}
                    style={[
                      styles.premiumTabButton,
                      activeTab === label.toLowerCase() && styles.activeTabButton
                    ]}
                    onPress={() => {
                      const newTab = label.toLowerCase() as 'explore' | 'tags' | 'trending' | 'star-fits';
                      // Update tab immediately for instant UI feedback
                      setActiveTab(newTab);
                    }}
                  >
                    {activeTab === label.toLowerCase() && (
                      <LinearGradient
                        colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 1)']}
                        style={StyleSheet.absoluteFill}
                      />
                    )}

                    <Text style={[
                      styles.premiumTabText,
                      {
                        color: activeTab === label.toLowerCase() ? 'white' : 'rgba(255, 255, 255, 0.8)',
                        fontWeight: activeTab === label.toLowerCase() ? '700' : '600'
                      }
                    ]}>
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {/* </BlurView> */}
            </View>
            {activeTab === 'tags' && (
              <>
                <View style={styles.categoriesSection}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    🎨 Browse by Style
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {styleCategories.map((category) => (
                      <Pressable
                        key={category.style}
                        style={[
                          styles.categoryCard,
                          {
                            borderColor: category.color,
                            borderWidth: 2,
                            // Add subtle background glow when selected
                            backgroundColor: activeStyle === category.style
                              ? `${category.color}20` // 20% opacity of the color
                              : 'rgba(255, 255, 255, 0.05)',
                          }
                        ]}
                        onPress={() => {
                          setActiveStyle(activeStyle === category.style ? null : category.style);
                          Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
                        }}
                      >
                        {activeStyle === category.style ? (
                          <LinearGradient
                            colors={[category.color, `${category.color}60`]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.categoryGradient}
                          >
                            <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                            <Text style={[styles.categoryName, { color: 'white' }]}>
                              {category.style}
                            </Text>

                            <View style={styles.selectedIndicator}>
                              <AntDesign name="check" size={12} color="white" />
                            </View>
                          </LinearGradient>
                        ) : (
                          <View style={styles.categoryContent}>
                            <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                            <Text style={[styles.categoryName, { color: 'white' }]}>
                              {category.style}
                            </Text>
                          </View>
                        )}
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
                {activeStyle && posts.map((post: PostWithProfile) => {
                  if (post.styles?.includes(activeStyle))
                    return (
                      <Post
                        key={post.id}
                        post={post}
                        isSnatchCircle={!!post.is_close_friends}
                      />
                    )
                })}
              </>
            )}
            {activeTab === 'explore' && (
              <View style={styles.exploreSection}>
                {/* Find Contacts Button */}
                {!debouncedSearch.trim() && (
                  <Pressable
                    style={styles.findContactsButton}
                    onPress={() => {
                      Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Medium);
                      router.push('/(user)/account/contacts');
                    }}
                  >
                    <LinearGradient
                      colors={['#8900b9', '#6A00CD']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.findContactsGradient}
                    >
                      <View style={styles.findContactsContent}>
                        <Ionicons name="people" size={24} color="white" />
                        <View style={styles.findContactsText}>
                          <Text style={styles.findContactsTitle}>Find Your Contacts</Text>
                          <Text style={styles.findContactsSubtitle}>See who's already on Luvo</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="rgba(255, 255, 255, 0.7)" />
                      </View>
                    </LinearGradient>
                  </Pressable>
                )}
                
                {/* Top Influencers Section */}
                {!debouncedSearch.trim() && (
                  <View style={{ marginTop: 20, marginBottom: 0, backgroundColor: 'transparent' }}>
                    <Text style={{ color: colors.text, fontSize: 18, fontWeight: 'bold', marginLeft: 0, backgroundColor: 'transparent' }}>
                      🌟 Top Influencers
                    </Text>
                    <FlatList
                      data={topInfluencers}
                      keyExtractor={item => item.id}
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 16, paddingHorizontal: 5, paddingVertical: 8, backgroundColor: 'transparent' }}
                      renderItem={({ item, index }) => {
                        const isFollowingUser = myFollowing?.some(f => f.following_id === item.id);
                        const isLocallyFollowed = localFollowing.includes(item.id);

                        // Get crown/medal for top positions
                        const getPositionEmoji = (position: number) => {
                          if (position === 0) return '👑'; // Gold crown for #1
                          if (position === 1) return '🥈'; // Silver for #2
                          if (position === 2) return '🥉'; // Bronze for #3
                          return null;
                        };

                        const positionEmoji = getPositionEmoji(index);
                        const isTopThree = index < 3;

                        return (
                          <View style={{ alignItems: 'center', width: 160, backgroundColor: "transparent", borderRadius: 32, height: 200 }}>
                            {/* Rank Badge */}
                            <View style={{
                              position: 'absolute',
                              top: 12,
                              right: 5,
                              backgroundColor: isTopThree ? '#FFD700' : 'rgba(106, 0, 205, 0.9)',
                              borderRadius: 12,
                              paddingHorizontal: 6,
                              paddingVertical: 2,
                              zIndex: 10,
                              minWidth: 24,
                              alignItems: 'center',
                              borderWidth: isTopThree ? 1 : 0,
                              borderColor: isTopThree ? '#FFA500' : 'transparent'
                            }}>
                              <Text style={{
                                color: isTopThree ? '#000' : '#fff',
                                fontSize: 12,
                                fontWeight: 'bold'
                              }}>
                                #{index + 1}
                              </Text>
                            </View>

                            {/* Crown/Medal for top 3 */}
                            {positionEmoji && (
                              <View style={{
                                position: 'absolute',
                                top: 2,
                                left: 15,
                                zIndex: 10,
                                transform: [{ rotate: '-15deg' }],
                                backgroundColor: 'transparent'
                              }}>
                                <Text style={{ fontSize: 22 }}>{positionEmoji}</Text>
                              </View>
                            )}

                            {/* Avatar with glow effect for top 3 */}
                            <View
                              style={{
                                width: 76,
                                height: 76,
                                borderRadius: 38,
                                backgroundColor: 'transparent',
                                overflow: 'hidden',
                                marginBottom: 6,
                                marginTop: 20,
                                // Add special effects for top influencers
                                ...(isTopThree && {
                                  shadowColor: index === 0 ? '#FFD700' : index === 1 ? '#C0C0C0' : '#CD7F32',
                                  shadowOffset: { width: 0, height: 0 },
                                  shadowOpacity: 0.8,
                                  shadowRadius: 10,
                                  elevation: 15,
                                  borderWidth: 2,
                                  borderColor: index === 0 ? '#FFD700' : index === 1 ? '#C0C0C0' : '#CD7F32',
                                })
                              }}
                            >
                              <Pressable
                                onPress={() => router.push(`/profile/${item.id}`)}
                                style={{
                                  width: 76,
                                  height: 76,
                                  borderRadius: 40,
                                  backgroundColor: 'transparent',
                                }}
                              >
                                <Avatar
                                  size={76}
                                  url={item.avatar_url}
                                  showButton={false}
                                  onUpload={() => { }}
                                />
                              </Pressable>
                            </View>

                            {/* Username */}
                            <Text style={{
                              color: colors.text,
                              fontSize: 13,
                              textAlign: 'center',
                              fontWeight: isTopThree ? 'bold' : 'normal',
                              ...(isTopThree && {
                                textShadowColor: 'rgba(255, 215, 0, 0.5)',
                                textShadowOffset: { width: 0, height: 1 },
                                textShadowRadius: 2,
                              })
                            }}>
                              @{item.username}
                            </Text>

                            {/* Influence Score - Only show if they have their own post count available and >= 5 posts */}
                            {item.influence_score !== null && item.influence_score > 0 && (
                              <Text style={{
                                color: isTopThree ? '#FFD700' : 'rgba(255, 255, 255, 0.7)',
                                fontSize: 11,
                                textAlign: 'center',
                                fontWeight: '600',
                                marginTop: 2
                              }}>
                                ⚡ {parseFloat(formatCount(item.influence_score ?? 0)).toFixed(2)}
                              </Text>
                            )}

                            {/* Follow Button */}
                            <Pressable
                              style={{
                                marginTop: 24,
                                width: 100,
                                alignItems: 'center',
                                backgroundColor: isFollowingUser || localFollowing.includes(item.id) ? '#888' :
                                  isTopThree ? '#FFD700' : 'rgba(106, 0, 205, 1)',
                                borderRadius: 16,
                                paddingHorizontal: 12,
                                paddingVertical: 6,
                                // Special styling for top 3
                                ...(isTopThree && !isFollowingUser && !isLocallyFollowed && {
                                  shadowColor: '#FFD700',
                                  shadowOffset: { width: 0, height: 2 },
                                  shadowOpacity: 0.5,
                                  shadowRadius: 4,
                                  elevation: 5,
                                })
                              }}
                              disabled={isFollowingUser || isLocallyFollowed}
                              onPress={async () => {
                                Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Rigid);
                                if (!isFollowingUser && !localFollowing.includes(item.id)) {
                                  followUser({ following_id: item.id });
                                  setLocalFollowing(prev => [...prev, item.id]);
                                }
                              }}
                            >
                              <Text style={{
                                color: isTopThree && !isFollowingUser && !isLocallyFollowed ? '#000' : '#fff',
                                fontWeight: 'bold',
                                fontSize: 11,
                                textAlign: 'center'
                              }}>
                                {isFollowingUser || isLocallyFollowed ? 'Following' : 'Follow'}
                              </Text>
                            </Pressable>
                          </View>
                        );
                      }}
                      style={{ marginBottom: 10, marginLeft: -20, backgroundColor: 'transparent' }}
                    />
                  </View>
                )}

                <View style={{ marginTop: 10, backgroundColor: 'transparent', }}>
                  {!debouncedSearch.trim() && recommendedUsers.length > 0 && (
                    <View style={{ marginTop: 10, marginBottom: 10, backgroundColor: 'transparent' }}>
                      <Text style={{ color: colors.text, fontSize: 18, fontWeight: 'bold', marginLeft: 5, backgroundColor: 'transparent' }}>
                        Suggested for you:
                      </Text>
                      <FlatList
                        data={recommendedUsers}
                        keyExtractor={item => item.id}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ gap: 12, paddingLeft: 5, paddingRight: 20, paddingVertical: 8, backgroundColor: 'transparent' }}
                        renderItem={({ item }) => {
                          const isFollowingUser = myFollowing?.some(f => f.following_id === item.id);
                          const isLocallyFollowed = localFollowing.includes(item.id);

                          return (
                            <View style={{ alignItems: 'center', marginRight: 20, backgroundColor: 'transparent' }}>
                              {/* Avatar */}
                              <View
                                style={{
                                  width: 76,
                                  height: 76,
                                  borderRadius: 38,
                                  backgroundColor: 'transparent',
                                  overflow: 'hidden',
                                  marginBottom: 6,
                                  marginTop: 20
                                }}
                              >
                                <Pressable
                                  onPress={() => router.push(`/profile/${item.id}`)}
                                  style={{
                                    width: 76,
                                    height: 76,
                                    borderRadius: 40,
                                    backgroundColor: 'transparent',
                                  }}
                                >
                                  <Avatar
                                    size={76}
                                    url={item.avatar_url}
                                    showButton={false}
                                    onUpload={() => { }}
                                  />
                                </Pressable>
                              </View>
                              {/* Username */}
                              <Text style={{ color: colors.text, fontSize: 15, textAlign: 'center' }}>
                                @{item.username}
                              </Text>
                              {/* Follow Button */}
                              <Pressable
                                style={{
                                  marginTop: 10,
                                  width: 95,
                                  alignItems: 'center',
                                  backgroundColor: isFollowingUser || localFollowing.includes(item.id) ? '#888' : 'rgba(106, 0, 205, 1)',
                                  borderRadius: 16,
                                  paddingHorizontal: 16,
                                  paddingVertical: 6,
                                }}
                                disabled={isFollowingUser || isLocallyFollowed}
                                onPress={async () => {
                                  Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Rigid);
                                  if (!isFollowingUser && !localFollowing.includes(item.id)) {
                                    followUser({ following_id: item.id });
                                    setLocalFollowing(prev => [...prev, item.id]); // Optimistically update UI
                                  }
                                }}
                              >
                                <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 12 }}>
                                  {isFollowingUser || isLocallyFollowed ? 'Following' : 'Follow'}
                                </Text>
                              </Pressable>
                            </View>
                          );
                        }}
                        style={{ marginBottom: 10, marginLeft: -10, backgroundColor: 'transparent' }}
                      />
                    </View>
                  )}
                </View>
                {/* Personalized Recommendations */}
                <View style={styles.recommendationsSection}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    ✨ Recommended for You
                  </Text>

                  {!fashionDNA ? (
                    <View style={styles.noDnaCard}>
                      <Text style={styles.noDnaTitle}>Complete your Fashion DNA</Text>
                      <Text style={styles.noDnaDesc}>
                        Get personalized outfit recommendations based on your style preferences
                      </Text>
                      <Pressable
                        style={styles.dnaCta}
                        onPress={() => router.push('/account/fashionDNA')}
                      >
                        <Text style={styles.dnaCtaText}>Start Fashion DNA</Text>
                      </Pressable>
                    </View>
                  ) : loadingRecommendations ? (
                    <View style={styles.loadingContainer}>
                      <Text style={[styles.loadingText, { color: colors.text }]}>
                        Generating recommendations...
                      </Text>
                    </View>
                  ) : recommendedPosts.length > 0 ? (
                    recommendedPosts.map((post: PostWithProfile) => (
                      <View key={post.id} style={styles.recommendedPost}>
                        <View style={styles.recommendationBadge}>
                          <Text style={styles.recommendationBadgeText}>
                            {Math.round(post.recommendationScore || 0)}% Match
                          </Text>
                        </View>
                        <Post
                          post={post}
                          isSnatchCircle={!!post.is_close_friends}
                        />
                      </View>
                    ))
                  ) : (
                    <View style={styles.noRecommendationsCard}>
                      <Text style={styles.noRecommendationsTitle}>No recommendations yet</Text>
                      <Text style={styles.noRecommendationsDesc}>
                        Try updating your Fashion DNA preferences or follow more users
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}
            {activeTab === 'trending' && (
              <View style={styles.trendingSection}>
                {/* Timeframe Selector */}
                <View style={styles.timeframeSelector}>
                  <View style={styles.timeframeTabs}>
                    {(['today', 'week', 'month'] as const).map((timeframe) => (
                      <Pressable
                        key={timeframe}
                        style={[
                          styles.timeframeTab,
                          {
                            backgroundColor: trendingTimeframe === timeframe
                              ? 'rgba(106, 0, 205, 1)'
                              : 'rgba(255, 255, 255, 0.1)'
                          }
                        ]}
                        onPress={() => {
                          setTrendingTimeframe(timeframe);
                          Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
                        }}
                      >
                        <Text style={[
                          styles.timeframeTabText,
                          {
                            color: trendingTimeframe === timeframe ? 'white' : 'rgba(255, 255, 255, 0.7)',
                            fontWeight: trendingTimeframe === timeframe ? '700' : '500'
                          }
                        ]}>
                          {timeframe === 'today' ? 'Today' : timeframe === 'week' ? 'This Week' : 'This Month'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
                {/* Trending Styles Quick View */}
                <View style={styles.hotStylesSection}>
                  <Text style={[styles.sectionTitle, { color: colors.text, fontSize: 16 }]}>
                    🌶️ Hot Styles Right Now
                  </Text>

                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {hotStyles.map(({ style, count, category }) => {
                      return (
                        <Pressable
                          key={style}
                          style={[
                            styles.hotStyleCard,
                            { borderColor: category?.color || '#8900b9' }
                          ]}
                          onPress={() => {
                            setActiveTab('tags');
                            setActiveStyle(style);
                          }}
                        >
                          <LinearGradient
                            colors={[
                              category?.color || '#8900b9',
                              `${category?.color || '#8900b9'}60`
                            ]}
                            style={styles.hotStyleGradient}
                          >
                            <Text style={styles.hotStyleEmoji}>
                              {category?.emoji || '🔥'}
                            </Text>
                            <Text style={styles.hotStyleName}>{style}</Text>
                            <Text style={styles.hotStyleCount}>{count}</Text>
                          </LinearGradient>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>

                {/* Trending Posts */}
                {loadingTrending ? (
                  <View style={styles.loadingContainer}>
                    <Text style={[styles.loadingText, { color: colors.text }]}>
                      Finding trending content...
                    </Text>
                  </View>
                ) : trendingPosts.length > 0 ? (
                  trendingPosts.map((post, index) => (
                    <View key={post.id} style={styles.trendingPost}>
                      {/* Trending Badge */}
                      <View style={[
                        styles.trendingBadge,
                        {
                          backgroundColor: index < 3 ? '#FFD700' :
                            index < 10 ? '#FF6B6B' : '#8900b9'
                        }
                      ]}>
                        <Text style={styles.trendingBadgeText}>
                          #{index + 1}
                        </Text>
                      </View>

                      <Post
                        post={post}
                        isSnatchCircle={!!post.is_close_friends}
                      />
                    </View>
                  ))
                ) : (
                  <View style={styles.noTrendingCard}>
                    <Text style={styles.noTrendingTitle}>No trending content yet</Text>
                    <Text style={styles.noTrendingDesc}>
                      Be the first to create viral content for {trendingTimeframe}!
                    </Text>
                  </View>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>
      {/* )} */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  searchBar: {
    top: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    width: '95%',
    justifyContent: 'space-between'
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 5,
    marginBottom: 12,
    marginTop: 20,
  },
  //Tabs
  premiumTabsContainer: {
    marginTop: 30,
    marginHorizontal: 8,
    marginBottom: 12,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
    paddingVertical: 6,
    paddingHorizontal: 6,
    backgroundColor: 'transparent',
    alignContent: 'center',
  },

  tabsBlur: {
    paddingVertical: 6,
    paddingHorizontal: 6,
  },

  tabsRowPremium: {
    flexDirection: 'row',
    gap: 20,
    backgroundColor: 'transparent',
  },

  premiumTabButton: {
    flex: 1,
    borderRadius: 36,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  activeTabButton: {
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },

  premiumTabText: {
    fontSize: 13,
    letterSpacing: 0.5,
    textAlign: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },

  // Categories
  categoriesSection: {
    marginTop: 20,
    backgroundColor: 'transparent',
    paddingHorizontal: 5,
  },
  categoryCard: {
    width: 90,
    height: 90,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    marginLeft: 5,
    marginBottom: 8,
    // Enhanced shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
    // Background for unselected state
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },

  categoryGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  // Add this new style for non-selected content
  categoryContent: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },

  categoryEmoji: {
    fontSize: 32,
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 3,
  },

  categoryName: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    // Color will be set conditionally in the component
  },

  selectedIndicator: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'white',
  },

  // Tags
  tagsSection: {
    marginTop: 20,
    backgroundColor: 'transparent',
  },
  tagsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 5,
  },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tagText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  tagCount: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
  },

  // Challenge card
  challengeCard: {
    marginHorizontal: 5,
    marginTop: 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  challengeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'transparent',
  },
  challengeEmoji: {
    fontSize: 32,
    marginRight: 12,
  },
  challengeText: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  challengeTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  challengeDesc: {
    fontSize: 14,
    opacity: 0.8,
  },
  challengeBtn: {
    backgroundColor: '#8900b9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  challengeBtnText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },

  // Search suggestions
  searchSuggestions: {
    marginTop: 20,
    backgroundColor: 'transparent',
  },
  suggestionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 5,
  },
  suggestionChip: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  suggestionText: {
    color: 'white',
    fontSize: 12,
  },
  exploreSection: {
    marginTop: 20,
    backgroundColor: 'transparent',
    marginLeft: 20
  },

  dnaCard: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    alignSelf: 'center',
    marginRight: 20,
    width: 370,
  },

  dnaGradient: {
    padding: 16,
  },

  dnaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: 'transparent',
  },

  dnaTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },

  dnaEditText: {
    color: '#8900b9',
    fontSize: 14,
    fontWeight: '600',
  },

  dnaPreferences: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: 'transparent'
  },

  dnaTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },

  dnaTagText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },

  recommendationsSection: {
    backgroundColor: 'transparent',
    alignSelf: 'center',
    marginRight: 20,
    width: 380,
  },

  noDnaCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 5,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  noDnaTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },

  noDnaDesc: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },

  dnaCta: {
    backgroundColor: '#8900b9',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
  },

  dnaCtaText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },

  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },

  loadingText: {
    fontSize: 16,
  },

  recommendedPost: {
    position: 'relative',
    marginBottom: 20,
    backgroundColor: 'transparent'
  },

  recommendationBadge: {
    position: 'absolute',
    top: 40,
    right: 10,
    backgroundColor: '#8900b9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },

  recommendationBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },

  noRecommendationsCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 5,
    alignItems: 'center',
  },

  noRecommendationsTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  noRecommendationsDesc: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    textAlign: 'center',
  },
  // Trending styles
  trendingStylesSection: {
    marginTop: 20,
    backgroundColor: 'transparent',
    marginLeft: -16
  },

  trendingStyleCard: {
    width: 120,
    height: 100,
    borderRadius: 16,
    marginRight: 12,
    marginLeft: 5,
    overflow: 'hidden',
    borderWidth: 2,
  },

  trendingStyleGradient: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  trendingStyleEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },

  trendingStyleName: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 2,
  },

  trendingStyleCount: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    textAlign: 'center',
  },

  trendingSection: {
    marginTop: 8,
    backgroundColor: 'transparent',
  },

  timeframeSelector: {
    marginHorizontal: 5,
    backgroundColor: 'transparent',
    marginRight: 0
    // marginBottom: 20,
  },

  timeframeTabs: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderRadius: 32,
    padding: 4,
    gap: 4,
  },

  timeframeTab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 32,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },

  timeframeTabText: {
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: 'transparent',
  },
  hotStylesSection: {
    marginBottom: 20,
    backgroundColor: 'transparent',
  },

  hotStyleCard: {
    width: 96,
    height: 80,
    borderRadius: 16,
    marginRight: 12,
    marginLeft: 5,
    overflow: 'hidden',
    borderWidth: 2,
  },

  hotStyleGradient: {
    flex: 1,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  hotStyleEmoji: {
    fontSize: 20,
    marginBottom: 2,
  },

  hotStyleName: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 2,
  },

  hotStyleCount: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    fontWeight: '600',
  },

  trendingPost: {
    position: 'relative',
    marginBottom: 20,
    backgroundColor: 'transparent'
  },

  trendingBadge: {
    position: 'absolute',
    top: 24,
    left: 24,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
    minWidth: 24,
    minHeight: 24,
  },

  trendingBadgeText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  trendingScore: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 2,
  },

  noTrendingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 5,
    alignItems: 'center',
    marginRight: 25,
  },

  noTrendingTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  noTrendingDesc: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    textAlign: 'center',
  },

  // Find Contacts Button
  findContactsButton: {
    marginHorizontal: 0,
    marginTop: 0,
    marginBottom: 10,
    marginRight: 20,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },

  findContactsGradient: {
    padding: 16,
  },

  findContactsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },

  findContactsText: {
    flex: 1,
    marginLeft: 12,
    backgroundColor: 'transparent',
  },

  findContactsTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },

  findContactsSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 13,
    marginTop: 2,
  },
});
