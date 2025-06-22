import { StyleSheet , Image, TouchableOpacity, useColorScheme, Alert, Pressable, Modal, Platform, Appearance, ActivityIndicator, FlatList, ScrollView} from 'react-native';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/providers/AuthProvider';
import Colors from '@/constants/Colors';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import Avatar from '@/components/Avatar';
import { supabase } from '@/lib/supabase';
import { useGetUserById, useUpdateProfile } from '@/api/profiles';
import { useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { useGetFollowerList, useGetFollowingList } from '@/api/follows';
import { useGetPostsByUser } from '@/api/posts';
export default function TabTwoScreen() {
  const {colors} = useTheme();
  const router = useRouter();
  const { session} = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const {data: followers} = useGetFollowerList();
  const {data: following} = useGetFollowingList();

  if (!session) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }
  const {data:profile, isLoading: profileLoading} = useGetUserById(session.user.id);
  const {data: posts, isLoading: postsLoading, error: postsError} = useGetPostsByUser(session.user.id);

  if (postsError) {
    return <Text>Error loading posts: {postsError.message}</Text>;
}
  const queryClient = useQueryClient();

  useEffect(()=> {
    if(profile?.avatar_url){
      setAvatarUrl(profile.avatar_url);
    }
  },[profile])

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

useEffect(()=>{
    const channels = supabase.channel('profiles-subscribtion')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${session?.user.id}` },
        (payload) => {
          queryClient.invalidateQueries({queryKey: ['profiles']});
          console.log('Change received!', payload);
        }
      )
      .subscribe()

      return () => {
        supabase.removeChannel(channels);
      }
},[])

const handleFollowingList = () => {
    router.push('/(user)/account/following');
}
const handleFollowerList = () => {
    router.push('/(user)/account/followers');
}
const colorScheme = useColorScheme();
const [scheme, setScheme] = useState(colorScheme);
function toggleColorScheme(){
  if(Platform.OS !== 'web'){
    const newScheme = scheme === 'dark' ? 'light' : 'dark';
    Appearance.setColorScheme(newScheme);
    setScheme(newScheme);
  }
}
  return (
    <>
      <View style={styles.postsContainer}>
        <Stack.Screen options={{headerShown: true, headerTitle: 'Profile', headerStyle: {backgroundColor: colors.background}, headerRight: () => (
          <View style={{flexDirection: 'row'}}>
              <TouchableOpacity onPress={toggleColorScheme} style={styles.topButton}>
                {scheme === 'dark' ? (
                  <Feather name='moon' size={30} color={colors.text} />
                ) : (
                  <Feather name='sun' size={30} color={colors.text} />
                )}
                
              </TouchableOpacity>
              <TouchableOpacity onPress={()=>{router.push('/account/settings')}} style={styles.topButton}>
                <Feather name='settings' size={30} color={colors.text} />
              </TouchableOpacity>
          </View>
   ),
    headerTitleStyle: {fontSize: 20},
   }} />
        {!posts || posts.length === 0 && (
          <Text style={{top: 20, fontSize: 20, fontWeight: '500'}}>No posts</Text>
        )}
        {posts && posts.length > 0  && (
          <FlatList
            data={posts}
            keyExtractor={(item) => item.id}
            renderItem={(post)=>{
              return (
                <Image source={{uri: post.item.photo_url || ''}} style={{width: '33%', aspectRatio: 0.5, margin: 1}} />
              );
            }}
            numColumns={3}
            ListHeaderComponent={
              <View style={[styles.container, {backgroundColor: colors.background}]}>

                  <View style={styles.topStats}>
                    {profileLoading && (<Text>Loading avatar...</Text>)}
                      <Avatar
                        size={120}
                        url={avatarUrl}
                          showButton={false}
                          onUpload={()=>{}}
                      />

                    <View style={styles.credentials}>
                      <View style={{alignItems: 'center', backgroundColor :'transparent'}}>
                        <Text style={{fontSize: 30, fontWeight: '600', color: colors.text}}>{profile?.display_name}</Text>
                        <Text style={styles.userStyle}>@{profile?.username}</Text>
                        <View style={{paddingVertical: 8, backgroundColor: 'transparent'}}>
                          <Text style={{fontSize: 16, fontWeight: '400', color: colors.text, textAlign: 'center'}}>
                            {profile?.bio}
                          </Text>
                        </View>
                      </View>
                      <Pressable onPress={()=>{router.push('/account/editprofile')}} style={({pressed}) => [
                        styles.editProfile,
                        pressed ? {backgroundColor: Colors.light.pressedColor} : {backgroundColor: Colors.light.tint}
                      ]}>
                        <Text style={{fontSize: 16, color: 'white'}}>Edit profile</Text>
                      </Pressable>
                    </View>
                  </View>          

                  <View style={styles.followContainer}>

                    <Pressable style={styles.followerList} onPress={handleFollowingList}>
                      <Text style={{fontSize: 25, fontWeight: '600'}}>{followers?.length}</Text>
                      <Text style={{fontSize: 18, fontWeight: '400', opacity: 0.5}}>Followers</Text>
                    </Pressable>
                    <Pressable style={styles.followerList} onPress={handleFollowerList}>
                      <Text style={{fontSize: 25, fontWeight: '600'}}>{following?.length}</Text>
                      <Text style={{fontSize: 18, fontWeight: '400', opacity: 0.5}}>Following</Text>
                    </Pressable>

                  </View>
              </View>
            }
          />
        )}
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
  followContainer:{
    backgroundColor: 'transparent',
    marginVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    // borderTopColor: '#ccc',
    // borderBottomColor: '#ccc',
    // borderBottomWidth: 1,
    // borderTopWidth: 1,
    paddingTop: 10
  },
  userStyle: {
    backgroundColor: "transparent",
    fontSize: 20,
    fontWeight: '400',
    opacity: 0.5
  },
  separator:{
    top:25,
    width: '100%',
    backgroundColor: '#ccc',
    height: 0.6,
  },
  emailStyle:{
    fontSize: 20,
    fontWeight: '400',
  },
  profilePic: {
    width: 100,
    aspectRatio: 1,
    alignSelf: 'flex-start',
  },
  credentials:{
      backgroundColor: 'transparent',
      alignItems: 'center'
  },
  topStats:{
    // flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    backgroundColor: 'transparent',
    borderRadius: 20,
  },
  header:{
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  followerList:{
    alignItems: 'center'
  },

  topButton: {
    marginHorizontal: 10,
  },
  postsContainer:{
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
  editProfile:{
    top: 20,
    backgroundColor: Colors.light.tint,
    padding: 10,
    borderRadius: 30,
  },
});
