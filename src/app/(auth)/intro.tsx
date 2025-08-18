import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Dimensions,
    TouchableOpacity,
    StatusBar,
    Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AnimatedGlow, { PresetConfig } from 'react-native-animated-glow';

const { width, height } = Dimensions.get('window');

interface IntroStep {
    id: string;
    title: string;
    subtitle: string;
    description: string;
    icon: string;
    gradient: string[];
    accentColor: string;
}

const introSteps: IntroStep[] = [
    {
        id: 'welcome',
        title: 'Discover new styles',
        subtitle: 'Inspire from people like you',
        description: 'Check out the most fresh fits on the feed',
        icon: '',
        gradient: ['#667eea', '#764ba2'],
        accentColor: '#ffffffff',
    },
    {
        id: 'ai-power',
        title: 'Intelligence',
        subtitle: 'Powered by Advanced AI',
        description: 'Our neural networks learn your unique style preferences to curate outfits you\'ll love.',
        icon: 'brain',
        gradient: ['#f093fb', '#f5576c'],
        accentColor: '#ffffffff',
    },
    {
        id: 'personalization',
        title: 'Personal',
        subtitle: 'Uniquely Yours',
        description: 'Every recommendation is crafted specifically for your taste, lifestyle, and body type.',
        icon: 'person-circle',
        gradient: ['#4facfe', '#00f2fe'],
        accentColor: '#ffffffff',
    },
    {
        id: 'wardrobe',
        title: 'Wardrobe',
        subtitle: 'Your Digital Closet',
        description: 'Build your virtual wardrobe and get smart suggestions for every occasion.',
        icon: 'shirt',
        gradient: ['#43e97b', '#38f9d7'],
        accentColor: '#ffffffff',
    },
    {
        id: 'shopping',
        title: 'Smart Shopping',
        subtitle: 'Find. Compare. Save.',
        description: 'Discover the best deals across retailers with price comparisons and alerts.',
        icon: 'bag',
        gradient: ['#fa709a', '#fee140'],
        accentColor: '#ffffffff',
    },
];

