// src/app/(user)/account/contacts.tsx
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
  Pressable,
  Dimensions,
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Avatar from '@/components/Avatar';
import { ContactsHelper, AppContact } from '@/utils/contactsHelper';
import { useAuth } from '@/providers/AuthProvider';
import useFollowUser, { useUnFollowUser, useGetFollowingById } from '@/api/follows';

const { width } = Dimensions.get('window');

export default function ContactsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { session } = useAuth();
//   const { mutate: followUser } = useFollowUser();
//   const { mutate: unFollowUser } = useUnFollowUser();
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState<AppContact[]>([]);
  const [followingStatus, setFollowingStatus] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    setLoading(true);
    
    try {
      // Request permission
      const hasPermission = await ContactsHelper.requestPermission();
      
      if (!hasPermission) {
        Alert.alert(
          'Permission Required',
          'Please allow access to contacts to find your friends on Luvo.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => {} }, // Could open settings
          ]
        );
        setLoading(false);
        return;
      }

      // Get device contacts
      const deviceContacts = await ContactsHelper.getDeviceContacts();
      
      // Find matches on the app
      const appContacts = await ContactsHelper.findContactsOnApp(deviceContacts);
      
      // Filter out current user
      const filteredContacts = appContacts.filter(
        contact => contact.profileId !== session?.user?.id
      );
      
      setContacts(filteredContacts);
    } catch (error) {
      console.error('Error loading contacts:', error);
      Alert.alert('Error', 'Failed to load contacts. Please try again.');
    } finally {
      setLoading(false);
    }
  };

//   const handleFollow = async (contact: AppContact) => {
//     if (!contact.profileId) return;

//     try {
//       Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
//       followUser({
//         following_id: contact.profileId,
//       });

//       // Update local state
//       setFollowingStatus(prev => ({
//         ...prev,
//         [contact.profileId!]: true,
//       }));
//     } catch (error) {
//       console.error('Error following user:', error);
//       Alert.alert('Error', 'Failed to follow user. Please try again.');
//     }
//   };
//   const handleUnFollow = async (contact: AppContact) => {
//     if (!contact.profileId) return;

//     try {
//       Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
//       unFollowUser({
//         following_id: contact.profileId,
//       });

//       // Update local state
//       setFollowingStatus(prev => ({
//         ...prev,
//         [contact.profileId!]: false,
//       }));
//     } catch (error) {
//       console.error('Error unfollowing user:', error);
//       Alert.alert('Error', 'Failed to unfollow user. Please try again.');
//     }
//   };

  const renderContactItem = ({ item }: { item: AppContact }) => (
    <BlurView intensity={15} tint="dark" style={styles.contactItem}>
      <View style={styles.contactContent}>
        <Pressable onPress={() => router.push({ pathname: '/profile/[userId]', params: { userId: item.profileId } })} style={styles.contactLeft}>
          <Avatar
            size={50}
            url={item.avatarUrl || ''}
            showButton={false}
            onUpload={() => {}}
          />
          <View style={styles.contactInfo}>
            <Text style={[styles.contactName, { color: colors.text }]}>
              {item.name}
            </Text>
            <Text style={[styles.contactUsername, { color: colors.text }]}>
              @{item.username}
            </Text>
          </View>
        </Pressable>
      </View>
    </BlurView>
  );

  const EmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="people-outline" size={80} color={colors.text} style={{ opacity: 0.3 }} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>
        No contacts found
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.text }]}>
        None of your contacts are using Luvo yet.{'\n'}
        Invite them to join!
      </Text>
      <Pressable style={styles.inviteButton} onPress={() => {}}>
        <Text style={styles.inviteButtonText}>Invite Friends</Text>
      </Pressable>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: 'black' }]}>
      <LinearGradient
        colors={['rgba(136, 0, 185, 0.3)', 'transparent']}
        style={styles.backgroundGradient}
      />

      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color="rgba(255, 255, 255, 1)" />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Contacts on Luvo
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="rgba(106, 0, 205, 1)" />
            <Text style={[styles.loadingText, { color: colors.text }]}>
              Finding your contacts...
            </Text>
          </View>
        ) : (
          <FlatList
            data={contacts}
            renderItem={renderContactItem}
            keyExtractor={(item) => item.profileId || item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={EmptyState}
            ListHeaderComponent={contacts.length > 0 ? (
              <View style={styles.listHeader}>
                <Text style={[styles.listHeaderText, { color: colors.text }]}>
                  {contacts.length} contact{contacts.length !== 1 ? 's' : ''} found on Luvo
                </Text>
              </View>
            ) : null}
          />
        )}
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
    paddingVertical: 15,
    backgroundColor: 'transparent',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginLeft: 15,
    flex: 1,
  },
  headerSpacer: {
    width: 44,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    opacity: 0.8,
  },
  listContent: {
    padding: 20,
    backgroundColor: 'transparent',
  },
  listHeader: {
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  listHeaderText: {
    fontSize: 16,
    opacity: 0.8,
    textAlign: 'center',
  },
  contactItem: {
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
  },
  contactContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: 'transparent',
  },
  contactLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    backgroundColor: 'transparent',
  },
  contactInfo: {
    marginLeft: 12,
    flex: 1,
    backgroundColor: 'transparent',
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  contactUsername: {
    fontSize: 14,
    opacity: 0.7,
  },
  followButton: {
    backgroundColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  followingButton: {
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(106, 0, 205, 1)',
  },
  followButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  followingButtonText: {
    color: 'rgba(106, 0, 205, 1)',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    backgroundColor: 'transparent',
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  inviteButton: {
    backgroundColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 25,
    paddingHorizontal: 30,
    paddingVertical: 12,
  },
  inviteButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});