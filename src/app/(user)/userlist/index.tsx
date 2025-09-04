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

type ShortProfile = {
  id: string,
  username: string,
  avatar_url: string | null,
};
type User = {
  item: ShortProfile
}
type PostType = Tables<'posts'>;
type PostWithProfile = PostType&{profiles: ShortProfile};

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
  const [activeTab, setActiveTab] = useState<'explore' | 'tags' | 'trending' | 'sales' >('tags');
  const [tabsVisible, setTabsVisible] = useState<boolean>(true);
  const [activeStyle, setActiveStyle] = useState<string | null>(null);
  const filteredUsersBySearch = filteredUsers.filter((item) => item.username.toLowerCase().includes(debouncedSearch.toLowerCase().trim()));
  const [isFollowing, setIsFollowing] = useState<boolean>(false);
  const [posts, setPosts] = useState<PostWithProfile[]>([]);

  const [bothFollow, setBothFollow] = useState<boolean>(false);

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

  const {data: postsQuery} = useGetAllPosts();

  useEffect(() => {
    if (postsQuery) {
      // Transform postsQuery to match the expected PostWithProfile type
      setPosts(
        postsQuery.map((post: PostWithProfile) => ({
          ...post,
          profiles: {
            id: post.profiles.id ?? '',
            avatar_url: post.profiles.avatar_url ?? null,
            username: post.profiles.username ?? '',
          }
        }))
      );
    } else {
      setPosts([]);
    }

  }, [postsQuery]);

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
    <ScrollView scrollEnabled={tabsVisible} style={{ ...styles.container, backgroundColor: colors.background }} contentContainerStyle={{paddingBottom: 110}} >
      <Stack.Screen options={
        {
          headerSearchBarOptions: {
            placeholder: "Search",
            hideWhenScrolling: true,
            onFocus(){
              setTabsVisible(false);
            },
            onBlur(){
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
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 168, marginRight:17, backgroundColor:'transparent'}}>
            {['Explore', 'Tags', 'Trending','Sales', ].map((label : string) => (
              <Pressable
                key={label}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: 7,
                  marginHorizontal: 4,
                  backgroundColor: activeTab === label.toLowerCase() ? 'rgba(106, 0, 205, 1)' : 'rgba(106, 0, 205, 0.5)',
                  borderRadius: 56,
                }}
                onPress={() => {
                  setActiveTab(label.toLowerCase() as 'explore' | 'tags' | 'trending' | 'sales');
                }}
              >
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: "600" }}>
                  {label}
                </Text>
              </Pressable>
            ))}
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
                if(post.styles?.includes(activeStyle))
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
        </>
      )}

      <View style={{ marginTop: 20, backgroundColor: 'transparent', }}>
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
});
