import React, { useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  Pressable, 
  FlatList,
  Alert,
  Dimensions,
  RefreshControl
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGetAllVotes, useDeleteAllThemeVotes } from '@/api/theme_votes';
import { Tables } from '@/types/database.types';
import { MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { PieChart, BarChart } from 'react-native-chart-kit';
import { useRemoveHasVoted } from '@/api/profiles';
import Toast from 'react-native-toast-message';

const { width } = Dimensions.get('window');

type ThemeVote = {
  theme_id: string,
  vote_count: number,
  emoji: string | null,
};
const THEME_NAMES: { [key: string]: string } = {
  'streetwear': 'Streetwear',
  'vintage': 'Vintage Vibes', 
  'business': 'Business Casual',
  'party': 'Party Ready',
  'minimalist': 'Minimalist',
  'gothic': 'Gothic',
  'cottagecore': 'Cottagecore',
  'y2k': 'Y2K Revival',
};

const THEME_EMOJIS: { [key: string]: string } = {
  'streetwear': '👟',
  'vintage': '📻',
  'business': '💼', 
  'party': '🎉',
  'minimalist': '⚪',
  'gothic': '🖤',
  'cottagecore': '🌸',
  'y2k': '💿',
};

const THEME_COLORS = [
  '#8900b9', '#ec4899', '#f59e0b', '#22c55e', 
  '#3b82f6', '#ef4444', '#8b5cf6', '#06b6d4'
];

export default function ThemeVotesAdmin() {
  const { colors } = useTheme();
  const { data: votesQuery, isLoading, refetch } = useGetAllVotes();
  const { mutate: resetVotes, isPending: isResetting } = useDeleteAllThemeVotes();
  // Process vote data
  const voteAnalytics = useMemo(() => {
    if (!votesQuery) return null;

    const voteCounts: { [key: string]: number } = {};
    const votersByTheme: { [key: string]: ThemeVote[] } = {};
    
    votesQuery.forEach((vote: ThemeVote) => {
      const themeId = vote.theme_id;
      voteCounts[themeId] = (voteCounts[themeId] || 0) + 1;
      
      if (!votersByTheme[themeId]) {
        votersByTheme[themeId] = [];
      }
      votersByTheme[themeId].push(vote);
    });

    const totalVotes = Object.values(voteCounts || {}).reduce((sum, count) => sum + count, 0);
    const totalVoters = votesQuery.reduce((sum, vote) => {
      return sum + (vote.vote_count || 1);
    }, 0)
    const sortedThemes = Object.entries(voteCounts || {})
      .sort(([,a], [,b]) => b - a)
      .map(([themeId, count], index) => ({
        themeId,
        themeName: THEME_NAMES[themeId] || themeId,
        emoji: THEME_EMOJIS[themeId] || '🎨',
        votes: count,
        percentage: totalVotes > 0 ? (count / totalVotes * 100) : 0,
        color: THEME_COLORS[index % THEME_COLORS.length],
        rank: index + 1,
        voters: votersByTheme[themeId] || []
      }));

    return {
      totalVotes,
      totalVoters,
      sortedThemes,
      winningTheme: sortedThemes[0] || null
    };
  }, [votesQuery]);

  const handleResetVotes = () => {
    Alert.alert(
      'Reset All Votes',
      'This will clear all theme votes and reset user voting status. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            resetVotes(undefined, {
              onSuccess: () => {
                Toast.show({
                  type: 'success',
                  text1: 'Votes Reset',
                  text2: 'All theme votes have been cleared'
                });
                refetch();
              },
              onError: (error) => {
                Toast.show({
                  type: 'error',
                  text1: 'Error',
                  text2: 'Failed to reset votes'
                });
                console.error(error.message);
              }
            });
          }
        }
      ]
    );
  };

  const renderStatsCard = ({ title, value, subtitle, icon, color }: {
    title: string;
    value: string;
    subtitle?: string;
    icon: string;
    color: string;
  }) => (
    <BlurView intensity={15} tint="dark" style={styles.statsCard}>
      <View style={styles.statsCardContent}>
        <View style={[styles.statsIcon, { backgroundColor: color }]}>
          <MaterialIcons name={icon as any} size={24} color="white" />
        </View>
        <View style={styles.statsText}>
          <Text style={[styles.statsValue, { color: colors.text }]}>{value}</Text>
          <Text style={[styles.statsTitle, { color: colors.text }]}>{title}</Text>
          {subtitle && (
            <Text style={[styles.statsSubtitle, { color: colors.text }]}>{subtitle}</Text>
          )}
        </View>
      </View>
    </BlurView>
  );

  const renderThemeResult = ({ item }: { item: any }) => (
    <BlurView intensity={15} tint="dark" style={styles.themeResultCard}>
      <View style={styles.themeResultContent}>
        <View style={styles.themeResultLeft}>
          <View style={styles.rankBadge}>
            <Text style={styles.rankText}>#{item.rank}</Text>
          </View>
          <Text style={styles.themeEmoji}>{item.emoji}</Text>
          <View style={styles.themeInfo}>
            <Text style={[styles.themeName, { color: colors.text }]}>
              {item.themeName}
            </Text>
            <Text style={[styles.themeStats, { color: colors.text }]}>
              {item.votes} votes • {item.percentage.toFixed(1)}%
            </Text>
          </View>
        </View>
        
        <View style={styles.themeResultRight}>
          <View style={[styles.progressBar, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  backgroundColor: item.color, 
                  width: `${item.percentage}%` 
                }
              ]} 
            />
          </View>
        </View>
      </View>
    </BlurView>
  );

  const renderVotersList = ({ item }: { item: any }) => (
    <View style={styles.votersSection}>
      <Text style={[styles.votersSectionTitle, { color: colors.text }]}>
        {item.emoji} {item.themeName} ({item.votes} votes)
      </Text>
      <FlatList
        data={item.voters.slice(0, 10)} // Show first 10 voters
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={({ item: voter }) => (
          <View style={styles.voterItem}>
            <View style={styles.voterAvatar}>
              <Text style={styles.voterInitial}>
                {voter.profiles?.username?.charAt(0).toUpperCase() || '?'}
              </Text>
            </View>
            <Text style={[styles.voterName, { color: colors.text }]}>
              {voter.profiles?.username || 'Unknown'}
            </Text>
          </View>
        )}
        keyExtractor={(voter, index) => `${item.themeId}-${index}`}
        contentContainerStyle={styles.votersList}
        ListFooterComponent={
          item.voters.length > 10 ? (
            <View style={styles.moreVoters}>
              <Text style={[styles.moreVotersText, { color: colors.text }]}>
                +{item.voters.length - 10}
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: 'black' }]}>
        <View style={styles.loadingContainer}>
          <MaterialIcons name="poll" size={60} color="#8900b9" />
          <Text style={[styles.loadingText, { color: colors.text }]}>
            Loading vote data...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: 'black' }]}>
      <LinearGradient
        colors={['rgba(136, 0, 185, 0.3)', 'transparent']}
        style={styles.backgroundGradient}
      />

      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <MaterialIcons name="poll" size={28} color="#8900b9" />
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Theme Votes Analytics
          </Text>
        </View>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#8900b9" />
          }
        >
              {/* Stats Cards */}
              <View style={styles.statsGrid}>
                {voteAnalytics && (
                  <>
                    {renderStatsCard({
                      title: 'Total Votes',
                      value: voteAnalytics.totalVotes.toString(),
                      icon: 'how-to-vote',
                      color: '#8900b9'
                    })}
                    
                    {renderStatsCard({
                      title: 'Voters',
                      value: voteAnalytics.totalVoters.toString(),
                      icon: 'people',
                      color: '#22c55e'
                    })}
                    
                    {renderStatsCard({
                      title: 'Leading Theme',
                      value: voteAnalytics.winningTheme?.emoji || '🎨',
                      subtitle: voteAnalytics.winningTheme?.themeName || 'None',
                      icon: 'emoji-events',
                      color: '#f59e0b'
                    })}
                    
                    {renderStatsCard({
                      title: 'Participation',
                      value: `${voteAnalytics.winningTheme?.percentage.toFixed(1) || 0}%`,
                      subtitle: 'Top theme share',
                      icon: 'trending-up',
                      color: '#3b82f6'
                    })}
                  </>
                )}
              </View>

              {/* Results */}
              {voteAnalytics && voteAnalytics.sortedThemes.length > 0 && (
                <View style={styles.resultsSection}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Vote Results
                  </Text>
                  
                  <FlatList
                    data={voteAnalytics.sortedThemes}
                    renderItem={renderThemeResult}
                    keyExtractor={(item) => item.themeId}
                    scrollEnabled={false}
                    contentContainerStyle={styles.resultsList}
                  />
                </View>
              )}

              {/* Admin Actions */}
              <View style={styles.actionsSection}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Admin Actions
                </Text>
                
                <Pressable
                  style={[styles.actionButton, styles.resetButton]}
                  onPress={handleResetVotes}
                  disabled={isResetting}
                >
                  <MaterialIcons name="refresh" size={20} color="white" />
                  <Text style={styles.actionButtonText}>
                    {isResetting ? 'Resetting...' : 'Reset All Votes'}
                  </Text>
                </Pressable>
              </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 300,
  },
  safeArea: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    opacity: 0.7,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'transparent',
    gap: 15,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  tabsContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tabs: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 4,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
  },
  activeTab: {
    backgroundColor: '#8900b9',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    backgroundColor: 'transparent',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 30,
    backgroundColor: 'transparent',
  },
  statsCard: {
    width: (width - 56) / 2,
    borderRadius: 16,
    overflow: 'hidden',
  },
  statsCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'transparent',
  },
  statsIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  statsText: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  statsValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statsTitle: {
    fontSize: 12,
    opacity: 0.8,
  },
  statsSubtitle: {
    fontSize: 12,
    opacity: 0.8,
    marginTop: 2,
  },
  resultsSection: {
    marginBottom: 30,
    backgroundColor: 'transparent',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  resultsList: {
    backgroundColor: 'transparent',
  },
  themeResultCard: {
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
  },
  themeResultContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'transparent',
  },
  themeResultLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    backgroundColor: 'transparent',
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#8900b9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rankText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  themeEmoji: {
    fontSize: 24,
    marginRight: 12,
  },
  themeInfo: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  themeName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  themeStats: {
    fontSize: 12,
    opacity: 0.7,
  },
  themeResultRight: {
    width: 80,
    backgroundColor: 'transparent',
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  actionsSection: {
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  resetButton: {
    backgroundColor: '#ef4444',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  detailsList: {
    backgroundColor: 'transparent',
  },
  votersSection: {
    marginBottom: 24,
    backgroundColor: 'transparent',
  },
  votersSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  votersList: {
    paddingVertical: 8,
    backgroundColor: 'transparent',
  },
  voterItem: {
    alignItems: 'center',
    marginRight: 12,
    backgroundColor: 'transparent',
  },
  voterAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8900b9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  voterInitial: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  voterName: {
    fontSize: 12,
    textAlign: 'center',
    maxWidth: 50,
  },
  moreVoters: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  moreVotersText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
    backgroundColor: 'transparent',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});