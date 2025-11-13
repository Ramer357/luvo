import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Animated,
  Keyboard,
  Platform,
  Dimensions
} from 'react-native'
import React, { useEffect, useState, useRef } from 'react'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useTheme } from '@react-navigation/native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import { useGetUserById, useUpdateProfile } from '@/api/profiles';
import { useAuth } from '@/providers/AuthProvider';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';

const { width, height } = Dimensions.get('window');

const EditProfileField = () => {
  const { field } = useLocalSearchParams();
  const { colors } = useTheme();
  const router = useRouter();
  const { session } = useAuth();

  const { data: profile, isLoading } = useGetUserById(session?.user.id ?? '');
  const { mutate: updateUser, isPending } = useUpdateProfile();

  const [focused, setFocused] = useState<boolean>(false);
  const [inputText, setInputText] = useState<string>('');
  const [hasChanges, setHasChanges] = useState<boolean>(false);
  const [keyboardVisible, setKeyboardVisible] = useState<boolean>(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const inputScaleAnim = useRef(new Animated.Value(0.95)).current;
  const keyboardOffsetAnim = useRef(new Animated.Value(0)).current;
  const charCountAnim = useRef(new Animated.Value(0)).current;
  const saveButtonAnim = useRef(new Animated.Value(0)).current;

  const place = field.toString().charAt(0).toUpperCase() + field.toString().slice(1);
  const maxLength = field === 'bio' ? 50 : field === 'username' ? 20 : 30;

  useEffect(() => {
    // Entry animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(inputScaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
    ]).start();

    // Keyboard listeners
    const keyboardShowListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (event) => {
        setKeyboardVisible(true);
        Animated.timing(keyboardOffsetAnim, {
          toValue: -event.endCoordinates.height / 4,
          duration: 250,
          useNativeDriver: true,
        }).start();
      }
    );

    const keyboardHideListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
        Animated.timing(keyboardOffsetAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }).start();
      }
    );

    return () => {
      keyboardShowListener.remove();
      keyboardHideListener.remove();
    };
  }, []);

  useEffect(() => {
    if (profile) {
      let initialValue = '';
      if (field === 'displayname' && profile.display_name) initialValue = profile.display_name;
      else if (field === 'username' && profile.username) initialValue = profile.username;
      else if (field === 'bio' && profile.bio) initialValue = profile.bio;
      else if (field === 'instagram' && profile.instagram) initialValue = profile.instagram;
      else if (field === 'tiktok' && profile.tiktok) initialValue = profile.tiktok;

      setInputText(initialValue);
    }
  }, [profile, field]);

  useEffect(() => {
    // Check if there are changes
    let originalValue = '';
    if (field === 'displayname') originalValue = profile?.display_name || '';
    else if (field === 'username') originalValue = profile?.username || '';
    else if (field === 'bio') originalValue = profile?.bio || '';
    else if (field === 'instagram') originalValue = profile?.instagram || '';
    else if (field === 'tiktok') originalValue = profile?.tiktok || '';

    const changed = inputText.trim() !== originalValue;
    setHasChanges(changed);

    // Animate save button
    Animated.timing(saveButtonAnim, {
      toValue: changed ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Animate character count for bio
    if (field === 'bio') {
      Animated.timing(charCountAnim, {
        toValue: inputText.length > maxLength * 0.8 ? 1 : 0,
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
  }, [inputText, profile, field]);

  if (!session) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="rgba(106, 0, 205, 1)" />
          <Text style={[styles.loadingText, { color: colors.text }]}>Loading...</Text>
        </View>
      </View>
    );
  }

  const getFieldIcon = () => {
    switch (field) {
      case 'displayname': return 'person';
      case 'username': return 'alternate-email';
      case 'bio': return 'info';
      case "instagram": return { lib: "entypo", name: "instagram" };
      case 'tiktok': return 'music-note';
      default: return 'edit';
    }
  };

  const getFieldTitle = () => {
    switch (field) {
      case 'displayname': return 'Edit Display Name';
      case 'username': return 'Edit Username';
      case 'bio': return 'Edit Bio';
      case 'instagram': return 'Connect your instagram account';
      case 'tiktok': return 'Connect your tiktok account';
      default: return `Edit ${place}`;
    }
  };

  const validateInput = (text: string): string | null => {
    if (field === 'username') {
      if (text.includes(' ')) return 'Username cannot contain spaces';
      if (text.length < 3) return 'Username must be at least 3 characters';
      if (!/^[a-zA-Z0-9_]+$/.test(text)) return 'Only letters, numbers, and underscores allowed';
    }
    if (field === 'bio' && text.length > maxLength) {
      return `Bio must be under ${maxLength} characters`;
    }
    if (field === 'displayname' && text.length > maxLength) {
      return `Display name must be under ${maxLength} characters`;
    }
    return null;
  };

  const handleDone = async () => {
    if (!profile) return;

    const trimmedText = inputText.trim();
    const validation = validateInput(trimmedText);

    if (validation) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Invalid Input', validation);
      return;
    }

    if (!hasChanges) {
      router.back();
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const updateData: any = {
        username: profile.username,
        avatar_url: profile.avatar_url || '',
        display_name: profile.display_name || '',
        bio: profile.bio || '',
        instagram: profile.instagram || '',
        tiktok: profile.tiktok || ''
      };

      if (field === 'displayname') updateData.display_name = trimmedText;
      else if (field === 'username') updateData.username = trimmedText;
      else if (field === 'bio') updateData.bio = trimmedText;
      else if (field === 'instagram') updateData.instagram = trimmedText;
      else if (field === 'tiktok') updateData.tiktok = trimmedText;

      updateUser(updateData);

      Toast.show({
        type: 'success',
        text1: `${place} Updated! ✨`,
        text2: 'Your changes have been saved',
        visibilityTime: 2000,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Toast.show({
        type: 'error',
        text1: 'Update Failed 😔',
        text2: 'Please try again',
        visibilityTime: 3000,
      });
    }
  };

  const getCharacterCountColor = () => {
    const percentage = inputText.length / maxLength;
    if (percentage >= 1) return '#ff4444';
    if (percentage >= 0.8) return '#ff9800';
    return colors.text;
  };

  return (
    <View style={[styles.container,]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: getFieldTitle(),
          headerTitleStyle: { fontSize: 18, fontWeight: 'bold' },
          headerStyle: { backgroundColor: 'transparent' },
          headerTintColor: colors.text,
          headerTransparent: true,
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.back();
              }}
              style={styles.headerButton}
            >
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <Animated.View
              style={{
                opacity: saveButtonAnim,
                transform: [{
                  scale: saveButtonAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  })
                }]
              }}
            >
              <TouchableOpacity
                onPress={handleDone}
                style={[
                  styles.doneButton,
                  { opacity: hasChanges ? 1 : 0.5 }
                ]}
                disabled={!hasChanges || isPending}
              >
                {isPending ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <LinearGradient
                    colors={['rgba(106, 0, 205, 1)', '#b347d1']}
                    style={styles.doneGradient}
                  >
                    <Text style={styles.doneText}>Done</Text>
                  </LinearGradient>
                )}
              </TouchableOpacity>
            </Animated.View>
          ),
        }}
      />

      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [
              { translateY: slideAnim },
              { translateY: keyboardOffsetAnim }
            ],
          }
        ]}
      >
        {/* Header Section */}
        <BlurView intensity={15} tint="dark" style={styles.headerSection}>
          <View style={styles.headerContent}>
            <View style={styles.iconContainer}>
              <MaterialIcons name={getFieldIcon() as any} size={28} color="rgba(106, 0, 205, 1)" />
            </View>
            <View style={styles.headerText}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                {getFieldTitle()}
              </Text>
              <Text style={[styles.headerSubtitle, { color: colors.text }]}>
                {field === 'displayname' && 'How others will see you'}
                {field === 'username' && 'Your unique identifier'}
                {field === 'bio' && 'Tell others about yourself'}
              </Text>
            </View>
          </View>
        </BlurView>

        {/* Input Section */}
        <Animated.View
          style={[
            styles.inputSection,
            { transform: [{ scale: inputScaleAnim }] }
          ]}
        >
          <BlurView intensity={20} tint="dark" style={styles.inputContainer}>
            <LinearGradient
              colors={focused ? ['rgba(137, 0, 185, 0.1)', 'transparent'] : ['transparent', 'transparent']}
              style={styles.inputGradient}
            >
              <View style={[
                styles.inputWrapper,
                {
                  borderColor: focused ? 'rgba(106, 0, 205, 1)' : 'rgba(255, 255, 255, 0.1)',
                  borderWidth: focused ? 2 : 1,
                }
              ]}>
                <TextInput
                  multiline={field === 'bio'}
                  returnKeyType="done"
                  onFocus={() => {
                    setFocused(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  onBlur={() => setFocused(false)}
                  placeholder={
                    field === 'displayname' ? 'Enter your display name' :
                      field === 'username' ? 'Enter your username' :
                        field === 'instagram' ? 'Paste your instagram link here' :
                          field === 'tiktok' ? 'Paste your tiktok link here' :
                            'Tell us about yourself...'
                  }
                  style={[styles.textInput, { color: colors.text }]}
                  placeholderTextColor={colors.text + '60'}
                  value={inputText}
                  onChangeText={setInputText}
                  maxLength={maxLength + 10} // Allow a bit over for validation
                  autoCorrect={field !== 'username'}
                  autoCapitalize={field === 'username' ? 'none' : 'sentences'}
                />
              </View>

              {(field === 'bio' || field === 'username') && (
                <Animated.View style={styles.characterCount}>
                  <Text
                    style={[
                      styles.characterCountText,
                      { color: getCharacterCountColor() }
                    ]}
                  >
                    {inputText.length}/{maxLength}
                  </Text>
                </Animated.View>
              )}
            </LinearGradient>
          </BlurView>
        </Animated.View>

        {/* Information Section */}
        <Animated.View
          style={[
            styles.infoSection,
            {
              opacity: fadeAnim,
              transform: [{
                translateY: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                })
              }]
            }
          ]}
        >
          <BlurView intensity={10} tint="dark" style={styles.infoContainer}>
            <View style={styles.infoContent}>
              {field === 'displayname' && (
                <>
                  <View style={styles.infoItem}>
                    <MaterialIcons name="info" size={20} color="rgba(106, 0, 205, 1)" />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      Your <Text style={styles.highlightText}>display name</Text> is how others will see you.
                    </Text>
                  </View>
                  <View style={styles.infoItem}>
                    <MaterialIcons name="edit" size={20} color="#4CAF50" />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      It doesn't have to be unique, and you can change it anytime.
                    </Text>
                  </View>
                  <View style={styles.infoItem}>
                    <MaterialIcons name="person" size={20} color="#FF9800" />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      Feel free to use your real name, nickname, or something creative!
                    </Text>
                  </View>
                </>
              )}

              {field === 'username' && (
                <>
                  <View style={styles.infoItem}>
                    <MaterialIcons name="verified" size={20} color="rgba(106, 0, 205, 1)" />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      <Text style={styles.highlightText}>Usernames</Text> are unique and can only be changed once per week.
                    </Text>
                  </View>
                  <View style={styles.infoItem}>
                    <MaterialIcons name="rule" size={20} color="#4CAF50" />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      Only letters, numbers, and underscores allowed. No spaces!
                    </Text>
                  </View>
                  <View style={styles.infoItem}>
                    <MaterialIcons name="lightbulb" size={20} color="#FF9800" />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      Example: <Text style={styles.highlightText}>johndoe_235</Text>
                    </Text>
                  </View>
                </>
              )}

              {field === 'bio' && (
                <>
                  <View style={styles.infoItem}>
                    <MaterialIcons name="description" size={20} color="rgba(106, 0, 205, 1)" />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      Share something about yourself!
                    </Text>
                  </View>
                  <View style={styles.infoItem}>
                    <MaterialIcons name="interests" size={20} color="#4CAF50" />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      Describe your work, hobbies, favorite quote, or anything you'd like others to know.
                    </Text>
                  </View>
                  <View style={styles.infoItem}>
                    <MaterialIcons name="short-text" size={20} color="#FF9800" />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      Please keep it under <Text style={styles.highlightText}>50 characters</Text>.
                    </Text>
                  </View>
                </>
              )}
            </View>
          </BlurView>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

export default EditProfileField;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black'
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    fontWeight: '500',
  },
  backgroundContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  backgroundGradient: {
    flex: 1,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  doneGradient: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    alignItems: 'center',
  },
  doneText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    paddingTop: 100,
    paddingHorizontal: 20,
  },
  headerSection: {
    borderRadius: 20,
    marginBottom: 30,
    overflow: 'hidden',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 25,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    opacity: 0.8,
  },
  inputSection: {
    marginBottom: 30,
  },
  inputContainer: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  inputGradient: {
    padding: 25,
  },
  inputWrapper: {
    borderRadius: 15,
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  textInput: {
    fontSize: 18,
    fontWeight: '500',
    minHeight: 24,
    textAlignVertical: 'top',
  },
  characterCount: {
    alignItems: 'flex-end',
    marginTop: 10,
  },
  characterCountText: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoSection: {
    flex: 1,
  },
  infoContainer: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  infoContent: {
    padding: 25,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  infoText: {
    fontSize: 16,
    lineHeight: 24,
    marginLeft: 15,
    flex: 1,
  },
  highlightText: {
    color: 'rgba(106, 0, 205, 1)',
    fontWeight: '600',
  },
});