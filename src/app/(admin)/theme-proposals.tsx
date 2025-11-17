import React, { useState } from 'react';
import {
  StyleSheet,
  FlatList,
  Pressable,
  Alert,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@react-navigation/native';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useGetThemeProposals, useUpdateThemeProposal } from '@/api/theme_proposals';
import Avatar from '@/components/Avatar';
import { format } from 'date-fns';
import { BlurView } from 'expo-blur';
import { useAddTheme } from '@/api/theme_votes';

type TabType = 'pending' | 'approved' | 'rejected';

const { width } = Dimensions.get('window');

export default function ThemeProposalsAdmin() {
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('pending');
  
  const { data: proposals, isLoading, refetch } = useGetThemeProposals(activeTab);
  const { mutate: updateProposal } = useUpdateThemeProposal();
  const {mutate: insertToVote} = useAddTheme();


  const handleApprove = (id: string, name: string, emoji: string) => {
    Alert.alert(
      'Approve Theme',
      `Approve "${name}" as a potential weekly theme?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          style: 'default',
          onPress: () => {
            updateProposal({
              id,
              status: 'approved',
              admin_notes: 'Approved for future voting rounds',
            });
            insertToVote({theme_id: name, emoji});
          },
        },
      ]
    );
  };

  const handleReject = (id: string, name: string) => {
    Alert.alert(
      'Reject Theme',
      `Reject "${name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: () => {
            updateProposal({
              id,
              status: 'rejected',
              admin_notes: 'Does not meet theme criteria',
            });
          },
        },
      ]
    );
  };

  const renderProposal = ({ item }: { item: any }) => (
    <BlurView intensity={15} tint="dark" style={styles.proposalCard}>
      <View style={styles.proposalContent}>
        {/* Header */}
        <View style={styles.proposalHeader}>
          <View style={styles.proposalLeft}>
            <Text style={[styles.themeName, { color: colors.text }]}>
              {item.emoji && `${item.emoji} `}{item.name}
            </Text>
            <View style={styles.authorInfo}>
              <Avatar
                size={20}
                url={item.profiles?.avatar_url}
                showButton={false}
                onUpload={() => {}}
              />
              <Text style={[styles.authorName, { color: colors.text }]}>
                @{item.profiles?.username}
              </Text>
              <Text style={[styles.date, { color: colors.text }]}>
                {format(new Date(item.created_at), 'MMM dd')}
              </Text>
            </View>
          </View>
          
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.statusText}>{item.status}</Text>
          </View>
        </View>

        {/* Description */}
        {item.description && (
          <Text style={[styles.description, { color: colors.text }]}>
            {item.description}
          </Text>
        )}

        {/* Actions */}
        {item.status === 'pending' && (
          <View style={styles.actions}>
            <Pressable
              style={[styles.actionButton, styles.rejectButton]}
              onPress={() => handleReject(item.id, item.name)}
            >
              <Ionicons name="close" size={16} color="white" />
              <Text style={styles.actionButtonText}>Reject</Text>
            </Pressable>
            
            <Pressable
              style={[styles.actionButton, styles.approveButton]}
              onPress={() => handleApprove(item.id, item.name, item.emoji)}
            >
              <Ionicons name="checkmark" size={16} color="white" />
              <Text style={styles.actionButtonText}>Approve</Text>
            </Pressable>
          </View>
        )}

        {/* Admin Notes */}
        {item.admin_notes && (
          <View style={styles.adminNotes}>
            <Text style={[styles.adminNotesLabel, { color: colors.text }]}>
              Admin Notes:
            </Text>
            <Text style={[styles.adminNotesText, { color: colors.text }]}>
              {item.admin_notes}
            </Text>
          </View>
        )}
      </View>
    </BlurView>
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return '#22c55e';
      case 'rejected': return '#ef4444';
      default: return '#f59e0b';
    }
  };

  const tabs = [
    { key: 'pending' as TabType, label: 'Pending' },
    { key: 'approved' as TabType, label: 'Approved' },
    { key: 'rejected' as TabType, label: 'Rejected' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: 'black' }]}>
      <LinearGradient
        colors={['rgba(136, 0, 185, 0.3)', 'transparent']}
        style={styles.backgroundGradient}
      />

      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <FontAwesome5 name="lightbulb" size={28} color="#8900b9" />
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Theme Proposals
          </Text>
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <BlurView intensity={15} tint="dark" style={styles.tabs}>
            {tabs.map((tab) => (
              <Pressable
                key={tab.key}
                style={[
                  styles.tab,
                  activeTab === tab.key && styles.activeTab
                ]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text style={[
                  styles.tabText,
                  { color: activeTab === tab.key ? 'white' : colors.text }
                ]}>
                  {tab.label}
                </Text>
              </Pressable>
            ))}
          </BlurView>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <Text style={[styles.statsText, { color: colors.text }]}>
            {proposals?.length || 0} {activeTab} proposal{(proposals?.length || 0) !== 1 ? 's' : ''}
          </Text>
        </View>

        {/* Content */}
        <FlatList
          data={proposals}
          renderItem={renderProposal}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl 
              refreshing={isLoading} 
              onRefresh={refetch}
              tintColor="#8900b9"
            />
          }
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <FontAwesome5 
                name="clipboard-list" 
                size={60} 
                color={colors.text} 
                style={{ opacity: 0.3 }} 
              />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No {activeTab} proposals
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.text }]}>
                {activeTab === 'pending' 
                  ? 'New theme proposals will appear here for review'
                  : `No themes have been ${activeTab} yet`
                }
              </Text>
            </View>
          )}
        />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'transparent',
    gap: 15,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  tabsContainer: {
    paddingHorizontal: 20,
    marginBottom: 10,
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
  statsContainer: {
    paddingHorizontal: 20,
    marginBottom: 15,
    backgroundColor: 'transparent',
  },
  statsText: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
  listContent: {
    padding: 20,
    backgroundColor: 'transparent',
  },
  proposalCard: {
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
  },
  proposalContent: {
    padding: 16,
    backgroundColor: 'transparent',
  },
  proposalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    backgroundColor: 'transparent',
  },
  proposalLeft: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  themeName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'transparent',
  },
  authorName: {
    fontSize: 14,
    opacity: 0.8,
  },
  date: {
    fontSize: 12,
    opacity: 0.6,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
    opacity: 0.8,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: 'transparent',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  approveButton: {
    backgroundColor: '#22c55e',
  },
  rejectButton: {
    backgroundColor: '#ef4444',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  adminNotes: {
    marginTop: 12,
    padding: 12,
    backgroundColor: 'rgba(137, 0, 185, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(137, 0, 185, 0.2)',
  },
  adminNotesLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    opacity: 0.8,
  },
  adminNotesText: {
    fontSize: 14,
    opacity: 0.8,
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
    marginTop: 20,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
});