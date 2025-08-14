import {Animated as RNAnimated, Dimensions, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import React, { useState, useEffect } from 'react'
import { Stack, useRouter } from 'expo-router'
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import { useAuth } from '@/providers/AuthProvider';
import { supabase } from '@/lib/supabase';
import { useGetUserById } from '@/api/profiles';
import Colors from '@/constants/Colors';
import { BlurView } from 'expo-blur';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, Easing, withRepeat, withDelay } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { useGetFollowerListById } from '@/api/follows';
import { useGetPostsByUser } from '@/api/posts';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const ParticleBackground = () => {
    const particles = Array.from({ length: 12 }, (_, i) => ({
        id: i,
        left: Math.random() * width,
        top: Math.random() * 800,
        size: Math.random() * 3 + 2,
        animatedOpacity: new RNAnimated.Value(Math.random() * 0.5 + 0.3),
        color: ['#8900b9', '#EC4899', '#8B5CF6'][Math.floor(Math.random() * 3)],
    }));

    React.useEffect(() => {
        particles.forEach((particle) => {
            // Simple flashing animation
            const flashAnimation = RNAnimated.loop(
                RNAnimated.sequence([
                    RNAnimated.timing(particle.animatedOpacity, {
                        toValue: 0.8,
                        duration: 2000,
                        useNativeDriver: true,
                    }),
                    RNAnimated.timing(particle.animatedOpacity, {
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
                <RNAnimated.View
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

const InfluenceExplanation = () => {
    const { colors } = useTheme();
    const {session} = useAuth();
    const { data: followers } = useGetFollowerListById(session?.user.id ?? '');
    const {data: profile} = useGetUserById(session?.user.id ?? '');
    const {data: posts} = useGetPostsByUser(session?.user.id ?? '');
const lavaPulse = useSharedValue(1);

const statAnimations = Array.from({ length: 4 }, (_, i) => ({
  translateY: useSharedValue(40),
  opacity: useSharedValue(0),
}));

useEffect(() => {
  statAnimations.forEach((anim, i) => {
    anim.translateY.value = withDelay(
      i * 120,
      withTiming(0, { duration: 500 })
    );
    anim.opacity.value = withDelay(
      i * 120,
      withTiming(1, { duration: 500 })
    );
  });
}, []);

const statStyles = statAnimations.map((anim) =>
  useAnimatedStyle(() => ({
    transform: [{ translateY: anim.translateY.value }],
    opacity: anim.opacity.value,
  }))
);

  return (
    <View style={{flex: 1}}>
        <Animated.View style={[{...styles.titleContainer, backgroundColor: colors.background, borderColor: colors.card}, statStyles[0]]}>
            <Text style={{fontSize: 24, color: Colors.light.tint, fontWeight: '500', textAlign: 'center'}}>What is Influence Score?</Text>
            <Text style={{fontSize: 14, color: colors.text, marginTop: 8, textAlign: 'center'}} >Your influence score is calculated based on four key metrics that measure your social media presence and engagement. The user with the most influence gets to vote for the next weekly theme.</Text>
        </Animated.View>

        <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 24}}>
            <Animated.View style={[statStyles[0]]}>
                <BlurView intensity={8} style={{...styles.statContainer, borderColor: colors.card}}>
                    <View style={{...styles.lavaCircle, backgroundColor: Colors.light.tint }} />
                    <Text style={{...styles.statText, color: '#6600ff'}}>Likes</Text>
                    <Text style={{fontSize: 24, color: '#1a53ff', fontWeight: 'bold'}}>12</Text>
                </BlurView>
            </Animated.View>
            <Animated.View style={[statStyles[2]]}>
                <BlurView intensity={8} style={{...styles.statContainer, borderColor: colors.card}}>
                    <View style={{...styles.lavaCircle, backgroundColor: '#002db3' }} />
                    <Text style={{...styles.statText, color: '#6600ff'}}>Followers</Text>
                    <Text style={{fontSize: 24, color: '#1a53ff', fontWeight: 'bold'}}>{followers?.length}</Text>
                </BlurView>
            </Animated.View>

        </View>

        <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
            <Animated.View style={[statStyles[1]]}>
            <BlurView intensity={8} style={{...styles.statContainer, borderColor: colors.card}}>
                <View style={{...styles.lavaCircle, backgroundColor: '#EC4899' }} />
                <Text style={{...styles.statText, color: '#6600ff'}}>OOTW wins</Text>
                <Text style={{fontSize: 24, color: '#1a53ff', fontWeight: 'bold'}}>{profile?.contest_wins}</Text>
            </BlurView>
            </Animated.View>
            <Animated.View style={[statStyles[3]]}>
            <BlurView intensity={8} style={{...styles.statContainer, borderColor: colors.card}}>
                <View style={{...styles.lavaCircle, backgroundColor: '#990099' }} />
                <Text style={{...styles.statText, color: '#6600ff'}}>Posts</Text>
                <Text style={{fontSize: 24, color: '#1a53ff', fontWeight: 'bold'}}>{posts?.length}</Text>
            </BlurView>
            </Animated.View>

        </View>

    </View>
  ) 
}




const Influence = () => {
    const { colors } = useTheme()
    const router = useRouter()
    const {session} = useAuth();
    //   const { profile } = useAuth()
    const [refreshing, setRefreshing] = useState<boolean>(false)
    const [isTopInfluencer, setIsTopInfluencer] = useState(false);
    const [influenceScore, setInfluenceScore] = useState<number>(0);
    const {data: profile} = useGetUserById(session?.user.id ?? '');
    const queryClient = useQueryClient();
    const bounce = useSharedValue(60); // Start 60px below
    const opacity = useSharedValue(0);

    useEffect(() => {
    bounce.value = withSpring(0, { damping: 12, stiffness: 200 });
    opacity.value = withTiming(1, { duration: 1000, easing: Easing.out(Easing.exp) });
    }, []);

    const animatedTextStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bounce.value }],
    opacity: opacity.value,
    }));

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      queryClient.invalidateQueries({queryKey: ['profiles', session?.user.id]});
      setInfluenceScore(profile?.influence_score ?? 0);
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  }, [session?.user.id]);

    const [scoreLoaded, setScoreLoaded] = useState(false);

    useEffect(()=> {
        setScoreLoaded(false);
        queryClient.invalidateQueries({queryKey: ['profiles', session?.user.id]});
        setInfluenceScore(profile?.influence_score ?? 0);
        setScoreLoaded(true);
    },[]);

  useEffect(() => {
    const fetchLeaderboard = async () => {
        const {data: users, error} = await supabase
        .from('profiles')
        .select('*')
        .not('influence_score', 'is', null)
        .order('influence_score', {ascending: false});
        if (users && users.length > 0 && users[0].id === session?.user.id) setIsTopInfluencer(true);
        else setIsTopInfluencer(false);
    }
    fetchLeaderboard();
  }, [])
  return (
    <>
        <ParticleBackground />
        <ScrollView
        refreshControl={
            <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.light.tint} // For iOS
            colors={[colors.primary]} // For Android
            />
        }
        style={styles.container}>
        <Stack.Screen options={{
            headerShown: true,
            headerStyle: { backgroundColor: 'transparent' },
            headerTitle: 'Influence',
            headerTitleStyle: { fontSize: 20 }
        }} />
        
        <View style={styles.content}>
                <View style={styles.scoreContainer}>
                <MaterialCommunityIcons 
                    name="crown" 
                    size={40} 
                    color={isTopInfluencer ? '#FFD700' : colors.text}
                    style={{opacity: isTopInfluencer ? 1 : 0.2}} 
                />
                {scoreLoaded ? (
                    <Animated.Text style={[styles.scoreText, animatedTextStyle, { color: colors.text }]}>
                        {influenceScore}
                    </Animated.Text>
                ) : (
                    <Text style={[styles.scoreText, { color: colors.text, opacity: 0.5 }]}>...</Text>
                )}
                <Text style={[styles.scoreLabel, { color: colors.text }]}>
                    Influence Score
                </Text>
                </View>

            <InfluenceExplanation />
        </View>
        </ScrollView>
    </>
  )
}

