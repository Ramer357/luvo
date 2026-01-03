import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    SafeAreaView,
    Dimensions,
    Alert,
    ActivityIndicator,
    Animated,
    Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import AnimatedGlow, { PresetConfig } from 'react-native-animated-glow';


interface Question {
    id: string;
    title: string;
    subtitle?: string;
    type: 'single' | 'multiple' | 'range';
    options?: string[];
    min?: number;
    max?: number;
    required: boolean;
}

interface UserAnswers {
    [key: string]: string | string[] | number;
}

const tutorialSteps = [
    {
        id: 'welcome',
        title: 'Welcome to Your Style Journey! 👋',
        description: 'Let\'s help you discover your perfect style by asking a few quick questions about your preferences.',
        icon: 'sparkles',
    },
    {
        id: 'questions',
        title: 'Answer Style Questions 💭',
        description: 'We\'ll ask about your style preferences, lifestyle, and fashion influences to understand your unique taste.',
        icon: 'help-circle',
    },
    {
        id: 'selections',
        title: 'Make Your Selections ✨',
        description: 'Tap options to select them. You can choose multiple options for some questions. Selected items will glow purple!',
        icon: 'checkmark-circle',
    },
    {
        id: 'navigation',
        title: 'Navigate Through Questions 🚀',
        description: 'Use the Back and Next buttons to move between questions. The progress bar shows how far you\'ve come!',
        icon: 'arrow-forward',
    },
    {
        id: 'personalization',
        title: 'Get Personalized Results 🎯',
        description: 'Based on your answers, we\'ll curate outfit recommendations that match your style perfectly!',
        icon: 'person',
    },
];

