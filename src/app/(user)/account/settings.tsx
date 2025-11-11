import {
  StyleSheet,
  Image,
  TouchableOpacity,
  useColorScheme,
  Alert,
  Pressable,
  Modal,
  Platform,
  Appearance,
  ActivityIndicator,
  FlatList,
  ScrollView,
  Animated,
  Dimensions,
  Switch
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/providers/AuthProvider';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/Colors';
import { Feather, Ionicons, MaterialCommunityIcons, FontAwesome5, MaterialIcons, Entypo } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import { useContext, useEffect, useState, useRef } from 'react';
import Avatar from '@/components/Avatar';
import { supabase } from '@/lib/supabase';
import { useUpdateProfile } from '@/api/profiles';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useGetPostsByUser } from '@/api/posts';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import NetInfo from '@react-native-community/netinfo';
import { saveNotificationSettings } from "@/lib/notifications";
import { setNotificationSettings } from "@/components/notificationsettings";
import { savePrivacySettings } from "@/components/savePrivacySettings";


const { width, height } = Dimensions.get('window');

// Notification configuration
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

interface SettingItemProps {
  icon: string;
  iconFamily: 'Ionicons' | 'MaterialCommunityIcons' | 'FontAwesome5' | 'MaterialIcons';
  title: string;
  subtitle?: string;
  onPress?: () => void;
  hasSwitch?: boolean;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
  danger?: boolean;
  showArrow?: boolean;
  index: number;
}

