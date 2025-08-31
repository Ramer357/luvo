import { View, Text } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'
import { useTheme } from '@react-navigation/native'

const AccountStack = () => {
  const {colors} = useTheme();
  return (
    <Stack>
        <Stack.Screen name='index' options={{headerShown: true}} />
        <Stack.Screen name='following' options={{headerShown: false}} />
        <Stack.Screen name='followers' options={{headerShown: false}} />
        <Stack.Screen name='settings' options={{headerShown: false}} />
        <Stack.Screen name='notificationsCenter' options={{headerShown: false}} />
        <Stack.Screen name='editprofile' options={{headerShown: true, headerBackButtonDisplayMode: 'minimal', headerTitle: "Edit profile", headerTitleStyle:{fontSize: 20},headerStyle:{backgroundColor: colors.background}}} />
        <Stack.Screen name='influence' options={{headerShown: false}} />
        <Stack.Screen name='contacts' options={{headerShown: false}} />

    </Stack>
  )
}

export default AccountStack