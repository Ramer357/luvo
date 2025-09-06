import { View, Text, StyleSheet, Image, TouchableOpacity, Pressable } from 'react-native'
import React, { useState } from 'react'
import { useTheme } from '@react-navigation/native'
import Avatar from './Avatar'
import Colors from '@/constants/Colors'
import { Link, useRouter } from 'expo-router'
import { Tables } from '@/types/database.types'
import { useAuth } from '@/providers/AuthProvider'
// import { Skeleton } from 'moti/skeleton';

type Profile = Tables<'profiles'>;
type ShortProfile = {
  id: string,
  username: string,
  avatar_url: string | null,
}
type Props = {
  user: ShortProfile,
  avatarSize: number,
  usernameFontSize: number,
  weeklyTheme?: boolean;
  likes?: number,
}

import { Skeleton } from 'moti/skeleton'

const UserSkeleton = ({ avatarSize, usernameWidth }: { avatarSize: number, usernameWidth: number }) => {
  return (
    <View style={styles.container}>
      <Skeleton radius="round" height={avatarSize} width={avatarSize} colorMode="light" />
      <Skeleton width={usernameWidth} height={16} colorMode="light" />
    </View>
  )
}

const UserComponent = ({user, avatarSize, usernameFontSize, weeklyTheme, likes} : Props) => {
    const {colors} = useTheme();
    const {session} = useAuth();
    const [avatarLoading, setAvatarLoading] = useState<boolean>(true);
    const router = useRouter();
    const handlePress = () => {
      console.log(user);
      if(session?.user.id === user.id) router.push('/(user)/account')
      else router.push(`/profile/${user.id}`);
    };
    return (
        <TouchableOpacity onPress={handlePress}>
          <View style={[styles.container, {backgroundColor: 'transparent'}]}>
            {/* <Skeleton width={'100%'} show /> */}
          {avatarLoading && (
            <View style={{position: 'absolute'}}>
              <Skeleton
                radius="round"
                height={avatarSize}
                width={avatarSize}
                colorMode="dark"
                // style={{ position: 'absolute', top: 0, left: 0 }}
              />
            </View>
          )}
          <Avatar
            size={avatarSize}
            url={user.avatar_url}
            showButton={false}
            onUpload={() => {}}
            onLoadEnd={() => setAvatarLoading(false)}
          />
            <View>
              <Text style={{fontSize: usernameFontSize, fontWeight: '500', marginLeft: 8, color:colors.text}}>{user.username}</Text>
              {weeklyTheme && (
                <Text style={{color: 'white', fontWeight: '400', marginLeft: 8}}>{likes} likes</Text>
              )}
            </View>
          </View>
        </TouchableOpacity>  
      )
}

const styles = StyleSheet.create({
    container: {
        width: '90%',
        borderRadius: 15,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 0,
    },
  avatar: {
    borderRadius: 200,
    overflow: 'hidden',
    maxWidth: '100%',
  },
  image: {
    objectFit: 'cover',
    paddingTop: 0,
  },
})

export default UserComponent