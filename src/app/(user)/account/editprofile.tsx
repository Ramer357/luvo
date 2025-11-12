import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions
} from 'react-native'
import React, { useEffect, useState, useRef } from 'react'
import { useRouter, Stack } from 'expo-router'
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import Avatar from '@/components/Avatar';
import { useGetUserById, useUpdateProfile } from '@/api/profiles';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { useQueryClient } from '@tanstack/react-query';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';

// Add animation values to your component
const EditProfile = () => {
  const router = useRouter();
  const { colors } = useTheme();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [uploadingAvatar, setUploadingAvatar] = useState<boolean>(false);
  const { mutate: updateUser } = useUpdateProfile();
  const { session } = useAuth();
  const queryClient = useQueryClient();

  // Fetch user profile
  const { data: profile } = useGetUserById(session?.user.id ?? '');

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const avatarScaleAnim = useRef(new Animated.Value(0.8)).current;
  const itemAnimations = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  useEffect(() => {
    // Entry animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(avatarScaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
    ]).start();

    // Stagger item animations
    itemAnimations.forEach((anim, index) => {
      Animated.timing(anim, {
        toValue: 1,
        duration: 500,
        delay: index * 100 + 400,
        useNativeDriver: true,
      }).start();
    });
  }, []);


  async function updateProfile({
    avatar_url,
    username,
  }: {
    avatar_url: string,
    username: string
  }) {
    setLoading(true);
    try {
      updateUser({ username, avatar_url, display_name: profile?.display_name || "", bio: profile?.bio || '' });

      Toast.show({
        type: 'success',
        text1: 'Profile Updated! ✨',
        text2: 'Your changes have been saved',
        visibilityTime: 3000,
      });
    } catch (error) {
      if (error instanceof Error) {
        Toast.show({
          type: 'error',
          text1: 'Update Failed 😔',
          text2: error.message,
          visibilityTime: 4000,
        });
      }
    } finally {
      setLoading(false)
    }
  }

  // Add this helper function to delete avatar from Supabase storage
  const deleteAvatar = async (url: string) => {
    // Extract the file path from the URL
    const filePath = url.split('/').pop();
    if (!filePath) return;
    // Adjust the bucket name if needed
    const { error } = await supabase.storage.from('avatars').remove([filePath]);
    if (error) throw error;
  };

  const handleAvatarUpload = async (url: string) => {
    setUploadingAvatar(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      if (avatarUrl && !avatarUrl.includes('defaultavatar')) {
        await deleteAvatar(avatarUrl);
      }
      setAvatarUrl(url);
      await updateProfile({ username: profile?.username || '', avatar_url: url });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const navigateToEdit = (path: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(path as any);
  };

  // Enhanced ProfileItem component
  const ProfileItem = ({
    icon,
    label,
    value,
    onPress,
    animationValue,
    editable = true
  }: {
    icon: string,
    label: string,
    value: string,
    onPress: () => void,
    animationValue: Animated.Value,
    editable?: boolean
  }) => (
    <Animated.View
      style={[
        styles.profileItem,
        {
          opacity: animationValue,
          transform: [{
            translateX: animationValue.interpolate({
              inputRange: [0, 1],
              outputRange: [50, 0],
            })
          }]
        }
      ]}
    >
      <BlurView intensity={15} tint="dark" style={styles.profileItemBlur}>
        <TouchableOpacity
          onPress={onPress}
          style={[
            styles.profileItemContent,
            !editable && styles.profileItemDisabled
          ]}
          disabled={!editable}
          activeOpacity={0.7}
        >
          <View style={styles.profileItemLeft}>
            <View style={[
              styles.iconContainer,
              !editable && styles.iconContainerDisabled
            ]}>
              <MaterialIcons name={icon as any} size={24} color={editable ? "rgba(106, 0, 205, 1)" : "#666"} />
            </View>
            <View style={styles.profileItemInfo}>
              <Text style={[styles.profileItemLabel, { color: colors.text }]}>
                {label}
              </Text>
              <Text style={[
                styles.profileItemValue,
                { color: colors.text },
                !value && styles.profileItemPlaceholder
              ]} numberOfLines={2}>
                {value || 'Tap to add'}
              </Text>
            </View>
          </View>


          <TouchableOpacity
            onPress={onPress}
            style={styles.editButtonContainer}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 1)']}
              style={styles.editButton}
            >
              <MaterialIcons name="edit" size={18} color="white" />
              <Text style={styles.editButtonText}>EDIT</Text>
            </LinearGradient>
          </TouchableOpacity>
        </TouchableOpacity>
      </BlurView>
    </Animated.View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: 'Edit Profile',
          headerTitleStyle: { fontSize: 20, fontWeight: 'bold' },
          headerStyle: { backgroundColor: 'transparent' },
          headerTintColor: colors.text,
          headerTransparent: true,
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.back();
              }}
              style={styles.backButton}
            >
              <Ionicons name="chevron-back" size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        }}
      />

      {/* Floating Background Elements */}
      <View style={styles.backgroundContainer}>
        <LinearGradient
          colors={[colors.background, 'rgba(0, 0, 0, 0)', colors.background]}
          style={styles.backgroundGradient}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View
          style={[
            styles.contentContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }
          ]}
        >
          {/* Enhanced Avatar Section */}
          <BlurView intensity={20} tint="dark" style={styles.avatarSection}>
            <LinearGradient
              colors={['rgba(185, 0, 0, 0)', 'transparent']}
              style={styles.avatarGradient}
            >
              <Animated.View
                style={[
                  styles.avatarContainer,
                  { transform: [{ scale: avatarScaleAnim }] }
                ]}
              >
                <Avatar
                  size={140}
                  url={avatarUrl}
                  showButton={true}
                  onUpload={handleAvatarUpload}
                />
                {uploadingAvatar && (
                  <View style={styles.uploadingOverlay}>
                    <ActivityIndicator size="large" color="#ffffffff" />
                    <Text style={styles.uploadingText}>Uploading...</Text>
                  </View>
                )}
              </Animated.View>

              <Text style={[styles.avatarLabel, { color: colors.text }]}>
                Tap to change profile picture
              </Text>
            </LinearGradient>
          </BlurView>

          {/* Enhanced Profile Information */}
          <View style={styles.profileInfo}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Profile Information
            </Text>

            <ProfileItem
              icon="person"
              label="Display Name"
              value={profile?.display_name || ''}
              onPress={() => navigateToEdit('/(user)/account/edit/displayname')}
              animationValue={itemAnimations[1]}
            />

            <ProfileItem
              icon="alternate-email"
              label="Username"
              value={profile?.username || ''}
              onPress={() => navigateToEdit('/(user)/account/edit/username')}
              animationValue={itemAnimations[2]}
            />

            <ProfileItem
              icon="info"
              label="Bio"
              value={profile?.bio || ''}
              onPress={() => router.push({ pathname: '/(user)/account/edit/[field]', params: { field: 'bio' } })}
              animationValue={itemAnimations[3]}
            />
            
            <ProfileItem
              icon="camera-alt"
              label="Instagram"
              value={profile?.instagram || ''}
              onPress={() => navigateToEdit('/(user)/account/edit/instagram')}
              animationValue={itemAnimations[4]}
            />

            <ProfileItem
              icon="music-note"
              label="TikTok"
              value={profile?.tiktok || ''}
              onPress={() => navigateToEdit('/(user)/account/edit/tiktok')}
              animationValue={itemAnimations[5]}
            />
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  )
}

