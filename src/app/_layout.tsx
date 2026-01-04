import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import AuthProvider from '@/providers/AuthProvider';
import AppLightTheme from '@/constants/appLightTheme';
import AppDarkTheme from '@/constants/appDarkTheme';
import QueryProvider from '@/providers/QueryProvider';
import Toast from 'react-native-toast-message';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import NotificationProvider from '@/providers/NotificationProvider';
import { NotificationCountProvider } from '@/providers/NotificationCountContext';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: 'index',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    // Add your custom fonts here if needed
  });
  
  const colorScheme = useColorScheme();

  // Handle font loading
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  // Show loading screen while fonts aren't loaded
  if (!loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#ffffff" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <ThemeProvider value={colorScheme === 'dark' ? AppDarkTheme : AppLightTheme}>
          <QueryProvider>
            <AuthProvider>
              <NotificationCountProvider>
                <NotificationProvider>
                  <StatusBar barStyle="light-content" />
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      gestureEnabled: false,
                    }}
                  >
                    <Stack.Screen name="index" options={{ headerShown: false }} />
                    <Stack.Screen name="(user)" options={{ headerShown: false }} />
                    <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                    <Stack.Screen name="post" options={{ headerShown: false }} />
                    <Stack.Screen name='profile/[userId]/index' options={{ headerShown: false }} />
                    <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
                    <Stack.Screen name='(report)/[selectedPost]' />
                  </Stack>
                  <Toast />
                </NotificationProvider>
              </NotificationCountProvider>
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}