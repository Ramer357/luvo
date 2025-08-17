import { Animated as RNAnimated, Dimensions, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import React, { useState, useEffect } from 'react'
import { Stack, useRouter } from 'expo-router'
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import { useAuth } from '@/providers/AuthProvider';
import { supabase } from '@/lib/supabase';
import { useGetUserById } from '@/api/profiles';
import Colors from '@/constants/Colors';
import { BlurView } from 'expo-blur';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  Easing,
  withRepeat,
  withDelay,
  interpolate,
  runOnJS
} from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { useGetFollowerListById } from '@/api/follows';
import { useGetPostsByUser } from '@/api/posts';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

const { width, height } = Dimensions.get('window');

const ParticleBackground = () => {
  const particleCount = 12;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: particleCount }, (_, i) => (
        <ParticleItem key={i} index={i} />
      ))}
    </View>
  );
};

const ParticleItem = ({ index }: { index: number }) => {
  const opacity = useSharedValue(Math.random() * 0.5 + 0.3);
  const translateY = useSharedValue(0);

  const particle = {
    left: Math.random() * width,
    top: Math.random() * 800,
    size: Math.random() * 3 + 2,
    color: ['#8900b9', '#EC4899', '#8B5CF6'][Math.floor(Math.random() * 3)],
  };

  useEffect(() => {
    // Opacity animation
    opacity.value = withRepeat(
      withTiming(0.8, { duration: 2000 + Math.random() * 1000 }),
      -1,
      true
    );

    // Floating animation
    translateY.value = withRepeat(
      withTiming(-20 - Math.random() * 20, {
        duration: 3000 + Math.random() * 2000,
        easing: Easing.inOut(Easing.sin)
      }),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: particle.left,
          top: particle.top,
          width: particle.size,
          height: particle.size,
          backgroundColor: particle.color,
          borderRadius: particle.size / 2,
          shadowColor: particle.color,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.8,
          shadowRadius: 4,
          elevation: 3,
        },
        animatedStyle
      ]}
    />
  );
};

const StatCard = ({
  icon,
  title,
  value,
  color,
  animationStyle,
  onPress,
  isLoading = false
}: {
  icon: string;
  title: string;
  value: number | string;
  color: string;
  animationStyle: any;
  onPress?: () => void;
  isLoading?: boolean;
}) => {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.1);

  const handlePress = () => {
    scale.value = withSpring(0.95, { damping: 15 }, () => {
      scale.value = withSpring(1);
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  useEffect(() => {
    pulseOpacity.value = withRepeat(
      withTiming(0.3, { duration: 2000 }),
      -1,
      true
    );
  }, []);

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
  }));

  return (
    <Animated.View style={[animationStyle, scaleStyle]}>
      <Pressable onPress={handlePress}>
        <BlurView intensity={15} style={[styles.statContainer, { borderColor: colors.card }]}>
          <LinearGradient
            colors={[`${color}20`, `${color}05`]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />

          {/* Pulsing background circle */}
          <Animated.View
            style={[
              styles.lavaCircle,
              { backgroundColor: color },
              pulseStyle
            ]}
          />

          {/* Static circle */}
          <View style={[styles.lavaCircle, { backgroundColor: color, opacity: 0.15 }]} />

          <MaterialCommunityIcons name={icon as any} size={32} color={color} style={{ marginBottom: 8 }} />
          <Text style={[styles.statText, { color: colors.text }]}>{title}</Text>

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.loadingText, { color: colors.text }]}>...</Text>
            </View>
          ) : (
            <Text style={[styles.statValue, { color: color }]}>{value}</Text>
          )}
        </BlurView>
      </Pressable>
    </Animated.View>
  );
};