export default EditProfile

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black'
  },
  backgroundContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'black'
  },
  backgroundGradient: {
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 1,
    backgroundColor: 'transparent'
  },
  scrollContent: {
    paddingTop: 100,
    paddingBottom: 30,
  },
  contentContainer: {
    padding: 20,
  },
  avatarSection: {
    borderRadius: 25,
    marginBottom: 30,
    overflow: 'hidden',
  },
  avatarGradient: {
    padding: 30,
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadingText: {
    color: 'white',
    marginTop: 10,
    fontSize: 14,
    fontWeight: '500',
  },
  avatarLabel: {
    fontSize: 14,
    opacity: 0.8,
    textAlign: 'center',
    marginBottom: 20,
  },
  userStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.8,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  profileInfo: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  profileItem: {
    borderRadius: 15,
    marginBottom: 15,
    overflow: 'hidden',
  },
  profileItemBlur: {
    padding: 0,
  },
  profileItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(137, 0, 185, 0.1)',
  },
  profileItemDisabled: {
    opacity: 0.6,
  },
  profileItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  iconContainerDisabled: {
    backgroundColor: 'rgba(102, 102, 102, 0.2)',
  },
  profileItemInfo: {
    flex: 1,
  },
  profileItemLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    opacity: 0.8,
  },
  profileItemValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  profileItemPlaceholder: {
    opacity: 0.6,
    fontStyle: 'italic',
  },
  editButtonContainer: {
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    minWidth: 80,
    justifyContent: 'center',
  },
  editButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 6,
    letterSpacing: 0.5,
  },
  lockedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(102, 102, 102, 0.2)',
    borderRadius: 20,
  },
  lockedText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
});