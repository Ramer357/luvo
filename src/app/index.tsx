import { View, Text, ActivityIndicator, TouchableOpacity, Animated, StyleSheet, Dimensions } from 'react-native';
import React, { useRef } from 'react';
import { Redirect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import AnimatedGlow, { PresetConfig } from 'react-native-animated-glow';
import * as Haptics from 'expo-haptics';
import 'react-native-url-polyfill/auto';
import { useAuth } from '@/providers/AuthProvider';

const { width, height } = Dimensions.get('window');

// Use your nextButton preset config
export const nextButton: PresetConfig = {
    cornerRadius: 50,
    outlineWidth: 0,
    borderColor: 'rgba(138, 43, 226, 1)',
    backgroundColor: '#000000ff',
    animationSpeed: -0.1,
    randomness: 0,
    borderSpeedMultiplier: 1,
    glowLayers: [
        {
            colors: [
                'rgba(138, 43, 226, 1)',
                'rgba(147, 0, 211, 1)',
                'rgba(75, 0, 130, 1)',
                'rgba(102, 51, 153, 1)',
                'rgba(186, 85, 211, 1)',
                'rgba(123, 104, 238, 1)',
                'rgba(72, 61, 139, 1)',
                'rgba(148, 0, 211, 0.8)',
            ],
            opacity: 0.5,
            dotSize: 70,
            stretch: 2,
            numberOfOrbs: 10,
            inset: -5,
            speedMultiplier: 1,
            scaleAmplitude: 0.2,
            scaleFrequency: 2.5,
            glowPlacement: 'inside',
            coverage: 1,
        },
        {
            colors: [
                'rgba(106, 90, 205, 0.7)',
                'rgba(138, 43, 226, 0.8)',
                'rgba(153, 50, 204, 1)',
                'rgba(186, 85, 211, 0.6)',
                'rgba(57, 0, 126, 1)',
                'rgba(76, 0, 130, 1)',
                'rgba(72, 61, 139, 0.8)',
            ],
            opacity: 0.7,
            dotSize: 50,
            stretch: 2,
            numberOfOrbs: 20,
            inset: -12,
            speedMultiplier: 1,
            scaleAmplitude: 0.2,
            scaleFrequency: 2.5,
            glowPlacement: 'inside',
            coverage: 1,
        },
        {
            colors: [
                'rgba(147, 96, 165, 1)',
                'rgba(123, 42, 166, 1)',
                'rgba(136, 93, 159, 1)',
                'rgba(171, 119, 187, 1)',
                'rgba(79, 59, 84, 1)',
            ],
            opacity: 1,
            dotSize: 20,
            stretch: 4,
            numberOfOrbs: 34,
            inset: -6,
            speedMultiplier: 1,
            scaleAmplitude: 0.02,
            scaleFrequency: 2.5,
            glowPlacement: 'inside',
            coverage: 1,
        },
    ],
};

// Spinning Text Circle Component
const SpinningTextCircle = React.memo(() => {
    const spinAnim = useRef(new Animated.Value(0)).current;
    const text = "OWN IT • WEAR IT • SHARE IT • ";

    React.useEffect(() => {
        // Create a continuous rotation without reset
        const createRotationLoop = () => {
            return Animated.loop(
                Animated.timing(spinAnim, {
                    toValue: 1,
                    duration: 8000,
                    useNativeDriver: true,
                }),
                { iterations: -1, resetBeforeIteration: false } // This is key!
            );
        };

        createRotationLoop().start();

        return () => {
            spinAnim.stopAnimation();
        };
    }, []);

    const radius = 130;
    const fontSize = 13;
    const letters = text.split('');

    return (
        <Animated.View
            style={[
                styles.textCircleContainer,
                {
                    transform: [
                        {
                            rotate: spinAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: ['0deg', '-360deg'],
                            }),
                        },
                    ],
                },
            ]}
        >
            {letters.map((letter, index) => {
                const angle = (index * 360) / letters.length;
                const radian = (angle * Math.PI) / 180;
                const x = radius * Math.cos(radian - Math.PI / 2);
                const y = radius * Math.sin(radian - Math.PI / 2);

                return (
                    <Animated.Text
                        key={index}
                        style={[
                            styles.circleText,
                            {
                                position: 'absolute',
                                left: x + radius,
                                top: y + radius,
                                transform: [{ rotate: `${angle}deg` }],
                                fontSize: fontSize,
                            },
                        ]}
                    >
                        {letter}
                    </Animated.Text>
                );
            })}
        </Animated.View>
    );
});

