import React, { useEffect, useState } from 'react';
import { StyleSheet, ScrollView, ActivityIndicator, Dimensions, TouchableOpacity } from 'react-native';
import { Text, View } from '@/components/Themed';
import { useAuth } from '@/providers/AuthProvider';
import { supabase } from '@/lib/supabase';
import { Stack, useRouter } from 'expo-router';
import { useTheme } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Animated } from 'react-native';
import { BlurView } from 'expo-blur';
import { useGetFashionDNA, useSaveFashionDNA } from '@/api/fashionDNA';

const { width } = Dimensions.get('window');

interface StyleData {
    style: string;
    count: number;
    percentage: number;
    emoji: string;
    color: string;
}

const STYLE_CONFIG = {
    'Business': { emoji: '👔', color: '#3B82F6' },
    'Elegant': { emoji: '👗', color: '#EC4899' },
    'Casual': { emoji: '👟', color: '#10B981' },
    'Streetwear': { emoji: '🔥', color: '#F59E0B' },
    'Glam': { emoji: '🌟', color: '#8B5CF6' },
    'Artistic': { emoji: '🎨', color: '#EF4444' },
    'Beach': { emoji: '🏖️', color: '#06B6D4' },
    'Vintage': { emoji: '🎭', color: '#84CC16' },
    'Edgy': { emoji: '⚡', color: '#6B7280' },
    'Soft': { emoji: '🌸', color: '#F472B6' },
    'Gothic': { emoji: '🖤', color: '#1F2937' },
    'Summer': { emoji: '☀️', color: '#FBBF24' },
};

