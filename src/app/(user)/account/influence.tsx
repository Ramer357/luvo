import { Animated as RNAnimated, Dimensions, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, SafeAreaView, TouchableOpacity, FlatList } from 'react-native'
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
import { Tables } from '@/types/types';
import UserComponent from '@/components/UserComponent';
import Avatar from '@/components/Avatar';

const { width, height } = Dimensions.get('window');

const SparklesAnimation = () => {
  const sparkleCount = 8;
  
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: sparkleCount }, (_, i) => (
        <SparkleItem key={i} index={i} />
      ))}
    </View>
  );
};

const SparkleItem = ({ index }: { index: number }) => {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0);
  const rotate = useSharedValue(0);

  const sparkle = {
    left: Math.random() * 80 + 10, // Random position within podium
    top: Math.random() * 120 + 10,
    delay: Math.random() * 2000, // Random delay up to 2 seconds
  };

  useEffect(() => {
    const animateSparkle = () => {
      // Reset values
      opacity.value = 0;
      scale.value = 0;
      rotate.value = 0;

      // Animate sparkle appearing
      opacity.value = withDelay(
        sparkle.delay,
        withTiming(1, { duration: 300 })
      );
      scale.value = withDelay(
        sparkle.delay,
        withSpring(1, { damping: 15, stiffness: 200 })
      );
      rotate.value = withDelay(
        sparkle.delay,
        withTiming(360, { duration: 1000 })
      );

      // Animate sparkle disappearing
      setTimeout(() => {
        opacity.value = withTiming(0, { duration: 300 });
        scale.value = withTiming(0, { duration: 300 });
      }, sparkle.delay + 800);
    };

    // Initial animation
    animateSparkle();

    // Repeat animation every 3 seconds
    const interval = setInterval(animateSparkle, 3000);

    return () => clearInterval(interval);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { scale: scale.value },
      { rotate: `${rotate.value}deg` }
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: `${sparkle.left}%`,
          top: `${sparkle.top}%`,
          width: 12,
          height: 12,
          zIndex: 10,
        },
        animatedStyle
      ]}
    >
      <MaterialCommunityIcons
        name="star-four-points"
        size={12}
        color="#FFD700"
        style={{
          textShadowColor: '#FFD700',
          textShadowOffset: { width: 0, height: 0 },
          textShadowRadius: 8,
        }}
      />
    </Animated.View>
  );
};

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
    color: ['rgba(106, 0, 205, 1)', '#EC4899', '#8B5CF6'][Math.floor(Math.random() * 3)],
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
      withTiming(0.3, { duration: 1000 }),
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
          <MaterialCommunityIcons name="information-outline" size={24} color={"rgba(106, 0, 205, 1)"} />
          <Text style={[styles.titleText, { color: 'white' }]}>
            What is Influence Score?
          </Text>
        </View>
        <Text style={[styles.explanationText, { color: colors.text }]}>
          Your influence score shows how far your style travels and how much your posts resonate with the community.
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

type Profile = Tables<'profiles'>

