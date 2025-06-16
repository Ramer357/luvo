import { Alert, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import Avatar from '@/components/Avatar';
import { useUpdateProfile } from '@/api/profiles';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { useQueryClient } from '@tanstack/react-query';

const EditProfile = () => {
    const router = useRouter();
    const {colors} = useTheme();
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const {mutate:updateUser} = useUpdateProfile();
    const {profile, session} = useAuth();
    const queryClient = useQueryClient();

    useEffect(()=> {
        if(profile?.avatar_url){
        setAvatarUrl(profile.avatar_url);
        }
    },[profile]);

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
useEffect(()=>{
    const channels = supabase.channel('edit-profiles-subscribtion')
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
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>

        <Pressable onPress={()=>router.back()} style={({pressed}) => [
        pressed ? {opacity : 0.17} : {opacity: 1},
        {marginRight: 0,}
        ]}>
            <Ionicons name='chevron-back' size={35} color={colors.text}/>
        </Pressable>

        <Text style={{fontSize: 30, fontWeight: '500', color: colors.text}}>Edit Profile</Text>

      </View>
      <View style={styles.topCreds}>
        <View style={{alignItems: 'center'}}>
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
        </View>
            <View>
                <Text style={{color: colors.text, fontSize: 25}}>{profile?.display_name}</Text>
            </View>
        </View>

    </SafeAreaView>
  )
}

export default EditProfile

const styles = StyleSheet.create({
    container:{
        flex: 1,
    },
    header:{
        flexDirection: 'row',
        alignItems: 'center',
    },
    topCreds:{
        backgroundColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center'
    },
})