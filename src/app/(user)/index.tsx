import { ActivityIndicator, StyleSheet, Dimensions, Image } from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
// import Swiper from 'react-native-deck-swiper';

export default function TabOneScreen() {
  const router = useRouter();
  const { session, profile, isAdmin } = useAuth();

  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [swiperKey, setSwiperKey] = useState(0);
  const supabaseUrl = 'https://dnypqbxkdjvxgnxykhia.supabase.co';

  const getAvatarUrl = (avatarPath: string) => {
    if (!avatarPath) return 'https://ui-avatars.com/api/?name=User';
    if (avatarPath.startsWith('http')) return avatarPath;
    return `${supabaseUrl}/storage/v1/object/public/avatars/${avatarPath}`;
  };

  const cards = useMemo(() => {
    return posts.map((post, index) => ({
      ...post,
      uniqueKey: post.id ? `post-${post.id}` : `fallback-${index}`,
    }));
  }, [posts]);

  useEffect(() => {
  const fetchPosts = async () => {
    const { data, error } = await supabase
      .from('posts')
      .select('*, profiles(username, avatar_url)')
      .order('created_at', { ascending: false });
    if (!error) setPosts(data || []);
    setLoading(false);
  };

  fetchPosts(); // initial fetch

  const interval = setInterval(fetchPosts, 5000); // fetch every 5 seconds

  return () => clearInterval(interval); // cleanup on unmount
}, []);

  useEffect(() => {
    const fetchPosts = async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error) setPosts(data || []);
      setLoading(false);
    };
    fetchPosts();
  }, []);

  const resetSwiper = () => {
    setSwiperKey(prev => prev + 1); // Force Swiper re-render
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
      {/* <Swiper
        key={swiperKey}
        cards={cards}
        renderCard={(post) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Image
                source={{ uri: getAvatarUrl(post.profiles?.avatar_url) }}
                style={styles.avatar}
              />
              <Text style={styles.profileName}>{post.profiles?.username || 'Unknown'}</Text>
            </View>
            <Image
              source={{ uri: post.photo_url }}
              style={styles.image}
              resizeMode="cover"
            />
            <Text style={styles.bio}>{post.bio}</Text>
          </View>
        )}
        backgroundColor="black"
        cardIndex={0}
        stackSize={3}
        stackSeparation={15}
        showSecondCard={true}
        infinite={false} // disabled to avoid duplicate key issues
        disableTopSwipe
        disableBottomSwipe
        onSwipedLeft={() => { }}
        onSwipedRight={() => { }}
        onSwipedAll={resetSwiper}
      /> */}
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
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
    height: '92%',
    borderRadius: 12,
    marginBottom: 16,
  },
  bio: {
    color: 'white',
    fontSize: 18,
    marginBottom: 8,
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
