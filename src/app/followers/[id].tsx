import { 
  FlatList, 
  Pressable, 
  StyleSheet, 
  Text, 
  View, 
  Animated,
  TextInput,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
  Keyboard
} from 'react-native'
import React, { useEffect, useState, useRef } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useGetFollowerListById } from '@/api/follows'
import UserComponent from '@/components/UserComponent'
import { useGetUserById, useGetUsers } from '@/api/profiles'
import { useAuth } from '@/providers/AuthProvider'
import { supabase } from '@/lib/supabase'
import { Ionicons, FontAwesome5 } from '@expo/vector-icons'
import { useTheme } from '@react-navigation/native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Tables } from '@/types/database.types'
import { BlurView } from 'expo-blur'
import * as Haptics from 'expo-haptics'

type Profile = Tables<'profiles'>;

const { width, height } = Dimensions.get('window');

const Followers = () => {
  const { id: idString } = useLocalSearchParams();
  const id = typeof idString === 'string' ? idString : Array.isArray(idString) ? idString[0] : '';
  const { data: users } = useGetUsers();
  const { data: followers } = useGetFollowerListById(id);
  const { data: userProfile } = useGetUserById(id);
  const { colors } = useTheme();
  const router = useRouter();
  
  const [filteredUsers, setFilteredUsers] = useState<Profile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  
  // Animation values
  const headerAnim = useRef(new Animated.Value(-100)).current;
  const searchAnim = useRef(new Animated.Value(1)).current;
  const searchScaleAnim = useRef(new Animated.Value(1)).current;
  const searchGlowAnim = useRef(new Animated.Value(0)).current;
  const listAnim = useRef(new Animated.Value(50)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const clearButtonAnim = useRef(new Animated.Value(0)).current;
  
  // Search input ref
  const searchInputRef = useRef<TextInput>(null);

  // Fetch users with animation
  const fetchUsers = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    
    if (!followers) {
      setIsLoading(false);
      if (showRefresh) setRefreshing(false);
      return;
    }
    
    const users: Profile[] = [];
    for (const item of followers) {
      const followerId = item.follower_id;
      const { data, error } = await supabase
        .from('profiles')
        .select()
        .eq('id', followerId)
        .single();
      
      if (data && !error) {
        users.push(data as Profile);
      }
    }
    
    setFilteredUsers(users);
    setIsLoading(false);
    if (showRefresh) setRefreshing(false);
    
    // Trigger animations
    animateList();
  };

  // Animation functions
  const animateList = () => {
    Animated.parallel([
      Animated.spring(listAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateHeader = () => {
    Animated.spring(headerAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
  };

  // Enhanced search animations
  const animateSearchFocus = (focused: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    Animated.parallel([
      Animated.spring(searchScaleAnim, {
        toValue: focused ? 1.02 : 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
      Animated.timing(searchGlowAnim, {
        toValue: focused ? 1 : 0,
        duration: 300,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const animateClearButton = (show: boolean) => {
    Animated.spring(clearButtonAnim, {
      toValue: show ? 1 : 0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
  };

  useEffect(() => {
    fetchUsers();
    animateHeader();
  }, [followers]);

  useEffect(() => {
    animateClearButton(searchQuery.length > 0);
  }, [searchQuery]);

  // Filter users based on search
  const getFilteredUsers = () => {
    if (!searchQuery.trim()) return filteredUsers;
    
    return filteredUsers.filter(user =>
      user.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.display_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const displayUsers = getFilteredUsers();

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleRefresh = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    fetchUsers(true);
  };

  const handleSearchFocus = () => {
    setIsSearchFocused(true);
    animateSearchFocus(true);
  };

  const handleSearchBlur = () => {
    setIsSearchFocused(false);
    animateSearchFocus(false);
  };

  const handleClearSearch = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSearchQuery('');
    searchInputRef.current?.focus();
  };

  const handleSearchSubmit = () => {
    Keyboard.dismiss();
    searchInputRef.current?.blur();
  };

  // Enhanced User Component with animation
  const AnimatedUserComponent = ({ item, index }: { item: Profile, index: number }) => {
    const itemAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    useEffect(() => {
      Animated.parallel([
        Animated.timing(itemAnim, {
          toValue: 1,
          duration: 400,
          delay: index * 100,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          delay: index * 100,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }),
      ]).start();
    }, []);

    return (
      <Animated.View
        style={[
          styles.userItemContainer,
          {
            opacity: itemAnim,
            transform: [
              { scale: scaleAnim },
              {
                translateY: itemAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              },
            ],
          },
        ]}
      >
        <BlurView intensity={20} tint="dark" style={styles.userItemBlur}>
          <UserComponent 
            user={item} 
            avatarSize={52} 
            usernameFontSize={18}
          />
        </BlurView>
      </Animated.View>
    );
  };

  // Empty state component
  const EmptyState = () => (
    <Animated.View style={[styles.emptyContainer, { opacity: fadeAnim }]}>
      <FontAwesome5 name="users" size={64} color="#666" />
      <Text style={styles.emptyTitle}>No Followers Yet</Text>
      <Text style={styles.emptySubtext}>
        {userProfile?.username || 'This user'} doesn't have any followers yet
      </Text>
    </Animated.View>
  );

  // Search empty state
  const SearchEmptyState = () => (
    <Animated.View style={[styles.emptyContainer, { opacity: fadeAnim }]}>
      <Ionicons name="search" size={64} color="#666" />
      <Text style={styles.emptyTitle}>No Results Found</Text>
      <Text style={styles.emptySubtext}>
        Try searching with a different keyword
      </Text>
      <TouchableOpacity 
        style={styles.clearSearchButton}
        onPress={handleClearSearch}
        activeOpacity={0.8}
      >
        <Text style={styles.clearSearchText}>Clear Search</Text>
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Animated Header */}
      <Animated.View
        style={[
          styles.header,
          {
            transform: [{ translateY: headerAnim }],
          },
        ]}
      >
        <BlurView intensity={30} tint="dark" style={styles.headerBlur}>
          <SafeAreaView edges={['top']}>
            <View style={styles.headerContent}>
              <TouchableOpacity
                onPress={handleBack}
                style={styles.backButton}
                activeOpacity={0.7}
              >
                <Ionicons name="chevron-back" size={28} color="rgba(106, 0, 205, 1)" />
              </TouchableOpacity>
              
              <View style={styles.headerTitleContainer}>
                <View style={styles.titleInfo}>
                  <Text style={[styles.headerTitle, { color: colors.text }]}>
                    Followers
                  </Text>
                  {userProfile?.username && (
                    <Text style={[styles.headerSubtitle, { color: colors.text }]}>
                      @{userProfile.username}
                    </Text>
                  )}
                </View>
                <View style={styles.followerCountBadge}>
                  <Text style={styles.followerCountText}>
                    {filteredUsers.length}
                  </Text>
                </View>
              </View>
              
              <TouchableOpacity
                onPress={handleRefresh}
                style={styles.refreshButton}
                activeOpacity={0.7}
              >
                <Ionicons name="refresh" size={24} color="rgba(106, 0, 205, 1)" />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </BlurView>
      </Animated.View>

      {/* Enhanced Search Bar */}
      <Animated.View
        style={[
          styles.searchContainer,
          {
            transform: [{ scale: searchScaleAnim }],
            opacity: fadeAnim,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.searchWrapper,
            {
              shadowOpacity: searchGlowAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.1, 0.3],
              }),
              shadowRadius: searchGlowAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [4, 12],
              }),
            },
          ]}
        >
          <BlurView intensity={15} tint="dark" style={styles.searchBlur}>
            <View style={[
              styles.searchInputContainer,
              isSearchFocused && styles.searchInputContainerFocused
            ]}>
              <Animated.View
                style={[
                  styles.searchIconContainer,
                  {
                    transform: [{
                      scale: searchGlowAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.1],
                      }),
                    }],
                  },
                ]}
              >
                <Ionicons 
                  name="search" 
                  size={20} 
                  color={isSearchFocused ? "rgba(106, 0, 205, 1)" : "#666"}
                />
              </Animated.View>
              
              <TextInput
                ref={searchInputRef}
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Search followers..."
                placeholderTextColor="#666"
                value={searchQuery}
                onChangeText={setSearchQuery}
                onFocus={handleSearchFocus}
                onBlur={handleSearchBlur}
                onSubmitEditing={handleSearchSubmit}
                returnKeyType="search"
                clearButtonMode="never"
              />
              
              {/* Animated Clear Button */}
              <Animated.View
                style={[
                  styles.clearButtonContainer,
                  {
                    opacity: clearButtonAnim,
                    transform: [{
                      scale: clearButtonAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.8, 1],
                      }),
                    }],
                  },
                ]}
                pointerEvents={searchQuery.length > 0 ? "auto" : "none"}
              >
                <TouchableOpacity 
                  onPress={handleClearSearch}
                  style={styles.clearButton}
                  activeOpacity={0.7}
                >
                  <Ionicons name="close-circle" size={20} color="rgba(106, 0, 205, 1)" />
                </TouchableOpacity>
              </Animated.View>
            </View>
          </BlurView>
        </Animated.View>
      </Animated.View>

      {/* Enhanced Results Summary */}
      <Animated.View style={[styles.summaryContainer, { opacity: fadeAnim }]}>
        <View style={styles.summaryContent}>
          <Text style={[styles.summaryText, { color: colors.text }]}>
            {searchQuery ? (
              <Text>
                <Text style={styles.summaryHighlight}>{displayUsers.length}</Text>
                {` result${displayUsers.length !== 1 ? 's' : ''} for "`}
                <Text style={styles.summaryQuery}>{searchQuery}</Text>
                {`"`}
              </Text>
            ) : (
              <Text>
                
              </Text>
            )}
          </Text>
          
          {searchQuery && (
            <TouchableOpacity 
              onPress={handleClearSearch}
              style={styles.quickClearButton}
              activeOpacity={0.7}
            >
              <Text style={styles.quickClearText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>

      {/* Followers List */}
      <Animated.View
        style={[
          styles.listContainer,
          {
            transform: [{ translateY: listAnim }],
            opacity: fadeAnim,
          },
        ]}
      >
        {displayUsers.length === 0 ? (
          searchQuery ? <SearchEmptyState /> : <EmptyState />
        ) : (
          <FlatList
            data={displayUsers}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <AnimatedUserComponent item={item} index={index} />
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="rgba(106, 0, 205, 1)"
                progressBackgroundColor="rgba(137, 0, 185, 0.2)"
              />
            }
          />
        )}
      </Animated.View>
    </View>
  );
};

export default Followers;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  headerBlur: {
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: 'hidden',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  titleInfo: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 2,
  },
  followerCountBadge: {
    backgroundColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  followerCountText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Enhanced Search Styles
  searchContainer: {
    marginTop: 130,
    marginHorizontal: 20,
    marginBottom: 10,
  },
  searchWrapper: {
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
    marginTop:20,
    borderRadius:30,
  },
  searchBlur: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius:30,
  },
  searchInputContainerFocused: {
    borderColor: 'rgba(137, 0, 185, 0.3)',
    borderRadius:20,
  },
  searchIconContainer: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  clearButtonContainer: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButton: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Enhanced Summary Styles
  summaryContainer: {
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  summaryContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryText: {
    fontSize: 14,
    opacity: 0.8,
    flex: 1,
  },
  summaryHighlight: {
    fontWeight: 'bold',
    color: 'rgba(106, 0, 205, 1)',
  },
  summaryQuery: {
    fontWeight: '600',
    color: 'rgba(106, 0, 205, 1)',
  },
  quickClearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    borderRadius: 12,
  },
  quickClearText: {
    color: 'rgba(106, 0, 205, 1)',
    fontSize: 12,
    fontWeight: '600',
  },
  
  listContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  listContent: {
    paddingBottom: 100,
    gap: 12,
  },
  userItemContainer: {
    marginBottom: 8,
  },
  userItemBlur: {
    borderRadius: 16,
    overflow: 'hidden',
    padding: 16,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingTop: 60,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    color: '#999',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  clearSearchButton: {
    backgroundColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  clearSearchText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});