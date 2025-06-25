import { ActivityIndicator, Alert, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import Avatar from '@/components/Avatar';
import { useGetUserById, useUpdateProfile } from '@/api/profiles';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { useQueryClient } from '@tanstack/react-query';

const EditProfile = () => {
    const router = useRouter();
    const {colors} = useTheme();
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const {mutate:updateUser} = useUpdateProfile();
    const {session} = useAuth();
    const queryClient = useQueryClient();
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

  const {data: profile} = useGetUserById(session?.user.id ?? '');
    useEffect(()=> {
        if(profile?.avatar_url){
        setAvatarUrl(profile.avatar_url);
        }
    },[profile]);

    
  if (!session) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  async function updateProfile({
    avatar_url,
    username,
  }: {
    avatar_url: string,
    username: string
  }) {
    setLoading(true);
    try {
      updateUser({username, avatar_url, display_name: profile?.display_name || "", bio:profile?.bio || ''});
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
    <View style={styles.container}>
      {/* <View style={styles.header}>

        <Pressable onPress={()=>router.back()} style={({pressed}) => [
        pressed ? {opacity : 0.17} : {opacity: 1},
        {marginRight: 4,}
        ]}>
            <Ionicons name='chevron-back' size={32} color={colors.text}/>
        </Pressable>
        <Text style={{fontSize: 24, fontWeight: '500', color: colors.text}}>Edit Profile</Text>
      </View> */}

      <View style={styles.avatar}>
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
      </View>
        <View style={styles.editInfo}>
          <View style={styles.email}>
            {/* <Text style={{color: colors.text, fontSize: 20, fontWeight: '600'}}>Email</Text> */}
            <Pressable style={styles.editEmail} >
              <Text style={{color: colors.text, fontSize: 20}}>{profile?.email}</Text>
            </Pressable>
          </View>
          <View style={styles.displayName}>
            <Text  style={{color: colors.text, fontSize: 20, fontWeight: '600'}}>Display Name</Text>
            <Pressable onPress={()=>router.push('/(user)/account/edit/displayname')} style={styles.editDisplayName} >
              <Text style={{color: colors.text, fontSize: 20, fontWeight: '400'}}>{profile?.display_name}</Text>
              <Ionicons name='chevron-forward' size={20} color={colors.text}/>
            </Pressable>
          </View>
          <View style={styles.username}>
            <Text style={{color: colors.text, fontSize: 20, fontWeight: '600'}}>Username</Text>
            <Pressable onPress={()=>router.push('/(user)/account/edit/username')} style={styles.editDisplayName} >
              <Text style={{color: colors.text, fontSize: 20}}>{profile?.username}</Text>
              <Ionicons name='chevron-forward' size={20} color={colors.text}/>
            </Pressable>
          </View>
          <View style={styles.username}>
            <Text style={{color: colors.text, fontSize: 20, fontWeight: '600'}}>Bio</Text>
            <Pressable onPress={()=>router.push({pathname: '/(user)/account/edit/[field]', params: {field: 'bio'}})} style={styles.editDisplayName} >
              {profile?.bio && profile?.bio?.length <= 20 ? (
                <Text style={{color: colors.text, fontSize: 20}}>{profile?.bio}</Text>
              ) : (
                <Text style={{color: colors.text, fontSize: 20}}>{profile?.bio?.slice(0, 20)}...</Text>
              )}
              <Ionicons name='chevron-forward' size={20} color={colors.text}/>
            </Pressable>
          </View>

        </View>

        

    </View>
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
    avatar:{
      flex: 2,
      backgroundColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center'
    },
    editInfo:{
      gap:32,
      flex: 7,
      left: 10,
      top: 24
    },
    displayName:{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    username:{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    email:{
      // flexDirection: 'column',
      // alignItems: 'flex-start',
    },
    editEmail:{
      backgroundColor: 'transparent',
      alignItems: 'center',
      width: '92%',
      // top: 12,
      
    },
    editDisplayName:{
      width: '55%',
      borderRadius: 5,
      right: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end'
    }
})