// Eye Opening Transition Component
const EyeOpeningTransition = ({ onComplete }: { onComplete: () => void }) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const opacityAnim = useRef(new Animated.Value(1)).current;

    React.useEffect(() => {
        // Eye opening animation
        Animated.sequence([
            Animated.delay(300), // Brief pause before opening
            Animated.parallel([
                Animated.timing(scaleAnim, {
                    toValue: 20, // Scale up to reveal content
                    duration: 1200,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 0, // Fade out the black overlay
                    duration: 1200,
                    useNativeDriver: true,
                }),
            ]),
        ]).start(() => {
            onComplete();
        });
    }, []);

    return (
        <Animated.View
            style={[
                styles.eyeOverlay,
                {
                    opacity: opacityAnim,
                    transform: [
                        {
                            scale: scaleAnim.interpolate({
                                inputRange: [1, 20],
                                outputRange: [1, 20],
                                extrapolate: 'clamp',
                            }),
                        },
                    ],
                },
            ]}
        >
            <View style={styles.eyeCenter} />
        </Animated.View>
    );
};

const index = () => {
    const router = useRouter();
    const { profile, loading, isAdmin, session } = useAuth();
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const slideAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const [showTransition, setShowTransition] = React.useState(true);

    React.useEffect(() => {
        if (!showTransition) {
            // Initial fade in after transition
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }).start();

            // Slide up animation for the button
            Animated.timing(slideAnim, {
                toValue: 1,
                duration: 1000,
                delay: 1000,
                useNativeDriver: true,
            }).start();
        }
    }, [showTransition]);

    if (loading) {
        return <ActivityIndicator />
    }
    if (session) {
        return <Redirect href={'/(user)'} />
    }

    const handlePressIn = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Animated.spring(scaleAnim, {
            toValue: 0.95,
            useNativeDriver: true,
        }).start();
    };

    const handlePressOut = () => {
        Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
        }).start();
    };

    const getStarted = () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.push('/(auth)/intro');
    };

    const handleTransitionComplete = () => {
        setShowTransition(false);
    };

    return (
        <View style={styles.container}>
            {/* Same gradient background as intro */}
            <LinearGradient
                colors={['#1a0826', '#4d0069ff', '#000000']}
                locations={[0, 0.6, 1]}
                style={StyleSheet.absoluteFill}
            />

            <View style={styles.content}>
                {/* Spinning Text Circle */}
                <Animated.View
                    style={[
                        styles.circleWrapper,
                        {
                            opacity: showTransition ? 0 : fadeAnim,
                        },
                    ]}
                >
                    <SpinningTextCircle />
                </Animated.View>

                <View style={styles.buttonContainer}>
                    <Animated.View
                        style={{
                            transform: [
                                { scale: scaleAnim },
                                {
                                    translateY: slideAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [100, 0],
                                    }),
                                },
                            ],
                            opacity: showTransition ? 0 : slideAnim,
                        }}
                    >
                        <AnimatedGlow preset={nextButton} isVisible={!showTransition}>
                            <TouchableOpacity
                                style={styles.button}
                                onPress={getStarted}
                                onPressIn={handlePressIn}
                                onPressOut={handlePressOut}
                                activeOpacity={0.9}
                            >
                                <BlurView intensity={15} tint="dark" style={{ flex: 1 }}>
                                    <LinearGradient
                                        colors={['rgba(0, 0, 0, 0.6)', 'rgba(0, 0, 0, 0.3)']}
                                        style={styles.buttonGradient}
                                    >
                                        <Text style={styles.buttonText}>
                                            Let's Go!
                                        </Text>

                                        <Animated.View
                                            style={{
                                                transform: [
                                                    {
                                                        translateX: slideAnim.interpolate({
                                                            inputRange: [0, 1],
                                                            outputRange: [0, 5],
                                                        }),
                                                    },
                                                ],
                                            }}
                                        >
                                            <Ionicons name="arrow-forward" size={24} color="white" />
                                        </Animated.View>
                                    </LinearGradient>
                                </BlurView>
                            </TouchableOpacity>
                        </AnimatedGlow>
                    </Animated.View>
                </View>
            </View>

            {/* Eye Opening Transition */}
            {showTransition && (
                <EyeOpeningTransition onComplete={handleTransitionComplete} />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    circleWrapper: {
        position: 'absolute',
        top: '30%',
        alignItems: 'center',
        justifyContent: 'center',
        width: 280,
        height: 280,
        zIndex: 2,
        backgroundColor: 'transparent',
    },
    textCircleContainer: {
        width: 260,
        height: 260,
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
    },
    circleText: {
        color: 'rgba(255, 255, 255, 1)',
        fontWeight: '800',
        letterSpacing: 1.5,
        textShadowColor: 'rgba(255, 255, 255, 0.8)',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 12,
    },
    buttonContainer: {
        position: 'absolute',
        bottom: 80,
        left: 20,
        right: 20,
        alignItems: 'center',
    },
    button: {
        borderRadius: 35,
        overflow: 'hidden',
        width: 320,
        height: 70,
    },
    buttonGradient: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 30,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        gap: 15,
    },
    buttonText: {
        fontWeight: '700',
        fontSize: 22,
        color: 'white',
        letterSpacing: 1,
        textShadowColor: 'rgba(0, 0, 0, 0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    eyeOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#000',
        zIndex: 1000,
        alignItems: 'center',
        justifyContent: 'center',
    },
    eyeCenter: {
        width: 1,
        height: 1,
        backgroundColor: 'transparent',
    },
});

export default index;