import React from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useGetCompatibility, useGetFashionDNA } from '@/api/fashionDNA';
import { useGetUserById } from '@/api/profiles';
import { useAuth } from '@/providers/AuthProvider';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@react-navigation/native';
import Avatar from '@/components/Avatar';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export default function DetailedCompatibility() {
  const { userId1, userId2 } = useLocalSearchParams();
  const { session } = useAuth();
  const { colors } = useTheme();

  const { data: compatibility } = useGetCompatibility(
    userId1 as string,
    userId2 as string
  );

  const { data: user1 } = useGetUserById(userId1 as string);
  const { data: user2 } = useGetUserById(userId2 as string);
  const { data: user1DNA } = useGetFashionDNA(userId1 as string);
  const { data: user2DNA } = useGetFashionDNA(userId2 as string);

  if (!compatibility || !user1 || !user2) {
    return (
      <View style={styles.container}>
        <Text>Loading compatibility analysis...</Text>
      </View>
    );
  }

  const handleGoBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerTitle: 'Fashion Compatibility',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerLeft: () => (
            <TouchableOpacity
              onPress={handleGoBack}
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* User Comparison Header */}
        <BlurView intensity={20} tint="dark" style={styles.headerSection}>
          <View style={styles.usersRow}>
            <View style={styles.userCard}>
              <Avatar size={60} url={user1.avatar_url} showButton={false} onUpload={() => { }} />
              <Text style={[styles.userName, { color: colors.text }]}>
                {user1.display_name}
              </Text>
              <Text style={[styles.dominantStyle, { color: colors.text }]}>
                {user1DNA?.dominant_style || 'No style data'}
              </Text>
            </View>

            <View style={styles.vsContainer}>
              <Text style={styles.vsText}>VS</Text>
              <Text style={[styles.scoreText, { color: getCompatibilityColor(compatibility.score) }]}>
                {compatibility.score}%
              </Text>
            </View>

            <View style={styles.userCard}>
              <Avatar size={60} url={user2.avatar_url} showButton={false} onUpload={() => { }} />
              <Text style={[styles.userName, { color: colors.text }]}>
                {user2.display_name}
              </Text>
              <Text style={[styles.dominantStyle, { color: colors.text }]}>
                {user2DNA?.dominant_style || 'No style data'}
              </Text>
            </View>
          </View>
        </BlurView>

        {/* Detailed Breakdown */}
        <View style={styles.breakdownSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Compatibility Breakdown
          </Text>

          {/* Style Overlap */}
          <BlurView intensity={15} tint="dark" style={styles.breakdownCard}>
            <Text style={[styles.breakdownTitle, { color: colors.text }]}>
              Style Overlap ({compatibility.breakdown.styleOverlap}%)
            </Text>
            <Text style={[styles.breakdownDesc, { color: colors.text }]}>
              How many styles you have in common
            </Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${compatibility.breakdown.styleOverlap}%`,
                    backgroundColor: getCompatibilityColor(compatibility.breakdown.styleOverlap)
                  }
                ]}
              />
            </View>
          </BlurView>

          {/* Similar cards for other breakdown items... */}
        </View>

        {/* Insights */}
        <View style={styles.insightsSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Fashion Chemistry Insights
          </Text>
          {compatibility.insights.map((insight, index) => (
            <BlurView key={index} intensity={15} tint="dark" style={styles.insightCard}>
              <Text style={[styles.insightText, { color: colors.text }]}>
                {insight}
              </Text>
            </BlurView>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const getCompatibilityColor = (score: number) => {
  if (score >= 80) return '#4CAF50';
  if (score >= 60) return '#FF9800';
  if (score >= 40) return '#FF5722';
  return '#9C27B0';
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  headerSection: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  usersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  userCard: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
  },
  dominantStyle: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 4,
  },
  vsContainer: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  vsText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'rgba(106, 0, 205, 1)',
    marginBottom: 8,
  },
  scoreText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  breakdownSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  breakdownCard: {
    borderRadius: 15,
    padding: 15,
    marginBottom: 12,
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  breakdownDesc: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 10,
  },
  progressBar: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  insightsSection: {
    marginBottom: 20,
  },
  insightCard: {
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
  },
  insightText: {
    fontSize: 15,
    lineHeight: 22,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 15,
  },
});