export const nextButton: PresetConfig = {
    cornerRadius: 50,
    outlineWidth: 0,
    borderColor: 'rgba(138, 43, 226, 1)',
    backgroundColor: '#000',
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

const Intro = () => {
    const [currentStep, setCurrentStep] = useState(0);
    const [isReady, setIsReady] = useState(false);

    // Initialize ALL animation values at the top level
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const iconScaleAnim = useRef(new Animated.Value(0)).current;
    const iconRotateAnim = useRef(new Animated.Value(0)).current;
    const progressAnim = useRef(new Animated.Value(0)).current;
    const buttonAnim = useRef(new Animated.Value(0)).current;
    const backgroundAnim = useRef(new Animated.Value(0)).current;

    // Premium meteorite animations - all falling right to left
    const meteorite1Anim = useRef(new Animated.Value(0)).current;
    const meteorite2Anim = useRef(new Animated.Value(0)).current;
    const meteorite3Anim = useRef(new Animated.Value(0)).current;
    const meteorite4Anim = useRef(new Animated.Value(0)).current;
    const meteorite5Anim = useRef(new Animated.Value(0)).current;
    const meteorite6Anim = useRef(new Animated.Value(0)).current;

    const handleGetStarted = async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        try {
            await AsyncStorage.setItem('hasSeenIntro', 'true');

            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 0,
                    duration: 500,
                    useNativeDriver: true,
                }),
                Animated.timing(scaleAnim, {
                    toValue: 1.1,
                    duration: 500,
                    useNativeDriver: true,
                }),
            ]).start(() => {
                router.replace('/(auth)/sign-up');
            });
        } catch (error) {
            console.error('Error saving intro completion:', error);
            router.replace('/(auth)/sign-up');
        }
    };

    const handleSkip = async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        try {
            await AsyncStorage.setItem('hasSeenIntro', 'true');
            router.replace('/(auth)/sign-up');
        } catch (error) {
            console.error('Error saving intro skip:', error);
            router.replace('/(auth)/sign-up');
        }
    };

    const startMeteoriteAnimations = () => {
        const meteoriteAnimations = [
            { anim: meteorite1Anim, duration: 5000, delay: 0 },
            { anim: meteorite2Anim, duration: 4500, delay: 500 },
            { anim: meteorite3Anim, duration: 5500, delay: 1000 },
            { anim: meteorite4Anim, duration: 4800, delay: 1500 },
            { anim: meteorite5Anim, duration: 5200, delay: 2000 },
            { anim: meteorite6Anim, duration: 4000, delay: 2500 },
        ];

        meteoriteAnimations.forEach(({ anim, duration, delay }) => {
            // Reset position
            anim.setValue(0);

            // Start meteorite fall animation with staggered timing
            setTimeout(() => {
                Animated.loop(
                    Animated.sequence([
                        Animated.timing(anim, {
                            toValue: 1,
                            duration: duration,
                            useNativeDriver: true,
                        }),
                        // Much shorter pause before restart (500ms instead of 2000ms)
                        Animated.delay(500),
                    ])
                ).start();
            }, delay);
        });
    };

    const startStepAnimation = () => {
        Animated.parallel([
            Animated.spring(iconScaleAnim, {
                toValue: 1,
                tension: 120,
                friction: 6,
                useNativeDriver: true,
            }),
            Animated.timing(iconRotateAnim, {
                toValue: 1,
                duration: 1000,
                useNativeDriver: true,
            }),
            Animated.timing(progressAnim, {
                toValue: (currentStep + 1) / introSteps.length,
                duration: 800,
                useNativeDriver: false,
            }),
            Animated.spring(buttonAnim, {
                toValue: 1,
                tension: 100,
                friction: 8,
                delay: 500,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const animateStepTransition = () => {
        iconScaleAnim.setValue(0);
        iconRotateAnim.setValue(0);
        buttonAnim.setValue(0);

        Animated.timing(backgroundAnim, {
            toValue: currentStep,
            duration: 600,
            useNativeDriver: false,
        }).start();

        setTimeout(() => {
            startStepAnimation();
        }, 100);
    };

    const handleNext = () => {
        if (currentStep < introSteps.length - 1) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        if (currentStep < introSteps.length - 1) {
            setCurrentStep(currentStep + 1);
        } else {
            handleGetStarted();
        }
    };

    useEffect(() => {
        StatusBar.setBarStyle('light-content');

        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 1000,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 100,
                friction: 8,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 800,
                useNativeDriver: true,
            }),
        ]).start(() => {
            setIsReady(true);
            startStepAnimation();
        });

        startMeteoriteAnimations();
    }, []);

    useEffect(() => {
        if (isReady) {
            animateStepTransition();
        }
    }, [currentStep, isReady]);

    const currentStepData = introSteps[currentStep];
    const isLastStep = currentStep === introSteps.length - 1;

    return (
        <View style={styles.container}>
            {/* Animated Background */}
            <Animated.View
                style={[
                    StyleSheet.absoluteFill,
                    {
                        opacity: backgroundAnim.interpolate({
                            inputRange: [0, 1, 2, 3, 4],
                            outputRange: [1, 0.9, 0.8, 0.7, 0.6],
                        }),
                    },
                ]}
            >
                <LinearGradient
                    colors={['#1a0826', '#8900b9', '#000000']}
                    locations={[0, 0.6, 1]}
                    style={StyleSheet.absoluteFill}
                />
            </Animated.View>

            {/* Premium Meteorite Animations - All Right to Left */}

            {/* Meteorite 1 - Small */}
            <Animated.View
                style={[
                    styles.meteoriteContainer,
                    {
                        top: '10%',
                        opacity: meteorite1Anim.interpolate({
                            inputRange: [0, 0.3, 0.7, 1],
                            outputRange: [1, 0.7, 0.3, 0],
                        }),
                        transform: [
                            {
                                translateX: meteorite1Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [width + 60, -140],
                                }),
                            },
                            {
                                translateY: meteorite1Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [-20, height * 0.5],
                                }),
                            },
                            { rotate: '-45deg' },
                        ],
                    },
                ]}
            >
                <View style={[styles.meteoriteHead, styles.meteoriteHeadSmall]}>
                    <LinearGradient
                        colors={['#ffffff', '#e6e6fa']}
                        style={[styles.meteoriteCore, styles.meteoriteCoreS]}
                    />
                </View>
                <LinearGradient
                    colors={['rgba(255, 255, 255, 0.7)', 'rgba(218, 112, 214, 0.5)', 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.meteoriteTail, styles.meteoriteTailSmall]}
                />
            </Animated.View>

            {/* Meteorite 2 - Tiny */}
            <Animated.View
                style={[
                    styles.meteoriteContainer,
                    {
                        top: '25%',
                        opacity: meteorite2Anim.interpolate({
                            inputRange: [0, 0.3, 0.7, 1],
                            outputRange: [1, 0.7, 0.3, 0],
                        }),
                        transform: [
                            {
                                translateX: meteorite2Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [width + 40, -100],
                                }),
                            },
                            {
                                translateY: meteorite2Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [-15, height * 0.4],
                                }),
                            },
                            { rotate: '-45deg' },
                        ],
                    },
                ]}
            >
                <View style={[styles.meteoriteHead, styles.meteoriteHeadTiny]}>
                    <LinearGradient
                        colors={['#ffffff', '#f5f5dc']}
                        style={[styles.meteoriteCore, styles.meteoriteCoreT]}
                    />
                </View>
                <LinearGradient
                    colors={['rgba(255, 255, 255, 0.6)', 'rgba(221, 160, 221, 0.4)', 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.meteoriteTail, styles.meteoriteTailTiny]}
                />
            </Animated.View>

            {/* Meteorite 3 - Small */}
            <Animated.View
                style={[
                    styles.meteoriteContainer,
                    {
                        top: '40%',
                        opacity: meteorite3Anim.interpolate({
                            inputRange: [0, 0.3, 0.7, 1],
                            outputRange: [1, 0.7, 0.3, 0],
                        }),
                        transform: [
                            {
                                translateX: meteorite3Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [width + 70, -150],
                                }),
                            },
                            {
                                translateY: meteorite3Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [-25, height * 0.6],
                                }),
                            },
                            { rotate: '-45deg' },
                        ],
                    },
                ]}
            >
                <View style={[styles.meteoriteHead, styles.meteoriteHeadSmall]}>
                    <LinearGradient
                        colors={['#ffffff', '#e6e6fa']}
                        style={[styles.meteoriteCore, styles.meteoriteCoreS]}
                    />
                </View>
                <LinearGradient
                    colors={['rgba(255, 255, 255, 0.7)', 'rgba(218, 112, 214, 0.5)', 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.meteoriteTail, styles.meteoriteTailSmall]}
                />
            </Animated.View>

            {/* Meteorite 4 - Tiny */}
            <Animated.View
                style={[
                    styles.meteoriteContainer,
                    {
                        top: '15%',
                        opacity: meteorite4Anim.interpolate({
                            inputRange: [0, 0.3, 0.7, 1],
                            outputRange: [1, 0.7, 0.3, 0],
                        }),
                        transform: [
                            {
                                translateX: meteorite4Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [width + 50, -110],
                                }),
                            },
                            {
                                translateY: meteorite4Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [-10, height * 0.45],
                                }),
                            },
                            { rotate: '-45deg' },
                        ],
                    },
                ]}
            >
                <View style={[styles.meteoriteHead, styles.meteoriteHeadTiny]}>
                    <LinearGradient
                        colors={['#ffffff', '#f5f5dc']}
                        style={[styles.meteoriteCore, styles.meteoriteCoreT]}
                    />
                </View>
                <LinearGradient
                    colors={['rgba(255, 255, 255, 0.6)', 'rgba(221, 160, 221, 0.4)', 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.meteoriteTail, styles.meteoriteTailTiny]}
                />
            </Animated.View>

            {/* Meteorite 5 - Small */}
            <Animated.View
                style={[
                    styles.meteoriteContainer,
                    {
                        top: '55%',
                        opacity: meteorite5Anim.interpolate({
                            inputRange: [0, 0.3, 0.7, 1],
                            outputRange: [1, 0.7, 0.3, 0],
                        }),
                        transform: [
                            {
                                translateX: meteorite5Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [width + 65, -145],
                                }),
                            },
                            {
                                translateY: meteorite5Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [-30, height * 0.4],
                                }),
                            },
                            { rotate: '-45deg' },
                        ],
                    },
                ]}
            >
                <View style={[styles.meteoriteHead, styles.meteoriteHeadSmall]}>
                    <LinearGradient
                        colors={['#ffffff', '#e6e6fa']}
                        style={[styles.meteoriteCore, styles.meteoriteCoreS]}
                    />
                </View>
                <LinearGradient
                    colors={['rgba(255, 255, 255, 0.7)', 'rgba(218, 112, 214, 0.5)', 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.meteoriteTail, styles.meteoriteTailSmall]}
                />
            </Animated.View>

            {/* Meteorite 6 - Tiny */}
            <Animated.View
                style={[
                    styles.meteoriteContainer,
                    {
                        top: '30%',
                        opacity: meteorite6Anim.interpolate({
                            inputRange: [0, 0.3, 0.7, 1],
                            outputRange: [1, 0.7, 0.3, 0],
                        }),
                        transform: [
                            {
                                translateX: meteorite6Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [width + 45, -105],
                                }),
                            },
                            {
                                translateY: meteorite6Anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [-18, height * 0.5],
                                }),
                            },
                            { rotate: '-45deg' },
                        ],
                    },
                ]}
            >
                <View style={[styles.meteoriteHead, styles.meteoriteHeadTiny]}>
                    <LinearGradient
                        colors={['#ffffff', '#f5f5dc']}
                        style={[styles.meteoriteCore, styles.meteoriteCoreT]}
                    />
                </View>
                <LinearGradient
                    colors={['rgba(255, 255, 255, 0.6)', 'rgba(221, 160, 221, 0.4)', 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.meteoriteTail, styles.meteoriteTailTiny]}
                />
            </Animated.View>


            <SafeAreaView style={styles.safeArea}>
                {/* Skip Button */}
                <Animated.View
                    style={[
                        styles.skipContainer,
                        {
                            opacity: fadeAnim,
                            transform: [{ translateY: slideAnim }],
                        },
                    ]}
                >
                    <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
                        <BlurView intensity={20} tint="light" style={styles.skipBlur}>
                            <Text style={styles.skipText}>Skip</Text>
                        </BlurView>
                    </TouchableOpacity>
                </Animated.View>

                {/* Main Content */}
                <Animated.View
                    style={[
                        styles.content,
                        {
                            opacity: fadeAnim,
                            transform: [
                                { scale: scaleAnim },
                                { translateY: slideAnim },
                            ],
                        },
                    ]}
                >
                    {/* Text Content */}
                    <View style={styles.textContainer}>
                        <Text style={styles.title}>{currentStepData.title}</Text>
                        <Text style={styles.subtitle}>{currentStepData.subtitle}</Text>
                        <Text style={styles.description}>{currentStepData.description}</Text>
                    </View>
                </Animated.View>

                {/* Progress Indicator */}
                <View style={styles.progressContainer}>
                    <View style={styles.progressBar}>
                        <Animated.View
                            style={[
                                styles.progressFill,
                                {
                                    width: progressAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: ['0%', '100%'],
                                    }),
                                    backgroundColor: currentStepData.accentColor,
                                },
                            ]}
                        />
                    </View>
                    <View style={styles.dotsContainer}>
                        {introSteps.map((_, index) => (
                            <View
                                key={index}
                                style={[
                                    styles.dot,
                                    {
                                        backgroundColor: index <= currentStep ? 'white' : 'rgba(255, 255, 255, 0.3)',
                                        transform: [{ scale: index === currentStep ? 1.2 : 1 }],
                                    },
                                ]}
                            />
                        ))}
                    </View>
                </View>

                {/* Action Button */}
                <View style={styles.buttonContainer}>
                    <AnimatedGlow preset={nextButton} isVisible={true}>
                        <TouchableOpacity onPress={handleNext} style={styles.actionButton}>
                            <BlurView intensity={25} tint="light" style={styles.buttonBlur}>
                                <LinearGradient
                                    colors={['rgba(0, 0, 0, 0.4)', 'rgba(0, 0, 0, 0.2)']}
                                    style={styles.buttonGradient}
                                >
                                    <Text style={styles.buttonText}>
                                        {isLastStep ? 'Get Started' : 'Continue'}
                                    </Text>
                                    <Ionicons
                                        name={isLastStep ? 'rocket' : 'arrow-forward'}
                                        size={24}
                                        color="white"
                                    />
                                </LinearGradient>
                            </BlurView>
                        </TouchableOpacity>
                    </AnimatedGlow>
                </View>
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    safeArea: {
        flex: 1,
    },
    skipContainer: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 60 : 40,
        right: 20,
        zIndex: 10,
    },
    skipButton: {
        borderRadius: 25,
        overflow: 'hidden',
    },
    skipBlur: {
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    skipText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
    },
    textContainer: {
        alignItems: 'center',
    },
    title: {
        fontSize: 48,
        fontWeight: '800',
        color: 'white',
        textAlign: 'center',
        marginBottom: 15,
        letterSpacing: -1,
    },
    subtitle: {
        fontSize: 24,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.9)',
        textAlign: 'center',
        marginBottom: 20,
        letterSpacing: -0.5,
    },
    description: {
        fontSize: 18,
        fontWeight: '400',
        color: 'rgba(255, 255, 255, 0.8)',
        textAlign: 'center',
        lineHeight: 26,
        maxWidth: 320,
        marginBottom: 50
    },
    progressContainer: {
        position: 'absolute',
        bottom: 160,
        left: 40,
        right: 40,
        alignItems: 'center',
    },
    progressBar: {
        width: '100%',
        height: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        borderRadius: 2,
        marginBottom: 20,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 2,
    },
    dotsContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    buttonContainer: {
        position: 'absolute',
        bottom: 60,
        left: 40,
        right: 40,
    },
    actionButton: {
        borderRadius: 30,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 15,
    },
    buttonBlur: {
        backgroundColor: 'transparent',
    },
    buttonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        paddingHorizontal: 30,
        gap: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: 0.5,
    },

    // Premium Meteorite Styles
    meteoriteContainer: {
        position: 'absolute',
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 1,
    },
    meteoriteHead: {
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
    },
    meteoriteCore: {
        borderRadius: 50,
    },
    // Different sizes
    meteoriteHeadTiny: {
        width: 2,
        height: 2,
    },
    meteoriteCoreT: {
        width: 4,
        height: 4,
    },
    meteoriteHeadSmall: {
        width: 6,
        height: 6,
    },
    meteoriteCoreS: {
        width: 6,
        height: 6,
    },
    // Tail styles
    meteoriteTail: {
        height: 2,
        marginLeft: -2,
    },
    meteoriteTailTiny: {
        width: 30,
        height: 1,
    },
    meteoriteTailSmall: {
        width: 50,
        height: 2,
    },
});

export default Intro;