const Influence = () => {
  const { colors } = useTheme()
  const router = useRouter()
  const { session } = useAuth();
  const [refreshing, setRefreshing] = useState<boolean>(false)
  const [isTopInfluencer, setIsTopInfluencer] = useState(false);
  const [influenceScore, setInfluenceScore] = useState<number>(0);
  const [totalLikes, setTotalLikes] = useState<number>(0);
  const [userLeaderboard, setUserLeaderboard] = useState<Profile[]>([]);
  const [activeTab, setActiveTab] = useState<'myscore' | 'leaderboard'>('myscore');
  const [rank, setRank] = useState<number>(0);
  const { data: profile } = useGetUserById(session?.user.id ?? '');
  const { data: followers } = useGetFollowerListById(session?.user.id ?? '');
  const { data: posts } = useGetPostsByUser(session?.user.id ?? '');
  const queryClient = useQueryClient();

  // Animations

    const podiumAnimations = Array.from({ length: 3 }, (_, i) => ({
    translateY: useSharedValue(100),
    opacity: useSharedValue(0),
    scale: useSharedValue(0.3),
  }));

  // Add this useEffect to trigger the animations when leaderboard loads
  useEffect(() => {
    if (userLeaderboard.length >= 3 && activeTab === 'leaderboard') {
      // Animate in order: 2nd, 1st, 3rd (center-out effect)
      const animationOrder = [1, 0, 2]; // indices for 2nd, 1st, 3rd place
      
      animationOrder.forEach((index, i) => {
        const anim = podiumAnimations[index];
        anim.translateY.value = withDelay(
          i * 200, // 200ms delay between each
          withSpring(0, { damping: 15, stiffness: 200 })
        );
        anim.opacity.value = withDelay(
          i * 200,
          withTiming(1, { duration: 600 })
        );
        anim.scale.value = withDelay(
          i * 200,
          withSpring(1, { damping: 12, stiffness: 150 })
        );
      });
    }
  }, [userLeaderboard, activeTab]);

  // Create animated styles for podium
  const podiumStyles = podiumAnimations.map((anim) =>
    useAnimatedStyle(() => ({
      transform: [
        { translateY: anim.translateY.value },
        { scale: anim.scale.value }
      ],
      opacity: anim.opacity.value,
    }))
  );

  const listItemAnimation = useSharedValue(0);

  useEffect(() => {
    if (activeTab === 'leaderboard' && userLeaderboard.length > 3) {
      listItemAnimation.value = withDelay(
        800, // After podium animations
        withTiming(1, { duration: 500 })
      );
    }
  }, [activeTab, userLeaderboard]);

  const listItemStyle = useAnimatedStyle(() => ({
    opacity: listItemAnimation.value,
    transform: [
      { 
        translateY: interpolate(
          listItemAnimation.value,
          [0, 1],
          [30, 0]
        )
      }
    ],
  }));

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
        // Filter users to only those with at least 5 posts
        const usersWithPostCounts = await Promise.all(
          users.map(async (user) => {
            const { count } = await supabase
              .from('posts')
              .select('id', { count: 'exact', head: true })
              .eq('user_id', user.id);
            return { ...user, postCount: count || 0 };
          })
        );
        
        // Filter to only users with 5+ posts and sort by influence score
        const qualifiedUsers = usersWithPostCounts
          .filter(u => (u.postCount || 0) >= 5)
          .sort((a, b) => (b.influence_score || 0) - (a.influence_score || 0));
        
        setUserLeaderboard(qualifiedUsers as any);
        const userRank = qualifiedUsers.findIndex(user => user.id === session?.user.id) + 1;
        setRank(userRank);
        setIsTopInfluencer(qualifiedUsers[0]?.id === session?.user.id);
      }
    };
    fetchLeaderboard();
  }, []);

const getPodiumGradient = (position: number) => {
  switch (position) {
    case 1:
      return ['#FFD700', '#FFA500', '#FF8C00'];
    case 2:
      return ['#C0C0C0', '#A8A8A8', '#808080'];
    case 3: 
      return ['#CD7F32', '#B8860B', '#A0522D'];
    default:
      return ['#6d6d6d','#000000'];
  }
};

