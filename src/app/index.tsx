import { View, Text, ActivityIndicator, TouchableOpacity, StyleSheet, Dimensions, Image } from 'react-native';
import React, { useRef, useEffect } from 'react';
import { Redirect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import AnimatedGlow, { PresetConfig } from 'react-native-animated-glow';
import * as Haptics from 'expo-haptics';
import 'react-native-url-polyfill/auto';
import { useAuth } from '@/providers/AuthProvider';
import { Animated as RNAnimated, Easing } from 'react-native';

const { width, height } = Dimensions.get('window');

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

// Floating Emojis with animated floating effect (no gravity, no physics)
const FloatingEmojis = React.memo(() => {
    // Animation values for each emoji
    const floatAnims = Array.from({ length: 12 }, (_, i) => useRef(new RNAnimated.Value(0)).current);

    useEffect(() => {
        floatAnims.forEach((anim, i) => {
            const delay = i * 400;
            const range = 30 + Math.random() * 30; // Bigger float range
            const duration = 4000 + Math.random() * 2000;
            const animate = () => {
                RNAnimated.sequence([
                    RNAnimated.timing(anim, {
                        toValue: range,
                        duration,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: true,
                    }),
                    RNAnimated.timing(anim, {
                        toValue: -range,
                        duration,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: true,
                    }),
                ]).start(() => animate());
            };
            setTimeout(animate, delay);
        });
    }, []);

    const emojis = [
        { id: 1, source: require('@assets/images/emoji1.png'), left: width * 0.1, top: height * 0.12 },
        { id: 2, source: require('@assets/images/emoji2.png'), left: width * 0.7, top: height * 0.12 },
        { id: 3, source: require('@assets/images/emoji3.png'), left: width * 0.2, top: height * 0.4 },
        { id: 4, source: require('@assets/images/emoji4.png'), left: width * 0.5, top: height * 0.5 },
        { id: 5, source: require('@assets/images/emoji5.png'), left: width * 0.5, top: height * 0.2 },
        { id: 6, source: require('@assets/images/emoji6.png'), left: width * 0.1, top: height * 0.7 },
        { id: 7, source: require('@assets/images/emoji7.png'), left: width * 0.6, top: height * 0.8 },
        { id: 8, source: require('@assets/images/emoji8.png'), left: width * 0.15, top: height * 0.85 },
        { id: 9, source: require('@assets/images/emoji9.png'), left: width * 0.85, top: height * 0.35 },
        { id: 12, source: require('@assets/images/emoji12.png'), left: width * 0.75, top: height * 0.75 },
    ];

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {emojis.map((emoji, index) => (
                <RNAnimated.View
                    key={emoji.id}
                    style={[
                        styles.floatingEmoji,
                        {
                            left: emoji.left,
                            top: emoji.top,
                            transform: [
                                { translateY: floatAnims[index] },
                                { scale: 1.7 }, // Make emojis bigger
                            ],
                        },
                    ]}
                >
                    <Image
                        source={emoji.source}
                        style={styles.emojiImage}
                        resizeMode="contain"
                    />
                </RNAnimated.View>
            ))}
        </View>
    );
});

// Logo in the center
const CenterLogo = () => (
    <View style={styles.logoContainer}>
        <Image
            source={require('@assets/images/L.png')}
            style={styles.logoImage}
            resizeMode="contain"
        />
    </View>
);

const EyeOpeningTransition = ({ onComplete }: { onComplete: () => void }) => {
    const scaleAnim = useRef(new RNAnimated.Value(1)).current;
    const opacityAnim = useRef(new RNAnimated.Value(1)).current;

    React.useEffect(() => {
        RNAnimated.sequence([
            RNAnimated.delay(300),
            RNAnimated.parallel([
                RNAnimated.timing(scaleAnim, {
                    toValue: 20,
                    duration: 1200,
                    useNativeDriver: true,
                }),
                RNAnimated.timing(opacityAnim, {
                    toValue: 0,
                    duration: 1200,
                    useNativeDriver: true,
                }),
            ]),
        ]).start(() => {
            onComplete();
        });
    }, []);

    return (
        <RNAnimated.View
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
        </RNAnimated.View>
    );
};

const index = () => {
    const router = useRouter();
    const { profile, loading, isAdmin, session } = useAuth();

    // ALL HOOKS MUST BE DECLARED BEFORE ANY CONDITIONAL RETURNS
    const scaleAnim = useRef(new RNAnimated.Value(1)).current;
    const slideAnim = useRef(new RNAnimated.Value(0)).current;
    const fadeAnim = useRef(new RNAnimated.Value(0)).current;
    const [showTransition, setShowTransition] = React.useState(true);

    React.useEffect(() => {
        if (!showTransition) {
            RNAnimated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }).start();

            RNAnimated.timing(slideAnim, {
                toValue: 1,
                duration: 1000,
                delay: 1000,
                useNativeDriver: true,
            }).start();
        }
    }, [showTransition]);

    // CONDITIONAL RETURNS AFTER ALL HOOKS
    if (loading) {
        return (
            <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#8A2BE2" />
            </View>
        )
    }
    if (session) {
        return <Redirect href={'/(user)'} />
    }

    const handlePressIn = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        RNAnimated.spring(scaleAnim, {
            toValue: 0.95,
            useNativeDriver: true,
        }).start();
    };

    const handlePressOut = () => {
        RNAnimated.spring(scaleAnim, {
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
            {/* Gradient background */}
            <LinearGradient
                colors={['#1a0826', '#4d0069ff', '#000000']}
                locations={[0, 0.6, 1]}
                style={StyleSheet.absoluteFill}
            />

            {/* Floating Emojis Background */}
            <FloatingEmojis />

            {/* Center Logo */}
            <CenterLogo />

            <View style={styles.content}>
                <View style={styles.buttonContainer}>
                    <RNAnimated.View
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
                                        colors={['rgba(198, 13, 235, 0.6)', 'rgba(48, 2, 55, 0.3)']}
                                        style={styles.buttonGradient}
                                    >
                                        <Text style={styles.buttonText}>
                                            Let's Go!
                                        </Text>

                                        <RNAnimated.View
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
                                        </RNAnimated.View>
                                    </LinearGradient>
                                </BlurView>
                            </TouchableOpacity>
                        </AnimatedGlow>
                    </RNAnimated.View>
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
    floatingEmoji: {
        position: 'absolute',
        zIndex: 1,
        opacity: 0.7,
    },
    emojiImage: {
        width: 120, // Bigger emojis
        height: 120,
    },
    logoContainer: {
        position: 'absolute',
        top: '25%',
        left: 0,
        right: 0,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
    },
    logoImage: {
        width: 400,
        height: 400,
        borderRadius: 70,
    },
    buttonContainer: {
        position: 'absolute',
        bottom: 80,
        left: 20,
        right: 20,
        alignItems: 'center',
        zIndex: 20,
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