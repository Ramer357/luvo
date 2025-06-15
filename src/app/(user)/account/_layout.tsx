import { View, Text } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'

const AccountStack = () => {
  return (
    <Stack>
        <Stack.Screen name='index' options={{headerShown: false}} />
        <Stack.Screen name='following' options={{headerShown: false}} />
        <Stack.Screen name='followers' options={{headerShown: false}} />
        <Stack.Screen name='settings' options={{headerShown: false}} />
        <Stack.Screen name='editprofile' options={{headerShown: false}} />
    </Stack>
  )
}

export default AccountStack