export default function Settings() {
  const { colors } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState<boolean>(false);
  const { profile, session } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const { mutate: updateUser } = useUpdateProfile();

  // Notification states
  const [notifications, setNotifications] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [likesNotifications, setLikesNotifications] = useState(true);
  const [commentsNotifications, setCommentsNotifications] = useState(true);
  const [followsNotifications, setFollowsNotifications] = useState(true);

  const [darkMode, setDarkMode] = useState(useColorScheme() === 'dark');
  const [privacyMode, setPrivacyMode] = useState(false);

  const { data: posts } = useGetPostsByUser(session?.user.id ?? '');
  const queryClient = useQueryClient();

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(-50)).current;
  const profileAnim = useRef(new Animated.Value(0)).current;

  // Load notification settings on component mount
  useEffect(() => {
    loadNotificationSettings();
    checkPushPermissions();
  }, []);

  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    }

    // Start animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(headerAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
      Animated.spring(profileAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
    ]).start();
  }, [profile]);

  // Load notification settings from AsyncStorage
  const loadNotificationSettings = async () => {
    try {
      const settings = await AsyncStorage.getItem('notificationSettings');
      if (settings) {
        const parsed = JSON.parse(settings);
        setNotifications(parsed.notifications ?? true);
        setLikesNotifications(parsed.likesNotifications ?? true);
        setCommentsNotifications(parsed.commentsNotifications ?? true);
        setFollowsNotifications(parsed.followsNotifications ?? true);
      }
    } catch (error) {
      console.error('Error loading notification settings:', error);
    }
  };

  // Save notification settings to AsyncStorage
  const saveNotificationSettings = async (newSettings: any) => {
    try {
      await AsyncStorage.setItem('notificationSettings', JSON.stringify(newSettings));
    } catch (error) {
      console.error('Error saving notification settings:', error);
    }
  };

  // Check push notification permissions
  const checkPushPermissions = async () => {
    const { status } = await Notifications.getPermissionsAsync();
    setPushEnabled(status === 'granted');
  };

  // Request push notification permissions
  const requestPushPermissions = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    setPushEnabled(status === 'granted');

    if (status === 'granted') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Push notifications have been enabled!');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Permission Denied', 'Please enable notifications in your device settings to receive push notifications.');
    }
  };

  // Handle notification toggle
  const handleNotificationToggle = async (value: boolean) => {
    setNotifications(value);

    const newSettings = {
      notifications: value,
      likesNotifications,
      commentsNotifications,
      followsNotifications,
    };

    await saveNotificationSettings(newSettings);
    setNotificationSettings(newSettings);

    if (!value) {
      setLikesNotifications(false);
      setCommentsNotifications(false);
      setFollowsNotifications(false);

      const disabledSettings = {
        ...newSettings,
        likesNotifications: false,
        commentsNotifications: false,
        followsNotifications: false,
      };

      await saveNotificationSettings(disabledSettings);
      setNotificationSettings(disabledSettings);
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Handle specific notification type toggles
  const handleSpecificNotificationToggle = async (
    type: 'likes' | 'comments' | 'follows',
    value: boolean
  ) => {
    // Update the corresponding state
    switch (type) {
      case 'likes':
        setLikesNotifications(value);
        break;
      case 'comments':
        setCommentsNotifications(value);
        break;
      case 'follows':
        setFollowsNotifications(value);
        break;
    }

    // Save to AsyncStorage
    const newSettings = {
      notifications,
      likesNotifications: type === 'likes' ? value : likesNotifications,
      commentsNotifications: type === 'comments' ? value : commentsNotifications,
      followsNotifications: type === 'follows' ? value : followsNotifications,
    };

    await saveNotificationSettings(newSettings);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Handle notifications settings navigation
  const handleNotificationSettings = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    showNotificationModal();
  };

  // Show notification settings modal
  const [notificationModalVisible, setNotificationModalVisible] = useState(false);

  const showNotificationModal = () => {
    setNotificationModalVisible(true);
  };

  const handlePrivacySettings = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    showPrivacyModal();
  };


  const [privacyModalVisible, setPrivacyModalVisible] = useState(false);
  const [isPrivateProfile, setIsPrivateProfile] = useState(false);
  const [aiRecognitionConsent, setAiRecognitionConsent] = useState(true);

  const showPrivacyModal = () => setPrivacyModalVisible(true);
  const hidePrivacyModal = () => setPrivacyModalVisible(false);

  const handleSavePrivacySettings = async () => {
    await savePrivacySettings({
      isPrivateProfile,
      aiRecognitionConsent,
    });
    hidePrivacyModal();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  <Modal visible={privacyModalVisible} transparent animationType="slide">
    <View style={{
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'center',
      alignItems: 'center',
    }}>
      <View style={{
        backgroundColor: '#111',
        borderRadius: 20,
        padding: 20,
        width: '90%',
      }}>
        <Text style={{ color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 20 }}>
          Privacy Settings
        </Text>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 }}>
          <Text style={{ color: '#fff', fontSize: 16 }}>Private Profile</Text>
          <Switch
            value={isPrivateProfile}
            onValueChange={setIsPrivateProfile}
          />
        </View>

        <Text style={{ color: '#aaa', fontSize: 13, marginBottom: 15 }}>
          Only approved followers can see your posts.
        </Text>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 }}>
          <Text style={{ color: '#fff', fontSize: 16 }}>AI Recognition Consent</Text>
          <Switch
            value={aiRecognitionConsent}
            onValueChange={setAiRecognitionConsent}
          />
        </View>

        <Text style={{ color: '#aaa', fontSize: 13, marginBottom: 20 }}>
          Allow Luvo to analyze uploaded photos to detect clothing and suggest links.
        </Text>

        <TouchableOpacity
          onPress={handleSavePrivacySettings}
          style={{
            backgroundColor: '#0af',
            borderRadius: 12,
            paddingVertical: 10,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Save Settings</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>

  const NotificationModal = () => (
    <Modal
      visible={notificationModalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setNotificationModalVisible(false)}
    >
      <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
        <BlurView intensity={20} tint="dark" style={styles.modalHeader}>
          <SafeAreaView edges={['top']}>
            <View style={styles.modalHeaderContent}>
              <TouchableOpacity
                onPress={() => setNotificationModalVisible(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color="rgba(106, 0, 205, 1)" />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Notifications
              </Text>
              <View style={styles.headerSpacer} />
            </View>
          </SafeAreaView>
        </BlurView>

        <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
          {/* Push Notifications */}
          <View style={styles.notificationSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Push Notifications
            </Text>
            <BlurView intensity={15} tint="dark" style={styles.notificationItem}>
              <View style={styles.notificationItemContent}>
                <View style={styles.notificationItemLeft}>
                  <View style={styles.notificationIconContainer}>
                    <Ionicons name="phone-portrait" size={20} color="rgba(106, 0, 205, 1)" />
                  </View>
                  <View style={styles.notificationTextContainer}>
                    <Text style={[styles.notificationTitle, { color: colors.text }]}>
                      Push Notifications
                    </Text>
                    <Text style={[styles.notificationSubtitle, { color: colors.text, opacity: 0.7 }]}>
                      {pushEnabled ? 'System notifications enabled' : 'Tap to enable system notifications'}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={requestPushPermissions}
                  style={[
                    styles.enableButton,
                    pushEnabled && styles.enableButtonActive
                  ]}
                  disabled={pushEnabled}
                  activeOpacity={0.8}
                >
                  <Text style={[
                    styles.enableButtonText,
                    pushEnabled && styles.enableButtonTextActive
                  ]}>
                    {pushEnabled ? 'Enabled' : 'Enable'}
                  </Text>
                </TouchableOpacity>
              </View>
            </BlurView>
          </View>

          {/* General Notifications */}
          <View style={styles.notificationSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              General
            </Text>
            <BlurView intensity={15} tint="dark" style={styles.notificationItem}>
              <View style={styles.notificationItemContent}>
                <View style={styles.notificationItemLeft}>
                  <View style={styles.notificationIconContainer}>
                    <Ionicons name="notifications" size={20} color="rgba(106, 0, 205, 1)" />
                  </View>
                  <View style={styles.notificationTextContainer}>
                    <Text style={[styles.notificationTitle, { color: colors.text }]}>
                      All Notifications
                    </Text>
                    <Text style={[styles.notificationSubtitle, { color: colors.text, opacity: 0.7 }]}>
                      Master toggle for all app notifications
                    </Text>
                  </View>
                </View>
                <Switch
                  value={notifications}
                  onValueChange={handleNotificationToggle}
                  trackColor={{ false: '#767577', true: 'rgba(106, 0, 205, 1)' }}
                  thumbColor={notifications ? '#ffffff' : '#f4f3f4'}
                  ios_backgroundColor="#767577"
                />
              </View>
            </BlurView>
          </View>

          {/* Specific Notifications */}
          {/* <View style={styles.notificationSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Activity Notifications
            </Text> */}

          {/* Likes */}
          {/* <BlurView intensity={15} tint="dark" style={styles.notificationItem}>
              <View style={styles.notificationItemContent}>
                <View style={styles.notificationItemLeft}>
                  <View style={[
                    styles.notificationIconContainer,
                    !notifications && styles.disabledIconContainer
                  ]}>
                    <Ionicons
                      name="heart"
                      size={20}
                      color={notifications ? "rgba(106, 0, 205, 1)" : "#666"}
                    />
                  </View>
                  <View style={styles.notificationTextContainer}>
                    <Text style={[
                      styles.notificationTitle,
                      { color: notifications ? colors.text : '#666' }
                    ]}>
                      Likes
                    </Text>
                    <Text style={[
                      styles.notificationSubtitle,
                      { color: notifications ? colors.text : '#666', opacity: 0.7 }
                    ]}>
                      When someone likes your posts
                    </Text>
                  </View>
                </View>
                <Switch
                  value={likesNotifications}
                  onValueChange={(value) => handleSpecificNotificationToggle('likes', value)}
                  disabled={!notifications}
                  trackColor={{ false: '#767577', true: 'rgba(106, 0, 205, 1)' }}
                  thumbColor={likesNotifications ? '#ffffff' : '#ffffffff'}
                  ios_backgroundColor="#767577"
                />
              </View>
            </BlurView> */}

          {/* Comments/Reactions */}
          {/* <BlurView intensity={15} tint="dark" style={styles.notificationItem}>
              <View style={styles.notificationItemContent}>
                <View style={styles.notificationItemLeft}>
                  <View style={[
                    styles.notificationIconContainer,
                    !notifications && styles.disabledIconContainer
                  ]}>
                    <Entypo
                      name="emoji-happy"
                      size={20}
                      color={notifications ? "rgba(106, 0, 205, 1)" : "#666"}
                    />
                  </View>
                  <View style={styles.notificationTextContainer}>
                    <Text style={[
                      styles.notificationTitle,
                      { color: notifications ? colors.text : '#666' }
                    ]}>
                      Reactions
                    </Text>
                    <Text style={[
                      styles.notificationSubtitle,
                      { color: notifications ? colors.text : '#666', opacity: 0.7 }
                    ]}>
                      When someone reacts to your posts
                    </Text>
                  </View>
                </View>
                <Switch
                  value={commentsNotifications && notifications}
                  onValueChange={(value) => handleSpecificNotificationToggle('comments', value)}
                  disabled={!notifications}
                  trackColor={{ false: '#767577', true: 'rgba(106, 0, 205, 1)' }}
                  thumbColor={commentsNotifications && notifications ? '#ffffff' : '#f4f3f4'}
                  ios_backgroundColor="#767577"
                />
              </View>
            </BlurView> */}

          {/* Follows */}
          {/* <BlurView intensity={15} tint="dark" style={styles.notificationItem}>
              <View style={styles.notificationItemContent}>
                <View style={styles.notificationItemLeft}>
                  <View style={[
                    styles.notificationIconContainer,
                    !notifications && styles.disabledIconContainer
                  ]}>
                    <Ionicons
                      name="person-add"
                      size={20}
                      color={notifications ? "rgba(106, 0, 205, 1)" : "#666"}
                    />
                  </View>
                  <View style={styles.notificationTextContainer}>
                    <Text style={[
                      styles.notificationTitle,
                      { color: notifications ? colors.text : '#666' }
                    ]}>
                      New Followers
                    </Text>
                    <Text style={[
                      styles.notificationSubtitle,
                      { color: notifications ? colors.text : '#666', opacity: 0.7 }
                    ]}>
                      When someone starts following you
                    </Text>
                  </View>
                </View>
                <Switch
                  value={followsNotifications && notifications}
                  onValueChange={(value) => handleSpecificNotificationToggle('follows', value)}
                  disabled={!notifications}
                  trackColor={{ false: '#767577', true: 'rgba(106, 0, 205, 1)' }}
                  thumbColor={followsNotifications && notifications ? '#ffffff' : '#f4f3f4'}
                  ios_backgroundColor="#767577"
                />
              </View>
            </BlurView>
          </View> */}

          {/* Style Notifications */}


          {/* Info Section */}
          <View style={[styles.notificationSection, { marginBottom: 40 }]}>
            <BlurView intensity={10} tint="dark" style={styles.infoContainer}>
              <View style={styles.infoContent}>
                <Ionicons name="information-circle" size={20} color="rgba(106, 0, 205, 1)" />
                <Text style={[styles.infoText, { color: colors.text, opacity: 0.8 }]}>
                  You can always change these settings later. Push notifications require system permission.
                </Text>
              </View>
            </BlurView>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );

  const handleLogOut = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            queryClient.clear();
            await supabase.auth.signOut();
            router.replace('/sign-in');
          }
        },
      ]
    );
  };

  const handleDeleteAcc = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    Alert.alert(
      'Delete Account?',
      'Your account will be fully deleted from our database in maximum 30 days. This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            (async () => {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

                console.log('🧾 Starting delete process...');
                console.log('Profile before deletion:', profile);

                if (!profile?.id) {
                  console.warn('⚠️ No profile ID found. Aborting deletion.');
                  return;
                }

                const updateData = {
                  username: `deleted_${profile.id}`,
                  email: `deleted_${profile.id}@mail.com`,
                  avatar_url: null,
                  display_name: 'Deleted User',
                  bio: null,
                  influence_score: null,
                  expo_push_token: null,
                  contest_wins: 0,
                  phone_number: null,
                  deleted: true,
                };

                console.log('🛠 Update data prepared:', updateData);

                const { data, error } = await supabase
                  .from('profiles')
                  .update(updateData)
                  .eq('id', profile.id)
                  .select();

                if (error) {
                  console.error('❌ Supabase update error:', error);
                } else {
                  console.log('✅ Profile successfully cleared and marked as deleted:', data);
                }

                console.log('🚪 Signing out...');
                await supabase.auth.signOut();

                queryClient.clear();

                console.log('🔁 Redirecting to sign-in...');
                router.replace('/sign-in');
              } catch (err) {
                console.error('💥 Unexpected error during delete process:', err);
              }
            })();
          },
        },
      ]
    );
  };




  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const toggleColorScheme = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const newScheme = darkMode ? 'light' : 'dark';
      Appearance.setColorScheme(newScheme);
      setDarkMode(!darkMode);
    }
  };

  const renderIcon = (iconFamily: string, iconName: string, size: number, color: string) => {
    switch (iconFamily) {
      case 'Ionicons':
        return <Ionicons name={iconName as any} size={size} color={color} />;
      case 'MaterialCommunityIcons':
        return <MaterialCommunityIcons name={iconName as any} size={size} color={color} />;
      case 'FontAwesome5':
        return <FontAwesome5 name={iconName as any} size={size} color={color} />;
      case 'MaterialIcons':
        return <MaterialIcons name={iconName as any} size={size} color={color} />;
      default:
        return <Ionicons name={iconName as any} size={size} color={color} />;
    }
  };

  const SettingItem: React.FC<SettingItemProps> = ({
    icon,
    iconFamily,
    title,
    subtitle,
    onPress,
    hasSwitch,
    switchValue,
    onSwitchChange,
    danger,
    showArrow = true,
    index
  }) => {
    const itemAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    useEffect(() => {
      Animated.parallel([
        Animated.timing(itemAnim, {
          toValue: 1,
          duration: 400,
          delay: index * 100,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          delay: index * 100,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }),
      ]).start();
    }, []);

    return (
      <Animated.View
        style={[
          styles.settingItemContainer,
          {
            opacity: itemAnim,
            transform: [
              { scale: scaleAnim },
              {
                translateY: itemAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              },
            ],
          },
        ]}
      >
        <BlurView intensity={15} tint="dark" style={styles.settingItemBlur}>
          <Pressable
            style={[styles.settingItem, danger && styles.dangerItem]}
            onPress={() => {
              if (onPress) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onPress();
              }
            }}
            android_ripple={{ color: 'rgba(137, 0, 185, 0.1)' }}
          >
            <View style={styles.settingItemLeft}>
              <View style={[
                styles.iconContainer,
                danger ? styles.dangerIconContainer : styles.normalIconContainer
              ]}>
                {renderIcon(iconFamily, icon, 22, danger ? '#ff4757' : 'rgba(106, 0, 205, 1)')}
              </View>
              <View style={styles.textContainer}>
                <Text style={[
                  styles.settingTitle,
                  { color: danger ? '#ff4757' : colors.text }
                ]}>
                  {title}
                </Text>
                {subtitle && (
                  <Text style={[styles.settingSubtitle, { color: colors.text }]}>
                    {subtitle}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.settingItemRight}>
              {hasSwitch ? (
                <Switch
                  value={switchValue}
                  onValueChange={(value) => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onSwitchChange?.(value);
                  }}
                  trackColor={{ false: '#767577', true: 'rgba(106, 0, 205, 1)' }}
                  thumbColor={switchValue ? '#ffffff' : '#f4f3f4'}
                />
              ) : showArrow ? (
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={danger ? '#ff4757' : colors.text}
                  style={{ opacity: 0.6 }}
                />
              ) : null}
            </View>
          </Pressable>
        </BlurView>
      </Animated.View>
    );
  };

  const settingsData = [
    // {
    //   icon: 'person-outline',
    //   iconFamily: 'Ionicons' as const,
    //   title: 'Edit Profile',
    //   subtitle: 'Update your personal information',
    //   onPress: () => router.push('/(user)/account/edit-profile'),
    // },
    {
      icon: 'notifications-outline',
      iconFamily: 'Ionicons' as const,
      title: 'Notifications',
      subtitle: `${notifications ? 'Enabled' : 'Disabled'} • Tap to configure`,
      onPress: handleNotificationSettings,
    },
    // {
    //   icon: darkMode ? 'moon' : 'sunny',
    //   iconFamily: 'Ionicons' as const,
    //   title: 'Dark Mode',
    //   subtitle: 'Toggle app appearance',
    //   hasSwitch: true,
    //   switchValue: darkMode,
    //   onSwitchChange: toggleColorScheme,
    //   showArrow: false,
    // },
    // {
    //   icon: 'shield-checkmark-outline',
    //   iconFamily: 'Ionicons' as const,
    //   title: 'Privacy',
    //   subtitle: `${isPrivateProfile ? 'Private' : 'Public'} • Tap to configure`,
    //   onPress: handlePrivacySettings,
    // },

    // {
    //   icon: 'lock-closed-outline',
    //   iconFamily: 'Ionicons' as const,
    //   title: 'Security',
    //   subtitle: 'Password and security options',
    //   onPress: () => {
    //     // Navigate to security settings
    //   },
    // },
    {
      icon: 'cellular',
      iconFamily: 'Ionicons' as const,
      title: 'Connect with contacts',
      subtitle: 'Find people you may know on Luvo',
      onPress: () => {
        router.push('/(user)/account/contacts');
      },
    },
    {
      icon: 'information-circle-outline',
      iconFamily: 'Ionicons' as const,
      title: 'About',
      subtitle: 'App version and information',
      onPress: () => {
        Alert.alert('About', 'Luvo v1.0.0\nBuilt with passion in 🇷🇴');
      },
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: 'black' }]}>
      {/* Background Gradient */}
      <LinearGradient
        colors={['rgba(136, 0, 185, 0.3)', 'transparent']}
        style={styles.backgroundGradient}
      />

      {/* Header */}
      <Animated.View
        style={[
          styles.headerContainer,
          {
            transform: [{ translateY: headerAnim }],
          },
        ]}
      >
        <SafeAreaView edges={['top']}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
              <Ionicons name="chevron-back" size={28} color="rgba(255, 255, 255, 1)" />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Settings
            </Text>
            <View style={styles.headerSpacer} />
          </View>
        </SafeAreaView>
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Section */}
        <Animated.View
          style={[
            styles.profileSection,
            {
              opacity: profileAnim,
              transform: [{ scale: profileAnim }],
            },
          ]}
        >
          <BlurView intensity={20} tint="dark" style={styles.profileBlur}>
            <View style={styles.profileContent}>
              <Avatar
                size={80}
                url={avatarUrl}
                showButton={false}
                onUpload={() => { }}
              />
              <View style={styles.profileInfo}>
                <Text style={[styles.profileName, { color: colors.text }]}>
                  {profile?.display_name || 'User'}
                </Text>
                <Text style={[styles.profileUsername, { color: colors.text }]}>
                  @{profile?.username || 'username'}
                </Text>
                <View style={styles.statsContainer}>
                  <Text style={[styles.statsText, { color: colors.text }]}>
                    {posts?.length || 0} Posts
                  </Text>
                </View>
              </View>
            </View>
          </BlurView>
        </Animated.View>

        {/* Settings List */}
        <Animated.View style={[styles.settingsSection, { opacity: fadeAnim }]}>
          {settingsData.map((item, index) => (
            <SettingItem key={index} {...item} index={index} />
          ))}
        </Animated.View>

        {/* Logout Section */}
        <Animated.View
          style={[
            styles.logoutSection,
            {
              opacity: fadeAnim,
              transform: [{
                translateY: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0],
                }),
              }],
            },
          ]}
        >
          <SettingItem
            icon="logout"
            iconFamily="MaterialCommunityIcons"
            title="Sign Out"
            subtitle="Sign out of your account"
            onPress={handleLogOut}
            danger={true}
            showArrow={false}
            index={settingsData.length}
          />
        </Animated.View>

        {/* Delete account Section */}
        <Animated.View
          style={[
            styles.deleteSection,
            {
              opacity: fadeAnim,
              transform: [{
                translateY: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0],
                }),
              }],
            },
          ]}
        >
          <SettingItem
            icon="trash-alt"
            iconFamily="FontAwesome5"
            title="Delete Account"
            subtitle="This action is permanent"
            onPress={handleDeleteAcc}
            danger={true}
            showArrow={false}
            index={settingsData.length}
          />
        </Animated.View>
      </ScrollView>

      {/* Notification Modal */}
      <NotificationModal />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 300,
  },
  headerContainer: {
    paddingBottom: 10,
    backgroundColor: 'transparent',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'transparent',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginLeft: 15,
    flex: 1,
  },
  headerSpacer: {
    width: 44,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    backgroundColor: 'transparent',
  },
  profileSection: {
    marginBottom: 30,
    backgroundColor: 'transparent',
  },
  profileBlur: {
    borderRadius: 20,
    overflow: 'hidden',
    padding: 20,
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  profileInfo: {
    marginLeft: 20,
    flex: 1,
    backgroundColor: 'transparent',
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
    backgroundColor: 'transparent',
  },
  profileUsername: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: 8,
    backgroundColor: 'transparent',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
  },
  statsText: {
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.8,
    backgroundColor: 'transparent',
  },
  settingsSection: {
    gap: 12,
    backgroundColor: 'transparent',
  },
  settingItemContainer: {
    marginBottom: 8,
    backgroundColor: 'transparent',
  },
  settingItemBlur: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: 'transparent',
  },
  dangerItem: {
    // Additional styling for danger items if needed
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    backgroundColor: 'transparent',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
    backgroundColor: 'transparent',
  },
  normalIconContainer: {
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
  },
  dangerIconContainer: {
    backgroundColor: 'rgba(255, 71, 87, 0.2)',
  },
  textContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
    backgroundColor: 'transparent',
  },
  settingSubtitle: {
    fontSize: 14,
    opacity: 0.7,
  },
  settingItemRight: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  logoutSection: {
    marginTop: 30,
    marginBottom: 20
  },
  deleteSection: {
    marginTop: 0,
    marginBottom: 30
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: 'hidden',
  },
  modalHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'transparent',
  },
  modalCloseButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginLeft: 15,
    flex: 1,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  notificationSection: {
    marginBottom: 30,
    backgroundColor: 'transparent',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    paddingHorizontal: 5,
  },
  notificationItem: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
  },
  notificationItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: 'transparent',
  },
  notificationItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    backgroundColor: 'transparent',
  },
  notificationTextContainer: {
    marginLeft: 15,
    flex: 1,
    backgroundColor: 'transparent',
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  notificationSubtitle: {
    fontSize: 14,
    opacity: 0.7,
  },
  enableButton: {
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(106, 0, 205, 1)',
  },
  enableButtonActive: {
    backgroundColor: 'rgba(106, 0, 205, 1)',
  },
  enableButtonText: {
    color: 'rgba(106, 0, 205, 1)',
    fontSize: 14,
    fontWeight: '600',
  },
  enableButtonTextActive: {
    color: '#fff',
  },
  notificationIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  disabledIconContainer: {
    backgroundColor: 'rgba(102, 102, 102, 0.2)',
  },
  infoContainer: {
    borderRadius: 12,
    padding: 16,
    marginTop: 10,
  },
  infoContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'transparent',
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 12,
  },
});