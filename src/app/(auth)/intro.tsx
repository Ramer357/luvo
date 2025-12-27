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
import { AntDesign, Ionicons, MaterialIcons } from '@expo/vector-icons';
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
        subtitle: 'Get inspired by people like you',
        description: 'Fresh drops. Daily inspo. All on your feed.',
        icon: '',
        gradient: ['#667eea', '#764ba2'],
        accentColor: '#ffffffff',
    },
    {
        id: 'ai-power',
        title: 'Shop straight from the post',
        subtitle: 'Get the links in one tap',
        description: 'No more endless searching for that dress you saw on TikTok. Buy the pieces you love instantly.',
        icon: 'brain',
        gradient: ['#f093fb', '#f5576c'],
        accentColor: '#ffffffff',
    },
    // {
    //     id: 'personalization',
    //     title: "Follow the stars",
    //     subtitle: 'From celeb feeds straight to your closet.',
    //     description: "Tap in to see the exact fits celebs are flexing and cop them fast.",
    //     icon: 'person-circle',
    //     gradient: ['#4facfe', '#00f2fe'],
    //     accentColor: '#ffffffff',
    // },
    {
        id: 'wardrobe',
        title: 'Your Wardrobe',
        subtitle: 'Your digital closet',
        description: 'Build a virtual wardrobe and get smart outfit suggestions for any occasion',
        icon: 'shirt',
        gradient: ['#43e97b', '#38f9d7'],
        accentColor: '#ffffffff',
    },
    {
        id: 'shopping',
        title: 'Become one of them!',
        subtitle: 'You can be the next trendsetter',
        description: "The stage is yours! Now the influence score dictates, not the clout. So it can be a fair game for everyone!",
        icon: 'bag',
        gradient: ['#fa709a', '#fee140'],
        accentColor: '#ffffffff',
    },
];

