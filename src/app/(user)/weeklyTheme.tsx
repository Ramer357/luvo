import { ActivityIndicator, StyleSheet, Dimensions, Image, ScrollView, TouchableOpacity, Animated as RNAnimated, Easing, RefreshControl, Modal, Pressable } from 'react-native';
import { Text, View } from '@/components/Themed';
import { useAuth } from '@/providers/AuthProvider';
import Toast from 'react-native-toast-message';
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { AntDesign, Feather, Ionicons, MaterialIcons, Octicons } from '@expo/vector-icons';
import post from '../post';
import useSavePost, { useGetSaved, useUnSavePost } from '@/api/saved';
import * as Haptics from 'expo-haptics';
import WeeklyThemePopup from '../weeklyPopUp';
import { getCurrentTheme } from '@/constants/weeklyThemes';
import { BlurView } from 'expo-blur';
import LottieView from 'lottie-react-native';
import Post from '@/components/Post';
import Colors from '@/constants/Colors';
import UserComponent from '@/components/UserComponent';
import { Tables } from '@/types/types';
import { LinearGradient } from 'expo-linear-gradient';
import { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Animated from 'react-native-reanimated';
import useVoteTheme, { useGetAllVotes } from '@/api/theme_votes';
import { useTheme } from '@react-navigation/native';
import { useGetHasVoted, useRemoveHasVoted } from '@/api/profiles';
type Profile = Tables<'profiles'>;
type PostType = Tables<"posts">
type PostWithProfile = PostType & { profiles: Profile };
type Theme = {
  theme_id: string,
  vote_count: number,
  emoji: string | null,
}
export default function WeeklyTheme() {
  const { colors } = useTheme();
  const { session } = useAuth();
  const [posts, setPosts] = useState<PostWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasVoted, setHasVoted] = useState<boolean>(false);
  const [votingModalVisible, setVotingModalVisible] = useState<boolean>(false);
  const [selectedTheme, setSelectedTheme] = useState<string>();
  const [themes, setThemes] = useState<Theme[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [leaderboardVisible, setLeaderboardVisible] = useState(false);
  const themeMap: { [themeId: string]: { count: number } } = {};
  const lastThemeRef = useRef(getCurrentTheme()[0]);
  const { data: hasVotedQuery } = useGetHasVoted();
  const { data: allThemesArray } = useGetAllVotes();
  useEffect(() => {
    setHasVoted(!!hasVotedQuery);
  }, [hasVotedQuery])

  useEffect(() => {
      setThemes(allThemesArray ?? []);
      
    },[allThemesArray])

  const themeAnimations = Array.from({ length: 5 }, (_, i) =>
  ({
    translateY: useSharedValue(40),
    opacity: useSharedValue(0),
    scale: useSharedValue(0.8),
  })
  );
  const triggerThemeAnimations = () => {
    themeAnimations.forEach((anim, i) => {
      // Reset to initial state
      anim.translateY.value = 40;
      anim.opacity.value = 0;
      anim.scale.value = 0.8;

      // Animate with stagger
      anim.translateY.value = withDelay(
        i * 120, // Slightly faster
        withSpring(0, { damping: 15, stiffness: 200 })
      );
      anim.opacity.value = withDelay(
        i * 120,
        withTiming(1, { duration: 500 })
      );
      anim.scale.value = withDelay(
        i * 120,
        withSpring(1, { damping: 12, stiffness: 400 })
      );
    });
  };

  useEffect(() => {
    if (votingModalVisible) {
      // Small delay to ensure modal is fully visible
      setTimeout(triggerThemeAnimations, 100);
    }
  }, [votingModalVisible]);

  const themeStyles = themeAnimations.map((anim) =>
    useAnimatedStyle(() => ({
      transform: [
        { translateY: anim.translateY.value },
        { scale: anim.scale.value }
      ],
      opacity: anim.opacity.value,
    }))
  );

  const nextWeekThemes = [
    { id: 'streetwear', name: 'Streetwear', emoji: '🔥' },
    { id: 'vintage', name: 'Vintage Vibes', emoji: '✨' },
    { id: 'business', name: 'Business Casual', emoji: '💼' },
    { id: 'party', name: 'Party Ready', emoji: '🎉' },
    { id: 'minimalist', name: 'Minimalist', emoji: '🤍' },
  ];
  // useEffect(() => {
  //   const fetchVoteCount = async (themeId: string) => {
  //     const { data, error } = await supabase
  //       .from('theme_votes')
  //       .select('vote_count')
  //   }
  // }, [])

  // useEffect(() => {
  //   const channel = supabase
  //     .channel('public:posts')
  //     .on(
  //       'postgres_changes',
  //       {
  //         event: 'UPDATE',
  //         schema: 'public',
  //         table: 'posts',
  //       },
  //       (payload) => {
  //         setPosts(prev =>
  //           prev.map(post =>
  //             post.id === payload.new.id
  //               ? { ...post, upVote: payload.new.upVote, downVote: payload.new.downVote }
  //               : post
  //           )
  //         );
  //       }
  //     )
  //     .subscribe();

  //   return () => {
  //     supabase.removeChannel(channel);
  //   };
  // }, []);

  const voteTheme = useVoteTheme();
  const allVotes: Record<string, number> = useMemo(() => {
    if (!allThemesArray) return {};
    return allThemesArray.reduce((acc, vote) => {
      acc[vote.theme_id] = vote.vote_count;
      return acc;
    }, {} as Record<string, number>);
  }, [allThemesArray]);

  const handleVote = async () => {
    if (!selectedTheme || hasVoted) return;

    try {
      await voteTheme.mutateAsync({ theme_id: selectedTheme });

      setHasVoted(true);
      setVotingModalVisible(false);

      Toast.show({
        type: 'success',
        text1: 'Vote submitted!',
        text2: 'Thanks for helping choose next week\'s theme 🎉'
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Failed to submit vote',
        text2: 'Please try again later'
      });
    }
  };


  const leaderboard = useMemo(() => {
    const userMap: { [userId: string]: { profile: Profile, score: number } } = {};
    posts.forEach(post => {
      const userId = post.profiles?.id || 'unknown';
      if (!userMap[userId]) {
        userMap[userId] = {
          profile: post.profiles,
          score: 0,
        };
      }
      userMap[userId].score += post.likes_count ? post.likes_count : 0;
    });
    return Object.values(userMap)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10); // top 10
  }, [posts]);
  const {mutate: removeHasVoted} = useRemoveHasVoted();
  useEffect(() => {
    const checkAndResetWeeklyTheme = async () => {
      const [currentTheme] = getCurrentTheme();
      if (lastThemeRef.current !== currentTheme) {
        // Week has changed, delete all weekly theme posts
        const { error } = await supabase
          .from('posts')
          .delete()
          .eq('is_weekly_theme', true);
        if (!error) {
          setPosts([]); // Clear posts in UI
          lastThemeRef.current = currentTheme;
          removeHasVoted();
          Toast.show({ type: 'success', text1: 'Weekly theme reset!' });
        } else {
          Toast.show({ type: 'error', text1: 'Failed to reset weekly theme.' });
        }
      }
    };

    // Check on mount and whenever the theme changes
    checkAndResetWeeklyTheme();
    // Optionally, check periodically (e.g., every hour)
    const interval = setInterval(checkAndResetWeeklyTheme, 60 * 60 * 1000); // every hour
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const deleteOldPosts = async () => {
      // Get ISO string for 7 days ago
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const { error } = await supabase
        .from('posts')
        .delete()
        .lt('created_at', sevenDaysAgo); // delete where created_at < 7 days ago
      if (error) {
        console.error('Failed to delete old posts:', error.message);
      }
    };

    deleteOldPosts();
  }, []);

  function shuffleArray(array: any[]) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  const fetchPosts = async () => {
    const { data, error } = await supabase
      .from('posts')
      .select('*, profiles(id,username, avatar_url)')
      .eq('is_weekly_theme', true)
      .order('created_at', { ascending: false });

    if (!error) {
      setPosts(shuffleArray(data || []));
      // setPosts(data || []);
      setLoading(false);
    } else {
      console.log('Error fetching posts:', error);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPosts()
      .then(() => setRefreshing(false))
      .catch(() => setRefreshing(false));
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="rgba(106, 0, 205, 1)" />
      </View>
    );
  }
  return (

    <View style={styles.container}>
      {/* <Modal
        visible={leaderboardVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setLeaderboardVisible(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'transparent',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <View style={{
            backgroundColor: '#222',
            borderRadius: 20,
            padding: 24,
            width: '85%',
            maxHeight: '80%',
            alignItems: 'center',
            shadowColor: 'rgba(106, 0, 205, 1)',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.5,
            shadowRadius: 10
          }}>
            <Text style={{ color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 16 }}>
              Top Snatchers
            </Text>
            {leaderboard.map((user, idx) => (
              <View
                key={user.profile.username}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: 12,
                  backgroundColor: 'transparent',
                  position: 'relative',
                }}
              >
                <Text style={{ color: '#fff', fontSize: 18, width: 28 }}>{idx + 1}.</Text>
                <View style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent' }}>
                  {idx === 0 && (
                    <LottieView
                      source={require('@assets/animations/sparkleAnimation.json')}
                      autoPlay
                      loop
                      style={{
                        position: 'absolute',
                        width: 90,
                        height: 90,
                        left: -28,
                        top: -23,
                        zIndex: 1,
                      }}
                    />
                  )}
                  <Image
                    source={{ uri: user.profile.avatar_url || '' }}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      marginRight: 10,
                      borderWidth: idx === 0 ? 2 : 0,
                      borderColor: idx === 0 ? 'gold' : 'transparent',
                      zIndex: 2,
                    }}
                  />
                </View>
                <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold', marginRight: 10 }}>{user.profile.username}</Text>
                <Text style={{ color: '#fff', fontSize: 18 }}>{user.score} points</Text>
              </View>
            ))}
            <TouchableOpacity onPress={() => setLeaderboardVisible(false)} style={{ marginTop: 18 }}>
              <Text style={{ color: 'rgba(106, 0, 205, 1)', fontSize: 18, fontWeight: 'bold' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal> */}
      {/* <WeeklyThemePopup /> */}
      {/* <BlurView
        intensity={75}
        tint="dark"
        style={{
          position: 'absolute',
          top: 0,
          width: '107%',
          height: '7%',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          paddingVertical: 10,
          borderRadius: 18,
          overflow: 'hidden',
          backgroundColor: 'rgba(201, 59, 252, 0.59)',
          zIndex: 2,
        }}
      >
        <TouchableOpacity style={{ justifyContent: 'center', alignItems: 'center', marginTop: 13 }}
          onPress={() => setLeaderboardVisible(true)}>
          <Feather name='menu' color={'white'} />
          <Text style={{
            color: '#fff',
            fontSize: 15,
            fontWeight: 'bold',
            letterSpacing: 1,
            marginTop: 2,
          }}>
            This week's themes: {getCurrentTheme()}
          </Text>
        </TouchableOpacity>
      </BlurView> */}

      <ScrollView
        contentContainerStyle={{ paddingTop: 35, paddingBottom: 90, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Pressable style={posts.length ? styles.themeContainer : [styles.themeContainer, { aspectRatio: 1.4 }]} onPress={() => setLeaderboardVisible(true)}>
          <LinearGradient
            colors={["rgba(106, 0, 205, 1)", 'rgba(0, 102, 204, 0.4)']}
            end={{ x: 0.2, y: 2 }}
            style={{ ...StyleSheet.absoluteFillObject, borderRadius: 20 }}
          />
          <View style={styles.themeHeader}>
            <View style={styles.themeWeek}>
              <Feather name='calendar' color={'white'} size={18} style={{ marginRight: 12, fontWeight: '600' }} />
              <Text style={{ fontSize: 16, fontWeight: '600' }}>Week {getCurrentTheme()[1]}</Text>
            </View>
            <View style={{ backgroundColor: 'transparent', flexDirection: 'row', justifyContent: 'center', alignItems: "center", height: 24, alignSelf: 'center' }}>
              <Ionicons name='trophy-outline' color={'yellow'} size={18} style={{ marginRight: 8 }} />
              <Text style={{ fontSize: 16, fontWeight: '500' }}>OOTW</Text>
            </View>
          </View>
          <View style={styles.themeTitle}>
            <Text style={{ fontSize: 24, fontWeight: '500', marginTop: 16 }}>{getCurrentTheme()[0]}</Text>
            <Text style={{ marginTop: 16, fontSize: 15 }}>Share your best {getCurrentTheme()[0]} outfits and compete for outfit of the week!</Text>
          </View>
          {posts.length && (
            <View style={styles.currentWinner}>
              <UserComponent user={leaderboard[0].profile} avatarSize={40} usernameFontSize={24} weeklyTheme likes={leaderboard[0].score} />
              <Ionicons name='trophy-outline' color={'yellow'} size={24} style={{ marginRight: 8 }} />
            </View>
          )}

          <LinearGradient
            colors={["rgba(106, 0, 205, 1)", 'red']}
            end={{ x: 0.5, y: 0.2 }}
          />
          <Pressable style={styles.voteButton}
            onPress={(e) => {
              e.stopPropagation();
              setVotingModalVisible(true);
            }}
            disabled={hasVoted}
          >
            <LinearGradient
              colors={hasVoted ? ['#4CAF50', '#45a049'] : ['#8e00c1ff', '#8e00c1ff']}
              style={{ ...StyleSheet.absoluteFillObject, borderRadius: 8 }}
            />
            <View style={styles.voteButtonContent}>
              <Ionicons name='heart' size={20} color={'white'} style={{ marginRight: 8 }} />
              <Text style={styles.voteButtonText}>{hasVoted ? 'Thank you for voting!' : 'Vote for the next theme!'}</Text>
            </View>
          </Pressable>
        </Pressable>

        {!posts.length && (
          <View style={styles.center}>
            <Text style={{ color: colors.text, fontSize: 16 }}>No posts found.</Text>
          </View>
        )}

        {posts.length && posts.map((post) => (
          <Post key={post.id} post={post} avatarSize={46} usernameFontSize={22} />
        ))}

        <Modal
          visible={votingModalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setVotingModalVisible(false)}
        >

          <View style={styles.modalOverlay}>
            {/* Background blur */}
            <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFillObject} />

            <View style={styles.votingModalContainer}>
              {/* Gradient Background */}
              <LinearGradient
                colors={['rgba(0, 0, 0, 0.95)', 'rgba(0, 0, 0, 0.95)']}
                style={styles.votingModalGradient}
              >
                {/* Header */}
                <View style={styles.votingHeader}>
                  <Text style={styles.votingTitle}>Vote for the next week's theme</Text>
                  <Text style={styles.votingSubtitle}>Help decide what theme comes next!</Text>
                </View>

                {/* Scrollable list of themes */}
                <ScrollView
                  style={styles.themesContainer}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingVertical: 8 }}
                >
                  {themes.map((theme, i) => (
                    <Animated.View key={theme.theme_id} style={themeStyles[i]}>
                      <Pressable
                        style={[
                          styles.themeOption,
                          selectedTheme === theme.theme_id && styles.selectedThemeOption,
                          { shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } }
                        ]}
                        onPress={() => {
                          setSelectedTheme(selectedTheme === theme.theme_id ? '' : theme.theme_id);
                        }}
                      >
                        <View style={styles.themeOptionContent}>
                          {/* Emoji */}
                          <Text style={styles.themeEmoji}>{theme.emoji}</Text>

                          {/* Name + Votes */}
                          <View style={styles.themeInfo}>
                            <Text style={styles.themeName}>{theme.theme_id}</Text>
                            <Text style={styles.voteCount}>{allVotes?.[theme.theme_id] || 0} votes</Text>
                          </View>

                          {/* Selected checkmark */}
                          {selectedTheme === theme.theme_id && (
                            <Ionicons name="checkmark-circle" size={24} color="rgba(106, 0, 205, 1)" />
                          )}
                        </View>
                      </Pressable>
                    </Animated.View>
                  ))}
                </ScrollView>

                {/* Actions */}
                <View style={styles.votingActions}>
                  {/* Cancel Button */}
                  <Pressable
                    style={[styles.actionButton, styles.cancelButton]}
                    onPress={() => {
                      setVotingModalVisible(false);
                      setSelectedTheme('');
                    }}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </Pressable>

                  {/* Submit Button */}
                  <Pressable
                    style={[
                      styles.actionButton,
                      styles.submitButton,
                      !selectedTheme && styles.disabledButton,
                      {
                        backgroundColor: selectedTheme ? 'rgba(106, 0, 205, 1)' : '#888',
                      }
                    ]}
                    onPress={handleVote}
                    disabled={!selectedTheme}
                  >
                    <Text style={styles.submitButtonText}>Submit</Text>
                  </Pressable>
                </View>
              </LinearGradient>
            </View>
          </View>

        </Modal>

      </ScrollView>
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    marginTop: 105,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent'
  },
  currentWinner: {
    backgroundColor: 'rgba(204, 204, 204, 0.2)',
    padding: 12,
    borderRadius: 12,
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  themeContainer: {
    backgroundColor: "rgba(106, 0, 205, 1)",
    width: '95%',
    aspectRatio: 1.1,
    borderRadius: 20,
    padding: 24,
  },
  themeTitle: {
    backgroundColor: 'transparent',
  },
  themeWeek: {
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    // margin: 24,
    height: '100%'
  },
  themeHeader: {
    backgroundColor: 'transparent',
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: 'auto',
    // padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  separator: {
    marginVertical: 30,
    height: 1,
    width: '80%',
  },
  center: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    marginBottom: 50,
    backgroundColor: '#222',
    borderRadius: 16,
    alignItems: 'center',
    padding: 20,
    width: width * 1,
    height: width * 1.9,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  image: {
    width: '105%',
    height: '90%',
    borderRadius: 12,
    marginBottom: 16,
  },
  bio: {
    color: 'white',
    fontSize: 18,
    alignSelf: "flex-start"
  },
  link: {
    color: 'rgba(106, 0, 205, 1)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
    marginTop: 30,
    left: 25,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 10,
    backgroundColor: '#ccc',
  },
  profileName: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 26,
  },
  timeText: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '500',
    fontStyle: 'italic',
    bottom: 80,
  },
  badgeWrapper: {
    alignSelf: 'flex-start',
    backgroundColor: '#222',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.5,
    shadowRadius: 2,
    elevation: 3,
    marginLeft: 55,
    marginRight: 20,
  },
  voteButton: {
    marginTop: 20,
    width: '100%',
    aspectRatio: 6,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden'
  },
  voteButtonContent: {
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
  },
  voteButtonText: {
    color: 'white',
    fontWeight: '500',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },

  votingModalContainer: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 24,
    overflow: 'hidden',
  },

  votingModalGradient: {
    padding: 24,
  },

  votingHeader: {
    alignItems: 'center',
    marginBottom: 24,
    backgroundColor: 'transparent'
  },

  votingTitle: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },

  votingSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    textAlign: 'center',
  },

  themesContainer: {
    maxHeight: 300,
    marginBottom: 24,
  },

  themeOption: {
    // backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },

  selectedThemeOption: {
    borderColor: 'rgba(106, 0, 205, 1)',
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
  },

  themeOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
  },

  themeEmoji: {
    fontSize: 32,
    marginRight: 16,
  },

  themeInfo: {
    flex: 1,
  },

  themeName: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },

  voteCount: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
  },

  votingActions: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: 'transparent'
  },

  actionButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },

  cancelButton: {
    backgroundColor: 'white',
    height: 50,
    alignItems: 'center',
    justifyContent: 'center'
  },

  cancelButtonText: {
    color: 'rgba(106, 0, 205, 1)',
    fontSize: 16,
    fontWeight: '600',
  },

  submitButton: {
    backgroundColor: 'rgba(0, 205, 17, 1)',
    height: 50,
    alignItems: 'center',
    justifyContent: 'center'
  },

  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },

  disabledButton: {
    opacity: 0.5,
  },
});
