import { View, Text } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'

const HomeLayout = () => {
  return (
    <Stack
        screenOptions={{
            headerShown: false,
            animation: 'fade_from_bottom'
        }}
    >
        {/* <Stack.Screen name='index' options={{animation: 'slide_from_left'}} />
        <Stack.Screen name='weeklyTheme' options={{animation: 'flip'}} /> */}
    </Stack>

  )
}

export default HomeLayout