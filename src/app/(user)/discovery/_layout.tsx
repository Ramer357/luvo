import { View, Text } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'

const AccountStack = () => {
  return (
    <Stack>
        <Stack.Screen name="index" 
        options={{
          headerTitle: "Discover",
          headerLargeTitle: true,
          headerStyle: { backgroundColor: "black" },
        }}
      />
        {/* <Stack.Screen name='[id]' options={{headerShown: false}} /> */}
    </Stack>
  )
}

export default AccountStack