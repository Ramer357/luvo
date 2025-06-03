import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native'
import React from 'react'
import { useTheme } from '@react-navigation/native'
import Avatar from './Avatar'
import Colors from '@/constants/Colors'
import { useRouter } from 'expo-router'

type Profile = {
    username: string,
    avatarUrl: string,
    userId: string,
}

const UserComponent = ({username, avatarUrl, userId} : Profile) => {
    const {colors} = useTheme();
    const router = useRouter();
    const handlePress = () => {
        router.push(`/(user)/${userId}`);
    }
    return (
  <TouchableOpacity onPress={handlePress}>
        <View style={[styles.container, {backgroundColor: 'transparent'}]}>
            
                <Avatar
                    size={50}
                    url={avatarUrl}
                    showButton={false}
                    onUpload={() => {}}
                />
                <Text style={{fontSize: 23, fontWeight: '500', marginLeft: 12}}>{username}</Text>
            
        </View>
    </TouchableOpacity>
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