export default function FashionDNA() {
    const { session } = useAuth();
    const { colors } = useTheme();
    const router = useRouter();
    const [styleData, setStyleData] = useState<StyleData[]>([]);
    const [loading, setLoading] = useState(true);
    const [totalPosts, setTotalPosts] = useState(0);
    const [dominantStyle, setDominantStyle] = useState<StyleData | null>(null);
    const [lastSaveStatus, setLastSaveStatus] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const { data: savedFashionDNA, isLoading: loadingSaved } = useGetFashionDNA(session?.user?.id || '');
    const saveFashionDNAMutation = useSaveFashionDNA();

    useEffect(() => {
        fetchFashionDNA();
    }, [session?.user?.id]);

    const fetchFashionDNA = async () => {
        if (!session?.user?.id) return;

        try {
            setLoading(true);

            // Fetch all posts with their outfit styles
            const { data: posts, error } = await supabase
                .from('posts')
                .select('styles')
                .eq('user_id', session.user.id)
                .not('styles', 'is', null);

            if (error) {
                console.error('Error fetching posts:', error);
                return;
            }

            // Count style occurrences
            const styleCounts: { [key: string]: number } = {};
            let totalStyles = 0;

            posts?.forEach(post => {
                let styles = post.styles;

                if (typeof styles === 'string') {
                    try {
                        styles = JSON.parse(styles);
                    } catch (e) {
                        return;
                    }
                }

                if (Array.isArray(styles)) {
                    styles.forEach((style: string) => {
                        styleCounts[style] = (styleCounts[style] || 0) + 1;
                        totalStyles++;
                    });
                }
            });

            // Convert to array with percentages
            const styleArray: StyleData[] = Object.entries(styleCounts)
                .map(([style, count]) => ({
                    style,
                    count,
                    percentage: (count / totalStyles) * 100,
                    emoji: STYLE_CONFIG[style as keyof typeof STYLE_CONFIG]?.emoji || '👕',
                    color: STYLE_CONFIG[style as keyof typeof STYLE_CONFIG]?.color || '#666',
                }))
                .sort((a, b) => b.percentage - a.percentage);

            setStyleData(styleArray);
            setTotalPosts(posts?.length || 0);
            setDominantStyle(styleArray[0] || null);

            // Automatically save to Supabase when data is fetched
            if (styleArray.length > 0) {
                await saveFashionDNAToDatabase(styleArray, posts?.length || 0, styleArray[0]);
            }

        } catch (error) {
            console.error('Error analyzing fashion DNA:', error);
            setLastSaveStatus('error');
        } finally {
            setLoading(false);
        }
    };

    const saveFashionDNAToDatabase = async (
        styleData: StyleData[],
        totalPosts: number,
        dominantStyle: StyleData | null
    ) => {
        if (!session?.user?.id || styleData.length === 0) return;

        try {
            setSaving(true);
            setLastSaveStatus(null);

            await saveFashionDNAMutation.mutateAsync({
                user_id: session.user.id,
                style_data: styleData,
                total_posts: totalPosts,
                dominant_style: dominantStyle?.style || null,
                dominant_percentage: dominantStyle?.percentage || null,
            });

            setLastSaveStatus('success');
            console.log('✅ Fashion DNA saved automatically to Supabase');

        } catch (error) {
            console.error('❌ Error saving fashion DNA:', error);
            setLastSaveStatus('error');
        } finally {
            setSaving(false);
        }
    };


    // Auto-save whenever styleData changes (e.g., when user adds new posts)
    useEffect(() => {
        if (styleData.length > 0 && !loading && !saving) {
            // Debounce auto-save to prevent too many requests
            const timeoutId = setTimeout(() => {
                saveFashionDNAToDatabase(styleData, totalPosts, dominantStyle);
            }, 2000);

            return () => clearTimeout(timeoutId);
        }
    }, [styleData, totalPosts, dominantStyle]);

    const ParticleBackground = () => {
        const particles = Array.from({ length: 12 }, (_, i) => ({
            id: i,
            left: Math.random() * width,
            top: Math.random() * 800,
            size: Math.random() * 3 + 2,
            animatedOpacity: new Animated.Value(Math.random() * 0.5 + 0.3),
            color: ['#8900b9', '#EC4899', '#8B5CF6'][Math.floor(Math.random() * 3)],
        }));

        React.useEffect(() => {
            particles.forEach((particle) => {
                // Simple flashing animation
                const flashAnimation = Animated.loop(
                    Animated.sequence([
                        Animated.timing(particle.animatedOpacity, {
                            toValue: 0.8,
                            duration: 2000,
                            useNativeDriver: true,
                        }),
                        Animated.timing(particle.animatedOpacity, {
                            toValue: 0.2,
                            duration: 2000,
                            useNativeDriver: true,
                        }),
                    ]),
                    { iterations: -1 }
                );

                setTimeout(() => {
                    flashAnimation.start();
                }, Math.random() * 3000);
            });
        }, []);

        return (
            <View style={StyleSheet.absoluteFill}>
                {particles.map((particle) => (
                    <Animated.View
                        key={particle.id}
                        style={{
                            position: 'absolute',
                            left: particle.left,
                            top: particle.top,
                            width: particle.size,
                            height: particle.size,
                            backgroundColor: particle.color,
                            borderRadius: particle.size / 2,
                            opacity: particle.animatedOpacity,
                        }}
                    />
                ))}
            </View>
        );
    };

    const ProgressBar = ({ percentage, color }: { percentage: number; color: string }) => {
        const animatedWidth = new Animated.Value(0);

        React.useEffect(() => {
            Animated.timing(animatedWidth, {
                toValue: percentage,
                duration: 1500,
                useNativeDriver: false,
            }).start();
        }, [percentage]);

        return (
            <View style={styles.progressBarContainer}>
                <View style={[styles.progressBarBg, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
                    <Animated.View
                        style={[
                            styles.progressBarFill,
                            {
                                width: animatedWidth.interpolate({
                                    inputRange: [0, 100],
                                    outputRange: ['0%', '100%'],
                                }),
                            },
                        ]}
                    >
                        <LinearGradient
                            colors={[color, `${color}80`, `${color}40`]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={{ flex: 1, borderRadius: 4 }}
                        />
                    </Animated.View>
                </View>
            </View>
        );
    };

    const FashionMoodRing = ({ dominantStyle }: { dominantStyle: StyleData }) => {
        const moodColors = [
            dominantStyle.color,
            styleData[1]?.color || dominantStyle.color,
            styleData[2]?.color || dominantStyle.color,
        ];

        return (
            <View style={styles.moodRingContainer}>
                <LinearGradient
                    colors={moodColors as [import('react-native').ColorValue, import('react-native').ColorValue, import('react-native').ColorValue]}
                    style={styles.moodRing}
                >
                    <View style={styles.moodRingInner}>
                        <Text style={styles.moodRingText}>Fashion Aura</Text>
                        <Text style={styles.moodRingEmoji}>{dominantStyle.emoji}</Text>
                    </View>
                </LinearGradient>
            </View>
        );
    };

    const achievements = [
        {
            title: 'Style Explorer',
            condition: styleData.length >= 5,
            emoji: '🗺️',
            description: 'Experimented with 5+ styles'
        },
        {
            title: 'Consistency King',
            condition: dominantStyle && dominantStyle.percentage > 50,
            emoji: '👑',
            description: 'Has a signature style'
        },
        {
            title: 'Fashion Maven',
            condition: totalPosts >= 10,
            emoji: '✨',
            description: 'Posted 10+ outfits'
        },
        {
            title: 'Style Balanced',
            condition: styleData.length >= 3 && styleData.every(s => s.percentage <= 60),
            emoji: '⚖️',
            description: 'Well-rounded style portfolio'
        }
    ];

    const unlockedAchievements = achievements.filter(a => a.condition);

    if (loading) {
        return (
            <View style={[styles.container, { backgroundColor: 'black' }]}>
                <ParticleBackground />
                <Stack.Screen
                    options={{
                        headerShown: true,
                        headerTitle: 'Fashion DNA',
                        headerStyle: { backgroundColor: 'black' },
                        headerTitleStyle: { color: 'white' }
                    }}
                />
                <LinearGradient
                    colors={['#8900b9', '#EC4899']}
                    style={styles.loadingContainer}
                >
                    <ActivityIndicator size="large" color="white" />
                    <Text style={styles.loadingText}>
                        🧬 Analyzing your fashion DNA...
                    </Text>
                </LinearGradient>
            </View>
        );
    }

    if (styleData.length === 0) {
        return (
            <View style={[styles.container, { backgroundColor: 'black' }]}>
                <ParticleBackground />
                <Stack.Screen
                    options={{
                        headerShown: true,
                        headerTitle: 'Fashion DNA',
                        headerStyle: { backgroundColor: 'black' },
                        headerTitleStyle: { color: 'white' }
                    }}
                />
                <BlurView intensity={30} tint="dark" style={styles.emptyCard}>
                    <Ionicons name="shirt-outline" size={80} color="#8900b9" />
                    <Text style={styles.emptyTitle}>
                        No Fashion DNA Yet
                    </Text>
                    <Text style={styles.emptySubtitle}>
                        You have {totalPosts} outfit{totalPosts !== 1 ? 's' : ''} but no style tags.{'\n'}
                        Add style tags when posting to see your fashion DNA! ✨
                    </Text>
                </BlurView>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: 'black' }]}>
            <ParticleBackground />
            <Stack.Screen
                options={{
                    headerShown: true,
                    headerTitle: '🧬 Fashion DNA',
                    headerStyle: { backgroundColor: 'black' },
                    headerTitleStyle: { color: 'white' }
                }}
            />

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Dominant Style Card */}
                {dominantStyle && (
                    <LinearGradient
                        colors={[dominantStyle.color, `${dominantStyle.color}50`, 'rgba(0,0,0,0.8)']}
                        style={styles.dominantCard}
                    >
                        <Text style={styles.dominantEmoji}>{dominantStyle.emoji}</Text>
                        <Text style={styles.dominantTitle}>Your Dominant Style</Text>
                        <Text style={styles.dominantStyle}>{dominantStyle.style}</Text>
                        <Text style={styles.dominantPercentage}>
                            {dominantStyle.percentage.toFixed(1)}%
                        </Text>
                        <Text style={styles.dominantSubtitle}>
                            of your {totalPosts} outfit{totalPosts !== 1 ? 's' : ''}
                        </Text>
                        <View style={styles.dominantStats}>
                            <Text style={styles.dominantStatsText}>
                                Signature Look • Most Worn • Your Style DNA
                            </Text>
                        </View>
                    </LinearGradient>
                )}

                {/* Fashion Mood Ring */}
                {dominantStyle && <FashionMoodRing dominantStyle={dominantStyle} />}

                {/* Achievements */}
                {unlockedAchievements.length > 0 && (
                    <BlurView intensity={25} tint="dark" style={styles.glassmorphCard}>
                        <View style={styles.glassmorphOverlay}>
                            <Text style={styles.sectionTitle}>
                                🏆 Achievements ({unlockedAchievements.length}/{achievements.length})
                            </Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                <View style={styles.achievementsContainer}>
                                    {achievements.map((achievement, index) => {
                                        const isUnlocked = achievement.condition;
                                        return (
                                            <TouchableOpacity
                                                key={index}
                                                style={[
                                                    styles.achievementBadge,
                                                    {
                                                        backgroundColor: isUnlocked
                                                            ? 'rgba(137, 0, 185, 0.2)'
                                                            : 'rgba(128, 128, 128, 0.1)',
                                                        borderColor: isUnlocked
                                                            ? 'rgba(137, 0, 185, 0.3)'
                                                            : 'rgba(128, 128, 128, 0.2)',
                                                        opacity: isUnlocked ? 1 : 0.6
                                                    }
                                                ]}
                                                activeOpacity={0.8}
                                            >
                                                <Text style={[
                                                    styles.achievementEmoji,
                                                    { opacity: isUnlocked ? 1 : 0.4 }
                                                ]}>
                                                    {isUnlocked ? achievement.emoji : '🔒'}
                                                </Text>
                                                <Text style={[
                                                    styles.achievementTitle,
                                                    { color: isUnlocked ? 'white' : 'rgba(255,255,255,0.5)' }
                                                ]}>
                                                    {achievement.title}
                                                </Text>
                                                <Text style={[
                                                    styles.achievementDesc,
                                                    { color: isUnlocked ? 'white' : 'rgba(255,255,255,0.4)' }
                                                ]}>
                                                    {achievement.description}
                                                </Text>
                                                {!isUnlocked && (
                                                    <Text style={styles.lockedText}>
                                                        {achievement.title === 'Style Explorer' && `${styleData.length}/5 styles`}
                                                        {achievement.title === 'Fashion Maven' && `${totalPosts}/10 posts`}
                                                        {achievement.title === 'Consistency King' && dominantStyle &&
                                                            `${dominantStyle.percentage.toFixed(0)}/50%`}
                                                        {achievement.title === 'Style Balanced' && styleData.length < 3 &&
                                                            `${styleData.length}/3 styles`}
                                                    </Text>
                                                )}
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </ScrollView>
                        </View>
                    </BlurView>
                )}

                {/* Style Breakdown */}
                <BlurView intensity={25} tint="dark" style={styles.glassmorphCard}>
                    <View style={styles.glassmorphOverlay}>
                        <Text style={styles.sectionTitle}>
                            ✨ Style DNA Breakdown
                        </Text>

                        {styleData.map((item, index) => (
                            <TouchableOpacity
                                key={item.style}
                                style={[styles.enhancedStyleItem, { borderLeftColor: item.color }]}
                                activeOpacity={0.8}
                            >
                                <View style={styles.styleHeader}>
                                    <View style={styles.styleInfo}>
                                        <View style={[styles.emojiContainer, { backgroundColor: item.color }]}>
                                            <Text style={styles.styleEmoji}>{item.emoji}</Text>
                                        </View>
                                        <View style={{ backgroundColor: 'transparent' }} >
                                            <Text style={styles.styleName}>
                                                {item.style}
                                            </Text>
                                            <Text style={styles.styleRank}>#{index + 1} most worn style</Text>
                                        </View>
                                    </View>
                                    <View style={styles.percentageContainer}>
                                        <Text style={[styles.stylePercentage, { color: item.color }]}>
                                            {item.percentage.toFixed(1)}%
                                        </Text>
                                    </View>
                                </View>
                                <ProgressBar percentage={item.percentage} color={item.color} />
                                <Text style={styles.styleCount}>
                                    {item.count} outfit{item.count !== 1 ? 's' : ''} • Your fashion signature
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </BlurView>

                {/* Fashion Insights */}
                <BlurView intensity={25} tint="dark" style={styles.glassmorphCard2}>
                    <View style={styles.glassmorphOverlay}>
                        <Text style={styles.sectionTitle}>
                            🔮 Fashion Insights
                        </Text>

                        <TouchableOpacity style={styles.insightItem} activeOpacity={0.7}>
                            <LinearGradient
                                colors={['#8900b9', '#EC4899']}
                                style={styles.insightIcon}
                            >
                                <Ionicons name="trending-up" size={20} color="white" />
                            </LinearGradient>
                            <View style={styles.insightText}>
                                <Text style={styles.insightTitle}>
                                    Style Diversity
                                </Text>
                                <Text style={styles.insightSubtitle}>
                                    You explore {styleData.length} different styles • Fashion chameleon
                                </Text>
                            </View>
                        </TouchableOpacity>

                        {styleData.length >= 2 && (
                            <TouchableOpacity style={styles.insightItem} activeOpacity={0.7}>
                                <LinearGradient
                                    colors={['#F59E0B', '#FBBF24']}
                                    style={styles.insightIcon}
                                >
                                    <Ionicons name="star" size={20} color="white" />
                                </LinearGradient>
                                <View style={styles.insightText}>
                                    <Text style={styles.insightTitle}>
                                        Secondary Style
                                    </Text>
                                    <Text style={styles.insightSubtitle}>
                                        {styleData[1].style} ({styleData[1].percentage.toFixed(1)}%) • Your backup vibe
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        )}

                        <TouchableOpacity style={styles.insightItem} activeOpacity={0.7}>
                            <LinearGradient
                                colors={['#10B981', '#06B6D4']}
                                style={styles.insightIcon}
                            >
                                <Ionicons name="shirt" size={20} color="white" />
                            </LinearGradient>
                            <View style={styles.insightText}>
                                <Text style={styles.insightTitle}>
                                    Fashion Journey
                                </Text>
                                <Text style={styles.insightSubtitle}>
                                    {totalPosts} outfits analyzed • Building your style legacy
                                </Text>
                            </View>
                        </TouchableOpacity>

                        {dominantStyle && dominantStyle.percentage > 60 && (
                            <TouchableOpacity style={styles.insightItem} activeOpacity={0.7}>
                                <LinearGradient
                                    colors={[dominantStyle.color, `${dominantStyle.color}80`]}
                                    style={styles.insightIcon}
                                >
                                    <Ionicons name="diamond" size={20} color="white" />
                                </LinearGradient>
                                <View style={styles.insightText}>
                                    <Text style={styles.insightTitle}>
                                        Style Signature
                                    </Text>
                                    <Text style={styles.insightSubtitle}>
                                        Strong {dominantStyle.style} identity • You know your style!
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        )}
                    </View>
                </BlurView>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: 'transparent',
    },
    loadingContainer: {
        padding: 40,
        borderRadius: 20,
        alignItems: 'center',
        marginVertical: 50,
    },
    loadingText: {
        marginTop: 20,
        fontSize: 18,
        color: 'white',
        fontWeight: '600',
        textAlign: 'center',
    },
    emptyCard: {
        padding: 40,
        borderRadius: 20,
        alignItems: 'center',
        marginVertical: 50,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    emptyTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginTop: 20,
        marginBottom: 15,
        color: 'white',
        textAlign: 'center',
    },
    emptySubtitle: {
        fontSize: 16,
        opacity: 0.8,
        textAlign: 'center',
        color: 'white',
        lineHeight: 22,
    },
    dominantCard: {
        width: width - 40,
        padding: 30,
        borderRadius: 25,
        alignItems: 'center',
        marginBottom: 25,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        backgroundColor: 'transparent',
    },
    dominantEmoji: {
        fontSize: 70,
        marginBottom: 15,
    },
    dominantTitle: {
        fontSize: 16,
        color: 'white',
        opacity: 0.9,
        marginBottom: 8,
        fontWeight: '500',
    },
    dominantStyle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 15,
        textAlign: 'center',
    },
    dominantPercentage: {
        fontSize: 42,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 8,
    },
    dominantSubtitle: {
        fontSize: 14,
        color: 'white',
        opacity: 0.8,
        marginBottom: 15,
    },
    dominantStats: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 15,
    },
    dominantStatsText: {
        color: 'white',
        fontSize: 12,
        opacity: 0.9,
        textAlign: 'center',
    },
    moodRingContainer: {
        alignItems: 'center',
        marginVertical: 20,
        backgroundColor: 'transparent',
    },
    moodRing: {
        width: 120,
        height: 120,
        borderRadius: 60,
        padding: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    moodRingInner: {
        flex: 1,
        backgroundColor: 'black',
        borderRadius: 56,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    moodRingText: {
        color: 'white',
        fontSize: 11,
        textAlign: 'center',
        opacity: 0.8,
        marginBottom: 5,
    },
    moodRingEmoji: {
        fontSize: 32,
    },
    glassmorphCard: {
        width: width - 40,
        borderRadius: 20,
        marginBottom: 20,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    glassmorphCard2: {
        width: width - 40,
        borderRadius: 20,
        marginBottom: 100,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    glassmorphOverlay: {
        padding: 20,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    sectionTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 20,
        color: 'white',
        textAlign: 'center',
    },
    achievementsContainer: {
        flexDirection: 'row',
        paddingHorizontal: 5,
    },
    achievementBadge: {
        backgroundColor: 'rgba(137, 0, 185, 0.2)',
        borderRadius: 15,
        padding: 15,
        alignItems: 'center',
        marginRight: 15,
        minWidth: 120,
        borderWidth: 1,
        borderColor: 'rgba(137, 0, 185, 0.3)',
    },
    achievementEmoji: {
        fontSize: 30,
        marginBottom: 8,
    },
    achievementTitle: {
        color: 'white',
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 4,
    },
    achievementDesc: {
        color: 'white',
        fontSize: 11,
        opacity: 0.7,
        textAlign: 'center',
    },
    enhancedStyleItem: {
        marginBottom: 20,
        borderRadius: 15,
        borderLeftWidth: 4,
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    styleHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        paddingHorizontal: 15,
        paddingTop: 15,
        backgroundColor: 'transparent',
    },
    styleInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    emojiContainer: {
        width: 45,
        height: 45,
        borderRadius: 22.5,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 4,
    },
    styleEmoji: {
        fontSize: 20,
    },
    styleName: {
        fontSize: 18,
        fontWeight: '600',
        color: 'white',
        marginBottom: 2,
        backgroundColor: 'transparent',
    },
    styleRank: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.6)',
        backgroundColor: 'transparent',
    },
    percentageContainer: {
        alignItems: 'flex-end',
        backgroundColor: 'transparent',
    },
    stylePercentage: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    progressBarContainer: {
        marginBottom: 10,
        paddingHorizontal: 15,
        backgroundColor: 'transparent',
    },
    progressBarBg: {
        height: 10,
        borderRadius: 5,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 5,
    },
    styleCount: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.7)',
        paddingHorizontal: 15,
        paddingBottom: 15,
        backgroundColor: 'transparent',
    },
    insightItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
        padding: 15,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    insightIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
        backgroundColor: 'transparent',
    },
    insightText: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    insightTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
        color: 'white',
        backgroundColor: 'transparent',
    },
    insightSubtitle: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.7)',
        lineHeight: 18,
        backgroundColor: 'transparent',
    },
    lockedText: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 10,
        marginTop: 4,
        textAlign: 'center',
        fontWeight: '500',
    },
});