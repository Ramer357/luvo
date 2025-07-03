import { StyleSheet, Image, TouchableOpacity, useColorScheme, Alert, Pressable, Modal, Platform, Appearance, ActivityIndicator, FlatList, ScrollView } from 'react-native';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/providers/AuthProvider';
import Colors from '@/constants/Colors';
import { Feather, FontAwesome5, Ionicons, Octicons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import { useEffect, useMemo, useState } from 'react';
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

export default function ProfilePage() {
  const {id: idString} = useLocalSearchParams();
  const id = typeof idString === 'string' ? idString : Array.isArray(idString) ? idString[0] : ''
  const { colors } = useTheme();
  const router = useRouter();
  const { session } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const { data: following } = useGetFollowingListById(id);
  const { data: followers} = useGetFollowerListById(id);
  const {data: isFollowingQuery} = useGetFollowing(id);
  const [isFollowing, setIsFollowing] = useState<boolean>(false);
  const [crownAnimated, setCrownAnimated] = useState(false);

  const {data: iFollowTarget} = useGetFollowingById(session?.user.id ?? '', id);
  const {data: targetFollowsMe} = useGetFollowingById(id, session?.user.id ?? '');

  const [bothFollow, setBothFollow] = useState<boolean>(false);
  
  const {mutate: followUser} = useFollowUser();
  const {mutate: unfollowUser} = useUnFollowUser();

  const {mutate: addFriend} = useAddFriend();
  const {mutate: removeFriend} = useRemoveFriend();

  const {data: isFriendQuery} = useGetIsFriend(id);
  const [isFriend, setIsFriend] = useState<boolean>(false);

  const [allPosts, setAllPosts] = useState<PostWithProfile[]>([]);

  const { data: profile, isLoading: profileLoading } = useGetUserById(id);
  const { data: posts, isLoading: postsLoading, error: postsError } = useGetPostsByUser(id);

  useEffect(()=>{
    setIsFollowing(!!isFollowingQuery);
  },[isFollowingQuery])

  if (postsError) {
    return <Text>Error loading posts: {postsError.message}</Text>;
  }
  const queryClient = useQueryClient();

  useEffect(()=>{
    setIsFriend(!!isFriendQuery);
  }, [isFriendQuery])

  useEffect(()=>{
    // console.warn('I follow target: ' + !!iFollowTarget);
    // console.warn('Target follows me: ' + !!targetFollowsMe)
    // console.log(targetFollowsMe);
    setBothFollow((!!iFollowTarget && !!targetFollowsMe));
  },[iFollowTarget, targetFollowsMe]);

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

  if (!session) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }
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
    router.push(`/(user)/userlist/following/${id}`);
  }
  const handleFollowerList = () => {
    router.push(`/(user)/userlist/followers/${id}`);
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

  const handleFollow = () => {
    Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Rigid);
    if(isFollowing){
      if(isFriend){
        setIsFriend(false);
        try{
          removeFriend({userId: id});
        }
        catch(e){
          setIsFriend(true);
          console.warn(e);
        }
      }
      unfollowUser({following_id: id});
    }
    else{
      followUser({following_id: id});
    }
  }
  const handleAddFriend = () => {
    if(bothFollow){
      Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Rigid);
      setIsFriend((prev) => !prev);
      if(isFriend) {
        try{
          removeFriend({userId: id});
        }catch(e){
          console.warn(e);
          setIsFriend(true);
        }
      }
      else{
        try{
          addFriend({userId: id});
        }catch(e){
          console.warn(e);
          setIsFriend(false);
        }
      }
    }
    else{
      Alert.alert('You do not both follow each other!', 'In order to be close friends, you both need to follow each other.');
    }

  }
  return (
    <>
      <View style={styles.postsContainer}>
        <Stack.Screen options={{headerShown: true, headerBackVisible: true, headerBackButtonDisplayMode: 'minimal', headerTitle: 'Profile',headerTitleStyle: {fontSize: 20}, headerStyle: {backgroundColor: colors.background}, headerRight: () => (
          <View style={{flexDirection: 'row', alignItems: 'center', height: 24, backgroundColor: 'transparent'}}>
              <TouchableOpacity onPress={toggleColorScheme} style={styles.topButton}>
                {scheme === 'dark' ? (
                  <Feather name='moon' size={24} color={colors.text} />
                ) : (
                  <Feather name='sun' size={24} color={colors.text} />
                )}
                
              </TouchableOpacity>
              <TouchableOpacity onPress={()=>{router.push('/account/settings')}} style={styles.topButton}>
                <Feather name='settings' size={24} color={colors.text} />
              </TouchableOpacity>
          </View>
   ),
  //  headerLeft: () => (
  //   <Pressable onPress={()=> router.replace('/userlist')}>
  //     <Ionicons name='chevron-back' size={35} color={colors.text}/>
  //   </Pressable>
  //  )
    
   }} />

        {/* {posts && posts.length > 0 && ( */}
          <FlatList
            data={Array.isArray(posts) ? posts : []}
            keyExtractor={(item) => item.id}
            renderItem={(post) => {
              return (
                <Pressable style={{width: '33%', aspectRatio: 0.5, margin: 1}} onPress={() => {router.push({pathname: '/(user)/account/[id]', params: {id: post.item.id}})}}>
                  <Image source={{uri: post.item.photo_url || ''}} style={{width: '100%', aspectRatio: 0.5}} />
                </Pressable>
              );
            }}
            numColumns={3}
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
                        top: -20,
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
                        top: -20,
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
                      <View style={{alignItems: 'center', backgroundColor :'transparent'}}>
                        <Text style={{fontSize: 28, fontWeight: '600', color: colors.text}}>{profile?.display_name}</Text>
                        <Text style={styles.userStyle}>@{profile?.username}</Text>
                        <View style={{paddingVertical: 16, backgroundColor: 'transparent', alignItems: 'center'}}>
                          <Text style={{fontSize: 16, fontWeight: '400', color: colors.text, textAlign: 'center'}}>
                            {profile?.bio}
                          </Text>
                        </View>
                      </View>
                      <View style={{flexDirection: 'row', backgroundColor: 'transparent', alignItems: 'center', gap: 8}}>
                        <Pressable onPress={handleFollow} style={({pressed}) => [
                          // styles.followButton,
                          pressed ? 
                          (!isFollowing ? 
                            {...styles.followButton,backgroundColor: Colors.light.pressedColor} : {...styles.followButtonFollowing,backgroundColor: Colors.light.tint}
                          ) 
                          : (!isFollowing ? styles.followButton
                              : styles.followButtonFollowing
                            ),
                        ]}>
                          {!isFollowing && (
                            <Text style={{fontSize: 18, color: 'white', fontWeight: '500'}}>Follow</Text>
                          )}
                          {isFollowing && (
                            <Text style={{fontSize: 18, color: colors.text, fontWeight: '500'}}>Following</Text>
                          )}
                        </Pressable>
                        <Pressable onPress={handleAddFriend} style={({pressed}) => 
                          [
                          pressed ?
                          (!isFriend ?
                            {...styles.closeFriendsAdd,backgroundColor: Colors.light.pressedColor} : {...styles.closeFriendsRemove,backgroundColor: Colors.light.tint}
                          ) 
                          : (!isFriend ? styles.closeFriendsAdd
                              : styles.closeFriendsRemove
                            ),
                        ]}>
                          {isFriend ? (
                          <FontAwesome5 name='user-friends' size={22} color={'white'} style={{alignSelf: 'center'}} />
                          ) : (
                            <Octicons name='person-add' size={22} color={'white'} />
                          )}
                        </Pressable>
                      </View>
                    </View>
                  </View>          

                <View style={styles.followContainer}>

                    <Pressable style={styles.followerList} onPress={handleFollowerList}>
                      <Text style={{fontSize: 24, fontWeight: '600'}}>{followers?.length}</Text>
                      <Text style={{fontSize: 16, fontWeight: '400', opacity: 0.5}}>Followers</Text>
                    </Pressable>
                    <Pressable style={styles.followerList} onPress={handleFollowingList}>
                      <Text style={{fontSize: 24, fontWeight: '600'}}>{following?.length}</Text>
                      <Text style={{fontSize: 16, fontWeight: '400', opacity: 0.5}}>Following</Text>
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
    marginTop: 70,
    shadowColor:'#8900b9',
    shadowOpacity:0.6,
    shadowRadius:20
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
  followButton:{
    backgroundColor: Colors.light.tint,
    padding: 10,
    borderRadius: 10,
    alignContent: 'center'
  },
  followButtonFollowing:{
    backgroundColor: 'transparent',
    padding: 10,
    borderRadius: 10,
    alignContent: 'center',
    borderColor: Colors.light.tint,
    borderWidth: 2
  },
  closeFriendsAdd:{
    backgroundColor: Colors.light.tint,
    padding: 8,
    borderRadius: 10,
    alignContent: 'center',
    justifyContent: 'center',
    borderColor: Colors.light.tint,
    borderWidth: 2
  },
  closeFriendsRemove:{
    backgroundColor: 'transparent',
    padding: 8,
    borderRadius: 10,
    alignContent: 'center',
    justifyContent: 'center',
    borderColor: Colors.light.tint,
    borderWidth: 2
  },
});
