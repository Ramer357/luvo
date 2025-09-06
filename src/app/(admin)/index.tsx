import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Dimensions } from 'react-native';
import { useTheme } from '@react-navigation/native';
import { router } from 'expo-router';
import { Feather, FontAwesome5, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width } = Dimensions.get('window');

const AdminDashboard = () => {
  const { colors } = useTheme();

  const adminCards = [
    {
      title: 'Theme Votes',
      description: 'View and analyze weekly theme voting results',
      icon: 'poll',
      route: '/(admin)/theme-votes',
      color: '#4CAF50',
      iconFamily: 'MaterialIcons',
    },
    {
      title: 'Theme Proposals',
      description: 'Review user-submitted theme ideas',
      icon: 'lightbulb',
      route: '/(admin)/theme-proposals',
      color: '#f59e0b',
      iconFamily: 'FontAwesome5',
    },
    {
      title: 'Propose a theme',
      description: 'Propose a theme for the theme review screen',
      icon: 'vote-yea',
      route: '/(admin)/propose-theme',
      color: '#2196F3',
      iconFamily: 'FontAwesome5',
    },
    {
      title: 'Content Moderation',
      description: 'Review reported posts and comments',
      icon: 'gavel',
      route: '/(admin)/user-management',
      color: '#F44336',
      iconFamily: 'MaterialIcons',
    },
  ];

  const renderAdminCard = (card: typeof adminCards[0]) => {
    const IconComponent = card.iconFamily === 'FontAwesome5' ? FontAwesome5 : MaterialIcons;
    
    return (
      <Pressable
        key={card.title}
        style={styles.cardContainer}
        onPress={() => router.push(card.route as any)}
      >
        <BlurView intensity={15} tint="dark" style={styles.card}>
          <View style={styles.cardContent}>
            <View style={[styles.iconContainer, { backgroundColor: card.color }]}>
              <IconComponent name={card.icon as any} size={24} color="white" />
            </View>
            
            <View style={styles.cardTextContainer}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {card.title}
              </Text>
              <Text style={[styles.cardDescription, { color: colors.text }]}>
                {card.description}
              </Text>
            </View>
            
            <MaterialIcons name="chevron-right" size={24} color={colors.text} />
          </View>
        </BlurView>
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: 'black' }]}>
      <LinearGradient
        colors={['rgba(136, 0, 185, 0.3)', 'transparent']}
        style={styles.backgroundGradient}
      />

      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <Pressable onPress={() => router.back()}>
            <Feather name='chevron-left' size={32} color={colors.text} />
        </Pressable>
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <MaterialIcons name="admin-panel-settings" size={32} color="#8900b9" />
            <Text style={[styles.title, { color: colors.text }]}>Admin Dashboard</Text>
            <Text style={[styles.subtitle, { color: colors.text }]}>
              Manage your app and view analytics
            </Text>
          </View>

          {/* Cards Container */}
          <View style={styles.cardsContainer}>
            {adminCards.map(renderAdminCard)}
          </View>

          {/* Quick Actions */}
          <View style={styles.quickActionsContainer}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Quick Actions
            </Text>
            
            <View style={styles.quickActionsGrid}>
              <Pressable style={styles.quickActionButton}>
                <BlurView intensity={10} tint="dark" style={styles.quickActionContent}>
                  <MaterialIcons name="notifications" size={20} color="#8900b9" />
                  <Text style={[styles.quickActionText, { color: colors.text }]}>
                    Send Notification
                  </Text>
                </BlurView>
              </Pressable>

              <Pressable style={styles.quickActionButton}>
                <BlurView intensity={10} tint="dark" style={styles.quickActionContent}>
                  <MaterialIcons name="refresh" size={20} color="#8900b9" />
                  <Text style={[styles.quickActionText, { color: colors.text }]}>
                    Reset Votes
                  </Text>
                </BlurView>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
    backgroundColor: 'transparent',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 10,
  },
  subtitle: {
    fontSize: 16,
    marginTop: 5,
    textAlign: 'center',
    opacity: 0.7,
  },
  cardsContainer: {
    paddingHorizontal: 20,
    backgroundColor: 'transparent',
  },
  cardContainer: {
    marginBottom: 12,
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'transparent',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardTextContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    opacity: 0.7,
  },
  quickActionsContainer: {
    paddingHorizontal: 20,
    paddingTop: 30,
    backgroundColor: 'transparent',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 15,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: 'transparent',
  },
  quickActionButton: {
    flex: 1,
  },
  quickActionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
    backgroundColor: 'transparent',
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '500',
  },
});

export default AdminDashboard;