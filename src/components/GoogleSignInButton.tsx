import React, { useState } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
} from 'react-native';
import { AntDesign } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '@/lib/supabase';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';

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

      // Create redirect URI that works with Expo Go
      const redirectTo = makeRedirectUri({
        scheme: undefined, // Let Expo handle the scheme
      });
      
      console.log('🚀 Using redirect URI:', redirectTo);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) {
        console.error('❌ Google sign-in error:', error);
        Toast.show({
          type: 'error',
          text1: 'Sign In Failed 😔',
          text2: error.message,
          visibilityTime: 4000,
        });
        return;
      }

      if (data.url) {
        console.log('🔗 Opening OAuth URL:', data.url);

        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          redirectTo
        );

        console.log('📱 Auth session result:', result);

        if (result.type === 'success') {
          console.log('✅ OAuth success, processing URL:', result.url);

          // Extract tokens from the redirect URL fragment and set the session
          try {
            const url = result.url;
            const fragment = url.includes('#') ? url.split('#')[1] : url.split('?')[1];
            const params = new URLSearchParams(fragment);

            const accessToken = params.get('access_token');
            const refreshToken = params.get('refresh_token');

            if (accessToken) {
              const { data: sessionData, error: setSessionError } = await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken || '',
              });

              if (setSessionError) {
                console.error('❌ Session error:', setSessionError);
                Toast.show({
                  type: 'error',
                  text1: 'Authentication Failed 😔',
                  text2: setSessionError.message,
                  visibilityTime: 4000,
                });
                return;
              }

              console.log('🎉 Session set successfully:', sessionData?.user?.email);

              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Toast.show({
                type: 'success',
                text1: 'Welcome! 🎉',
                text2: sessionData?.user?.email
                  ? `Signed in as ${sessionData.user.email}`
                  : 'Successfully signed in with Google',
                visibilityTime: 3000,
              });

              if (onSuccess) onSuccess();
              return;
            } else {
              Toast.show({
                type: 'error',
                text1: 'Authentication Failed 😔',
                text2: 'No access token found in redirect URL',
                visibilityTime: 4000,
              });
              return;
            }
          } catch (fallbackError) {
            console.error('❌ Token extraction failed:', fallbackError);
            Toast.show({
              type: 'error',
              text1: 'Authentication Failed 😔',
              text2: 'Could not extract session from redirect URL',
              visibilityTime: 4000,
            });
            return;
          }
        } else if (result.type === 'cancel') {
          Toast.show({
            type: 'info',
            text1: 'Sign In Cancelled',
            text2: 'Google sign-in was cancelled',
            visibilityTime: 2000,
          });
        }
      }
    } catch (error: any) {
      console.error('💥 Unexpected Google auth error:', error);
      Toast.show({
        type: 'error',
        text1: 'Network Error 📡',
        text2: 'Please check your connection and try again',
        visibilityTime: 4000,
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