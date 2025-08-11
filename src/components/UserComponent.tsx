import { View, Text, StyleSheet, Image, TouchableOpacity, Pressable } from 'react-native'
import React from 'react'
import { useTheme } from '@react-navigation/native'
import Avatar from './Avatar'
import Colors from '@/constants/Colors'
import { Link, useRouter } from 'expo-router'
import { Tables } from '@/types/database.types'
import { useAuth } from '@/providers/AuthProvider'

type Profile = Tables<'profiles'>;
type Props = {
  user: Profile,
  avatarSize: number,
  usernameFontSize: number,
  showOnlineStatus?: boolean;
}

const UserComponent = ({user, avatarSize, usernameFontSize} : Props) => {
    const {colors} = useTheme();
    const {session} = useAuth();
    const router = useRouter();
    const handlePress = () => {
      if(session?.user.id === user.id) router.push('/(user)/account')
      else router.push(`/(user)/userlist/${user.id}`);
    };

    return (
        <Pressable onPress={handlePress} style={({pressed}) => [
          pressed ? {opacity: 0.5} : {opacity: 1}
        ]}>
          <View style={[styles.container, {backgroundColor: 'transparent'}]}>
            <Avatar
              size={avatarSize}
              url={user.avatar_url}
              showButton={false}
              onUpload={() => {}}
            />
            <Text style={{fontSize: usernameFontSize, fontWeight: '500', marginLeft: 8, color:colors.text}}>{user.username}</Text>
          </View>
        </Pressable>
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