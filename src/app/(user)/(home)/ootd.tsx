import { ActivityIndicator, StyleSheet, Dimensions, ScrollView, RefreshControl, Modal, Pressable } from 'react-native';
import { Text, View } from '@/components/Themed';
import { useAuth } from '@/providers/AuthProvider';
import Toast from 'react-native-toast-message';
import React, { useEffect, useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Post from '@/components/Post';
import UserComponent from '@/components/UserComponent';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  useGetTodayOOTDPosts,
  useCheckUserPostedOOTDToday,
  useGetUserStreak,
  useGetDailyLeaderboard,
} from '@/api/ootd';
import ArchiveModal from '@/components/ootd/ArchiveModal';
import * as Haptics from 'expo-haptics';

const { width, height } = Dimensions.get('window');

export default function OOTDScreen() {
  const router = useRouter();
  const { session } = useAuth();

  // Data fetching
  const { data: todaysPosts, isLoading, refetch } = useGetTodayOOTDPosts();
  const { data: hasPosted, refetch: refetchHasPosted } = useCheckUserPostedOOTDToday();
  const { data: userStreak, refetch: refetchStreak } = useGetUserStreak();
  const { data: leaderboard, refetch: refetchLeaderboard } = useGetDailyLeaderboard();

  // Local state
  const [refreshing, setRefreshing] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showArchive, setShowArchive] = useState(false);

  // Winner post (most liked post of today)
  const winnerPost = todaysPosts?.[0];
  const otherPosts = todaysPosts?.slice(0) || [];

  // Refetch data when screen is focused (e.g., after posting OOTD)
  useFocusEffect(
    useCallback(() => {
      refetchHasPosted();
      refetch();
      refetchStreak();
    }, [refetchHasPosted, refetch, refetchStreak])
  );

  // Handle pull-to-refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetch(),
      refetchHasPosted(),
      refetchStreak(),
      refetchLeaderboard()
    ]);
    setRefreshing(false);
  };

  // Loading state
  if (isLoading && !todaysPosts) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6A00CD" />
        <Text style={styles.loadingText}>Loading today's OOTDs...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#6A00CD"
          colors={['#6A00CD']}
        />
      }
    >
      {/* Header Card: Streak Display + Leaderboard Button */}
      <LinearGradient
        colors={['#6a00cd9e', '#6a00cd00']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerTitle}>
          <Text style={styles.headerTitleText}>Outfit Of The Day</Text>
        </View>
        <View style={styles.headerContent}>
          <View style={styles.streakCard}>
            <Ionicons name="flame" size={40} color="#FFB800" />
            <Text style={styles.streakText}>
              {userStreak?.current_streak || 0}
            </Text>
            <Text style={styles.streakLabel}>Day Streak</Text>
            {(userStreak?.longest_streak || 0) > 0 && (
              <Text style={styles.longestStreak}>
                Longest: {userStreak?.longest_streak}
              </Text>
            )}
          </View>

          <View style={styles.headerActions}>
            <Pressable
              style={styles.leaderboardButton}
              onPress={() => setShowArchive(true)}
            >
              <Ionicons name="calendar" size={38} color="white" />
              <Text style={styles.leaderboardButtonText}>Past OOTDs</Text>
            </Pressable>
          </View>

          {/* <View style={styles.headerActions}>
            <Pressable
              style={styles.leaderboardButton}
              onPress={() => setShowLeaderboard(true)}
            >
              <Ionicons name="trophy" size={28} color="white" />
              <Text style={styles.leaderboardButtonText}>Top 10</Text>
            </Pressable>
          </View> */}
        </View>

        {/* Participation Status */}
        {hasPosted ? (
          <View style={styles.participationBadge}>
            <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
            <Text style={styles.participationText}>You've posted today!</Text>
          </View>
        ) : (
          <View style={[styles.participationBadge, styles.participationWarning]}>
            <Ionicons name="alert-circle" size={16} color="#FFA726" />
            <Text style={[styles.participationText, { color: '#FFA726' }]}>
              Post your OOTD to unlock others
            </Text>
          </View>
        )}
      </LinearGradient>

      {/* All OOTD Posts Section */}
      {otherPosts.length >= 0 && (
        <View style={styles.postsSection}>
          {otherPosts.map((post) => (
            <View key={post.id} style={styles.postContainer}>
              {/* Show post */}
              <Post post={post} />
              {/* Blur overlay if user hasn't posted their OOTD today */}
              {!hasPosted && post.user_id !== session?.user?.id && (
                <>
                  <BlurView
                    intensity={50}
                    tint="dark"
                    pointerEvents="box-none"
                    style={StyleSheet.absoluteFillObject}
                  />

                  <View
                    style={[StyleSheet.absoluteFillObject, styles.blurOverlay]}
                    pointerEvents="auto"
                  >
                    <Ionicons name="lock-closed" size={50} color="white" />
                    <Text style={styles.blurText}>Post your OOTD to unlock!</Text>

                    <Pressable
                      style={styles.blurButton}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                        router.push('/takePhoto');
                      }}
                    >
                      <Text style={styles.blurButtonText}>Post Now</Text>
                    </Pressable>
                  </View>
                </>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Empty State */}
      {(!todaysPosts || todaysPosts.length === 0) && (
        <View style={styles.emptyState}>
          <Ionicons name="shirt-outline" size={100} color="#888" />
          <Text style={styles.emptyTitle}>No OOTDs yet today</Text>
          <Text style={styles.emptySubtitle}>
            Be the first to share your outfit!
          </Text>
          <Pressable
            style={styles.ctaButton}
            onPress={() => router.push('/takePhoto')}
          >
            <Ionicons name="camera" size={24} color="white" />
            <Text style={styles.ctaButtonText}>Post Your OOTD</Text>
          </Pressable>
        </View>
      )}

      {/* Archive Modal */}
      <ArchiveModal
        visible={showArchive}
        onClose={() => setShowArchive(false)}
      />

      {/* Leaderboard Modal */}
      <Modal
        visible={showLeaderboard}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowLeaderboard(false)}
      >
        <View style={styles.modalOverlay}>
          <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFillObject} />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🏆 Today's Top 10</Text>
              <Pressable onPress={() => setShowLeaderboard(false)}>
                <Ionicons name="close-circle" size={32} color="#6A00CD" />
              </Pressable>
            </View>

            <ScrollView style={styles.leaderboardList}>
              {leaderboard && leaderboard.length > 0 ? (
                leaderboard.map((post, index) => (
                  <View key={post.id} style={styles.leaderboardRow}>
                    <View style={styles.leaderboardRank}>
                      {index === 0 && <Text style={styles.medal}>🥇</Text>}
                      {index === 1 && <Text style={styles.medal}>🥈</Text>}
                      {index === 2 && <Text style={styles.medal}>🥉</Text>}
                      {index > 2 && (
                        <Text style={styles.rankNumber}>#{index + 1}</Text>
                      )}
                    </View>
                    <UserComponent
                      user={{
                        id: post.profiles?.id || '',
                        username: post.profiles?.username || 'Unknown',
                        avatar_url: post.profiles?.avatar_url || null,
                      }}
                      avatarSize={32}
                      usernameFontSize={24}
                    />
                    <Text style={styles.leaderboardLikes}>
                      {post.likes_count || 0} ❤️
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={styles.emptyLeaderboard}>
                  No OOTDs posted today yet
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    paddingTop: 80,
  },
  headerTitle: {
    backgroundColor: 'transparent',
    alignContent: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    bottom: 32,
  },
  headerTitleText: {
    fontWeight: '600',
    fontSize: 24,
  },
  contentContainer: {
    paddingBottom: 30,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#888',
  },

  // Header Styles
  header: {
    padding: 50,
    paddingTop: 50,
    paddingBottom: 20,
    borderRadius: 42,
    marginTop: 40,
    alignContent: 'center',
    alignSelf: 'center',
    // borderBottomLeftRadius: 30,
    // borderBottomRightRadius: 30,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  streakCard: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  streakText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 8,
  },
  streakLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
  },
  longestStreak: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
  },
  headerActions: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
  },
  leaderboardButton: {
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 16,
    alignItems: 'center',
  },
  leaderboardButtonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 4,
  },
  participationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 30,
    alignSelf: 'center',
  },
  participationWarning: {
    backgroundColor: 'rgba(255, 167, 38, 0.2)',
  },
  participationText: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },

  // Winner Section
  winnerSection: {
    padding: 0,
    backgroundColor: '#000',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: -10,
    marginTop: 50,
  },
  goldBorder: {
    borderWidth: 3,
    borderColor: '#FFD700',
    borderRadius: 20,
    overflow: 'hidden',
  },
  winnerGradient: {
    padding: 0,
  },
  winnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderTopLeftRadius: 17,
    borderTopRightRadius: 17,
    justifyContent: 'center',
  },
  winnerBadgeText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  winnerLikes: {
    color: '#FFD700',
    fontSize: 14,
    marginLeft: 12,
  },

  // Posts Section
  postsSection: {
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  postContainer: {
    marginBottom: 20,
    position: 'relative',
    width: '100%',
    alignItems: 'center',
  },
  blurOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'transparent',
    borderRadius: 40,
  },
  blurText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    textAlign: 'center',
  },
  blurButton: {
    backgroundColor: '#6A00CD',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
    marginTop: 16,
    zIndex: 999
  },
  blurButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
    backgroundColor: '#000',
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#888',
    marginTop: 8,
    textAlign: 'center',
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6A00CD',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 30,
    marginTop: 24,
  },
  ctaButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },

  // Archive Button
  archiveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(106, 0, 205, 0.1)',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 20,
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 100,
    borderWidth: 1,
    borderColor: '#6A00CD',
  },
  archiveButtonText: {
    color: '#6A00CD',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.9,
    height: "40%",
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  leaderboardList: {
    flex: 1,
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(106, 0, 205, 0.1)',
    borderRadius: 12,
    marginBottom: 10,
  },
  leaderboardRank: {
    width: 40,
    alignItems: 'center',
    marginRight: 12,
  },
  medal: {
    fontSize: 28,
  },
  rankNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#888',
  },
  leaderboardLikes: {
    marginLeft: 'auto',
    fontSize: 16,
    fontWeight: '600',
    color: '#FF6B9D',
  },
  emptyLeaderboard: {
    textAlign: 'center',
    color: '#888',
    fontSize: 16,
    paddingVertical: 40,
  },
});
