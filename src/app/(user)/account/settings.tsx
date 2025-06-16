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



  return (
    <SafeAreaView style={[styles.container, {backgroundColor: colors.background}]}>
        <View style={{flexDirection: 'row', backgroundColor: 'transparent', alignItems: 'center'}}>
            <Pressable onPress={()=>router.back()} style={({pressed}) => [
                pressed ? {opacity : 0.17} : {opacity: 1},
                {marginRight: 5}]}>
                <Ionicons name='chevron-back' size={35} color={colors.text}/>
            </Pressable>
            
            <View style={[styles.header, {backgroundColor: 'transparent'}]}>
                <Text style={{fontSize: 30, fontWeight: '600', color: colors.text}}>Settings</Text>
            </View>
        </View>

        <View style={[styles.logOutButton]}>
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
  header:{
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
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
