import { StyleSheet, Text, View, Image, ScrollView, Dimensions, Alert, ActivityIndicator, Button, Pressable } from 'react-native'
import React from 'react'
import { Tables } from '@/types/database.types'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useGetPostById } from '@/api/posts'
import { useTheme } from '@react-navigation/native'
import Avatar from '@/components/Avatar'
import Post from '@/components/Post'
import { supabase } from '@/lib/supabase'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/providers/AuthProvider';

type PostType = Tables<'posts'>
const { width } = Dimensions.get('window');
const AccountPostPage = () => {
  const { id } = useLocalSearchParams();
  const { data: post, isLoading } = useGetPostById(id.toString());
  const { colors } = useTheme();
  const router = useRouter();
  const { session } = useAuth();

  const handleDelete = () => {
    Alert.alert(
      "Delete Post",
      "Are you sure you want to delete this post?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            // Call the async function, but don't make this handler async!
            actuallyDeletePost();
          }
        }
      ]
    );
  };

  const actuallyDeletePost = async () => {
    try {
      const postId = Array.isArray(id) ? id[0] : id;
      console.log("Received ID:", id);
      if (!post) {
        Alert.alert('Post not found!');
        router.back();
        return null;
      }

      const { error } = await supabase.from('posts').delete().eq('id', postId);
      if (error) {
        Alert.alert('Error', error.message);
      } else {
        Alert.alert('Deleted', 'Post deleted successfully!');
        setTimeout(() => {
          router.back();
        }, 500);

      }
    } catch (err) {
      const message = (err instanceof Error && err.message) ? err.message : 'Unknown error';
      Alert.alert('Error', message);
    }
  };

  if (isLoading) return <ActivityIndicator />
  if (!post) return Alert.alert('Post not found!');

  return (
    <ScrollView contentContainerStyle={{ alignItems: 'center' }}>
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: true, headerTitle: "Your post", headerBackButtonDisplayMode: 'generic', headerStyle: { backgroundColor: colors.background } }} />
        {/* <View key={post.id?.toString() ?? Math.random().toString()} style={styles.card}>
            <View style={styles.cardHeader}>
              <Avatar
                size={64}
                url={post.profiles.avatar_url|| ''}
                showButton={false}
                onUpload={() => {}}
              />
              <Text style={styles.profileName}>{post.profiles?.username || 'Unknown'}</Text>
            </View>
            <View>
              <Image
                source={{ uri: post.photo_url || '' }}
                style={styles.image}
                resizeMode="cover"
              />
            </View>
            
            <Text style={styles.caption}>{post.caption}</Text>
            <Text style={styles.timeText}>{timeSince(post.created_at)}</Text>
          </View> */}
        <Post usernameFontSize={22} avatarSize={46} post={post} />

        {session?.user.id === post.user_id && (
          <View style={{ top: 25, width: '80%', marginBottom: 70 }}>
            <Pressable
              onPress={handleDelete}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: 'red',
                paddingVertical: 12,
                borderRadius: 8,
                justifyContent: 'center',
                width: '100%',
                marginBottom:75,
              }}
            >
              <Ionicons name="trash-outline" size={22} color="white" style={{ marginRight: 8 }} />
              <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>Delete Post</Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  )
}
function timeSince(dateString: string): string {
  if (!dateString) return 'unknown date';

  const createdAt = new Date(dateString);
  if (isNaN(createdAt.getTime())) return 'invalid date';

  const now = new Date();
  const seconds = Math.floor((now.getTime() - createdAt.getTime()) / 1000);

  const intervals = [
    { label: 'year', seconds: 31536000 },
    { label: 'month', seconds: 2592000 },
    { label: 'day', seconds: 86400 },
    { label: 'hour', seconds: 3600 },
    { label: 'minute', seconds: 60 },
    { label: 'second', seconds: 1 },
  ];

  for (let interval of intervals) {
    const count = Math.floor(seconds / interval.seconds);
    if (count >= 1) {
      const plural = count > 1 ? 's' : '';
      return `${count} ${interval.label}${plural} ago`;
    }
  }

  return 'just now';
}
export default AccountPostPage

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 16,
  },
  card: {
    marginTop: 0,
    marginBottom: 30,
    backgroundColor: '#222',
    borderRadius: 16,
    alignItems: 'center',
    padding: 20,
    width: width * 0.9,
    height: width * 1.7,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  image: {
    width: '105%',
    aspectRatio: 0.6,
    borderRadius: 12,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
    marginTop: 30,
    left: 25,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 10,
    backgroundColor: '#ccc',
  },
  profileName: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 26,
  },
  timeText: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '500',
    fontStyle: 'italic',
    bottom: 80,
  },
  caption: {
    color: 'white',
    fontSize: 18,
    marginTop: 25,
    alignSelf: "flex-start"
  },
})