import React, { useEffect, useState } from 'react'
import { TouchableOpacity, Text, View, Image, TouchableWithoutFeedback, StyleSheet, Dimensions, Pressable } from 'react-native'
import { supabase } from '@/lib/supabase'
import { Tables } from '@/types/types'
import * as Haptics from 'expo-haptics';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import Avatar from './Avatar';
import useSavePost, { useGetSaved, useUnSavePost } from '@/api/saved';
import { useAuth } from '@/providers/AuthProvider';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '@react-navigation/native';
import UserComponent from './UserComponent';

type Post = Tables<'posts'>;
type Profile = Tables<'profiles'>
type PostWithProfile = Post & { profiles: Profile };


const Post = ({post} :{post : PostWithProfile}) => {
  const {session} = useAuth();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const {mutate: savePost} = useSavePost();
  const {mutate: unsavePost} = useUnSavePost();
  const {data: savedPosts} = useGetSaved();
  const {colors} = useTheme();
  

  useEffect(() => {
      fetchLikeStatus()
      fetchLikeCount()
  }, [])

  useEffect(() => {
    likedAnim.value = liked ? 1 : 0;
  }, [liked]);

  // if(!session) return <Text>No session found!</Text>;

  const DOUBLE_TAP_DELAY = 300; // milliseconds
  let lastTap = 0;
  const handleDoubleTapLike = (postId: string, currentLikes: number | null) => {
    const now = Date.now();
    if (now - lastTap < DOUBLE_TAP_DELAY) {
      // triggerHeartAnimation(); // show animation
      toggleLike();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    lastTap = now;
  };

  const fetchLikeStatus = async () => {
    const { data, error } = await supabase
      .from('likes')
      .select('id')
      .eq('post_id', post.id)
      .eq('user_id', session?.user.id ?? '');
    if(!data) return;
    setLiked(data?.length > 0 ? true : false);
  }

  const fetchLikeCount = async () => {
    const { data: count, error } = await supabase.from('posts').select('likes_count').eq('id', post.id).single();
    if(error) return console.error("Error fetching like count!");
    setLikeCount(count.likes_count || 0);
  }

  const toggleLike = async () => {
    if (liked) {
      setLikeCount(likeCount-1);
      try{
       await supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', session?.user.id ?? '');
      }
      catch(e){
        console.log(e);
        setLikeCount(likeCount+1);
      }
      
    } else {
      setLikeCount(likeCount+1);
      try{
        await supabase.from('likes').insert([
          {
            post_id: post.id,
            user_id: session?.user.id ?? '',
          },
        ])
      }catch(e){
        console.log(e);
        setLikeCount(likeCount-1);
      }

    }

    setLiked(!liked);
    fetchLikeCount();
  }

  const likedAnim = useSharedValue(liked ? 1 : 0);

  const outlineStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: interpolate(likedAnim.value, [0, 1], [1, 0], Extrapolation.CLAMP),
        },
      ],
    };
  });

  const fillStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: likedAnim.value,
        },
      ],
      opacity: likedAnim.value,
    };
  });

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
  const handleSave = async (post: any) => {
    const isSaved = savedPosts?.some(item => item.post_id === post.id);
    try {
      if (isSaved) {
        await unsavePost({ post_id: post.id });
      } else {
        await savePost({ post_id: post.id });
      }
    } catch (e) {
      console.warn('Save toggle failed', e);
    }
  };

  return (
      <View key={post.id?.toString() ?? Math.random().toString()} style={styles.card}>
        <View style={styles.cardHeader}>
            {/* <Avatar
              size={64}
              url={post.profiles.avatar_url || ''}
              showButton={false}
              onUpload={() => {}}
            />
          <Text style={styles.profileName}>{post.profiles?.username || 'Unknown'}</Text> */}
          <UserComponent user={post.profiles} />
        </View>
        <TouchableWithoutFeedback onPress={() => handleDoubleTapLike(post.id, post.likes_count ?? 0)}>
          <Image
            source={{ uri: post.photo_url || ''}}
            style={styles.image}
            resizeMode="cover"
          />
        </TouchableWithoutFeedback>
        <Text style={styles.caption}>{post.caption}</Text>
        <View style={{ flexDirection: 'row', backgroundColor: "transparent", top: -53, marginRight: 270 }}>


          {/* Like Button */}
          <Pressable
            onPress={() => {
              likedAnim.value = withSpring(likedAnim.value ? 0 : 1);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              toggleLike();
            }}
            style={{ marginRight: 20 }}
          >
          <Animated.View style={[StyleSheet.absoluteFillObject, outlineStyle]}>
            <MaterialCommunityIcons
              name={"heart-outline"}
              size={32}
              color={'white'}
            />
          </Animated.View>

          <Animated.View style={fillStyle}>
            <MaterialCommunityIcons name={"heart"} size={32} color={"red"} />
          </Animated.View>
          </Pressable>

          <Text style={{ color: '#fff', fontSize: 20, right: 16, top: 1 }}>
            {likeCount || 0}
          </Text>


          {/* Save Button */}
          <TouchableOpacity onPress={() => handleSave(post)}>
            <MaterialIcons
              name={savedPosts?.some(item => item.post_id === post.id) ? 'bookmark' : 'bookmark-outline'}
              size={28}
              color={savedPosts?.some(item => item.post_id === post.id) ? '#8900b9' : '#fff'}
            />
          </TouchableOpacity>
        </View>
        <Text style={styles.timeText}>{timeSince(post.created_at)}</Text>
      </View>
  )
}
const {width} = Dimensions.get('window');
const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    marginBottom: 30,
    backgroundColor: '#222',
    borderRadius: 16,
    alignItems: 'center',
    padding: 20,
    width: width * 1,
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
  caption: {
    color: 'white',
    fontSize: 18,
    marginTop: 25,
    alignSelf: "flex-start"
  },
  link: {
    color: '#8900b9',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 2,
  },
  cardHeader: {
    alignItems: 'center',
    position: 'absolute',
    marginTop: 30,
    left: 20,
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
})

export default Post