export default Influence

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
    fontSize: 48,
    fontWeight: 'bold',
    marginTop: 10
  },
  scoreLabel: {
    fontSize: 16,
    opacity: 0.8
  },
  explanationCard: {
    borderRadius: 25,
    marginTop: 20,
    // marginBottom: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'transparent',
    padding: 16,
    width: '100%',
    // aspectRatio: 1.5,
  },
  explanationTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10
  },
  explanationText: {
    fontSize: 16,
    marginBottom: 10
  },
  bulletPoints: {
    paddingLeft: 10
  },
  bullet: {
    fontSize: 14,
    marginVertical: 4,
    opacity: 0.8
  },
  voteButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 20,
    marginBottom: 50,
  },
  voteButtonText: {
    fontSize: 16,
    fontWeight: '600'
  },
statContainer: {
  borderWidth: 1,
  borderRadius: 16,
  marginBottom: 10,
  backgroundColor: 'transparent',
  overflow: 'hidden',
  minWidth: 170,
  minHeight: 120,
  flex: 1,
  paddingVertical: 18,
  paddingHorizontal: 16,
  alignItems: 'center',
  justifyContent: 'center',
},
    lavaCircle: {
    position: 'absolute',
    top: -20,
    right: -24,
    width: 50,
    height: 50,
    borderRadius: 100,
    zIndex: 2,
    opacity: 0.1,
    },
  statText:{
    fontSize: 24, 
    fontWeight: '400',
  },
  titleContainer:{
    borderWidth: 1,
    padding: 16,
    borderRadius: 16,
  }
})