const questions: Question[] = [
    {
        id: 'style_preference',
        title: 'What\'s your style?',
        subtitle: 'Choose all the options that describe you',
        type: 'multiple',
        options: ['Casual', 'Business', 'Streetwear', 'Minimalist', 'Boho', 'Vintage', 'Athletic', 'Formal'],
        required: true,
    },
    {
        id: 'gender',
        title: 'What is your gender?',
        type: 'single',
        options: ['Man', 'Woman', 'Prefer not to say'],
        required: true,
    },
    {
        id: 'age_range',
        title: 'What\'s your age range?',
        type: 'single',
        options: ['16-20', '21-25', '26-30', '31-35', '36-40', '41-50', '50+'],
        required: true,
    },
    {
        id: 'fashion_influence',
        title: 'What influences your fashion choices?',
        subtitle: 'Select all that apply',
        type: 'multiple',
        options: ['Social media', 'Celebrities', 'Friends', 'Fashion magazines', 'Street style', 'Personal comfort', 'Trends'],
        required: false,
    },
    {
        id: 'dominant_colors',
        title: 'What are the colors that dominate your wardrobe?',
        subtitle: 'Select all that apply',
        type: 'multiple',
        options: [
            'Beige',
            'Black',
            'Blue',
            'Brown',
            'Cyan',
            'Gray',
            'Green',
            'Lavender',
            'Magenta',
            'Maroon',
            'Navy',
            'Olive',
            'Orange',
            'Pink',
            'Purple',
            'Red',
            'Teal',
            'Turquoise',
            'White',
            'Yellow', 
        ],
        required: true,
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
                'rgba(138, 43, 226, 1)',     // Blue violet
                'rgba(147, 0, 211, 1)',      // Dark violet
                'rgba(75, 0, 130, 1)',       // Indigo
                'rgba(102, 51, 153, 1)',     // Rebecca purple
                'rgba(186, 85, 211, 1)',     // Medium orchid
                'rgba(123, 104, 238, 1)',    // Medium slate blue
                'rgba(72, 61, 139, 1)',      // Dark slate blue
                'rgba(148, 0, 211, 0.8)',    // Dark violet (semi-transparent)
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

const QuestionsScreen = () => {
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState<UserAnswers>({});
    const [loading, setLoading] = useState(false);
    const { session } = useAuth();
    const [showTutorial, setShowTutorial] = useState(true);
    const { width, height } = Dimensions.get('window');
    const [privacyConsentVisible, setPrivacyConsentVisible] = useState(true);

    // Animation refs
    const slideAnimation = useRef(new Animated.Value(0)).current;
    const fadeAnimation = useRef(new Animated.Value(1)).current;
    const progressAnimation = useRef(new Animated.Value(0)).current;
    const scaleAnimation = useRef(new Animated.Value(1)).current;
    const optionAnimations = useRef(questions[0]?.options?.map(() => new Animated.Value(0)) || []).current;

    useEffect(() => {
        // Animate progress bar
        Animated.timing(progressAnimation, {
            toValue: ((currentQuestion + 1) / questions.length) * 100,
            duration: 600,
            useNativeDriver: false,
        }).start();

        // Animate options entrance
        const question = questions[currentQuestion];
        if (question?.options) {
            optionAnimations.forEach((anim, index) => {
                anim.setValue(0);
                Animated.timing(anim, {
                    toValue: 1,
                    duration: 400,
                    delay: index * 100,
                    useNativeDriver: true,
                }).start();
            });
        }
    }, [currentQuestion]);

    const handlePrivacyConsentGiven = async () => {
        // Save consent to Supabase
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (user) {
            await supabase
                .from("profiles")
                .update({
                    ai_recognition_consent: true,
                    privacy_consent: true, // general consent
                })
                .eq("id", user.id);
        }
        setPrivacyConsentVisible(false); // continue to main content
    };

    const handleAnswer = (questionId: string, answer: string | string[] | number) => {
        setAnswers(prev => ({
            ...prev,
            [questionId]: answer,
        }));

        // Pulse animation for selection
        Animated.sequence([
            Animated.timing(scaleAnimation, {
                toValue: 1.05,
                duration: 100,
                useNativeDriver: true,
            }),
            Animated.timing(scaleAnimation, {
                toValue: 1,
                duration: 100,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const animateTransition = (direction: 'next' | 'prev') => {
        const slideValue = direction === 'next' ? -width : width;

        // Fade out current content
        Animated.timing(fadeAnimation, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
        }).start(() => {
            // Slide in new content
            slideAnimation.setValue(slideValue);
            Animated.parallel([
                Animated.timing(slideAnimation, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnimation, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }),
            ]).start();
        });
    };

    const handleNext = () => {
        const question = questions[currentQuestion];

        if (question.required && !answers[question.id]) {
            // Shake animation for error
            Animated.sequence([
                Animated.timing(slideAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
                Animated.timing(slideAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
                Animated.timing(slideAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
                Animated.timing(slideAnimation, { toValue: 0, duration: 50, useNativeDriver: true }),
            ]).start();

            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            Toast.show({
                type: 'info',
                text1: 'Answer Required',
                text2: 'Please answer this question to continue',
                visibilityTime: 3000,
            });
            return;
        }

        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        if (currentQuestion < questions.length - 1) {
            animateTransition('next');
            setTimeout(() => {
                setCurrentQuestion(currentQuestion + 1);
            }, 200);
        } else {
            handleComplete();
        }
    };

    const handlePrevious = () => {
        if (currentQuestion > 0) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            animateTransition('prev');
            setTimeout(() => {
                setCurrentQuestion(currentQuestion - 1);
            }, 200);
        }
    };

    const question = questions[currentQuestion];
    const progress = ((currentQuestion + 1) / questions.length) * 100;
    const isLastQuestion = currentQuestion === questions.length - 1;

    const handleComplete = async () => {
        try {
            setLoading(true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

            // Success animation
            Animated.sequence([
                Animated.timing(scaleAnimation, {
                    toValue: 1.1,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(scaleAnimation, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();

            console.log('💾 Saving user preferences:', answers);

            if (!session?.user?.id) {
                throw new Error('No user session found');
            }

            // Save answers to Supabase
            const { error } = await supabase
                .from('user_preferences')
                .insert([
                    {
                        user_id: session.user.id,
                        preferences: answers,
                        completed_at: new Date().toISOString(),
                    }
                ]);

            if (error) {
                console.error('❌ Error saving preferences:', error);
                throw error;
            }

            // Update user profile to mark onboarding as complete
            const { error: profileError } = await supabase
                .from('profiles')
                .update({
                    onboarding_completed: true,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', session.user.id);

            if (profileError) {
                console.error('❌ Error updating profile:', profileError);
                // Don't throw here, preferences are saved
            }

            console.log('✅ Preferences saved successfully');

            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Toast.show({
                type: 'success',
                text1: 'All Set! 🎉',
                text2: 'Your preferences have been saved',
                visibilityTime: 3000,
            });

            // Navigate to main app with fade out animation
            Animated.timing(fadeAnimation, {
                toValue: 0,
                duration: 500,
                useNativeDriver: true,
            }).start(() => {
                router.replace('/(user)');
            });

        } catch (error: any) {
            console.error('💥 Error completing onboarding:', error);

            Toast.show({
                type: 'error',
                text1: 'Something went wrong 😔',
                text2: error.message || 'Failed to save preferences',
                visibilityTime: 4000,
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSkip = () => {
        Alert.alert(
            'Skip Question',
            'This will mark this question as not answered. Continue?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Skip',
                    style: 'default',
                    onPress: () => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        if (currentQuestion < questions.length - 1) {
                            animateTransition('next');
                            setTimeout(() => {
                                setCurrentQuestion(currentQuestion + 1);
                            }, 200);
                        } else {
                            handleComplete();
                        }
                    }
                }
            ]
        );
    };

    const renderSingleChoice = (question: Question) => (
        <View style={styles.optionsContainer}>
            {question.options?.map((option, index) => {
                const isSelected = answers[question.id] === option;
                const animatedStyle = {
                    transform: [
                        {
                            translateY: optionAnimations[index]?.interpolate({
                                inputRange: [0, 1],
                                outputRange: [50, 0],
                            }) || 0
                        },
                        {
                            scale: optionAnimations[index] || 1
                        }
                    ],
                    opacity: optionAnimations[index] || 1,
                };

                return (
                    <Animated.View key={index} style={animatedStyle}>
                        <TouchableOpacity
                            style={[styles.optionButton, isSelected && styles.selectedOption]}
                            onPress={() => handleAnswer(question.id, option)}
                            activeOpacity={0.8}
                        >
                            <BlurView intensity={15} tint="light" style={styles.optionBlur}>
                                <Text style={[styles.optionText, isSelected && styles.selectedOptionText]}>
                                    {option}
                                </Text>
                                {isSelected && (
                                    <Animated.View
                                        style={{
                                            transform: [{ scale: scaleAnimation }]
                                        }}
                                    >
                                        <Ionicons name="checkmark-circle" size={24} color="#ffffffff" />
                                    </Animated.View>
                                )}
                            </BlurView>
                        </TouchableOpacity>
                    </Animated.View>
                );
            })}
        </View>
    );

    const renderMultipleChoice = (question: Question) => {
        const selectedAnswers = (answers[question.id] as string[]) || [];

        return (
            <View style={styles.optionsContainer}>
                {question.options?.map((option, index) => {
                    const isSelected = selectedAnswers.includes(option);
                    const animatedStyle = {
                        transform: [
                            {
                                translateY: optionAnimations[index]?.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [50, 0],
                                }) || 0
                            },
                            {
                                scale: optionAnimations[index] || 1
                            }
                        ],
                        opacity: optionAnimations[index] || 1,
                    };

                    return (
                        <Animated.View key={index} style={animatedStyle}>
                            <TouchableOpacity
                                style={[styles.optionButton, isSelected && styles.selectedOption]}
                                onPress={() => {
                                    const newAnswers = isSelected
                                        ? selectedAnswers.filter(a => a !== option)
                                        : [...selectedAnswers, option];
                                    handleAnswer(question.id, newAnswers);
                                }}
                                activeOpacity={0.8}
                            >
                                <BlurView intensity={15} tint="light" style={styles.optionBlur}>
                                    <Text style={[styles.optionText, isSelected && styles.selectedOptionText]}>
                                        {option}
                                    </Text>
                                    {isSelected && (
                                        <Animated.View
                                            style={{
                                                transform: [{ scale: scaleAnimation }]
                                            }}
                                        >
                                            <Ionicons name="checkmark-circle" size={24} color="#ffffffff" />
                                        </Animated.View>
                                    )}
                                </BlurView>
                            </TouchableOpacity>
                        </Animated.View>
                    );
                })}
            </View>
        );
    };

    return (
        <>
            {/* Privacy Consent Form */}
            {privacyConsentVisible && (
                <Modal visible={privacyConsentVisible} transparent animationType="fade">
                    <View style={{
                        flex: 1,
                        backgroundColor: 'rgba(0,0,0,0.6)',
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}>
                        <View style={{
                            backgroundColor: '#111',
                            borderRadius: 60,
                            padding: 25,
                            width: '90%',
                            maxHeight: '80%',
                        }}>
                            <Text style={{ color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 15, textAlign: 'center' }}>
                                Privacy Consent
                            </Text>

                            <Text style={{ color: '#ccc', fontSize: 16, marginBottom: 15, textAlign: 'center' }}>
                                Welcome to Luvo! Before continuing, please accept our privacy terms:
                            </Text>
                            <Text style={{ color: '#eee', fontSize: 15, marginBottom: 10 }}>
                                • AI Recognition – Analyze uploaded photos to detect clothing items and suggest similar products. This analysis does not identify individuals and is used solely
to enhance the user experience.
                            </Text>
                            <Text style={{ color: '#eee', fontSize: 15, marginBottom: 10 }}>
                                • Notifications – Receive likes, comments, follows, and app updates.
                            </Text>

                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }}>
                                <TouchableOpacity
                                    onPress={handlePrivacyConsentGiven}
                                    style={{
                                        backgroundColor: 'rgba(101, 0, 217, 1)',
                                        borderRadius: 60,
                                        paddingVertical: 10,
                                        paddingHorizontal: 10,
                                        flex: 1,
                                        marginRight: 10,
                                        alignItems: 'center',
                                    }}
                                >
                                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Yes, I Accept</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={() => alert("You must accept privacy terms to continue using Luvo.")}
                                    style={{
                                        backgroundColor: '#444',
                                        borderRadius: 60,
                                        paddingVertical: 10,
                                        paddingHorizontal: 10,
                                        flex: 1,
                                        marginLeft: 10,
                                        alignItems: 'center',
                                    }}
                                >
                                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16, alignSelf: 'center', alignContent: 'center', alignItems: 'center', textAlign: "center" }}>No</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>
            )}

            {/* Main content only shows after consent */}
            {!privacyConsentVisible && (
                <LinearGradient
                    colors={['#000000ff', '#000000ff']}
                    style={styles.container}
                >
                    <SafeAreaView style={styles.safeArea}>
                        {/* Header */}
                        <View style={styles.header}>
                            <View style={styles.progressContainer}>
                                <View style={styles.progressBar}>
                                    <Animated.View
                                        style={[
                                            styles.progressFill,
                                            {
                                                width: progressAnimation.interpolate({
                                                    inputRange: [0, 100],
                                                    outputRange: ['0%', '100%'],
                                                }),
                                            },
                                        ]}
                                    />
                                </View>
                                <Text style={styles.progressText}>
                                    {currentQuestion + 1} of {questions.length}
                                </Text>
                            </View>

                            {!question.required && (
                                <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
                                    <Text style={styles.skipText}>Skip</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Content */}
                        <Animated.View
                            style={[
                                styles.content,
                                {
                                    opacity: fadeAnimation,
                                    transform: [{ translateX: slideAnimation }],
                                },
                            ]}
                        >
                            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
                                <View style={styles.questionContainer}>
                                    <Animated.Text
                                        style={[
                                            styles.questionTitle,
                                            {
                                                opacity: fadeAnimation,
                                                transform: [
                                                    {
                                                        translateY: fadeAnimation.interpolate({
                                                            inputRange: [0, 1],
                                                            outputRange: [20, 0],
                                                        }),
                                                    },
                                                ],
                                            },
                                        ]}
                                    >
                                        {question.title}
                                    </Animated.Text>
                                    {question.subtitle && (
                                        <Animated.Text
                                            style={[
                                                styles.questionSubtitle,
                                                {
                                                    opacity: fadeAnimation,
                                                    transform: [
                                                        {
                                                            translateY: fadeAnimation.interpolate({
                                                                inputRange: [0, 1],
                                                                outputRange: [20, 0],
                                                            }),
                                                        },
                                                    ],
                                                },
                                            ]}
                                        >
                                            {question.subtitle}
                                        </Animated.Text>
                                    )}

                                    {question.type === 'single' && renderSingleChoice(question)}
                                    {question.type === 'multiple' && renderMultipleChoice(question)}
                                </View>
                            </ScrollView>
                        </Animated.View>

                        {/* Navigation */}
                        <View style={styles.navigationContainer}>
                            <TouchableOpacity
                                onPress={handlePrevious}
                                style={[
                                    styles.navButton,
                                    currentQuestion === 0 && styles.disabledButton,
                                ]}
                                disabled={currentQuestion === 0}
                                activeOpacity={0.8}
                            >
                                <BlurView intensity={20} tint="light" style={styles.navButtonBlur}>
                                    <Ionicons
                                        name="chevron-back"
                                        size={20}
                                        color={currentQuestion === 0 ? '#999' : '#ffffffff'}
                                    />
                                    <Text
                                        style={[
                                            styles.navButtonText,
                                            currentQuestion === 0 && styles.disabledText,
                                        ]}
                                    >
                                        Back
                                    </Text>
                                </BlurView>
                            </TouchableOpacity>

                            <Animated.View
                                style={[styles.nextButton, { transform: [{ scale: scaleAnimation }] }]}
                            >
                                <AnimatedGlow preset={nextButton} isVisible={true}>
                                    <TouchableOpacity style={styles.button} onPress={handleNext}>
                                        <Text style={styles.nextButtonText}>Next</Text>
                                    </TouchableOpacity>
                                </AnimatedGlow>
                            </Animated.View>
                        </View>
                    </SafeAreaView>
                </LinearGradient>
            )}
        </>
    );
};

export default QuestionsScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    safeArea: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 20,
    },
    progressContainer: {
        flex: 1,
        marginRight: 20,
    },
    progressBar: {
        height: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        borderRadius: 2,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: 'rgba(106, 0, 205, 1)',
        borderRadius: 2,
    },
    progressText: {
        color: 'white',
        fontSize: 14,
        fontWeight: '600',
        marginTop: 8,
    },
    skipButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
    },
    skipText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    questionContainer: {
        paddingBottom: 40,
    },
    questionTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: 'white',
        textAlign: 'center',
        marginBottom: 12,
        lineHeight: 36,
    },
    questionSubtitle: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.8)',
        textAlign: 'center',
        marginBottom: 40,
        lineHeight: 24,
    },
    optionsContainer: {
        gap: 12,
    },
    optionButton: {
        borderRadius: 25,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    selectedOption: {
        shadowColor: '#000000ff',
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    optionBlur: {
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    optionText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#ffffffa6',
        flex: 1,
    },
    selectedOptionText: {
        color: '#ffffffff',
    },
    navigationContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 20,
        gap: 16,
    },
    navButton: {
        borderRadius: 36,
        overflow: 'hidden',
        minWidth: 100,
        height: 53
    },
    disabledButton: {
        opacity: 0.5,
    },
    navButtonBlur: {
        paddingVertical: 16,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    navButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#ffffffff',
    },
    disabledText: {
        color: '#ffffff9f',
    },
    nextButton: {
        flex: 1,
        maxWidth: 200,
    },
    glowContainer: {
        borderRadius: 16,
        flex: 1,
    },
    nextButtonTouchable: {
        flex: 1,
        borderRadius: 16,
        overflow: 'hidden',
    },
    nextButtonContent: {
        backgroundColor: '#000000',
        paddingVertical: 18,
        paddingHorizontal: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    nextButtonText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: 'white',
    },
    button: {
        paddingHorizontal: 30,
        paddingVertical: 15,
        backgroundColor: 'transparent', // glow handles background
        alignItems: 'center',
        justifyContent: 'center',
    },
});