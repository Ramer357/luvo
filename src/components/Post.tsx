import React, { useEffect, useState } from 'react'
import { TouchableOpacity, Text, View, Image, TouchableWithoutFeedback, StyleSheet, Dimensions, Pressable, Modal } from 'react-native'
import { supabase } from '@/lib/supabase'
import { Tables } from '@/types/types'
import * as Haptics from 'expo-haptics';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import Avatar from './Avatar';
import useSavePost, { useGetSaved, useUnSavePost } from '@/api/saved';
import { useAuth } from '@/providers/AuthProvider';
import Animated, { Extrapolation, FadeInUp, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming, useAnimatedGestureHandler } from 'react-native-reanimated';
import { useTheme } from '@react-navigation/native';
import UserComponent from './UserComponent';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import ImageViewer from 'react-native-image-zoom-viewer';
import { Gesture, GestureDetector, GestureHandlerRootView, PinchGestureHandler, type PinchGestureHandlerGestureEvent } from 'react-native-gesture-handler';
import { useHeartAnimation } from './useHeartAnimation';
import LottieView from 'lottie-react-native';

type Post = Tables<'posts'>;
type Profile = Tables<'profiles'>
type PostWithProfile = Post & { profiles: Profile };


const SCREEN_WIDTH = Dimensions.get('window').width;

