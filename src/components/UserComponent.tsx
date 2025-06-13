import { View, Text, StyleSheet, Image, TouchableOpacity, Pressable } from 'react-native'
import React from 'react'
import { useTheme } from '@react-navigation/native'
import Avatar from './Avatar'
import Colors from '@/constants/Colors'
import { Link, useRouter } from 'expo-router'

type Profile = {
  id: string
  username: string,
  avatar_url: string,
  email: string,
}
type User = {
  user: Profile
}

const UserComponent = ({user} : User) => {
    const {colors} = useTheme();
    const router = useRouter();
    const handlePress = () => {
      router.push(`/(user)/userlist/${user.id}`);
    };
    return (
        <Pressable onPress={handlePress}>
          <View style={[styles.container, {backgroundColor: 'transparent'}]}>
            <Avatar
              size={50}
              url={user.avatar_url}
              showButton={false}
              onUpload={() => {}}
            />
            <Text style={{fontSize: 23, fontWeight: '500', marginLeft: 12, color:colors.text}}>{user.username}</Text>
          </View>
        </Pressable>
  )
}

const styles = StyleSheet.create({
    container: {
        width: '90%',
        height: 80,
        borderRadius: 15,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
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