const InfluenceExplanation = ({
  followers,
  profile,
  posts,
  totalLikes
}: {
  followers: any[];
  profile: any;
  posts: any[];
  totalLikes: number;
}) => {
  const { colors } = useTheme();

  const statAnimations = Array.from({ length: 5 }, (_, i) => ({
    translateY: useSharedValue(40),
    opacity: useSharedValue(0),
    scale: useSharedValue(0.8),
  }));

  useEffect(() => {
    statAnimations.forEach((anim, i) => {
      anim.translateY.value = withDelay(
        i * 150,
        withSpring(0, { damping: 15, stiffness: 200 })
      );
      anim.opacity.value = withDelay(
        i * 150,
        withTiming(1, { duration: 600 })
      );
      anim.scale.value = withDelay(
        i * 150,
        withSpring(1, { damping: 12, stiffness: 150 })
      );
    });
  }, []);

  const statStyles = statAnimations.map((anim) =>
    useAnimatedStyle(() => ({
      transform: [
        { translateY: anim.translateY.value },
        { scale: anim.scale.value }
      ],
      opacity: anim.opacity.value,
    }))
  );

  const stats = [
    { icon: 'heart', title: 'Total Likes', value: totalLikes, color: '#ff6b9d' },
    { icon: 'account-group', title: 'Followers', value: followers?.length || 0, color: '#4facfe' },
    { icon: 'trophy', title: 'OOTW Wins', value: profile?.contest_wins || 0, color: '#ffd700' },
    { icon: 'image-multiple', title: 'Posts', value: posts?.length || 0, color: '#a855f7' },
  ];

  return (
    <View style={{ flex: 1 }}>
      <Animated.View style={[styles.titleContainer, { backgroundColor: colors.background, borderColor: colors.card }, statStyles[0]]}>
        <View style={styles.titleRow}>
          <MaterialCommunityIcons name="information-outline" size={24} color={Colors.light.tint} />
          <Text style={[styles.titleText, { color: 'white' }]}>
            What is Influence Score?
          </Text>
        </View>
        <Text style={[styles.explanationText, { color: colors.text }]}>
          Your influence score is calculated based on four key metrics that measure your social media presence and engagement. The user with the most influence gets to vote for the next weekly theme.
        </Text>
      </Animated.View>

      <View style={styles.statsGrid}>
        <View style={styles.statsRow}>
          <StatCard
            icon={stats[0].icon}
            title={stats[0].title}
            value={stats[0].value}
            color={stats[0].color}
            animationStyle={statStyles[1]}
          />
          <StatCard
            icon={stats[1].icon}
            title={stats[1].title}
            value={stats[1].value}
            color={stats[1].color}
            animationStyle={statStyles[2]}
          />
        </View>
        <View style={styles.statsRow}>
          <StatCard
            icon={stats[2].icon}
            title={stats[2].title}
            value={stats[2].value}
            color={stats[2].color}
            animationStyle={statStyles[3]}
          />
          <StatCard
            icon={stats[3].icon}
            title={stats[3].title}
            value={stats[3].value}
            color={stats[3].color}
            animationStyle={statStyles[4]}
          />
        </View>
      </View>
    </View>
  );
};

