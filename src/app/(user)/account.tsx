import { StyleSheet , Image, TouchableOpacity, useColorScheme, Alert} from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/providers/AuthProvider';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/Colors';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import { useContext, useEffect, useState } from 'react';
import Avatar from '@/components/Avatar';
import { supabase } from '@/lib/supabase';
import { useUpdateProfile } from '@/api/profiles';
import { isLoading } from 'expo-font';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

export default function TabTwoScreen() {
  const {colors} = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState<boolean>(false);
  const {profile, session} = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const {mutate: updateUser} = useUpdateProfile();
  const queryClient = useQueryClient();

  useEffect(()=> {
    if(profile?.avatar_url){
      setAvatarUrl(profile.avatar_url);
    }
  },[profile])

  const handleLogOut = async() => {
    const {error} = await supabase.auth.signOut();
    if(error) throw new Error(error.message);
    
    setAvatarUrl('');
    queryClient.clear();
    
  }

  async function updateProfile({
    avatar_url,
    username,
  }: {
    avatar_url: string,
    username: string
  }) {
    try {
      setLoading(true);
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

  return (
    <SafeAreaView style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.header, {backgroundColor: colors.background}]}>
        <Text style={{fontSize: 30, fontWeight: '600', color: colors.text}}>Profile</Text>
        <View style={{flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background}}>

          <TouchableOpacity style={styles.topButton}>
            <Feather name='settings' size={30} color={colors.text} />
          </TouchableOpacity>

        </View>
      </View>
      <View style={styles.topStats}>
        {loading && (
          <Text>Loading...</Text>
        )}
        {!loading && (
          <Avatar
            size={100}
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
        )}
        <View style={styles.credentials}>
          <Text style={styles.userStyle}>{profile?.username}</Text>
        </View>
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
  userStyle: {
    fontSize: 25,
    fontWeight: '600',
    marginLeft: 20,
  },
  emailStyle:{
    fontSize: 20,
    fontWeight: '400',
  },
  profilePic: {
    width: 100,
    aspectRatio: 1,
    marginRight: 10,
    alignSelf: 'flex-start',
  },
  credentials:{
      backgroundColor: 'transparent'
  },
  topStats:{
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 30,
    backgroundColor: 'transparent',
    borderRadius: 20,
    justifyContent: 'flex-start',
  },
  header:{
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },

  topButton: {
    marginHorizontal: 10,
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
