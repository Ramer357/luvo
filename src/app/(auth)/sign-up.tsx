import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Easing,
} from 'react-native'
import React, { useState, useRef, useEffect } from 'react'
import { Stack, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AntDesign, Entypo, FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons'
import Colors from '@/constants/Colors'
import { supabase } from '@/lib/supabase'
import Toast from 'react-native-toast-message'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import * as Haptics from 'expo-haptics'
import { ScrollView } from 'react-native-gesture-handler'

const { width, height } = Dimensions.get('window');

const SignUp = () => {
  const [username, setUsername] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [passShown, setPassShown] = useState<boolean>(false);
  
  // Focus states
  const [usernameFocused, setUsernameFocused] = useState<boolean>(false);
  const [displayNameFocused, setDisplayNameFocused] = useState<boolean>(false);
  const [emailFocused, setEmailFocused] = useState<boolean>(false);
  const [passwordFocused, setPasswordFocused] = useState<boolean>(false);
  
  // Error states
  const [errors, setErrors] = useState<{
    username?: string,
    displayName?: string,
    email?: string,
    password?: string
  }>({});

  const router = useRouter();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const usernameShakeAnim = useRef(new Animated.Value(0)).current;
  const displayNameShakeAnim = useRef(new Animated.Value(0)).current;
  const emailShakeAnim = useRef(new Animated.Value(0)).current;
  const passwordShakeAnim = useRef(new Animated.Value(0)).current;

  // Floating animations for circles
  const float1 = useRef(new Animated.Value(0)).current;
  const float2 = useRef(new Animated.Value(0)).current;
  const float3 = useRef(new Animated.Value(0)).current;
  const float4 = useRef(new Animated.Value(0)).current;
  const rotate1 = useRef(new Animated.Value(0)).current;
  const rotate2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Initial animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
    ]).start();

    // Enhanced floating animations
    const createSmoothFloatingAnimation = (animValue: Animated.Value, delay: number, range: number, duration: number) => {
      setTimeout(() => {
        const animation = () => {
          Animated.sequence([
            Animated.timing(animValue, {
              toValue: range,
              duration: duration,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(animValue, {
              toValue: -range,
              duration: duration,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ]).start(() => {
            animation();
          });
        };
        animation();
      }, delay);
    };

    const createSmoothRotationAnimation = (animValue: Animated.Value, duration: number, delay: number = 0) => {
      setTimeout(() => {
        const animation = () => {
          Animated.timing(animValue, {
            toValue: 1,
            duration: duration,
            easing: Easing.linear,
            useNativeDriver: true,
          }).start(() => {
            animValue.setValue(0);
            animation();
          });
        };
        animation();
      }, delay);
    };

    // Start all floating animations
    createSmoothFloatingAnimation(float1, 0, 20, 4000);
    createSmoothFloatingAnimation(float2, 800, 15, 5000);
    createSmoothFloatingAnimation(float3, 1600, 25, 3500);
    createSmoothFloatingAnimation(float4, 2400, 18, 4500);

    createSmoothRotationAnimation(rotate1, 25000, 0);
    createSmoothRotationAnimation(rotate2, 18000, 5000);
  }, []);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateUsername = (username: string) => {
    if (!username.trim()) return 'Username is required';
    if (username.toLowerCase() !== username) return 'Username must be lowercase';
    if (username.includes(' ')) return 'Username cannot contain spaces';
    if (username.length < 3) return 'Username must be at least 3 characters';
    if (!/^[a-z0-9_]+$/.test(username)) return 'Username can only contain letters, numbers, and underscores';
    return null;
  };

  const validateInputs = () => {
    const newErrors: any = {};

    const usernameError = validateUsername(username);
    if (usernameError) newErrors.username = usernameError;

    if (!displayName.trim()) {
      newErrors.displayName = 'Display name is required';
    } else if (displayName.length < 2) {
      newErrors.displayName = 'Display name must be at least 2 characters';
    }

    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (!password.trim()) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const shakeAnimation = (animValue: Animated.Value) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    animValue.setValue(0);
    Animated.sequence([
      Animated.timing(animValue, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(animValue, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(animValue, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(animValue, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleSignUp = async () => {
    if (!validateInputs()) {
      if (errors.username) shakeAnimation(usernameShakeAnim);
      if (errors.displayName) shakeAnimation(displayNameShakeAnim);
      if (errors.email) shakeAnimation(emailShakeAnim);
      if (errors.password) shakeAnimation(passwordShakeAnim);
      return;
    }

    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            username: username.trim().toLowerCase(),
            display_name: displayName.trim(),
            email: email.trim().toLowerCase()
          },
        },
      });

      if (error) {
        setLoading(false);
        shakeAnimation(emailShakeAnim);

        Toast.show({
          type: 'error',
          text1: 'Sign Up Failed 😔',
          text2: error.message,
          visibilityTime: 4000,
        });
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        Toast.show({
          type: 'success',
          text1: 'Account Created! 🎉',
          text2: 'Please check your email to verify your account',
          visibilityTime: 5000,
        });

        router.push('/sign-in');
      }
    } catch (error: any) {
      setLoading(false);
      Toast.show({
        type: 'error',
        text1: 'Network Error 📡',
        text2: 'Please check your connection and try again',
        visibilityTime: 4000,
      });
    }
  };

  const navToSignIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/sign-in');
  };

  const togglePasswordVisibility = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPassShown(prev => !prev);
  };

  const clearError = (field: string) => {
    setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Enhanced Background with Floating Circles */}
      <View style={styles.floatingElements}>
        <Animated.View
          style={[
            styles.floatingShape,
            styles.shape1,
            {
              transform: [
                { translateY: float1 },
                {
                  rotate: rotate1.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg'],
                  })
                }
              ]
            }
          ]}
        />
        <Animated.View
          style={[
            styles.floatingShape,
            styles.shape2,
            {
              transform: [
                { translateX: float2 },
                {
                  translateY: float2.interpolate({
                    inputRange: [-15, 15],
                    outputRange: [10, -10],
                  })
                }
              ]
            }
          ]}
        />
        <Animated.View
          style={[
            styles.floatingShape,
            styles.shape3,
            {
              transform: [
                { translateY: float3 },
                {
                  rotate: rotate2.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['360deg', '0deg'],
                  })
                }
              ]
            }
          ]}
        />
        <Animated.View
          style={[
            styles.floatingShape,
            styles.shape4,
            {
              transform: [
                {
                  translateX: float4.interpolate({
                    inputRange: [-18, 18],
                    outputRange: [-10, 10],
                  })
                },
                { translateY: float4 }
              ]
            }
          ]}
        />

        {/* Floating particles */}
        <Animated.View
          style={[
            styles.floatingParticle,
            styles.particle1,
            {
              transform: [
                {
                  translateY: float1.interpolate({
                    inputRange: [-20, 20],
                    outputRange: [30, -30],
                  })
                }
              ]
            }
          ]}
        />
        <Animated.View
          style={[
            styles.floatingParticle,
            styles.particle2,
            {
              transform: [
                {
                  translateX: float2.interpolate({
                    inputRange: [-15, 15],
                    outputRange: [20, -20],
                  })
                }
              ]
            }
          ]}
        />
        <Animated.View
          style={[
            styles.floatingParticle,
            styles.particle3,
            {
              transform: [
                {
                  translateY: float3.interpolate({
                    inputRange: [-25, 25],
                    outputRange: [-15, 15],
                  })
                }
              ]
            }
          ]}
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}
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
          {/* Enhanced Header */}
          <BlurView intensity={25} tint="dark" style={styles.headerContainer}>
            <LinearGradient
              colors={['rgba(137, 0, 185, 0.4)', 'rgba(179, 71, 209, 0.2)', 'transparent']}
              style={styles.headerGradient}
            >
              {/* Fashion Icon */}
              <View style={styles.fashionIconContainer}>
                <LinearGradient
                  colors={['#8900b9', '#b347d1', '#d17de5']}
                  style={styles.fashionIconGradient}
                >
                  <MaterialIcons name="person-add" size={48} color="white" />
                </LinearGradient>
              </View>

              {/* Welcome Text */}
              <Text style={styles.welcomeTitle}>Join us!</Text>
              <Text style={styles.welcomeSubtitle}>
                Create your fashion profile today!
              </Text>

              {/* Decorative Elements */}
              <View style={styles.decorativeContainer}>
                <View style={styles.decorativeLine} />
                <Text style={styles.decorativeText}>OWN IT. WEAR IT. SHARE IT.</Text>
                <View style={styles.decorativeLine} />
              </View>
            </LinearGradient>
          </BlurView>

          {/* Form Container */}
          <View style={styles.formContainer}>
            {/* Username Input */}
            <Animated.View
              style={[
                styles.inputContainer,
                usernameFocused && styles.inputContainerFocused,
                errors.username && styles.inputContainerError,
                { transform: [{ translateX: usernameShakeAnim }] }
              ]}
            >
              <BlurView intensity={15} tint="light" style={styles.inputBlur}>
                <FontAwesome
                  name='user'
                  size={20}
                  color={usernameFocused ? Colors.light.tint : '#ffffff'}
                  style={styles.inputIcon}
                />
                <View style={styles.separator} />
                <TextInput
                  placeholder='Username'
                  value={username}
                  onChangeText={(text) => {
                    setUsername(text);
                    clearError('username');
                  }}
                  onFocus={() => {
                    setUsernameFocused(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  onBlur={() => setUsernameFocused(false)}
                  style={styles.textInput}
                  placeholderTextColor={'#666'}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                />
                {username.trim() && (
                  <TouchableOpacity
                    onPress={() => setUsername('')}
                    style={styles.clearButton}
                  >
                    <Ionicons name="close-circle" size={20} color="#ffffff" />
                  </TouchableOpacity>
                )}
              </BlurView>
            </Animated.View>

            {errors.username && (
              <Animated.View style={styles.errorContainer}>
                <MaterialIcons name="error-outline" size={16} color="#ff4444" />
                <Text style={styles.errorText}>{errors.username}</Text>
              </Animated.View>
            )}

            {/* Display Name Input */}
            <Animated.View
              style={[
                styles.inputContainer,
                displayNameFocused && styles.inputContainerFocused,
                errors.displayName && styles.inputContainerError,
                { transform: [{ translateX: displayNameShakeAnim }] }
              ]}
            >
              <BlurView intensity={15} tint="light" style={styles.inputBlur}>
                <AntDesign
                  name='profile'
                  size={20}
                  color={displayNameFocused ? Colors.light.tint : '#ffffff'}
                  style={styles.inputIcon}
                />
                <View style={styles.separator} />
                <TextInput
                  placeholder='Display Name'
                  value={displayName}
                  onChangeText={(text) => {
                    setDisplayName(text);
                    clearError('displayName');
                  }}
                  onFocus={() => {
                    setDisplayNameFocused(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  onBlur={() => setDisplayNameFocused(false)}
                  style={styles.textInput}
                  placeholderTextColor={'#666'}
                  returnKeyType="next"
                />
                {displayName.trim() && (
                  <TouchableOpacity
                    onPress={() => setDisplayName('')}
                    style={styles.clearButton}
                  >
                    <Ionicons name="close-circle" size={20} color="#ffffff" />
                  </TouchableOpacity>
                )}
              </BlurView>
            </Animated.View>

            {errors.displayName && (
              <Animated.View style={styles.errorContainer}>
                <MaterialIcons name="error-outline" size={16} color="#ff4444" />
                <Text style={styles.errorText}>{errors.displayName}</Text>
              </Animated.View>
            )}

            {/* Email Input */}
            <Animated.View
              style={[
                styles.inputContainer,
                emailFocused && styles.inputContainerFocused,
                errors.email && styles.inputContainerError,
                { transform: [{ translateX: emailShakeAnim }] }
              ]}
            >
              <BlurView intensity={15} tint="light" style={styles.inputBlur}>
                <FontAwesome
                  name='envelope'
                  size={20}
                  color={emailFocused ? Colors.light.tint : '#ffffff'}
                  style={styles.inputIcon}
                />
                <View style={styles.separator} />
                <TextInput
                  placeholder='Email Address'
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    clearError('email');
                  }}
                  onFocus={() => {
                    setEmailFocused(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  onBlur={() => setEmailFocused(false)}
                  style={styles.textInput}
                  placeholderTextColor={'#666'}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                />
                {email.trim() && (
                  <TouchableOpacity
                    onPress={() => setEmail('')}
                    style={styles.clearButton}
                  >
                    <Ionicons name="close-circle" size={20} color="#ffffff" />
                  </TouchableOpacity>
                )}
              </BlurView>
            </Animated.View>

            {errors.email && (
              <Animated.View style={styles.errorContainer}>
                <MaterialIcons name="error-outline" size={16} color="#ff4444" />
                <Text style={styles.errorText}>{errors.email}</Text>
              </Animated.View>
            )}

            {/* Password Input */}
            <Animated.View
              style={[
                styles.inputContainer,
                passwordFocused && styles.inputContainerFocused,
                errors.password && styles.inputContainerError,
                { transform: [{ translateX: passwordShakeAnim }] }
              ]}
            >
              <BlurView intensity={15} tint="light" style={styles.inputBlur}>
                <FontAwesome
                  name='lock'
                  size={22}
                  color={passwordFocused ? Colors.light.tint : '#ffffff'}
                  style={styles.inputIcon}
                />
                <View style={styles.separator} />
                <TextInput
                  placeholder='Password'
                  value={password}
                  secureTextEntry={!passShown}
                  onChangeText={(text) => {
                    setPassword(text);
                    clearError('password');
                  }}
                  onFocus={() => {
                    setPasswordFocused(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  onBlur={() => setPasswordFocused(false)}
                  style={styles.textInput}
                  placeholderTextColor={'#666'}
                  returnKeyType="done"
                  onSubmitEditing={handleSignUp}
                />
                <TouchableOpacity
                  onPress={togglePasswordVisibility}
                  style={styles.eyeButton}
                >
                  <Entypo
                    name={passShown ? 'eye' : 'eye-with-line'}
                    size={22}
                    color={passwordFocused ? Colors.light.tint : '#ffffff'}
                  />
                </TouchableOpacity>
              </BlurView>
            </Animated.View>

            {errors.password && (
              <Animated.View style={styles.errorContainer}>
                <MaterialIcons name="error-outline" size={16} color="#ff4444" />
                <Text style={styles.errorText}>{errors.password}</Text>
              </Animated.View>
            )}
          </View>

          {/* Buttons */}
          <View style={styles.buttonSection}>
            {/* Sign Up Button */}
            <TouchableOpacity
              onPress={handleSignUp}
              style={[styles.signUpButton, loading && styles.signUpButtonDisabled]}
              disabled={loading}
            >
              <LinearGradient
                colors={loading ? ['#999', '#777'] : [Colors.light.tint, '#b347d1']}
                style={styles.buttonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="white" />
                    <Text style={styles.loadingText}>Creating Account...</Text>
                  </View>
                ) : (
                  <Text style={styles.signUpButtonText}>Create Account</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Sign In Button */}
            <TouchableOpacity
              onPress={navToSignIn}
              style={styles.signInButton}
            >
              <BlurView intensity={15} tint="dark" style={styles.signInBlur}>
                <Text style={styles.signInText}>
                  Already have an account? <Text style={styles.signInHighlight}>Sign In</Text>
                </Text>
              </BlurView>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </ScrollView>
  );
};

export default SignUp;

// Use the same styles as sign-in with some modifications
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  formContainer: {
    marginBottom: 30,
  },
  inputContainer: {
    borderRadius: 20,
    marginBottom: 15,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  inputContainerFocused: {
    borderColor: Colors.light.tint,
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  inputContainerError: {
    borderColor: '#ff4444',
    shadowColor: '#ff4444',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  inputBlur: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  inputIcon: {
    marginRight: 15,
  },
  separator: {
    width: 1,
    height: 25,
    backgroundColor: 'rgba(255, 255, 255, 1)',
    marginRight: 15,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '500',
  },
  clearButton: {
    padding: 5,
    marginLeft: 10,
  },
  eyeButton: {
    padding: 5,
    marginLeft: 10,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    marginLeft: 5,
  },
  errorText: {
    color: '#ff4444',
    fontSize: 14,
    marginLeft: 5,
    fontWeight: '500',
  },
  buttonSection: {
    gap: 15,
  },
  signUpButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  signUpButtonDisabled: {
    shadowOpacity: 0.1,
    elevation: 2,
  },
  buttonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 30,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  signUpButtonText: {
    fontSize: 18,
    color: 'white',
    fontWeight: 'bold',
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
  signInButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  signInBlur: {
    paddingVertical: 18,
    paddingHorizontal: 30,
    alignItems: 'center',
  },
  signInText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '500',
  },
  signInHighlight: {
    color: 'white',
    fontWeight: 'bold',
  },
  
  // Floating elements styles (same as sign-in)
  floatingElements: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  headerContainer: {
    borderRadius: 30,
    marginBottom: 40,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerGradient: {
    padding: 35,
    alignItems: 'center',
  },
  fashionIconContainer: {
    marginBottom: 20,
    borderRadius: 35,
    overflow: 'hidden',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 10,
  },
  fashionIconGradient: {
    width: 70,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 35,
  },
  welcomeTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
    textAlign: 'center',
    textShadowColor: 'rgba(137, 0, 185, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  welcomeSubtitle: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '500',
  },
  decorativeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 15,
    width: '100%',
  },
  decorativeLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  decorativeText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    fontWeight: 'bold',
    marginHorizontal: 15,
    letterSpacing: 2,
  },
  floatingShape: {
    position: 'absolute',
    borderRadius: 100,
    opacity: 0.15,
  },
  shape1: {
    width: 200,
    height: 200,
    backgroundColor: '#8900b9',
    top: '10%',
    right: '-15%',
  },
  shape2: {
    width: 150,
    height: 150,
    backgroundColor: '#b347d1',
    top: '30%',
    left: '-10%',
  },
  shape3: {
    width: 100,
    height: 100,
    backgroundColor: '#d17de5',
    bottom: '20%',
    right: '-5%',
  },
  shape4: {
    width: 80,
    height: 80,
    backgroundColor: '#8900b9',
    bottom: '40%',
    left: '10%',
  },
  floatingParticle: {
    position: 'absolute',
    borderRadius: 50,
    opacity: 0.08,
  },
  particle1: {
    width: 40,
    height: 40,
    backgroundColor: '#d17de5',
    top: '15%',
    left: '20%',
  },
  particle2: {
    width: 30,
    height: 30,
    backgroundColor: '#8900b9',
    top: '60%',
    right: '25%',
  },
  particle3: {
    width: 25,
    height: 25,
    backgroundColor: '#b347d1',
    bottom: '35%',
    left: '70%',
  },
});