import { Animated, FlatList, Image, Pressable, StyleSheet, TextInput } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import UserComponent from '@/components/UserComponent';
import { useGetUsers } from '@/api/profiles';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@react-navigation/native';
import { AntDesign, FontAwesome } from '@expo/vector-icons';
import { Tables } from '@/types/database.types';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Avatar from '@/components/Avatar';
import useFollowUser, { useGetFollowerListById, useGetFollowing, useGetFollowingById, useGetFollowingListById, useUnFollowUser } from '@/api/follows';
import * as Haptic from 'expo-haptics';
import { useRemoveFriend } from '@/api/close-friends';
import { supabase } from '@/lib/supabase';
import { NotificationHelpers } from '@/api/notificationAPI';

type Profile = Tables<'profiles'>;
type User = {
  item: Profile
}

export default function FriendList() {
  const { id: idString } = useLocalSearchParams();
  const id = typeof idString === 'string' ? idString : Array.isArray(idString) ? idString[0] : ''

  const { colors } = useTheme();
  const { session } = useAuth();
  const { data: users, error } = useGetUsers();

  const [localFollowing, setLocalFollowing] = useState<string[]>([]);

  const followButtonAnim = useRef(new Animated.Value(1)).current;
  const [initialFollowingIds, setInitialFollowingIds] = useState<string[]>([]);

  const searchRef = useRef<TextInput>(null);

  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const filteredUsers = users?.filter(user => user.id !== session?.user.id) ?? [];
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const filteredUsersBySearch = filteredUsers.filter((item) => item.username.toLowerCase().includes(debouncedSearch.toLowerCase().trim()));


  const { data: following } = useGetFollowingListById(id);
  const { data: followers } = useGetFollowerListById(id);
  const { data: isFollowingQuery } = useGetFollowing(id);
  const [isFollowing, setIsFollowing] = useState<boolean>(false);

  const { data: iFollowTarget } = useGetFollowingById(session?.user.id ?? '', id);
  const { data: targetFollowsMe } = useGetFollowingById(id, session?.user.id ?? '');

  const [bothFollow, setBothFollow] = useState<boolean>(false);

  const { mutate: followUser } = useFollowUser();
  const { mutate: unfollowUser } = useUnFollowUser();

  const [isFriend, setIsFriend] = useState<boolean>(false);
  const { mutate: removeFriend } = useRemoveFriend();

  const { data: myFollowing } = useGetFollowingListById(session?.user.id ?? '');
  const myFollowingIds = myFollowing?.map(f => f.following_id) ?? [];

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    if (myFollowingIds.length > 0 && initialFollowingIds.length === 0) {
      setInitialFollowingIds(myFollowingIds);
    }
  }, [myFollowingIds]);

  // useEffect(() => {
  //   setSearch(debouncedSearch);
  // }, [debouncedSearch]);

  const recommendedUsers = filteredUsers
    .filter(u =>
      //u.influence_score && u.influence_score > 10 &&
      !initialFollowingIds.includes(u.id)
    )
    .slice(0, 50);

  const handleFollow = async () => {
    Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Rigid);

    // Animate button
    Animated.sequence([
      Animated.timing(followButtonAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(followButtonAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    const currentUserId = session?.user?.id;

    if (!currentUserId) {
      console.log('No user session found');
      return;
    }

    try {
      if (isFollowing) {
        // Unfollowing logic
        if (isFriend) {
          setIsFriend(false);
          try {
            removeFriend({ userId: id });
          } catch (e) {
            setIsFriend(true);
            console.warn(e);
          }
        }

        // Unfollow the user
        unfollowUser({ following_id: id });

        // Optional: Remove the follow notification when unfollowing
        // This is up to you - some apps keep the notification history
        try {
          await supabase
            .from('notifications')
            .delete()
            .eq('user_id', id)
            .eq('sender_id', currentUserId)
            .eq('type', 'follow');

          console.log('🗑️ Follow notification removed');
        } catch (error) {
          console.error('Error removing follow notification:', error);
          // Don't fail the unfollow if notification removal fails
        }

      } else {
        // Following logic
        followUser({ following_id: id });

        // Create follow notification ONLY if it's not the user's own profile
        if (id !== currentUserId) {
          console.log('🔔 Creating follow notification for user:', id);

          try {
            await NotificationHelpers.createFollowNotification(
              id,           // Target user (recipient)
              currentUserId // Current user (sender/follower)
            );
            console.log('✅ Follow notification created successfully');
          } catch (notificationError) {
            console.error('❌ Failed to create follow notification:', notificationError);
            // Don't fail the follow action if notification fails
          }
        }
      }
    } catch (error) {
      console.error('Error in follow/unfollow process:', error);
    }
  };

  useEffect(() => {
    setIsFollowing(!!isFollowingQuery);
  }, [isFollowingQuery])

  useEffect(() => {
    setBothFollow((!!iFollowTarget && !!targetFollowsMe));
  }, [iFollowTarget, targetFollowsMe]);

  return (
    <View style={{ ...styles.container, backgroundColor: colors.background }}>
      <Stack.Screen options={
        {
          headerSearchBarOptions: {
            placeholder: "Search",
            onChangeText(e) {
              setSearch(e.nativeEvent.text);
            },
          },
          headerLargeTitle: false,
          headerTitle: 'Discover',
          headerStyle: {
            backgroundColor: 'transparent'
          }
        }} />

      {debouncedSearch.trim() && (
        <FlatList
          data={filteredUsersBySearch}
          keyExtractor={(item) => item.id}
          renderItem={({ item }: User) => (
            <UserComponent user={item} avatarSize={48} usernameFontSize={20} />
          )}
          style={{ marginTop: 50 }}
          contentContainerStyle={{ gap: 15, marginTop: 20, marginLeft: 5 }}
        />
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 99, marginRight:17, backgroundColor:'transparent'}}>
        {['Explore', 'Tags', 'Trending','Sales', ].map((label) => (
          <Pressable
            key={label}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: 7,
              marginHorizontal: 4,
              backgroundColor: 'rgba(106, 0, 205, 1)',
              borderRadius: 56,
            }}
            onPress={() => {
              // TODO: handle navigation or filtering for each section
              // Example: setActiveSection(label)
            }}
          >
            <Text style={{ color: colors.text, fontSize: 13, fontWeight: "600" }}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={{ marginTop: 20, backgroundColor: 'transparent', }}>
        {!debouncedSearch.trim() && recommendedUsers.length > 0 && (
          <View style={{ marginTop: 10, marginBottom: 10, backgroundColor: 'transparent' }}>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: 'bold', marginLeft: 5, backgroundColor: 'transparent' }}>
              Suggested for you:
            </Text>
            <FlatList
              data={recommendedUsers}
              keyExtractor={item => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12, paddingHorizontal: -5, paddingVertical: 8, backgroundColor: 'transparent', width: recommendedUsers.length * 90 + (recommendedUsers.length - 1) * 12 + 20, height: 200 }}
              renderItem={({ item }) => {
                const isFollowingUser = myFollowing?.some(f => f.following_id === item.id);
                const isLocallyFollowed = localFollowing.includes(item.id);

                return (
                  <View style={{ alignItems: 'center', width: 90, backgroundColor: 'transparent' }}>
                    {/* Avatar */}
                    <View
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 38,
                        backgroundColor: 'transparent',
                        overflow: 'hidden',
                        marginBottom: 6,
                        marginTop: 20
                      }}
                    >
                      <Pressable
                        onPress={() => router.push(`/profile/${item.id}`)}
                        style={{
                          width: 76,
                          height: 76,
                          borderRadius: 40,
                          backgroundColor: 'transparent',
                        }}
                      >
                        <Avatar
                          size={76}
                          url={item.avatar_url}
                          showButton={false}
                          onUpload={() => { }}
                        />
                      </Pressable>
                    </View>
                    {/* Username */}
                    <Text style={{ color: colors.text, fontSize: 15, textAlign: 'center' }}>
                      @{item.username}
                    </Text>
                    {/* Follow Button */}
                    <Pressable
                      style={{
                        marginTop: 10,
                        backgroundColor: isFollowingUser || localFollowing.includes(item.id) ? '#888' : 'rgba(106, 0, 205, 1)',
                        borderRadius: 16,
                        paddingHorizontal: 16,
                        paddingVertical: 6,
                      }}
                      disabled={isFollowingUser || isLocallyFollowed}
                      onPress={async () => {
                        Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Rigid);
                        if (!isFollowingUser && !localFollowing.includes(item.id)) {
                          followUser({ following_id: item.id });
                          setLocalFollowing(prev => [...prev, item.id]); // Optimistically update UI
                        }
                      }}
                    >
                      <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 12 }}>
                        {isFollowingUser || isLocallyFollowed ? 'Following' : 'Follow'}
                      </Text>
                    </Pressable>
                  </View>
                );
              }}
              style={{ marginBottom: 10, backgroundColor: 'transparent' }}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    left: 10,
    top: 50,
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
  searchBar: {
    top: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    width: '95%',
    justifyContent: 'space-between'
  },
});
