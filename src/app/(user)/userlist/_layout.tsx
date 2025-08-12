import { View, Text } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'

const AccountStack = () => {
  return (
    <Stack>
        <Stack.Screen name='index' options={{headerShown: true}} />
        {/* <Stack.Screen name='[id]' options={{headerShown: false}} /> */}
    </Stack>
  )
}

export default AccountStack