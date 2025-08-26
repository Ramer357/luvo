import {
    Alert,
    ImageBackground,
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
import { Entypo, FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons'
import Colors from '@/constants/Colors'
import { supabase } from '@/lib/supabase'
import Toast from 'react-native-toast-message'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import * as Haptics from 'expo-haptics'
import GoogleSignInButton from '../../components/GoogleSignInButton'
import { ScrollView } from 'react-native-gesture-handler'
const { width, height } = Dimensions.get('window');

const SignIn = () => {
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [passShown, setPassShown] = useState<boolean>(false);
    const [emailFocused, setEmailFocused] = useState<boolean>(false);
    const [passwordFocused, setPasswordFocused] = useState<boolean>(false);
    const [errors, setErrors] = useState<{ email?: string, password?: string }>({});
    const shineAnimation = useRef(new Animated.Value(0)).current;

    const router = useRouter();

    // Animation values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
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

        // Enhanced floating animations with smooth easing
        const createSmoothFloatingAnimation = (animValue: Animated.Value, delay: number, range: number, duration: number) => {
            // Start with a random delay to stagger the animations
            setTimeout(() => {
                const animation = () => {
                    Animated.sequence([
                        Animated.timing(animValue, {
                            toValue: range,
                            duration: duration,
                            easing: Easing.inOut(Easing.sin), // Smooth sine wave easing
                            useNativeDriver: true,
                        }),
                        Animated.timing(animValue, {
                            toValue: -range,
                            duration: duration,
                            easing: Easing.inOut(Easing.sin), // Smooth sine wave easing
                            useNativeDriver: true,
                        }),
                    ]).start(() => {
                        // Recursively call the animation for infinite loop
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
                        easing: Easing.linear, // Linear for smooth rotation
                        useNativeDriver: true,
                    }).start(() => {
                        animValue.setValue(0); // Reset to 0 for seamless loop
                        animation(); // Restart the animation
                    });
                };
                animation();
            }, delay);
        };

        const createShineAnimation = () => {
            Animated.loop(
                Animated.timing(shineAnimation, {
                    toValue: 1,
                    duration: 3000,
                    easing: Easing.linear,
                    useNativeDriver: false, // We need this false for border colors
                })
            ).start();
        };

        createShineAnimation();

        // Start all floating animations with different delays, ranges, and durations
        createSmoothFloatingAnimation(float1, 0, 20, 4000);      // 4 second cycle
        createSmoothFloatingAnimation(float2, 800, 15, 5000);    // 5 second cycle  
        createSmoothFloatingAnimation(float3, 1600, 25, 3500);   // 3.5 second cycle
        createSmoothFloatingAnimation(float4, 2400, 18, 4500);   // 4.5 second cycle

        // Rotation animations with different speeds and delays
        createSmoothRotationAnimation(rotate1, 25000, 0);        // 25 second rotation
        createSmoothRotationAnimation(rotate2, 18000, 5000);     // 18 second rotation, 5s delay

    }, []);

    const validateEmail = (email: string) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const validateInputs = () => {
        const newErrors: { email?: string, password?: string } = {};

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

    const handleLogIn = async () => {
        if (!validateInputs()) {
            if (errors.email) shakeAnimation(emailShakeAnim);
            if (errors.password) shakeAnimation(passwordShakeAnim);
            return;
        }

        setLoading(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email: email.trim().toLowerCase(),
                password
            });

            if (error) {
                setLoading(false);
                shakeAnimation(emailShakeAnim);
                shakeAnimation(passwordShakeAnim);

                Toast.show({
                    type: 'error',
                    text1: 'Sign In Failed 😔',
                    text2: error.message,
                    visibilityTime: 4000,
                });
            } else {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

                Toast.show({
                    type: 'success',
                    text1: "Welcome back! 👋",
                    text2: "You successfully logged in! 📲",
                    visibilityTime: 3000,
                });

                router.replace('/(user)');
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

    const createNewAcc = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push('/sign-up');
    };

    const togglePasswordVisibility = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setPassShown(prev => !prev);
    };

    const clearError = (field: 'email' | 'password') => {
        setErrors(prev => ({ ...prev, [field]: undefined }));
    };

    return (
        <SafeAreaView style={styles.container}>
            <Stack.Screen options={{ headerShown: false }} />

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Enhanced Background with Multiple Layers */}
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

                    {/* Additional smaller floating particles */}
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
                        {/* Enhanced Header with Fashion Theme */}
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
                                        <MaterialIcons name="checkroom" size={48} color="white" />
                                    </LinearGradient>
                                </View>

                                {/* Welcome Text */}
                                <Text style={styles.welcomeTitle}>Welcome Back</Text>
                                <Text style={styles.welcomeSubtitle}>
                                    to the #1 fashion social network
                                </Text>

                                {/* Decorative Elements */}
                                <View style={styles.decorativeContainer}>
                                    <View style={styles.decorativeLine} />
                                    <Text style={styles.decorativeText}>OWN IT. WEAR IT SHARE IT.</Text>
                                    <View style={styles.decorativeLine} />
                                </View>
                            </LinearGradient>
                        </BlurView>

                        {/* Rest of your form remains the same */}
                        <View style={styles.formContainer}>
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
                                        color={emailFocused ? Colors.light.tint : '#ffffffff'}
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
                                            <Ionicons name="close-circle" size={20} color="#ffffffff" />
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
                                        color={passwordFocused ? Colors.light.tint : '#ffffffff'}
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
                                        // onSubmitEditing={handleLogIn}
                                    />
                                    <TouchableOpacity
                                        onPress={togglePasswordVisibility}
                                        style={styles.eyeButton}
                                    >
                                        <Entypo
                                            name={passShown ? 'eye' : 'eye-with-line'}
                                            size={22}
                                            color={passwordFocused ? Colors.light.tint : '#ffffffff'}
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

                            {/* Forgot Password */}
                            <TouchableOpacity style={styles.forgotPasswordContainer}>
                                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Buttons */}
                        <View style={styles.buttonSection}>
                            {/* Sign In Button */}
                            <TouchableOpacity
                                onPress={handleLogIn}
                                style={[styles.signInButton, loading && styles.signInButtonDisabled]}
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
                                            <Text style={styles.loadingText}>Signing In...</Text>
                                        </View>
                                    ) : (
                                        <Text style={styles.signInButtonText}>Sign In</Text>
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>

                            {/* Divider */}
                            <View style={styles.dividerContainer}>
                                <View style={styles.divider} />
                                <Text style={styles.dividerText}>OR</Text>
                                <View style={styles.divider} />
                            </View>

                            {/* Google Sign-In Button */}
                            <GoogleSignInButton
                                onSuccess={() => {
                                    router.replace('/(user)');
                                }}
                            />

                            {/* Create Account Button */}
                            <TouchableOpacity
                                onPress={createNewAcc}
                                style={styles.createAccountButton}
                            >
                                <BlurView intensity={15} tint="dark" style={styles.createAccountBlur}>
                                    <Text style={styles.createAccountText}>
                                        Don't have an account? <Text style={styles.createAccountHighlight}>Sign Up</Text>
                                    </Text>
                                </BlurView>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                </KeyboardAvoidingView>
            </ScrollView>
        </SafeAreaView>
    );
};