export const nextButton: PresetConfig = {
    cornerRadius: 50,
    outlineWidth: 0,
    borderColor: 'rgba(138, 43, 226, 1)',
    backgroundColor: 'rgba(176, 61, 222, 0.6)',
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

const SpinningTextCircle = () => {
    const spinAnim = useRef(new Animated.Value(0)).current;
    const glowAnim = useRef(new Animated.Value(0)).current;
    const text = "OWN IT • WEAR IT • SHARE IT • ";

    useEffect(() => {
        // Spinning animation
        Animated.loop(
            Animated.timing(spinAnim, {
                toValue: 1,
                duration: 25000, // Slower rotation
                useNativeDriver: true,
            })
        ).start();

        // Pulsing glow animation
        Animated.loop(
            Animated.sequence([
                Animated.timing(glowAnim, {
                    toValue: 1,
                    duration: 2000,
                    useNativeDriver: true,
                }),
                Animated.timing(glowAnim, {
                    toValue: 0,
                    duration: 2000,
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, []);

    const radius = 130;
    const fontSize = 13;
    const letters = text.split('');

    return (
        <Animated.View
            style={[
                styles.textCircleContainer,
                {
                    opacity: glowAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.6, 1],
                    }),
                    transform: [
                        {
                            rotate: spinAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: ['0deg', '360deg'],
                            }),
                        },
                        {
                            scale: glowAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [1, 1.05],
                            }),
                        },
                    ],
                },
            ]}
        >

            <Animated.Image
                source={require('@assets/images/L.png')}
                style={{
                    position: 'absolute',
                    left: radius - 50,
                    top: radius - 50,
                    width: 100,
                    height: 100,
                    borderRadius: 50,
                    zIndex: 10,
                }}
            />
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
                                opacity: glowAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.7, 1],
                                }),
                            },
                        ]}
                    >
                        {letter}
                    </Animated.Text>
                );
            })}
        </Animated.View>
    );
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

    const fashion1Anim = useRef(new Animated.Value(0)).current;
    const fashion2Anim = useRef(new Animated.Value(0)).current;

    const startFashionImageAnimations = () => {
        setTimeout(() => {
            // Fashion1 - Slow fade animation
            Animated.timing(fashion1Anim, {
                toValue: 1,
                duration: 3000, // Slower - 3 seconds instead of bounce sequence
                useNativeDriver: true,
            }).start();

            // Fashion2 - Same timing, slow fade animation
            Animated.timing(fashion2Anim, {
                toValue: 1,
                duration: 3000, // Slower - 3 seconds instead of bounce sequence
                useNativeDriver: true,
            }).start();
        }, 100); // Sooner - 1 second instead of 2 seconds
    };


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
            { anim: meteorite1Anim, duration: 8400, delay: 0 },
            { anim: meteorite2Anim, duration: 7900, delay: 500 },
            { anim: meteorite3Anim, duration: 8900, delay: 1000 },
            { anim: meteorite4Anim, duration: 8200, delay: 1500 },
            { anim: meteorite5Anim, duration: 8600, delay: 2000 },
            { anim: meteorite6Anim, duration: 7400, delay: 2500 },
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
                        Animated.delay(10),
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
            startFashionImageAnimations();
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
                    colors={['#1a0826', '#4d0069ff', '#000000']}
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
                        top: '1%',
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
                                    outputRange: [-20, height * 1],
                                }),
                            },
                            { rotate: '-60deg' },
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
                        top: '8%',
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
                                    outputRange: [-15, height * 1.2],
                                }),
                            },
                            { rotate: '-60deg' },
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
                        top: '3%',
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
                                    outputRange: [-25, height * 1.2],
                                }),
                            },
                            { rotate: '-60deg' },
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
                        top: '6%',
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
                                    outputRange: [-10, height * 1],
                                }),
                            },
                            { rotate: '-60deg' },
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
                        top: '4%',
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
                                    outputRange: [-30, height * 1.2],
                                }),
                            },
                            { rotate: '-60deg' },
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
                        top: '7%',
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
                                    outputRange: [-18, height * 1.2],
                                }),
                            },
                            { rotate: '-60deg' },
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

            {/* Meteorite 7 - Tiny */}
            <Animated.View
                style={[
                    styles.meteoriteContainer,
                    {
                        top: '3%',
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
                                    outputRange: [-10, height * 1],
                                }),
                            },
                            { rotate: '-60deg' },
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

                {/* Shopping bag icon */}
                {currentStep === 1 && (
                    <Animated.View
                        style={[
                            styles.iconContainer,
                            {
                                opacity: iconScaleAnim,
                                transform: [
                                    { scale: iconScaleAnim },
                                    {
                                        rotate: iconRotateAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: ['0deg', '360deg'],
                                        })
                                    },
                                ],
                            },
                        ]}
                    >
                        <MaterialIcons name='shopping-bag' color={'white'} size={150} />
                    </Animated.View>
                )}

                {/* Stars Images - Step 2 */}
                {currentStep === 2 && (
                    <View style={styles.starImagesContainer}>
                        <Animated.Image
                            source={require('@assets/images/Travis.jpg')}
                            style={[
                                styles.starImage,
                                styles.starImage1,
                                {
                                    opacity: iconScaleAnim,
                                    transform: [
                                        { scale: iconScaleAnim },
                                        {
                                            rotate: iconRotateAnim.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: ['0deg', '5deg'],
                                            })
                                        },
                                    ],
                                },
                            ]}
                        />

                        <Animated.Image
                            source={require('@assets/images/aerozen.jpg')}
                            style={[
                                styles.starImage,
                                styles.starImage2,
                                {
                                    opacity: iconScaleAnim,
                                    transform: [
                                        { scale: iconScaleAnim },
                                        {
                                            rotate: iconRotateAnim.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: ['0deg', '8deg'],
                                            })
                                        },
                                    ],
                                },
                            ]}
                        />

                        <Animated.Image
                            source={require('@assets/images/LilBaby.jpg')}
                            style={[
                                styles.starImage,
                                styles.starImage3,
                                {
                                    opacity: iconScaleAnim,
                                    transform: [
                                        { scale: iconScaleAnim },
                                        {
                                            rotate: iconRotateAnim.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: ['0deg', '-5deg'],
                                            })
                                        },
                                    ],
                                },
                            ]}
                        />

                        <Animated.Image
                            source={require('@assets/images/oscar.jpg')}
                            style={[
                                styles.starImage,
                                styles.starImage4,
                                {
                                    opacity: iconScaleAnim,
                                    transform: [
                                        { scale: iconScaleAnim },
                                        {
                                            rotate: iconRotateAnim.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: ['0deg', '8deg'],
                                            })
                                        },
                                    ],
                                },
                            ]}
                        />
                    </View>
                )}

                {currentStep === 3 && (
                    <Animated.View
                        style={[
                            styles.iconContainer,
                            {
                                top: 130,
                                opacity: iconScaleAnim,
                                transform: [
                                    { scale: iconScaleAnim },
                                    {
                                        rotate: iconRotateAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: ['0deg', '10deg'],
                                        })
                                    },
                                ],
                            },
                        ]}
                    >
                        <MaterialIcons name='checkroom' color={'white'} size={200} />
                    </Animated.View>
                )}

                {currentStep === 4 && (
                    <Animated.View
                        style={[
                            styles.iconContainer,
                            {
                                top: 160,
                                opacity: iconScaleAnim,
                                transform: [
                                    { scale: iconScaleAnim },
                                    {
                                        rotate: iconRotateAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: ['0deg', '15deg'],
                                        })
                                    },
                                ],
                            },
                        ]}
                    >
                        <MaterialIcons name='score' color={'white'} size={150} />
                    </Animated.View>
                )}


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


                {/* Fashion Images - Only show on first step */}
                {currentStep === 0 && (
                    <>
                        {/* Fashion Image 1 */}
                        {/* Fashion Image 1 - Inclined to 135 degrees */}
                        <Animated.Image
                            source={require('@assets/images/Fashion1.jpg')}
                            style={[
                                styles.fashionImage1,
                                {
                                    opacity: fashion1Anim.interpolate({
                                        inputRange: [0, 0.6, 1],
                                        outputRange: [0, 0.7, 1],
                                    }),
                                }
                            ]}
                        />

                        {/* Fashion Image 2 - Inclined to 45 degrees */}
                        <Animated.Image
                            source={require('@assets/images/Fashion2.jpg')}
                            style={[
                                styles.fashionImage2,
                                {
                                    opacity: fashion2Anim.interpolate({
                                        inputRange: [0, 0.6, 1],
                                        outputRange: [0, 0.7, 1],
                                    }),
                                }
                            ]}
                        />
                    </>
                )}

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
        marginBottom: 20,
        letterSpacing: -1,
        shadowColor: 'black',
        shadowOpacity: 0.5,
        shadowOffset: { width: 0, height: 2 },
    },
    subtitle: {
        fontSize: 20,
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
        marginBottom: 30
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
        borderRadius: 30,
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
        zIndex: 0,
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
    circleText: {
        color: 'rgba(255, 255, 255, 0.8)',
        fontWeight: '800',
        letterSpacing: 1.5,
        textShadowColor: 'rgba(137, 0, 185, 0.8)',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 12,
    },
    textCircleContainer: {
        width: 260,
        height: 260,
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
    },
    circleWrapper: {
        position: 'absolute',
        top: '15%',
        alignItems: 'center',
        justifyContent: 'center',
        width: 280,
        height: 280,
        zIndex: 2,
        backgroundColor: 'transparent',
    },
    fashionImage1: {
        position: 'absolute',
        width: 140,
        height: 200,
        borderRadius: 35,
        top: '23%',
        right: '7%',
        zIndex: -20,
        shadowColor: '#000000ff',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 10,
        transform: [{ rotate: '13deg' }],
    },
    fashionImage2: {
        position: 'absolute',
        width: 140,
        height: 200,
        borderRadius: 35,
        top: '23%',
        left: '7%',
        zIndex: -20,
        shadowColor: '#000000ff',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 10,
        transform: [{ rotate: '-13deg' }],
    },
    iconContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        top: 100,
        shadowColor: 'rgba(106, 0, 205, 1)',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 10,
    },
    starImagesContainer: {
        position: 'absolute',
        top: '20%',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: 120,
        zIndex: 5,
    },
    starImage: {
        position: 'absolute',
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 2,
        borderColor: 'rgba(255, 255, 255, 1)',
        shadowColor: '#ffffffff',
        shadowOffset: { width: 10, height: 10 },
        shadowOpacity: 1,
        shadowRadius: 20,
        elevation: 15,
    },
    starImage1: {
        left: '10%',
        zIndex: 3,
        transform: [{ rotate: '5deg' }],
    },
    starImage2: {
        left: '40%',
        marginLeft: -50, // Half of width to center
        zIndex: 5, // Highest z-index (on top)
        transform: [{ rotate: '-3deg' }],
    },
    starImage3: {
        right: '30%',
        zIndex: 2,
        transform: [{ rotate: '8deg' }],
    },
    starImage4: {
        right: '12%',
        zIndex: 20,
        transform: [{ rotate: '8deg' }],
    },
});

export default Intro;