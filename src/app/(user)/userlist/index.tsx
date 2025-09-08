import { Animated, FlatList, Image, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import UserComponent from '@/components/UserComponent';
import { useGetUsers } from '@/api/profiles';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@react-navigation/native';
import { AntDesign, FontAwesome } from '@expo/vector-icons';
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
};
type User = {
  item: ShortProfile
}
type PostType = Tables<'posts'>;
type PostWithProfile = PostType & { profiles: ShortProfile, recommendationScore?: number };

export default function FriendList() {

  const { colors } = useTheme();
  const { session } = useAuth();
  const { data: users, error } = useGetUsers();

  const [localFollowing, setLocalFollowing] = useState<string[]>([]);

  const followButtonAnim = useRef(new Animated.Value(1)).current;
  const [initialFollowingIds, setInitialFollowingIds] = useState<string[]>([]);

  const searchRef = useRef<TextInput>(null);

  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const filteredUsers = users?.filter(user => user.id !== session?.user.id) ?? [];
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [activeTab, setActiveTab] = useState<'explore' | 'tags' | 'trending' | 'sales'>('tags');
  const [tabsVisible, setTabsVisible] = useState<boolean>(true);
  const [activeStyle, setActiveStyle] = useState<string | null>(null);
  const filteredUsersBySearch = filteredUsers.filter((item) => item.username.toLowerCase().includes(debouncedSearch.toLowerCase().trim()));
  const [isFollowing, setIsFollowing] = useState<boolean>(false);
  const [posts, setPosts] = useState<PostWithProfile[]>([]);

  const [bothFollow, setBothFollow] = useState<boolean>(false);

  const [recommendedPosts, setRecommendedPosts] = useState<PostWithProfile[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  // Get user's fashion DNA
  const { data: fashionDNA } = useGetFashionDNA(session?.user?.id ?? '');

  // Add this function inside your component
  // Add this function inside your component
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

  function formatCount(n: number): string {
    if (n < 1000) return n.toString();
    if (n < 1_000_000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'K';
    return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + 'M';
  }

  const { mutate: followUser } = useFollowUser();
  const { mutate: unfollowUser } = useUnFollowUser();

  const [isFriend, setIsFriend] = useState<boolean>(false);
  const { mutate: removeFriend } = useRemoveFriend();

  const { data: myFollowing } = useGetFollowingListById(session?.user.id ?? '');
  const myFollowingIds = myFollowing?.map(f => f.following_id) ?? [];

  const styleCategories = [
    { emoji: '👔', style: 'Business', color: '#3B82F6' },
    { emoji: '👗', style: 'Classy', color: '#ffb700' },
    { emoji: '👟', style: 'Casual', color: '#10B981' },
    { emoji: '🔥', style: 'Streetwear', color: '#343434' },
    { emoji: '🌟', style: 'Glam', color: '#8B5CF6' },
    { emoji: '🎨', style: 'Artistic', color: '#EF4444' },
    { emoji: '🏖️', style: 'Beach', color: '#06B6D4' },
    { emoji: '🎭', style: 'Vintage', color: '#84CC16' },
    { emoji: '🌸', style: 'Soft', color: '#F472B6' },
    { emoji: '🖤', style: 'Gothic', color: '#1F2937' },
    { emoji: '☀️', style: 'Summer', color: '#FBBF24' }
  ];

  const { data: postsQuery } = useGetAllPosts();

  // Update your existing useEffect for posts
  useEffect(() => {
    if (postsQuery) {
      const transformedPosts = postsQuery.map((post: PostWithProfile) => ({
        ...post,
        profiles: {
          id: post.profiles.id ?? '',
          avatar_url: post.profiles.avatar_url ?? null,
          username: post.profiles.username ?? '',
        }
      }));

      setPosts(transformedPosts);

      // Generate recommendations if fashion DNA is available
      if (fashionDNA && activeTab === 'explore') {
        setLoadingRecommendations(true);
        const recommendations = generateOutfitRecommendations(fashionDNA, transformedPosts);
        setRecommendedPosts(recommendations);
        setLoadingRecommendations(false);
      }
    } else {
      setPosts([]);
      setRecommendedPosts([]);
    }
  }, [postsQuery, fashionDNA, activeTab]);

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

  const recommendedUsers = filteredUsers
    .filter(u =>
      //u.influence_score && u.influence_score > 10 &&
      !initialFollowingIds.includes(u.id)
    )
    .slice(0, 50);

  return (
    <ScrollView scrollEnabled={tabsVisible} style={{ ...styles.container, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 110 }} >
      <Stack.Screen options={
        {
          headerSearchBarOptions: {
            placeholder: "Search",
            hideWhenScrolling: true,
            onFocus() {
              setTabsVisible(false);
            },
            onBlur() {
              setTabsVisible(true);
            },
            onChangeText(e) {
              setSearch(e.nativeEvent.text);
            },
          },
          headerLargeTitle: true,
          headerTitle: 'Discover',
          headerStyle: {
            backgroundColor: colors.background,
          }
        }} />

      {debouncedSearch.trim() && (
        <FlatList
          data={filteredUsersBySearch}
          keyExtractor={(item) => item.id}
          renderItem={({ item }: User) => (
            <UserComponent user={item} avatarSize={48} usernameFontSize={20} />
          )}
          style={{ marginTop: 50 }}
          contentContainerStyle={{ gap: 15, marginTop: 20, marginLeft: 5 }}
        />
      )}
      {tabsVisible && (
        <>
          <View style={styles.premiumTabsContainer}>
            {/* <BlurView intensity={25} tint="dark" style={styles.tabsBlur}> */}
              <View style={styles.tabsRowPremium}>
                {['Explore', 'Tags', 'Trending', 'Sales'].map((label: string) => (
                  <Pressable
                    key={label}
                    style={[
                      styles.premiumTabButton,
                      activeTab === label.toLowerCase() && styles.activeTabButton
                    ]}
                    onPress={() => {
                      setActiveTab(label.toLowerCase() as 'explore' | 'tags' | 'trending' | 'sales');
                    }}
                  >
                    {activeTab === label.toLowerCase() && (
                      <LinearGradient
                        colors={['rgba(137, 0, 185, 0.8)', 'rgba(137, 0, 185, 0.5)']}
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
                      avatarSize={46}
                      usernameFontSize={22}
                      isSnatchCircle={!!post.is_close_friends}
                    />
                  )
              })}
            </>
          )}
        {activeTab === 'explore' && (
          <View style={styles.exploreSection}>
            {/* Fashion DNA Summary */}
            {fashionDNA && (
              <View style={styles.dnaCard}>
                <LinearGradient
                  colors={['rgba(137, 0, 185, 0.3)', 'rgba(255, 255, 255, 0.1)']}
                  style={styles.dnaGradient}
                >
                  <View style={styles.dnaHeader}>
                    <Text style={styles.dnaTitle}>🧬 Your Fashion DNA</Text>
                    <Pressable onPress={() => router.push('/account/fashionDNA')}>
                      <Text style={styles.dnaEditText}>Edit</Text>
                    </Pressable>
                  </View>
                  
                <View style={styles.dnaPreferences}>
                  {fashionDNA.style_data?.slice(0, 3).map((styleData: any, index: number) => {
                    // Extract the actual style string
                    const style = typeof styleData === 'string' 
                      ? styleData 
                      : styleData?.style || styleData?.name || 'Unknown';
                    
                    return (
                      <View key={`dna-tag-${index}`} style={styles.dnaTag}>
                        <Text style={styles.dnaTagText}>{style}</Text>
                      </View>
                    );
                  })}
                </View>
                </LinearGradient>
              </View>
            )}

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
                      avatarSize={46}
                      usernameFontSize={22}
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

            {/* Trending Styles Based on DNA */}
            {fashionDNA?.style_data && (
              <View style={styles.trendingStylesSection}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  🔥 Trending in Your Styles
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {fashionDNA.style_data?.slice(0, 5).map((styleData: any, index: number) => {
                    // Extract the actual style string
                    const style = typeof styleData === 'string' 
                      ? styleData 
                      : styleData?.style || styleData?.name;
                    
                    // Skip if no valid style
                    if (!style || typeof style !== 'string') return null;
                    
                    const matchingCategory = styleCategories.find(cat => 
                      cat.style.toLowerCase() === style.toLowerCase()
                    );
                    
                    if (!matchingCategory) return null;
                    
                    return (
                      <Pressable
                        key={`${style}-${index}`} // Add index to ensure unique keys
                        style={[styles.trendingStyleCard, { borderColor: matchingCategory.color }]}
                        onPress={() => {
                          setActiveTab('tags');
                          setActiveStyle(style);
                        }}
                      >
                        <LinearGradient
                          colors={[matchingCategory.color, `${matchingCategory.color}60`]}
                          style={styles.trendingStyleGradient}
                        >
                          <Text style={styles.trendingStyleEmoji}>{matchingCategory.emoji}</Text>
                          <Text style={styles.trendingStyleName}>{style}</Text>
                          <Text style={styles.trendingStyleCount}>
                            {posts.filter(p => p.styles?.includes(style)).length} posts
                          </Text>
                        </LinearGradient>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </View>
        )}
        </>
      )}

      {/* Top Influencers Section */}
      {!debouncedSearch.trim() && (
        <View style={{ marginTop: 20, marginBottom: 0, backgroundColor: 'transparent' }}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: 'bold', marginLeft: 5, backgroundColor: 'transparent' }}>
            🌟 Top Influencers
          </Text>
          <FlatList
            data={filteredUsers
              .filter(u => u.influence_score && u.influence_score > 0) // Only users with influence scores
              .sort((a, b) => (b.influence_score || 0) - (a.influence_score || 0)) // Sort by influence score descending
              .slice(0, 20) // Limit to top 20 influencers
            }
            keyExtractor={item => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingHorizontal: 5, paddingVertical: 8, backgroundColor: 'transparent' }}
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
                <View style={{ alignItems: 'center', width: 90, backgroundColor: 'transparent' }}>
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
                      fontSize: 10,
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

                  {/* Influence Score */}
                  <Text style={{
                    color: isTopThree ? '#FFD700' : 'rgba(255, 255, 255, 0.7)',
                    fontSize: 11,
                    textAlign: 'center',
                    fontWeight: '600',
                    marginTop: 2
                  }}>
                    ⚡ {formatCount(item.influence_score)} 
                  </Text>

                  {/* Follow Button */}
                  <Pressable
                    style={{
                      marginTop: 8,
                      width: 85,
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
            style={{ marginBottom: 10, backgroundColor: 'transparent' }}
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
              contentContainerStyle={{ gap: 12, paddingHorizontal: -5, paddingVertical: 8, backgroundColor: 'transparent', width: recommendedUsers.length * 90 + (recommendedUsers.length - 1) * 12 + 20, height: 200 }}
              renderItem={({ item }) => {
                const isFollowingUser = myFollowing?.some(f => f.following_id === item.id);
                const isLocallyFollowed = localFollowing.includes(item.id);

                return (
                  <View style={{ alignItems: 'center', width: 90, backgroundColor: 'transparent' }}>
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
              style={{ marginBottom: 10, backgroundColor: 'transparent' }}
            />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    left: 10,
    top: 50,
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
  marginTop: 168,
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
  backgroundColor: 'transparent'
},

tabsBlur: {
  paddingVertical: 6,
  paddingHorizontal: 6,
},

tabsRowPremium: {
  flexDirection: 'row',
  gap: 4,
  backgroundColor: 'transparent',
},

premiumTabButton: {
  flex: 1,
  borderRadius: 16,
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

  // Trending outfits
  trendingSection: {
    marginTop: 20,
    backgroundColor: 'transparent',
  },
  outfitGrid: {
    paddingHorizontal: 5,
  },
  outfitCard: {
    flex: 1,
    margin: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  outfitImage: {
    width: '100%',
    height: 180,
  },
  outfitOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  outfitLikes: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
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
    fontSize: 10,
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
  },

  dnaCard: {
    marginHorizontal: 5,
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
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
  },

  recommendationBadge: {
    position: 'absolute',
    top: 10,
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

  trendingStylesSection: {
    marginTop: 20,
    backgroundColor: 'transparent',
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
    fontSize: 10,
    textAlign: 'center',
  },
});
