import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

interface CompatibilityProps {
  score: number;
  breakdown: {
    styleOverlap: number;
    dominantMatch: number;
    balanceCompatibility: number;
  };
  insights: string[];
  onPress?: () => void;
}

const FashionCompatibility: React.FC<CompatibilityProps> = ({
  score,
  breakdown,
  insights,
  onPress,
}) => {
  const { colors } = useTheme();
  
  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Initial animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
    ]).start(() => {
      // Progress animation
      Animated.timing(progressAnim, {
        toValue: score,
        duration: 2000,
        useNativeDriver: false,
      }).start();
    });

    // Pulse animation for high scores
    if (score >= 70) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [score]);

  const getCompatibilityColor = (score: number) => {
    if (score >= 80) return '#4CAF50';
    if (score >= 60) return '#FF9800';
    if (score >= 40) return '#FF5722';
    return '#9C27B0';
  };

  const getCompatibilityEmoji = (score: number) => {
    if (score >= 80) return '💕';
    if (score >= 60) return '✨';
    if (score >= 40) return '🎨';
    return '🌓';
  };

  const handlePress = () => {
    if (onPress) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onPress();
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      {/* <TouchableOpacity onPress={handlePress} activeOpacity={0.8}> */}
        <BlurView intensity={20} tint="dark" style={styles.blurContainer}>
          <LinearGradient
            colors={[
              `${getCompatibilityColor(score)}20`,
              'transparent',
            ]}
            style={styles.gradient}
          >
            <View style={styles.content}>
              {/* Header */}
              <View style={styles.header}>
                <MaterialCommunityIcons 
                  name="heart" 
                  size={24} 
                  color={getCompatibilityColor(score)} 
                />
                <Text style={[styles.title, { color: colors.text }]}>
                  Fashion Compatibility
                </Text>
              </View>

              {/* Score Circle */}
              <Animated.View
                style={[
                  styles.scoreContainer,
                  {
                    transform: [{ scale: pulseAnim }],
                  },
                ]}
              >
                <View style={styles.scoreCircle}>
                  <Animated.Text
                    style={[
                      styles.scoreText,
                      { color: getCompatibilityColor(score) },
                    ]}
                  >
                    {score.toFixed(0)}%
                  </Animated.Text>
                  <Text style={styles.scoreEmoji}>
                    {getCompatibilityEmoji(score)}
                  </Text>
                </View>
                
                {/* Progress Ring */}
                <Animated.View
                  style={[
                    styles.progressRing,
                    {
                      borderColor: getCompatibilityColor(score),
                      borderWidth: progressAnim.interpolate({
                        inputRange: [0, 100],
                        outputRange: [0, 4],
                      }),
                    },
                  ]}
                />
              </Animated.View>

              {/* Insights */}
              <View style={styles.insightsContainer}>
                {insights.slice(0, 2).map((insight, index) => (
                  <Text 
                    key={index} 
                    style={[styles.insight, { color: colors.text }]}
                  >
                    {insight}
                  </Text>
                ))}
              </View>

              {/* Quick Stats */}
              <View style={styles.quickStats}>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: colors.text }]}>
                    Style Overlap
                  </Text>
                  <Text style={[styles.statValue, { color: getCompatibilityColor(breakdown.styleOverlap) }]}>
                    {breakdown.styleOverlap}%
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: colors.text }]}>
                    Dominant Match
                  </Text>
                  <Text style={[styles.statValue, { color: getCompatibilityColor(breakdown.dominantMatch) }]}>
                    {breakdown.dominantMatch}%
                  </Text>
                </View>
              </View>

              {/* Tap for more */}
              {/* <View style={styles.tapHint}>
                <Ionicons name="chevron-forward" size={16} color={colors.text} />
                <Text style={[styles.tapText, { color: colors.text }]}>
                  Tap for detailed analysis
                </Text>
              </View> */}
            </View>
          </LinearGradient>
        </BlurView>
      {/* </TouchableOpacity> */}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 15,
    marginHorizontal: 20,
    backgroundColor: "black"
  },
  blurContainer: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  gradient: {
    padding: 20,
  },
  content: {
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  scoreContainer: {
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  scoreCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  scoreText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  scoreEmoji: {
    fontSize: 20,
  },
  progressRing: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderColor: 'transparent',
  },
  insightsContainer: {
    marginBottom: 15,
    backgroundColor: 'transparent',
  },
  insight: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 4,
    opacity: 0.9,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
    backgroundColor: 'transparent',
  },
  statItem: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  statLabel: {
    fontSize: 14,
    opacity: 0.8,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  tapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tapText: {
    fontSize: 14,
    opacity: 0.8,
    marginLeft: 4,
  },
});

export default FashionCompatibility;