const Influence = () => {
  const { colors } = useTheme()
  const router = useRouter()
  const { session } = useAuth();
  const [refreshing, setRefreshing] = useState<boolean>(false)
  const [isTopInfluencer, setIsTopInfluencer] = useState(false);
  const [influenceScore, setInfluenceScore] = useState<number>(0);
  const [totalLikes, setTotalLikes] = useState<number>(0);
  const [rank, setRank] = useState<number>(0);
  const { data: profile } = useGetUserById(session?.user.id ?? '');
  const { data: followers } = useGetFollowerListById(session?.user.id ?? '');
  const { data: posts } = useGetPostsByUser(session?.user.id ?? '');
  const queryClient = useQueryClient();

  // Animations
  const bounce = useSharedValue(60);
  const opacity = useSharedValue(0);
  const crownRotate = useSharedValue(0);
  const scoreScale = useSharedValue(0);

  useEffect(() => {
    bounce.value = withSpring(0, { damping: 12, stiffness: 200 });
    opacity.value = withTiming(1, { duration: 1000, easing: Easing.out(Easing.exp) });
    scoreScale.value = withDelay(500, withSpring(1, { damping: 15, stiffness: 200 }));

    if (isTopInfluencer) {
      crownRotate.value = withRepeat(
        withTiming(10, { duration: 1000 }),
        -1,
        true
      );
    }
  }, [isTopInfluencer]);

  const animatedTextStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: bounce.value },
      { scale: scoreScale.value }
    ],
    opacity: opacity.value,
  }));

  const crownStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${crownRotate.value}deg` }],
  }));

  // Fetch total likes
  useEffect(() => {
    const fetchTotalLikes = async () => {
      if (!posts) return;

      let total = 0;
      for (const post of posts) {
        const { data: likes } = await supabase
          .from('likes')
          .select('*')
          .eq('post_id', post.id);
        total += likes?.length || 0;
      }
      setTotalLikes(total);
    };

    fetchTotalLikes();
  }, [posts]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      queryClient.invalidateQueries({ queryKey: ['profiles', session?.user.id] });
      setInfluenceScore(profile?.influence_score ?? 0);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  }, [session?.user.id]);

  const [scoreLoaded, setScoreLoaded] = useState(false);

  useEffect(() => {
    setScoreLoaded(false);
    queryClient.invalidateQueries({ queryKey: ['profiles', session?.user.id] });
    setInfluenceScore(profile?.influence_score ?? 0);
    setScoreLoaded(true);
  }, [profile]);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      const { data: users, error } = await supabase
        .from('profiles')
        .select('*')
        .not('influence_score', 'is', null)
        .order('influence_score', { ascending: false });

      if (users && users.length > 0) {
        const userRank = users.findIndex(user => user.id === session?.user.id) + 1;
        setRank(userRank);
        setIsTopInfluencer(users[0].id === session?.user.id);
      }
    };
    fetchLeaderboard();
  }, []);

  return (
    <>
      <ParticleBackground />
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor='white'
            colors={[colors.primary]}
          />
        }
        style={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Stack.Screen options={{
          headerShown: true,
          headerStyle: { backgroundColor: 'transparent' },
          headerTitle: 'Influence',
          headerTitleStyle: { fontSize: 20 },
          headerBlurEffect: 'dark',
        }} />

        <View style={styles.content}>
          <View style={styles.scoreContainer}>
            <Animated.View style={crownStyle}>
              <MaterialCommunityIcons
                name="crown"
                size={48}
                color={isTopInfluencer ? '#FFD700' : colors.text}
                style={{
                  opacity: isTopInfluencer ? 1 : 0.3,
                  textShadowColor: isTopInfluencer ? '#FFD700' : 'transparent',
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 10,
                }}
              />
            </Animated.View>

            {scoreLoaded ? (
              <Animated.Text style={[styles.scoreText, animatedTextStyle, { color: colors.text }]}>
                {influenceScore}
              </Animated.Text>
            ) : (
              <View style={styles.loadingScore}>
                <Text style={[styles.scoreText, { color: colors.text, opacity: 0.5 }]}>...</Text>
              </View>
            )}

            <Text style={[styles.scoreLabel, { color: colors.text }]}>
              Influence Score
            </Text>

            {rank > 0 && (
              <View style={[styles.rankBadge, { backgroundColor: isTopInfluencer ? '#FFD700' : colors.card }]}>
                <Text style={[styles.rankText, { color: isTopInfluencer ? '#000' : colors.text }]}>
                  Rank #{rank}
                </Text>
              </View>
            )}

            {isTopInfluencer && (
              <View style={styles.topInfluencerBadge}>
                <LinearGradient
                  colors={['#FFD700', '#FFA500']}
                  style={styles.badgeGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={styles.topInfluencerText}>👑 Top Influencer</Text>
                </LinearGradient>
              </View>
            )}
          </View>

          <InfluenceExplanation
            followers={followers || []}
            profile={profile}
            posts={posts || []}
            totalLikes={totalLikes}
          />
          <Text style={{marginBottom:100}}></Text>
        </View>
      </ScrollView>
    </>
  );
};

export default Influence;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent'
  },
  content: {
    flex: 1,
    padding: 20,
    alignItems: 'center'
  },
  scoreContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30
  },
  scoreText: {
    fontSize: 56,
    fontWeight: 'bold',
    marginTop: 15,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  scoreLabel: {
    fontSize: 18,
    opacity: 0.8,
    marginTop: 5
  },
  loadingScore: {
    height: 70,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 10,
  },
  rankText: {
    fontSize: 14,
    fontWeight: '600',
  },
  topInfluencerBadge: {
    marginTop: 15,
    borderRadius: 25,
    overflow: 'hidden',
  },
  badgeGradient: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  topInfluencerText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
  },
  titleContainer: {
    borderWidth: 1,
    padding: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleText: {
    fontSize: 24,
    fontWeight: '600',
    marginLeft: 10,
  },
  explanationText: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'left',
  },
  statsGrid: {
    width: '100%',
    marginTop: 24,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statContainer: {
    borderWidth: 1,
    borderRadius: 20,
    backgroundColor: 'transparent',
    overflow: 'hidden',
    minWidth: width * 0.42,
    minHeight: 140,
    flex: 1,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
    position: 'relative',
  },
  lavaCircle: {
    position: 'absolute',
    top: -25,
    right: -25,
    width: 60,
    height: 60,
    borderRadius: 30,
    zIndex: 1,
  },
  statText: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  loadingContainer: {
    height: 35,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 28,
    fontWeight: 'bold',
  },
});