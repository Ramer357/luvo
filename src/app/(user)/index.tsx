import { ActivityIndicator, StyleSheet, Dimensions, Image, FlatList, ScrollView, TouchableOpacity, TouchableWithoutFeedback, Animated, Easing } from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import post from '../post';
import useSavePost, { useGetSaved, useUnSavePost } from '@/api/saved';

export default function TabOneScreen() {
  
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [swiperKey, setSwiperKey] = useState(0);
  const supabaseUrl = 'https://dnypqbxkdjvxgnxykhia.supabase.co';
  const [likedPosts, setLikedPosts] = useState<{ [key: string]: boolean }>({});
  const [updatePending, setUpdatePending] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const {mutate: savePost} = useSavePost();
  const {mutate: unsavePost} = useUnSavePost();
  const{data: savedPosts} = useGetSaved();
  const [savedMap, setSavedMap] = useState<{ [key: string]: boolean }>({});


  const getAvatarUrl = (avatarPath: string) => {
    if (!avatarPath) return 'https://ui-avatars.com/api/?name=User';
    if (avatarPath.startsWith('http')) return avatarPath;
    return `${supabaseUrl}/storage/v1/object/public/avatars/${avatarPath}`;
  };

useEffect(() => {
  if (savedPosts) {
    const map: { [key: string]: boolean } = {};
    savedPosts.forEach(item => {
      map[item.post_id] = true;
    });
    setSavedMap(map);
  }
}, [savedPosts]);

  const DOUBLE_TAP_DELAY = 300; // milliseconds
  let lastTap = 0;

  const handleDoubleTapLike = (postId: string, currentLikes: number | null) => {
    const now = Date.now();
    if (now - lastTap < DOUBLE_TAP_DELAY) {
      triggerHeartAnimation(); // show animation
      handleLike(postId, currentLikes); // like logic
    }
    lastTap = now;
  };


  const cards = useMemo(() => {
    return posts.map((post, index) => ({
      ...post,
      uniqueKey: post.id ? `post-${post.id}` : `fallback-${index}`,
    }));
  }, [posts]);

  const triggerHeartAnimation = () => {
    scaleAnim.setValue(0);
    opacityAnim.setValue(1);

    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 700,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  useEffect(() => {
    const loadLikedPosts = async () => {
      const stored = await AsyncStorage.getItem('likedPosts');
      if (stored) {
        setLikedPosts(JSON.parse(stored));
      }
    };

    loadLikedPosts();
  }, []);

  useEffect(() => {
    const fetchPosts = async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*, profiles(username, avatar_url)')
        .order('created_at', { ascending: false });

      if (!error) {
        setPosts(data || []);
        setLoading(false);
      }
      else {
        console.log('Update succeeded:', data);
      }
    };

    fetchPosts();
  }, []);

  const handleLike = async (postId: string, currentCount: number | null) => {
    if (updatePending) return;

    const alreadyLiked = likedPosts[postId];
    const safeCount = currentCount ?? 0;
    const newCount = alreadyLiked ? Math.max(safeCount - 1, 0) : safeCount + 1;

    const updatedLikedPosts = { ...likedPosts, [postId]: !alreadyLiked };
    setLikedPosts(updatedLikedPosts);
    await AsyncStorage.setItem('likedPosts', JSON.stringify(updatedLikedPosts));

    setPosts(prev =>
      prev.map(post =>
        post.id === postId ? { ...post, likes: newCount } : post
      )
    );

    setUpdatePending(true);
    const { error } = await supabase
      .from('posts')
      .update({ likes: newCount })
      .eq('id', postId);
    setUpdatePending(false);

    if (error) {
      console.error('Failed to update likes:', error.message);
      // Revert
      setLikedPosts(prev => ({ ...prev, [postId]: alreadyLiked }));
      setPosts(prev =>
        prev.map(post =>
          post.id === postId ? { ...post, likes: safeCount } : post
        )
      );
      await AsyncStorage.setItem('likedPosts', JSON.stringify({ ...likedPosts, [postId]: alreadyLiked }));
    }
  };

const handleSave = async (post: any) => {
  const isSaved = savedMap[post.id];

  setSavedMap(prev => ({ ...prev, [post.id]: !isSaved }));

  try {
    if (isSaved) {
      await unsavePost({ post_id: post.id });
    } else {
      await savePost({ post_id: post.id });
    }
  } catch (e) {
    console.warn('Save toggle failed', e);

    setSavedMap(prev => ({ ...prev, [post.id]: isSaved }));
  }
};

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#8900b9" />
      </View>
    );
  }

  if (!posts.length) {
    return (
      <View style={styles.center}>
        <Text style={{ color: 'white' }}>No posts found.</Text>
      </View>
    );
  }


  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 90, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        {posts.map((post) => {
          
          return (
          <View key={post.id?.toString() ?? Math.random().toString()} style={styles.card}>
            <View style={styles.cardHeader}>
              <Image
                source={{ uri: getAvatarUrl(post.profiles?.avatar_url) }}
                style={styles.avatar}
              />
              <Text style={styles.profileName}>{post.profiles?.username || 'Unknown'}</Text>
            </View>
            <TouchableWithoutFeedback onPress={() => handleDoubleTapLike(post.id, post.likes ?? 0)}>
              <Image
                source={{ uri: post.photo_url }}
                style={styles.image}
                resizeMode="cover"
              />
            </TouchableWithoutFeedback>
            <Text style={styles.bio}>{post.bio}</Text>
            <View style={{ flexDirection: 'row', backgroundColor: "transparent", top: -45, marginRight: 230 }}>
              {/* Like Button */}
              <TouchableOpacity onPress={() => handleLike(post.id, post.likes ?? 0)} style={{ marginRight: 20 }}>
                <Ionicons
                  name={likedPosts[post.id] ? 'heart' : 'heart-outline'}
                  size={28}
                  color={likedPosts[post.id] ? '#FF0000' : '#fff'}
                />
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 20, right: 16, top: 1 }}>
                {post.likes || 0}
              </Text>
              {/* Save Button */}
              <TouchableOpacity onPress={() => handleSave(post)}>
                <MaterialIcons
                  name={savedMap[post.id] ? 'bookmark' : 'bookmark-outline'}
                  size={28}
                  color={savedMap[post.id] ? '#8900b9' : '#fff'}
                />
              </TouchableOpacity>
            </View>
          </View>
        )})}
      </ScrollView>
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    marginTop: 80,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  center: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    marginTop: 20,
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
    height: '90%',
    borderRadius: 12,
    marginBottom: 16,
  },
  bio: {
    color: 'white',
    fontSize: 18,
    marginTop: 20,
    textAlign: 'center',
  },
  link: {
    color: '#8900b9',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 2,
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
});
