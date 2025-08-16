import React, { useState } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
  Platform,
} from 'react-native';
import { AntDesign } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '@/lib/supabase';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';
import * as Linking from 'expo-linking';

WebBrowser.maybeCompleteAuthSession();

interface GoogleSignInButtonProps {
  onSuccess?: () => void;
  style?: any;
}

const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onSuccess,
  style
}) => {
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      console.log('🚀 Starting Google OAuth...');

      // Create redirect URL using your app's scheme
      const redirectUrl = 'luvo://auth/callback';
      console.log('🔗 Using redirect URL:', redirectUrl);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        console.error('❌ OAuth initialization error:', error);
        Toast.show({
          type: 'error',
          text1: 'Sign In Failed 😔',
          text2: error.message,
          visibilityTime: 4000,
        });
        return;
      }

      if (data.url) {
        console.log('🌐 Generated OAuth URL:', data.url);

        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          redirectUrl,
          {
            showInRecents: true,
          }
        );

        console.log('📱 WebBrowser result:', result);

        if (result.type === 'success') {
          console.log('✅ OAuth flow completed, result URL:', result.url);

          // Parse the URL for tokens
          if (result.url) {
            try {
              const url = new URL(result.url);
              
              // Check both hash and search params
              const hashParams = new URLSearchParams(url.hash.substring(1));
              const searchParams = new URLSearchParams(url.search);
              
              const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
              const refreshToken = hashParams.get('refresh_token') || searchParams.get('refresh_token');
              const error = hashParams.get('error') || searchParams.get('error');

              console.log('🔍 Parsed tokens:', {
                hasAccessToken: !!accessToken,
                hasRefreshToken: !!refreshToken,
                hasError: !!error,
                error: error
              });

              if (error) {
                console.error('❌ OAuth error:', error);
                Toast.show({
                  type: 'error',
                  text1: 'Authentication Failed 😔',
                  text2: error,
                  visibilityTime: 4000,
                });
                return;
              }

              if (accessToken) {
                console.log('🎯 Setting session with tokens...');
                
                const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
                  access_token: accessToken,
                  refresh_token: refreshToken || '',
                });

                if (sessionError) {
                  console.error('❌ Session error:', sessionError);
                  Toast.show({
                    type: 'error',
                    text1: 'Session Error 😔',
                    text2: sessionError.message,
                    visibilityTime: 4000,
                  });
                  return;
                }

                if (sessionData?.user) {
                  console.log('🎉 Session established:', sessionData.user.email);
                  
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  Toast.show({
                    type: 'success',
                    text1: 'Welcome! 🎉',
                    text2: `Signed in as ${sessionData.user.email}`,
                    visibilityTime: 3000,
                  });

                  if (onSuccess) onSuccess();
                  return;
                }
              }

              // Fallback: wait for session to be established
              console.log('⏳ Waiting for session to be established...');
              
              let retries = 0;
              const maxRetries = 15;
              
              while (retries < maxRetries) {
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                const { data: sessionData } = await supabase.auth.getSession();
                
                if (sessionData?.session?.user) {
                  console.log('🎉 Session detected:', sessionData.session.user.email);
                  
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  Toast.show({
                    type: 'success',
                    text1: 'Welcome! 🎉',
                    text2: `Signed in as ${sessionData.session.user.email}`,
                    visibilityTime: 3000,
                  });

                  if (onSuccess) onSuccess();
                  return;
                }
                
                retries++;
                console.log(`🔄 Session check ${retries}/${maxRetries}`);
              }

              Toast.show({
                type: 'warning',
                text1: 'Authentication Timeout',
                text2: 'Please try again',
                visibilityTime: 4000,
              });

            } catch (urlError) {
              console.error('❌ Error parsing result URL:', urlError);
              Toast.show({
                type: 'error',
                text1: 'URL Parse Error',
                text2: 'Could not process authentication result',
                visibilityTime: 4000,
              });
            }
          }

        } else if (result.type === 'cancel') {
          Toast.show({
            type: 'info',
            text1: 'Sign In Cancelled',
            text2: 'Google sign-in was cancelled',
            visibilityTime: 2000,
          });
        } else {
          console.error('❌ OAuth failed:', result);
          Toast.show({
            type: 'error',
            text1: 'Authentication Failed 😔',
            text2: 'Failed to complete authentication',
            visibilityTime: 4000,
          });
        }
      }

    } catch (error: any) {
      console.error('💥 Google sign-in error:', error);
      Toast.show({
        type: 'error',
        text1: 'Sign In Failed 😔',
        text2: error.message || 'An unexpected error occurred',
        visibilityTime: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      onPress={handleGoogleSignIn}
      style={[styles.googleButton, style]}
      disabled={loading}
      activeOpacity={0.8}
    >
      <BlurView intensity={15} tint="light" style={styles.googleBlur}>
        <LinearGradient
          colors={loading ? ['#999', '#777'] : ['#4285F4', '#34A853']}
          style={styles.googleGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="white" />
              <Text style={styles.loadingText}>Connecting...</Text>
            </View>
          ) : (
            <View style={styles.googleContent}>
              <AntDesign name="google" size={24} color="white" />
              <Text style={styles.googleText}>Continue with Google</Text>
            </View>
          )}
        </LinearGradient>
      </BlurView>
    </TouchableOpacity>
  );
};

export default GoogleSignInButton;

const styles = StyleSheet.create({
  googleButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#4285F4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    marginVertical: 10,
  },
  googleBlur: {
    overflow: 'hidden',
  },
  googleGradient: {
    paddingVertical: 18,
    paddingHorizontal: 30,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  googleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleText: {
    fontSize: 18,
    color: 'white',
    fontWeight: 'bold',
    marginLeft: 12,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
});