const Post = ({ post, avatarSize, usernameFontSize }: { post: PostWithProfile, avatarSize: number, usernameFontSize: number }) => {
  const { session } = useAuth();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const { mutate: savePost } = useSavePost();
  const { mutate: unsavePost } = useUnSavePost();
  const { data: savedPosts } = useGetSaved();
  const isZooming = useSharedValue(false);
  const { colors } = useTheme();
  const { showHeartAnimation, setShowHeartAnimation } = useHeartAnimation();
  const bounce = useSharedValue(1);
  const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);
  const [isZoomVisible, setIsZoomVisible] = useState(false);
  const bounceStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bounce.value }],
  }));
  const supabaseUrl = 'https://dnypqbxkdjvxgnxykhia.supabase.co';
  const gradients: ReadonlyArray<readonly [string, string]> = [
    ['transparent', 'rgba(107, 0, 113, 0.35)'],
  ];
  const randomGradient = gradients[Math.floor(Math.random() * gradients.length)];
  const likeBounce = useSharedValue(1);

  const likeBounceStyle = useAnimatedStyle(() => ({
    transform: [{ scale: likeBounce.value }],
  }));

  const animateLikeButton = () => {
    likeBounce.value = withSpring(1.3, {}, () => {
      likeBounce.value = withSpring(1);
    });
  };
  const scale = useSharedValue(1);


  // Import the correct type at the top of your file:
  // import { PinchGestureHandlerGestureEvent } from 'react-native-gesture-handler';

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = e.scale;
      isZooming.value = true;
    })
    .onEnd(() => {
      scale.value = withTiming(1, { duration: 200 });
      isZooming.value = false;
    });

  const animatedImageStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
      position: isZooming.value ? 'absolute' : 'relative',
      zIndex: isZooming.value ? 999 : 0,
      top: isZooming.value ? 0 : undefined,
      left: isZooming.value ? 0 : undefined,
      right: isZooming.value ? 0 : undefined,
      bottom: isZooming.value ? 0 : undefined,
    };
  });

  const fadedOutStyle = useAnimatedStyle(() => ({
    opacity: isZooming.value ? withTiming(0) : withTiming(1),
  }));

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
    if (!data) return;
    setLiked(data?.length > 0 ? true : false);
  }

  const fetchLikeCount = async () => {
    const { data: count, error } = await supabase.from('posts').select('likes_count').eq('id', post.id).single();
    if (error) return console.error("Error fetching like count!");
    setLikeCount(count.likes_count || 0);
  }

  const toggleLike = async () => {
    const wasLiked = liked;

    if (wasLiked) {
      setLikeCount(likeCount - 1);
      try {
        await supabase
          .from('likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', session?.user.id ?? '');
      } catch (e) {
        console.log(e);
        setLikeCount(likeCount + 1);
      }
    } else {
      setLikeCount(likeCount + 1);
      setShowHeartAnimation(true);

      try {
        await supabase.from('likes').insert([
          {
            post_id: post.id,
            user_id: session?.user.id ?? '',
          },
        ]);
        // HAPTIC FEEDBACK ONLY WHEN LIKED
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (e) {
        console.log(e);
        setLikeCount(likeCount - 1);
      }
    }

    setLiked(!wasLiked);
    animateLikeButton();
    fetchLikeCount();
  };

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
  const getAvatarUrl = (avatarPath: string) => {
    if (!avatarPath) return 'https://ui-avatars.com/api/?name=User';
    if (avatarPath.startsWith('http')) return avatarPath;
    return `${supabaseUrl}/storage/v1/object/public/avatars/${avatarPath}`;
  };

  // State for post image error
  const [imageError, setImageError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const photoUri = post?.photo_url || '';

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={styles.container}>
        <TouchableWithoutFeedback
          onPress={() => {
            handleDoubleTapLike(post.id, post.likes_count);
            bounce.value = withSpring(0.95, {}, () => {
              bounce.value = withSpring(1);
            });
          }}
        >
          <View style={styles.imageWrapper}>
            <GestureDetector gesture={pinchGesture}>
              <Animated.View style={{ flex: 1 }}>
                <Animated.Image
                  source={{ uri: photoUri }}
                  style={[styles.image, bounceStyle, animatedImageStyle]}
                  resizeMode="cover"
                />
              </Animated.View>
            </GestureDetector>
            <Modal
              visible={isZoomVisible}
              onRequestClose={() => setIsZoomVisible(false)}
              transparent={true}
              style={{ margin: 0, backgroundColor: 'black' }}
            >
              <ImageViewer
                imageUrls={[{ url: photoUri }]}
                enableSwipeDown
                onSwipeDown={() => setIsZoomVisible(false)}
                backgroundColor="black"
                renderIndicator={() => <></>}
                saveToLocalByLongPress={false}
              />
            </Modal>


            {/* Gradient for caption area
            <AnimatedLinearGradient
              colors={randomGradient}
              style={[styles.gradient, fadedOutStyle]}
            /> */}

            {/* Avatar + Username */}
            {/* <Animated.View style={[styles.topLeft, fadedOutStyle]}>
              <View style={styles.topLeft}>
                {!avatarError && post.profiles?.avatar_url ? (
                  <Image
                    source={{ uri: getAvatarUrl(post.profiles?.avatar_url) }}
                    style={styles.avatar}
                    onError={() => setAvatarError(true)}
                  />
                ) : (
                  <Ionicons name="person-circle-outline" size={36} color="#aaa" />
                )}
                <Text style={styles.username}>{post?.profiles?.username || 'Unknown'}</Text>
              </View>
            </Animated.View> */}
            <View style={styles.topLeft}>
              <UserComponent user={post.profiles} avatarSize={avatarSize} usernameFontSize={usernameFontSize} />
            </View>

            {showHeartAnimation && (
              <LottieView
                source={require('@assets/animations/heartsAnimation.json')}
                autoPlay
                loop={false}
                onAnimationFinish={() => setShowHeartAnimation(false)}
                style={{
                  position: 'absolute',
                  width: 420,
                  height: 420,
                  left: -25,
                  top: 80,
                  zIndex: 100,
                }}
              />
            )}

            {/* Like + Save */}
            <Animated.View style={[styles.topRight, fadedOutStyle]}>
              <View style={styles.topRight}>
                <View style={styles.iconWithLabel}>
                  <TouchableOpacity onPress={toggleLike} style={styles.iconButton}>
                    <Animated.View style={likeBounceStyle}>
                      <MaterialCommunityIcons
                        name="heart"
                        size={30}
                        color={liked ? 'red' : 'white'}
                      />
                    </Animated.View>
                  </TouchableOpacity>
                  <Text style={styles.iconLabel}>{likeCount}</Text>
                </View>
                <TouchableOpacity onPress={() => handleSave(post)} style={styles.iconButton}>
                  <MaterialIcons
                    name={savedPosts?.some(p => p.post_id === post.id) ? 'bookmark' : 'bookmark-outline'}
                    size={28}
                    color="#fff"
                  />
                </TouchableOpacity>
              </View>
            </Animated.View>

            {/* Caption & time */}
            <Animated.View style={[styles.bottomContainer, fadedOutStyle]}>
              <BlurView intensity={45} tint="dark" style={styles.captionBox}>
                {post.caption ? (
                  <Text style={styles.caption}>{post.caption}</Text>
                ) : null}
                <Text style={styles.time}>{timeSince(post.created_at)}</Text>
              </BlurView>
            </Animated.View>
          </View>
        </TouchableWithoutFeedback>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    width: SCREEN_WIDTH,
    marginBottom: 0,
  },
  cardHeader: {
    alignItems: 'center',
    position: 'absolute',
    marginTop: 30,
    left: 30,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  imageWrapper: {
    position: 'relative',
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 1.25,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    height: 100,
    width: '100%',
  },
  topLeft: {
    backgroundColor: 'transparent',
    position: 'absolute',
    top: 14,
    left: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topRight: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    alignItems: 'flex-end',
    gap: 16,
  },
  iconButton: {
    padding: 6,
    backgroundColor: "transparent",
    zIndex: 50
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#333',
  },
  username: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  bottom: {
    position: 'absolute',
    bottom: 14,
    left: 7,
    right: 14,
  },
  caption: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 4,
  },
  time: {
    color: 'white',
    fontSize: 13,
  },
  iconWithLabel: {
    alignItems: 'center',
  },
  iconLabel: {
    color: '#fff',
    fontSize: 14,
    marginTop: 2,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 12,
    left: 10,
    right: 10,
    alignItems: 'flex-start',
    zIndex: 5,
  },
  captionBox: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
});


export default Post
