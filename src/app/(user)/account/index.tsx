import { StyleSheet , Image, TouchableOpacity, useColorScheme, Alert, Pressable, Modal, Platform, Appearance, ActivityIndicator, FlatList, ScrollView} from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/providers/AuthProvider';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/Colors';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import { useContext, useEffect, useState } from 'react';
import Avatar from '@/components/Avatar';
import { supabase } from '@/lib/supabase';
import { useUpdateProfile } from '@/api/profiles';
import { isLoading } from 'expo-font';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useGetFollowerList, useGetFollowing, useGetFollowingList } from '@/api/follows';
import { useGetPostsByUser } from '@/api/posts';
export default function TabTwoScreen() {
  const {colors} = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState<boolean>(false);
  const {profile, session} = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const {mutate: updateUser} = useUpdateProfile();
  const {data: followers} = useGetFollowerList();
  const {data: following} = useGetFollowingList();
  if(!session) return <ActivityIndicator />;
  const {data: posts} = useGetPostsByUser(session.user.id);
  const queryClient = useQueryClient();
  useEffect(()=> {
    if(profile?.avatar_url){
      setAvatarUrl(profile.avatar_url);
    }
  },[profile])

  // const handleLogOut = async() => {
  //   const {error} = await supabase.auth.signOut();
  //   if(error) throw new Error(error.message);
    
  //   setAvatarUrl('');
  //   queryClient.clear();
  //   router.replace('/sign-in');
  // }
  const handleLogOut = () => {
    Alert.alert(
      'Are you sure?',
      'Do you really want to log out?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          onPress: async () => {
            queryClient.clear();
            await supabase.auth.signOut();
            router.replace('/sign-in');
          }
        },
      ]
    );
  };
  async function updateProfile({
    avatar_url,
    username,
  }: {
    avatar_url: string,
    username: string
  }) {
    setLoading(true);
    try {
      
      updateUser({username, avatar_url});
    } catch (error) {
      if (error instanceof Error) {
        Alert.alert(error.message)
      }
    } finally {
      setLoading(false)
    }
  }
async function deleteAvatar(path: string) {
  // Only delete if it's not the default avatar
  try {
    console.warn(path);
    const { error } = await supabase.storage.from('avatars').remove([path]);
    if (error) {
      console.warn('Failed to delete previous avatar:', error.message);
    }
  } catch (err) {
    console.warn('Error deleting avatar:', err);
  }
}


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
    <SafeAreaView style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.header, {backgroundColor: colors.background}]}>
        <Text style={{fontSize: 30, fontWeight: '600', color: colors.text}}>Profile</Text>
        <View style={{flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background}}>

          <TouchableOpacity onPress={toggleColorScheme} style={styles.topButton}>
            {scheme === 'dark' ? (
              <Feather name='moon' size={30} color={colors.text} />
            ) : (
              <Feather name='sun' size={30} color={colors.text} />
            )}
            
          </TouchableOpacity>
          <TouchableOpacity style={styles.topButton}>
            <Feather name='settings' size={30} color={colors.text} />
          </TouchableOpacity>

        </View>
      </View>

        <View style={styles.topStats}>
            <Avatar
              size={120}
              url={avatarUrl}
              showButton={true}
              onUpload={async (url: string) => {
                if(avatarUrl && !avatarUrl.includes('defaultavatar')){
                  await deleteAvatar(avatarUrl);
                }
                setAvatarUrl(url)
                updateProfile({ username: profile?.username || '',avatar_url: url })
              }}
            />

          <View style={styles.credentials}>
            <Text style={{fontSize: 30, fontWeight: '600', color: colors.text}}>{profile?.display_name}</Text>
            <Text style={styles.userStyle}>@{profile?.username}</Text>
          </View>
        </View>          
        <View style={styles.separator} />

        <View style={styles.followContainer}>

          <Pressable style={styles.followerList} onPress={handleFollowingList}>
            <Text style={{fontSize: 25, fontWeight: '600'}}>{following?.length}</Text>
            <Text style={{fontSize: 18, fontWeight: '400', opacity: 0.5}}>Following</Text>
          </Pressable>
          <Pressable style={styles.followerList} onPress={handleFollowerList}>
            <Text style={{fontSize: 25, fontWeight: '600'}}>{followers?.length}</Text>
            <Text style={{fontSize: 18, fontWeight: '400', opacity: 0.5}}>Followers</Text>
          </Pressable>

        </View>

        <View style={styles.separator} />
      <View style={styles.postsContainer}>
        {!posts || posts.length === 0 && (
          <Text style={{top: 20, fontSize: 20, fontWeight: '500'}}>No posts</Text>
        )}
        {posts && posts.length > 0 && (
          <FlatList
            data={posts}
            renderItem={(item)=>{
              // console.log(item.item.photo_url);
              return (
                <Image source={{uri: item.item.photo_url}} style={{width: '33%', aspectRatio: 0.5, margin: 1}} />
              );
            }}
            numColumns={3}
          />
        )}
      </View>

      <View style={[styles.logOutButton, {backgroundColor: colors.background}]}>
        <TouchableOpacity onPress={handleLogOut} style={{flexDirection: 'row', alignItems: 'center'}}>
          <MaterialCommunityIcons name="logout" size={20} color="red" style={{ marginRight: 10 }} />
          <Text style={{color: 'red', fontSize: 20, fontWeight: '500'}}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: 'white'
  },
  followContainer:{
    top: 20,
    backgroundColor: 'transparent',
    marginVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around'
  },
  modalContainer:{
    flex: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,

  },
  userStyle: {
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
    height: '40%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 30,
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
    height: '40%',
    top: 25,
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
});
