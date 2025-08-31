import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { View, ActivityIndicator, Text } from 'react-native';
import * as Linking from 'expo-linking';

export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    const handleDeepLink = async (url: string) => {
      console.log('🔗 Processing auth callback URL:', url);
      
      try {
        const { data, error } = await supabase.auth.exchangeCodeForSession(url);
        
        if (error) {
          console.error('❌ Auth callback error:', error);
          router.replace('/(auth)/sign-in');
          return;
        }

        if (data.session) {
          console.log('✅ Auth successful, redirecting to app');
          router.replace('/(user)');
        } else {
          console.log('❌ No session found, redirecting to sign-in');
          router.replace('/(auth)/sign-in');
        }
      } catch (error) {
        console.error('💥 Unexpected auth callback error:', error);
        router.replace('/(auth)/sign-in');
      }
    };

    // Handle initial URL if app was opened from deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink(url);
      }
    });

    // Listen for incoming deep links while app is running
    const subscription = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    return () => subscription?.remove();
  }, []);

  return (
    <View style={{ 
      flex: 1, 
      justifyContent: 'center', 
      alignItems: 'center', 
      backgroundColor: '#000' 
    }}>
      <ActivityIndicator size="large" color="rgba(106, 0, 205, 1)" />
      <Text style={{ 
        color: 'white', 
        marginTop: 20, 
        fontSize: 16,
        fontWeight: '600' 
      }}>
        Completing sign in...
      </Text>
    </View>
  );
}