const renderPodiumUser = (user: Profile, position: number, animationStyle: any) => {
  const gradientColors = getPodiumGradient(position);
  return (
    <Animated.View key={user.id} style={[styles.podiumContainer, animationStyle]}>
      <LinearGradient
        colors={
          gradientColors.length >= 2
            ? gradientColors as [string, string, ...string[]]
            : ['#fff', '#fff']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.podiumBackground, { marginTop: getTopMargin(position)}]}
      >
        {/* Add sparkles only for 1st place */}
        {position === 1 && <SparklesAnimation />}
        
        <TouchableOpacity onPress={() => router.push({ pathname: '/profile/[userId]', params: { userId: user.id } })} style={styles.podiumContent}>
          <Avatar showButton={false} url={user.avatar_url} size={50} />
          <Text style={styles.podiumUsername}>{user.username}</Text>
          <Text style={styles.podiumScore}>{user.influence_score?.toString() || '0'}</Text>
          <View style={styles.positionBadge}>
            <Text style={styles.positionText}>{position}</Text>
          </View>
        </TouchableOpacity>
      </LinearGradient>
    </Animated.View>
  );
};

  const getTopMargin = (position: number) => {
    switch(position){
      case 1: return 0;
      case 2: return 24;
      case 3: return 24;
      default: return 0;
    }
  };

  function formatCount(n: number): string {
    if (n < 1000) return n.toString();
    if (n < 1_000_000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'K';
    return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + 'M';
  }

  return (
    <>
      <ParticleBackground />

        <View style={{...styles.header, backgroundColor: colors.background}}>
          <LinearGradient
            colors={['rgba(137, 0, 185, 0.1)', 'transparent']}
            style={StyleSheet.absoluteFillObject}
            start={{x: 1, y: 0.6}}
            end={{x: 0, y: 2}}
          />

          <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16}}>
            <Pressable onPress={() => router.back()}>
              <Ionicons name='chevron-back' size={32} color={colors.text} />
            </Pressable>
            <Text style={{color: colors.text, fontWeight: 'bold', fontSize: 24}}>Influence</Text>
            <View style={{marginRight: 32}}></View>
          </View>

          <View style={styles.tabs}>
            <TouchableOpacity style={styles.tabButton} onPress={() => setActiveTab('myscore')}>
              <BlurView intensity={activeTab === 'myscore' ? 25 : 15} tint='light' style={styles.tabBlur}>
                <Text style={activeTab==='myscore' ? styles.activeTabText : styles.tabText}>My score</Text>
              </BlurView>
            </TouchableOpacity>

            <TouchableOpacity style={styles.tabButton} onPress={() => setActiveTab('leaderboard')}>
              <BlurView intensity={activeTab === 'leaderboard' ? 25 : 15} tint='light' style={styles.tabBlur}>
                <Text style={ activeTab==='leaderboard' ? styles.activeTabText : styles.tabText}>Leaderboard</Text>
              </BlurView>
            </TouchableOpacity>
          </View>

        </View>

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
          contentContainerStyle={{paddingBottom: 100}}
        >

          {activeTab === 'myscore' && (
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
                  {influenceScore.toFixed(2)}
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
                    You're ranked #{rank} this week!
                  </Text>
                </View>
              )}
              {/* {rank === 4 && (
                <View style={[styles.rankBadge, { backgroundColor: isTopInfluencer ? '#FFD700' : colors.card }]}>
                  <Text style={[styles.rankText, { color: isTopInfluencer ? '#000' : colors.text }]}>
                    Just 3 more likes top reach top 3!
                  </Text>
                </View>
              )} */}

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
          </View>
        )}
        {activeTab === 'leaderboard' && (
          <View style={{ padding: 20 }}>
            {/* Podium for top 3 users */}
            {userLeaderboard.length >= 3 && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 30 }}>
                {renderPodiumUser(userLeaderboard[1], 2, podiumStyles[1])}
                {renderPodiumUser(userLeaderboard[0], 1, podiumStyles[0])}
                {renderPodiumUser(userLeaderboard[2], 3, podiumStyles[2])}
              </View>
            )}
            {/* Rest of the leaderboard */}
            <Animated.View style={listItemStyle}>
              <FlatList 
                data={userLeaderboard.slice(3)}
                scrollEnabled={false}
                renderItem={(item) => (
                  <LinearGradient 
                    colors={['rgba(137, 0, 185, 0.2)', 'rgba(236, 72, 153, 0.05)', 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.leaderBoardUser, { backgroundColor: 'transparent' }]}
                  >
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
                      <Text style={{color:'gray', fontSize: 24}}>{item.index + 4}</Text>
                      <UserComponent user={item.item} avatarSize={32} usernameFontSize={24} />
                    </View>
                    <Text style={{color: colors.text, fontSize: 16}}>{item.item.influence_score?.toString() || '0'}</Text>
                  </LinearGradient>
                )}
                contentContainerStyle={{gap: 8}}
              />
            </Animated.View>
            {userLeaderboard.length < 3 && (
              <View style={{ marginTop: 20 }}>
                {userLeaderboard.map((user, index) => (
                  <View 
                    key={user.id}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: 16,
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      marginBottom: 8,
                      borderRadius: 8,
                    }}
                  >
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
                      <Text style={{color:index === 0 ? '#FFD700' : index === 1 ? '#C0C0C0' : '#CD7F32', fontSize: 24}}>#{index + 1}</Text>
                      <UserComponent user={user} avatarSize={32} usernameFontSize={24} />
                    </View>
                    <Text style={{color: colors.text, fontSize: 16}}>
                      {formatCount(user?.influence_score ?? 0)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
          
        </ScrollView>
      {/* </SafeAreaView> */}
    </>
  );
};

export default Influence;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent'
  },
  leaderBoardUser:{
    flex: 1,
    flexDirection: 'row', 
    justifyContent: 'space-between',
    padding: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    width: '95%',
    alignSelf: 'center',
    borderRadius: 16,
  },
  header:{
    position: "relative",
    padding: 16,
    paddingTop: 60,
    zIndex: 10,
  },
  tabText: {
      color: 'rgba(255,255,255,0.7)',
      fontSize: 14,
      fontWeight: '600',
  },
  activeTabText: {
      color: 'white',
      fontWeight: 'bold',
  },
  tabButton: {
    overflow: 'hidden',
    flex: 1,
    borderRadius: 24,
  },
  tabBlur:{
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  tabs:{
    alignItems: 'center', 
    justifyContent: 'center', 
    flexDirection: 'row',
    gap: 16,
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
podiumContainer: {
    flex: 1,
    marginHorizontal: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  podiumBackground: {
    borderRadius: 24,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'flex-end',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  podiumContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  podiumUsername: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: 8,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  podiumScore: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 4,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  positionBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  positionText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
});