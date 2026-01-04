import { StyleSheet, ActivityIndicator, Dimensions, FlatList, View, Pressable } from 'react-native';
import React, { useRef, useEffect, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@react-navigation/native';
import Post from '@/components/Post';
import { useGetPostsByUser, useGetPostById } from '@/api/posts';
import * as Haptic from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';

const { height } = Dimensions.get('window');

export default function UserPostsViewer() {
  const { userId, postId } = useLocalSearchParams();
  const { colors } = useTheme();
  const router = useRouter();
  const flatListRef = useRef<FlatList>(null);
  const [initialScrollDone, setInitialScrollDone] = useState(false);

  // Get all posts from this user
  const { data: posts, isLoading: postsLoading } = useGetPostsByUser(
    typeof userId === 'string' ? userId : Array.isArray(userId) ? userId[0] : ''
  );

  // Get the specific post to determine initial position
  const { data: initialPost } = useGetPostById(
    typeof postId === 'string' ? postId : Array.isArray(postId) ? postId[0] : ''
  );

  // Scroll to the selected post when data loads
  useEffect(() => {
    if (posts && posts.length > 0 && !initialScrollDone && initialPost) {
      const postIndex = posts.findIndex((p) => p.id === initialPost.id);
      if (postIndex !== -1 && flatListRef.current) {
        // Small delay to ensure FlatList is ready
        setTimeout(() => {
          flatListRef.current?.scrollToIndex({
            index: postIndex,
            animated: false,
          });
          setInitialScrollDone(true);
        }, 100);
      }
    }
  }, [posts, initialPost, initialScrollDone]);

  const handleGoBack = () => {
    Haptic.impactAsync(Haptic.ImpactFeedbackStyle.Light);
    router.back();
  };

  if (postsLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            headerShown: true,
            headerTitle: 'Posts',
            headerBackVisible: true,
            headerBackButtonDisplayMode: 'minimal',
            headerStyle: { backgroundColor: colors.background },
          }}
        />
        <ActivityIndicator size="large" color="rgba(106, 0, 205, 1)" />
      </View>
    );
  }

  if (!posts || posts.length === 0) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            headerShown: true,
            headerTitle: 'Posts',
            headerBackVisible: true,
            headerBackButtonDisplayMode: 'minimal',
            headerStyle: { backgroundColor: colors.background },
          }}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: 'Posts',
          headerBackVisible: true,
          headerBackButtonDisplayMode: 'minimal',
          headerStyle: { backgroundColor: colors.background },
          // headerLeft: () => (
          //   <Pressable
          //     onPress={handleGoBack}
          //     style={styles.backButton}
          //     hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          //   >
          //     <Ionicons name="chevron-back" size={24} color={colors.text} />
          //   </Pressable>
          // ),
        }}
      />

      <FlatList
        ref={flatListRef}
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.postContainer}>
            <Post post={item} avatarSize={46} usernameFontSize={22} />
          </View>
        )}
        contentContainerStyle={{
          gap: 64,
          paddingBottom: 128,
        }}
        showsVerticalScrollIndicator={false}
        onScrollToIndexFailed={(info) => {
          // Fallback if scroll fails
          const wait = new Promise((resolve) => setTimeout(resolve, 500));
          wait.then(() => {
            flatListRef.current?.scrollToIndex({
              index: info.index,
              animated: false,
            });
          });
        }}
        getItemLayout={(data, index) => ({
          length: height,
          offset: height * index,
          index,
        })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  postContainer: {
    height: 680,
    marginLeft: 8,
    justifyContent: 'center',
  },
  backButton: {
    marginLeft: 10,
    padding: 8,
  },
});
