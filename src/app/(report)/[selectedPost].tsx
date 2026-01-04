import { View, Text } from 'react-native'
import React from 'react'
import ReportSheet from '@/components/ReportSheet'
import { Stack, useLocalSearchParams } from 'expo-router'

const ReportSheetScreen = () => {
  const selectedPostParam = useLocalSearchParams();
  const selectedPost = selectedPostParam.selectedPost.toString();
  return (
    <>
      <Stack.Screen 
        options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: [0.7],
            gestureEnabled: true,
            headerShown: true,
            headerStyle: {
              backgroundColor: 'transparent'
            },
            headerTitle: 'Report Post',
            contentStyle:{
              backgroundColor: 'transparent'
            }
          }} 
        />
      <ReportSheet selectedPost={selectedPost} />
    </>
  )
}

export default ReportSheetScreen