export default SignIn;

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    backgroundImage: {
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
        color: '#ffffffff',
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
    forgotPasswordContainer: {
        alignItems: 'flex-end',
        marginTop: 10,
        marginBottom: 20,
    },
    forgotPasswordText: {
        color: Colors.light.tint,
        fontSize: 14,
        fontWeight: '600',
    },
    buttonSection: {
        gap: 15,
    },
    signInButton: {
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: Colors.light.tint,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    signInButtonDisabled: {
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
    signInButtonText: {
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
    createAccountButton: {
        borderRadius: 20,
        overflow: 'hidden',
    },
    createAccountBlur: {
        paddingVertical: 18,
        paddingHorizontal: 30,
        alignItems: 'center',
    },
    createAccountText: {
        fontSize: 16,
        color: 'white',
        fontWeight: '500',
    },
    createAccountHighlight: {
        color: "white",
        fontWeight: 'bold',
    },
    backgroundContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    baseGradient: {
        flex: 1,
    },
    floatingElements: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    overlayPattern: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },

    // Enhanced Header Styles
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
        fontSize: 36,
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
    inspirationalText: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.7)',
        textAlign: 'center',
        fontStyle: 'italic',
        marginTop: 10,
        lineHeight: 20,
    },
    floatingShape: {
        position: 'absolute',
        borderRadius: 100,
        opacity: 0.15, // Slightly more visible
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

    // New floating particles for extra ambiance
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
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 20,
    },
    divider: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
    },
    dividerText: {
        color: 'rgba(255, 255, 255, 0.8)',
        fontSize: 14,
        fontWeight: '600',
        marginHorizontal: 15,
        letterSpacing: 1,
    },
});