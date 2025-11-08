import { View, Text } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'
import { useTheme } from '@react-navigation/native'

const AccountStack = () => {
  const {colors} = useTheme();
  return (
    <Stack>
        <Stack.Screen name='index' options={{headerShown: true, headerTitle: "wardrobe"}} />
        <Stack.Screen name='tryon' options={{headerShown: true, headerTitle: "AI dress room", headerBackButtonDisplayMode: "minimal"}} />

    </Stack>
  )
}

export default AccountStack