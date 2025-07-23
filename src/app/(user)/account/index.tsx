import { StyleSheet, Image, TouchableOpacity, useColorScheme, Alert, Pressable, Modal, Platform, Appearance, ActivityIndicator, FlatList, ScrollView } from 'react-native';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/providers/AuthProvider';
import Colors from '@/constants/Colors';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Avatar from '@/components/Avatar';
import { supabase } from '@/lib/supabase';
import { useGetUserById, useUpdateProfile } from '@/api/profiles';
import { useQueryClient } from '@tanstack/react-query';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useGetFollowerListById, useGetFollowingListById } from '@/api/follows';
import { useGetPostsByUser } from '@/api/posts';
import LottieView from 'lottie-react-native';
import React from 'react';
import { colors } from 'react-native-elements';
export default function TabTwoScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { session } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [postCountData, setPostCountData] = useState<any[]>([]);
  const [postCountError, setPostCountError] = useState<any>(null);
  const [totalLikes, setTotalLikes] = useState(0);
  const [numberOfPosts, setNumberOfPosts] = useState(0);
  const [has5Posts, setHas5Posts] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      // Number of posts
      const { count: postCount } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', session?.user?.id ?? '');
      setNumberOfPosts(postCount ?? 0);

      if (postCount !== null && postCount >= 5) setHas5Posts(true);

      // Total likes
      let postsData: { likes_count?: number | null }[] = [];
      if (session?.user?.id) {
        const { data } = await supabase
          .from('posts')
          .select('likes_count')
          .eq('user_id', session.user.id);
        postsData = data ?? [];
      }
      setTotalLikes(
        Array.isArray(postsData)
          ? postsData.reduce((sum, posts) => sum + (posts.likes_count ?? 0), 0)
          : 0
      );
    };
    if (session?.user.id) fetchStats();
  }, [session?.user.id]);

  const [crownAnimated, setCrownAnimated] = useState(false);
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
  const [allPosts, setAllPosts] = useState<PostWithProfile[]>([]);

  type ProfileType = {
    avatar_url?: string | null;
    bio?: string | null;
    display_name?: string;
    email?: string | null;
    group?: string;
    id?: string;
    updated_at?: string;
    username?: string;
    influence_score?: number | null;
  };

  const { data: profile, isLoading: profileLoading } = useGetUserById(session?.user.id ?? '') as { data: ProfileType, isLoading: boolean };
  const { data: posts, isLoading: postsLoading, error: postsError } = useGetPostsByUser(session?.user.id ?? '');

  if (postsError) {
    return <Text>Error loading posts: {postsError.message}</Text>;
  }
  const queryClient = useQueryClient();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['posts', session?.user.id] });
    setRefreshing(false);
  }, [queryClient, session?.user.id]);

  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    }
  }, [profile])

  useFocusEffect(
    React.useCallback(() => {
      setCrownAnimated(false);
    }, [])
  );

  // async function updateProfile({
  //   avatar_url,
  //   username,
  // }: {
  //   avatar_url: string,
  //   username: string
  // }) {
  //   setLoading(true);
  //   try {

  //     updateUser({username, avatar_url, });
  //   } catch (error) {
  //     if (error instanceof Error) {
  //       Alert.alert(error.message)
  //     }
  //   } finally {
  //     setLoading(false)
  //   }
  // }

  useEffect(() => {
    const fetchAllPosts = async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('id, user_id, upVote, downVote, profiles(username, avatar_url)');
      if (!error) setAllPosts(data);
    };
    fetchAllPosts();
  }, []);

  useEffect(() => {
    const channels = supabase.channel('profiles-subscribtion')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${session?.user.id}` },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ['profiles'] });
          console.log('Change received!', payload);
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channels);
    }
  }, [])

  if (!session) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }
  if (!session.user.id) return null;
  const { data: followers } = useGetFollowerListById(session.user.id);
  const { data: following } = useGetFollowingListById(session.user.id);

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
    router.push('/(user)/account/following');
  }
  const handleFollowerList = () => {
    router.push('/(user)/account/followers');
  }
  const colorScheme = useColorScheme();
  const [scheme, setScheme] = useState(colorScheme);
  function toggleColorScheme() {
    if (Platform.OS !== 'web') {
      const newScheme = scheme === 'dark' ? 'light' : 'dark';
      Appearance.setColorScheme(newScheme);
      setScheme(newScheme);
    }
  }

  const influenceScore = (totalLikes + (followers?.length ?? 0)) / numberOfPosts;

  useEffect(() => {
    const updateInfluenceScore = async () => {
      if (
        session?.user?.id &&
        typeof influenceScore === 'number' &&
        !isNaN(influenceScore)
      ) {

        const updateData: ProfileType = {
          influence_score: influenceScore,
        };

        const { error } = await supabase
          .from('profiles')
          .update(updateData)
          .eq('id', session.user.id);

        if (error) {
          console.error('Failed to update influence_score:', error.message);
        } else {
          // Optionally refresh profile query if you use react-query
          queryClient.invalidateQueries({ queryKey: ['profiles', session.user.id] });
        }
      }
    };
    updateInfluenceScore();
  }, [influenceScore, session?.user?.id]);

  return (
    <>
      <View style={styles.postsContainer}>
        <Stack.Screen options={{
          headerShown: true, headerTitle: 'Profile', headerTitleStyle: { fontSize: 20 }, headerStyle: { backgroundColor: colors.background }, headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', height: 24, backgroundColor: 'transparent' }}>
              <TouchableOpacity onPress={toggleColorScheme} style={styles.topButton}>
                {scheme === 'dark' ? (
                  <Feather name='moon' size={24} color={colors.text} />
                ) : (
                  <Feather name='sun' size={24} color={colors.text} />
                )}

              </TouchableOpacity>
              <TouchableOpacity onPress={() => { router.push('/account/settings') }} style={styles.topButton}>
                <Feather name='settings' size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
          ),

        }} />

        {/* {posts && posts.length > 0 && ( */}
        <FlatList
          data={Array.isArray(posts) ? posts : []}
          keyExtractor={(item) => item.id}
          renderItem={(post) => {
            return (
              <Pressable style={{ width: '33%', aspectRatio: 0.5, margin: 1 }} onPress={() => { router.push({ pathname: '/(user)/account/[id]', params: { id: post.item.id } }) }}>
                <Image source={{ uri: post.item.photo_url || '' }} style={{ width: '100%', aspectRatio: 0.5 }} />
              </Pressable>
            );
          }}
          numColumns={3}
          refreshing={refreshing}
          onRefresh={onRefresh}
          ListHeaderComponent={
            <View style={[styles.container, { backgroundColor: colors.background }]}>
              {isNumberOne && (
                !crownAnimated ? (
                  <LottieView
                    source={require('@assets/animations/crownAnimation.json')}
                    autoPlay
                    loop={false}
                    onAnimationFinish={() => setCrownAnimated(true)}
                    style={{
                      position: 'absolute',
                      width: 180,
                      height: 180,
                      left: 106,
                      top: -25,
                      zIndex: 1,
                    }}
                  />
                ) : (
                  <Image
                    source={require('@assets/images/crown.png')}
                    style={{
                      position: 'absolute',
                      width: 180,
                      height: 180,
                      left: 106,
                      top: -25,
                      zIndex: 1,
                      resizeMode: 'contain',
                    }}
                  />
                )
              )}
              <View style={styles.topStats}>
                {profileLoading && (<ActivityIndicator />)}
                <Avatar
                  size={120}
                  url={avatarUrl}
                  showButton={false}
                  onUpload={() => { }}
                />

                <View style={styles.credentials}>
                  <View style={{ alignItems: 'center', backgroundColor: 'transparent' }}>
                    <Text style={{ fontSize: 28, fontWeight: '600', color: colors.text }}>{profile?.display_name}</Text>
                    <Text style={styles.userStyle}>@{profile?.username}</Text>
                    {has5Posts ? (
                      <Text style={styles.scoreStyle}>Influence score: {influenceScore}</Text>
                    ) : (
                      <Text style={styles.scoreStyle}>Upload 5 posts to unlock influence score</Text>
                    )}
                    <View style={{ paddingVertical: 16, backgroundColor: 'transparent', alignItems: 'center' }}>
                      <Text style={{ fontSize: 16, fontWeight: '400', color: colors.text, textAlign: 'center' }}>
                        {profile?.bio}
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', backgroundColor: 'transparent', gap: 8 }}>
                    <Pressable onPress={() => { router.push('/account/editprofile') }} style={({ pressed }) => [
                      styles.editProfile,
                      pressed ? { backgroundColor: Colors.light.pressedColor } : { backgroundColor: Colors.light.tint }
                    ]}>
                      <Text style={{ fontSize: 16, color: 'white' }}>Edit profile</Text>
                    </Pressable>
                    <Pressable style={({ pressed }) => [
                      styles.closeFriendsButton,
                      pressed ? { backgroundColor: Colors.light.pressedColor } : { backgroundColor: Colors.light.tint }
                    ]}
                      onPress={() => router.push('/(user)/account/close-friends')}>
                      <FontAwesome5 name='user-friends' size={16} color={'white'} style={{ alignSelf: 'center' }} />
                    </Pressable>
                  </View>
                </View>
              </View>

              <View style={styles.followContainer}>

                <Pressable style={styles.followerList} onPress={handleFollowerList}>
                  <Text style={{ fontSize: 24, fontWeight: '600' }}>{followers?.length}</Text>
                  <Text style={{ fontSize: 16, fontWeight: '400', opacity: 0.5 }}>Followers</Text>
                </Pressable>
                <Pressable style={styles.followerList} onPress={handleFollowingList}>
                  <Text style={{ fontSize: 24, fontWeight: '600' }}>{following?.length}</Text>
                  <Text style={{ fontSize: 16, fontWeight: '400', opacity: 0.5 }}>Following</Text>
                </Pressable>

              </View>
            </View>
          }
        />
        {/* )} */}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    // flex: 0.2,
    padding: 10,
    backgroundColor: 'white'
  },
  followContainer: {
    backgroundColor: 'transparent',
    marginVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    // borderTopColor: '#ccc',
    // borderBottomColor: '#ccc',
    // borderBottomWidth: 1,
    // borderTopWidth: 1,
    paddingTop: 5
  },
  userStyle: {
    backgroundColor: "transparent",
    fontSize: 18,
    fontWeight: '400',
    opacity: 0.5
  },
  separator: {
    top: 25,
    width: '100%',
    backgroundColor: '#ccc',
    height: 0.6,
  },
  emailStyle: {
    fontSize: 20,
    fontWeight: '400',
  },
  profilePic: {
    width: 100,
    aspectRatio: 1,
    alignSelf: 'flex-start',
  },
  credentials: {
    marginTop: 8,
    backgroundColor: 'transparent',
    alignItems: 'center'
  },
  topStats: {
    // flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    backgroundColor: 'transparent',
    borderRadius: 20,
    marginTop: 60,
    shadowColor: '#8900b9',
    shadowOpacity: 0.6,
    shadowRadius: 20
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  followerList: {
    alignItems: 'center'
  },
  topButton: {
    marginHorizontal: 10,
  },
  postsContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  logOutButton: {
    position: 'absolute',
    bottom: 150,
    backgroundColor: 'transparent',
    padding: 1,
    width: 100,
    alignItems: 'center',
    marginLeft: 20,
  },
  editProfile: {
    // top: 20,
    backgroundColor: Colors.light.tint,
    padding: 12,
    borderRadius: 24,
    alignContent: 'center',
    justifyContent: 'center'
  },
  closeFriendsButton: {
    // top: 20,
    backgroundColor: Colors.light.tint,
    padding: 12,
    borderRadius: 24,
    alignContent: 'center',
    justifyContent: 'center'
  },
  scoreStyle: {
    backgroundColor: "transparent",
    fontSize: 18,
    fontWeight: '400',
    opacity: 0.5,
    top: 20
  },
});
