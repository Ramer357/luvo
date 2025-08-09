import React, { useEffect, useState } from 'react'
import { TouchableOpacity, Text, View, Image, TouchableWithoutFeedback, StyleSheet, Dimensions, Pressable, Modal, Animated as RNAnimated } from 'react-native'
import { supabase } from '@/lib/supabase'
import { Tables } from '@/types/types'
import * as Haptics from 'expo-haptics';
import { Entypo, Feather, FontAwesome, Ionicons, MaterialCommunityIcons, MaterialIcons, Octicons } from '@expo/vector-icons';
import Avatar from './Avatar';
import useSavePost, { useGetSaved, useUnSavePost } from '@/api/saved';
import { useAuth } from '@/providers/AuthProvider';
import Animated, { Extrapolation, FadeInUp, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming, useAnimatedGestureHandler, withRepeat, Easing, withSequence, withDelay } from 'react-native-reanimated';
import { useTheme } from '@react-navigation/native';
import UserComponent from './UserComponent';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import ImageViewer from 'react-native-image-zoom-viewer';
import { Gesture, GestureDetector, GestureHandlerRootView, PinchGestureHandler, type PinchGestureHandlerGestureEvent } from 'react-native-gesture-handler';
import { useHeartAnimation } from './useHeartAnimation';
import LottieView from 'lottie-react-native';
import Colors from '@/constants/Colors';

type Post = Tables<'posts'>;
type Profile = Tables<'profiles'>
type PostWithProfile = Post & { profiles: Profile };
type Reaction = {
  userId: string;
  avatarUrl: string;
  emoji: string;
};

type PostProps =
  {
    post: PostWithProfile,
    avatarSize: number,
    usernameFontSize: number,
    isSnatchCircle?: boolean,
    onReport?: () => void,
    onLikeAnimations?: () => void  // Add callback for parent animations
  }

const SCREEN_WIDTH = Dimensions.get('window').width;
const REACTIONS = [
  { key: 'love', icon: '😍' },
  { key: 'fire', icon: '🔥' },
  { key: 'skull', icon: '💀' },
  { key: 'laugh', icon: '😂' },
];
const containerSize = 40;
const itemSize = 40;

// Skeleton Loader Component
const PostSkeleton = () => {
  const shimmerAnimation = React.useRef(new RNAnimated.Value(0)).current;

  React.useEffect(() => {
    const shimmer = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(shimmerAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        RNAnimated.timing(shimmerAnimation, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    );
    shimmer.start();
    return () => shimmer.stop();
  }, []);

  const shimmerStyle = {
    opacity: shimmerAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 0.7],
    }),
  };

  return (
    <View style={styles.container}>
      <View style={styles.imageWrapper}>
        <RNAnimated.View style={[styles.skeletonImage, shimmerStyle]}>
          <LinearGradient
            colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </RNAnimated.View>
        
        {/* Skeleton Header */}
        <RNAnimated.View style={[styles.skeletonHeader, shimmerStyle]}>
          <LinearGradient
            colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </RNAnimated.View>

        {/* Skeleton Buttons */}
        <View style={styles.skeletonButtons}>
          <RNAnimated.View style={[styles.skeletonButton, shimmerStyle]}>
            <LinearGradient
              colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </RNAnimated.View>
          <RNAnimated.View style={[styles.skeletonButton, shimmerStyle]}>
            <LinearGradient
              colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </RNAnimated.View>
        </View>

        {/* Skeleton Caption */}
        <RNAnimated.View style={[styles.skeletonCaption, shimmerStyle]}>
          <LinearGradient
            colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </RNAnimated.View>
      </View>
    </View>
  );
};

const Post = ({ post, avatarSize, usernameFontSize, isSnatchCircle = false, onReport = () => { return; }, onLikeAnimations }: PostProps) => {
  const { session } = useAuth();

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [showMenu, setShowMenu] = useState<boolean>(false);
  const [reportModal, setReportModal] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);

  const { mutate: savePost } = useSavePost();
  const { mutate: unsavePost } = useUnSavePost();
  const { data: savedPosts } = useGetSaved();
  const isZooming = useSharedValue(false);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [reactionPopupVisible, setReactionPopupVisible] = useState(false);
  const { colors } = useTheme();
  const { showHeartAnimation, setShowHeartAnimation } = useHeartAnimation();
  const bounce = useSharedValue(1);
  const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);
  const [isZoomVisible, setIsZoomVisible] = useState(false);
  const reactionsToShow = reactions.length > 3 ? getRandomSubset(reactions, 3) : reactions;
  const username = post.profiles?.username || 'Unknown';
  const usernameLength = username.length;
  const useAbsolutePositions = reactionsToShow.length <= 3;
  const bounceStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bounce.value }],
  }));
  const supabaseUrl = 'https://dnypqbxkdjvxgnxykhia.supabase.co';
  const gradients: ReadonlyArray<readonly [string, string]> = [
    ['transparent', 'rgba(107, 0, 113, 0.35)'],
  ];
  const randomGradient = gradients[Math.floor(Math.random() * gradients.length)];
  const likeBounce = useSharedValue(1);

  // Shake and Purple Shadow Pulsation animation values
  const shakeX = useSharedValue(0);
  const shadowOpacity = useSharedValue(0.4);
  const shadowRadius = useSharedValue(10);

  const likeBounceStyle = useAnimatedStyle(() => ({
    transform: [{ scale: likeBounce.value }],
  }));

  const shakeAndShadowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
    shadowOpacity: shadowOpacity.value,
    shadowRadius: shadowRadius.value,
  }));

  const triggerLikeAnimations = () => {
    // Shake animation
    shakeX.value = withSequence(
      withTiming(8, { duration: 50 }),
      withTiming(-8, { duration: 50 }),
      withTiming(6, { duration: 50 }),
      withTiming(-6, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );

    // Purple shadow pulsation
    shadowOpacity.value = withSequence(
      withTiming(0.8, { duration: 100 }),
      withTiming(1.2, { duration: 150 }),
      withTiming(0.4, { duration: 300 })
    );
    
    shadowRadius.value = withSequence(
      withTiming(20, { duration: 100 }),
      withTiming(30, { duration: 150 }),
      withTiming(10, { duration: 300 })
    );

    // Trigger parent animations if callback provided
    if (onLikeAnimations) {
      onLikeAnimations();
    }
  };

  const animateLikeButton = () => {
    likeBounce.value = withSpring(1.3, {}, () => {
      likeBounce.value = withSpring(1);
    });
    triggerLikeAnimations();
  };

  const scale = useSharedValue(1);
  const margin = 18;

  function generatePositions(count: number) {
    const positions: { top: number; left: number }[] = [];
    while (positions.length < count) {
      const top = Math.random() * (containerSize - itemSize);
      const left = Math.random() * (containerSize - itemSize);

      // Check overlap with existing positions
      const overlapping = positions.some(pos =>
        Math.abs(pos.top - top) < itemSize + margin &&
        Math.abs(pos.left - left) < itemSize + margin
      );
      if (!overlapping) {
        positions.push({ top, left });
      }
    }
    return positions;
  }

  const calculateOffset = (username: string) => {
    const baseOffset = 15; // Minimum offset
    const maxOffset = 80;   // Maximum offset for very short names

    // More nuanced calculation based on username length ranges
    if (username.length <= 4) return maxOffset;           // Very short names: wide spacing
    if (username.length <= 8) return 50;                  // Short names: medium spacing  
    if (username.length <= 12) return 30;                 // Medium names: closer spacing
    if (username.length <= 16) return 20;                 // Long names: tight spacing
    return baseOffset;                                     // Very long names: minimum spacing
  };

  const dynamicOffset = calculateOffset(username);
  const positions = generatePositions(reactionsToShow.length);

  function getRandomSubset(arr: any, size: any) {
    const shuffled = arr.slice().sort(() => 0.5 - Math.random());
    return shuffled.slice(0, size);
  }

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

  async function fetchReactions() {
    const { data, error } = await supabase
      .from('post_reactions')
      .select(`
      user_id,
      reaction_key,
      profiles!post_reactions_user_id_fkey (
        avatar_url
      )
    `)
      .eq('post_id', post.id);

    if (error) return console.error(error);

    setReactions(
      data.map((r: any) => ({
        userId: r.user_id,
        avatarUrl: getAvatarUrl(r.profiles.avatar_url),
        emoji: REACTIONS.find(x => x.key === r.reaction_key)?.icon || '❤️',
      }))
    );
  }

  useEffect(() => {
    fetchReactions();
  }, [reactionPopupVisible]);

  useEffect(() => {
    const channel = supabase
      .channel(`reactions-${post.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'post_reactions',
          filter: `post_id=eq.${post.id}`,
        },
        () => {
          fetchReactions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [post.id]);

  const handleReaction = async (reactionKey: string) => {
    setReactionPopupVisible(false);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const userId = session?.user.id;
    if (!userId) return;

    try {
      // 1. Check if user has any reaction on this post already
      const { data: existingReaction, error: fetchError } = await (supabase as any)
        .from('post_reactions')
        .select('id, reaction_key')
        .eq('post_id', post.id)
        .eq('user_id', userId)
        .maybeSingle();

      if (fetchError) {
        console.error('Error fetching user reaction:', fetchError.message);
        return;
      }

      // 2. If user clicked the same reaction => delete reaction
      if (existingReaction && existingReaction.reaction_key === reactionKey) {
        // Delete reaction row
        const { error: deleteError } = await (supabase as any)
          .from('post_reactions')
          .delete()
          .eq('id', existingReaction.id);

        if (deleteError) {
          console.error('Error deleting reaction:', deleteError.message);
          return;
        }

        // Decrement the count in posts
        const { data, error: fetchCountError } = await supabase
          .from('posts')
          .select(reactionKey)
          .eq('id', post.id)
          .single();

        if (fetchCountError) {
          console.error('Error fetching reaction count:', fetchCountError.message);
          return;
        }

        if (!data || typeof data !== 'object' || 'error' in data) {
          console.error('Invalid data fetched:', data);
          return;
        }

        const typedData = data as Record<string, number>;
        const currentCount = typedData?.[reactionKey] ?? 0;

        const { error: updateError } = await supabase
          .from('posts')
          .update({ [reactionKey]: Math.max(currentCount - 1, 0) })
          .eq('id', post.id);

        if (updateError) {
          console.error('Error updating reaction count:', updateError.message);
        }

        return; // done with toggle off
      }

      // 3. If user has different reaction, update to new one
      if (existingReaction && existingReaction.reaction_key !== reactionKey) {
        // Update user's reaction key in post_reactions
        const { error: updateReactionError } = await (supabase as any)
          .from('post_reactions')
          .update({ reaction_key: reactionKey })
          .eq('id', existingReaction.id);

        if (updateReactionError) {
          console.error('Error updating user reaction:', updateReactionError.message);
          return;
        }

        // Decrement old reaction count
        const { data: oldData, error: oldCountError } = await supabase
          .from('posts')
          .select(existingReaction.reaction_key)
          .eq('id', post.id)
          .single();

        if (oldCountError) {
          console.error('Error fetching old reaction count:', oldCountError.message);
          return;
        }

        if (!oldData || typeof oldData !== 'object' || 'error' in oldData) {
          console.error('Invalid oldData:', oldData);
          return;  // or handle error accordingly
        }

        const oldTypedData = oldData as Record<string, number>;
        const oldCount = oldTypedData?.[existingReaction.reaction_key] ?? 0;

        // Increment new reaction count
        const { data: newData, error: newCountError } = await supabase
          .from('posts')
          .select(reactionKey)
          .eq('id', post.id)
          .single();

        if (newCountError) {
          console.error('Error fetching new reaction count:', newCountError.message);
          return;
        }

        if (!newData || typeof newData !== 'object' || 'error' in newData) {
          console.error('Invalid newData', newData);
          return;
        }

        const newTypedData = newData as Record<string, number>;
        const newCount = newTypedData?.[reactionKey] ?? 0;

        // Update both counts atomically (if your DB supports transactions)
        // Otherwise, do one after the other
        const { error: decrementError } = await supabase
          .from('posts')
          .update({ [existingReaction.reaction_key]: Math.max(oldCount - 1, 0) })
          .eq('id', post.id);

        if (decrementError) {
          console.error('Error decrementing old reaction count:', decrementError.message);
          return;
        }

        fetchReactions();

        const { error: incrementError } = await supabase
          .from('posts')
          .update({ [reactionKey]: newCount + 1 })
          .eq('id', post.id);

        if (incrementError) {
          console.error('Error incrementing new reaction count:', incrementError.message);
        }

        return;
      }

      // 4. If user has no reaction yet, insert new reaction
      if (!existingReaction) {
        const { error: insertError } = await (supabase as any)
          .from('post_reactions')
          .insert({
            post_id: post.id,
            user_id: userId,
            reaction_key: reactionKey,
          });

        if (insertError) {
          console.error('Error inserting user reaction:', insertError.message);
          return;
        }

        // Increment the reaction count
        const { data, error: fetchCountError } = await supabase
          .from('posts')
          .select(reactionKey)
          .eq('id', post.id)
          .single();

        if (fetchCountError) {
          console.error('Error fetching reaction count:', fetchCountError.message);
          return;
        }

        if (!data || typeof data !== 'object' || 'error' in data) {
          console.error('Invalid data', data);
          return;
        }

        const typedData = data as Record<string, number>;

        const currentCount = typedData?.[reactionKey] ?? 0;

        const { error: updateError } = await supabase
          .from('posts')
          .update({ [reactionKey]: currentCount + 1 })
          .eq('id', post.id);

        if (updateError) {
          console.error('Error updating reaction count:', updateError.message);
        }
      }
    } catch (err) {
      console.error('Unexpected error:', err);
    }

  };

  const fadedOutStyle = useAnimatedStyle(() => ({
    opacity: isZooming.value ? withTiming(0) : withTiming(1),
  }));

  useEffect(() => {
    fetchLikeStatus()
    fetchLikeCount()
    // Simulate loading time
    setTimeout(() => {
      setIsLoading(false);
    }, 1500);
  }, [])

  const floatY = useSharedValue(0);
  const floatX = useSharedValue(0);

  useEffect(() => {
    floatY.value = withRepeat(
      withTiming(-8, {
        duration: 2000,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true
    );

    floatX.value = withRepeat(
      withTiming(6, {
        duration: 3000,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateY: floatY.value },
        { translateX: floatX.value },
      ],
    };
  });

  const DOUBLE_TAP_DELAY = 300; // milliseconds
  let lastTap = 0;
  const handleDoubleTapLike = (postId: string, currentLikes: number | null) => {
    const now = Date.now();
    if (now - lastTap < DOUBLE_TAP_DELAY) {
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

  // Show skeleton while loading
  if (isLoading) {
    return <PostSkeleton />;
  }

  return (
    <Animated.View style={[styles.container, shakeAndShadowStyle]} entering={FadeInUp.delay(100)}>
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

          <BlurView intensity={45} tint="dark" style={[
            styles.topHeader,
            {
              left: dynamicOffset,
              right: dynamicOffset
            }
          ]}>
            <View style={styles.topLeft}>
              <UserComponent user={post.profiles} avatarSize={avatarSize} usernameFontSize={usernameFontSize} />
            </View>
            <View style={styles.topRight}>
              <Pressable onPress={() => setShowMenu((prev) => !prev)}>
                <Entypo name='dots-three-horizontal' size={15} color={'white'} />
              </Pressable>

              {showMenu && (
                <View style={{ backgroundColor: colors.background, padding: 8, borderRadius: 10, }}>
                  <Pressable onPress={() => { onReport(); setShowMenu(false) }} style={({ pressed }) => [{ backgroundColor: pressed ? colors.cardElement : colors.card, padding: 8, borderRadius: 8 }]} >
                    <Text style={{ fontSize: 16 }}><Octicons size={16} color={'red'} name='report' /> Report Post</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </BlurView>
       
          {isSnatchCircle && (
            <BlurView intensity={45} tint="dark" style={styles.circleExclusive}>
              <Text style={{ fontSize: 12, color: colors.text }}><FontAwesome name='lock' size={12} color={'gold'} />  CIRCLE EXCLUSIVE</Text>
            </BlurView>
          )}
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
          <Animated.View style={[styles.bottomRight, fadedOutStyle]}>
            <View style={styles.bottomRight}>
              <View style={styles.iconWithLabel}>

                <TouchableOpacity
                  onPress={toggleLike}
                  onLongPress={() => setReactionPopupVisible(true)}
                  style={styles.saveButton}
                >
                  <View style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center' }}>
                    {showHeartAnimation ? (
                      <LottieView
                        source={require('@assets/animations/likeanimation.json')}
                        autoPlay
                        loop={false}
                        style={{
                          width: 80,
                          height: 80,
                          position: 'absolute',
                        }}
                      />
                    ) : (
                      <Animated.View style={likeBounceStyle}>
                        <MaterialCommunityIcons
                          name="heart"
                          size={32}
                          color={liked ? '#FF3144' : 'white'}
                        />
                      </Animated.View>
                    )}
                  </View>

                </TouchableOpacity>
                <Text style={styles.iconLabel}>{likeCount}</Text>
              </View>
              <TouchableOpacity onPress={() => handleSave(post)} style={styles.saveButton}>
                <MaterialIcons
                  name={savedPosts?.some(p => p.post_id === post.id) ? 'bookmark' : 'bookmark-outline'}
                  size={28}
                  color="#fff"
                />
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Static reaction bar */}
          <Animated.View style={[styles.reactionsContainer, styles.relativeContainer, fadedOutStyle]} pointerEvents="box-none">
            {reactionsToShow.map(({ userId, avatarUrl, emoji }: Reaction, i: number) => (
              <Animated.View
                key={userId}
                style={[
                  styles.reactionItem,
                  {
                    position: 'absolute',
                    top: positions[i].top,
                    left: positions[i].left,
                  },
                  animatedStyle,
                ]}
              >
                <Image source={{ uri: avatarUrl }} style={styles.reactionAvatar} />
                <View style={styles.emojiOverlay}>
                  <Text style={styles.emojiText}>{emoji}</Text>
                </View>
              </Animated.View>

            ))}
          </Animated.View>
          {/* Caption & time */}
          <Animated.View style={[styles.bottomContainer, fadedOutStyle]} pointerEvents="box-none">
            <BlurView intensity={45} tint="dark" style={styles.captionBox}>
              {post.caption ? (
                <Text style={[styles.caption, { maxWidth: 150 }]}>{post.caption}</Text>
              ) : null}
              <Text style={styles.time}>{timeSince(post.created_at)}</Text>
            </BlurView>
          </Animated.View>
        </View>
      </TouchableWithoutFeedback>
      {reactionPopupVisible && (
        <Pressable
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9999,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'transparent', // optional: slight dark overlay
          }}
          onPress={() => setReactionPopupVisible(false)}
        >
          <View
            style={{
              backgroundColor: '#222',
              borderRadius: 40,
              padding: 20,
              flexDirection: 'row',
              justifyContent: 'space-around',
              alignItems: 'center',
              minWidth: '55%',
              height: '15%',
              top: 110,
              left: 20
            }}
            // Prevent closing when pressing inside the popup
            onStartShouldSetResponder={() => true}
            onTouchEnd={e => e.stopPropagation()}
          >
            {REACTIONS.map(r => (
              <TouchableOpacity key={r.key} onPress={() => handleReaction(r.key)}>
                <Text style={{ fontSize: 28 }}>{r.icon}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 380,
    marginBottom: 0,
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  
  // Skeleton loader styles
  skeletonImage: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  skeletonHeader: {
    position: 'absolute',
    top: 14,
    left: 20,
    right: 20,
    height: 75,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  skeletonButtons: {
    position: 'absolute',
    bottom: 14,
    right: 8,
    alignItems: 'center',
    gap: 16,
  },
  skeletonButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  skeletonCaption: {
    position: 'absolute',
    bottom: 12,
    left: 10,
    width: 150,
    height: 60,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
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
    width: 350,
    height: 600,
    marginTop: 40,
    borderRadius: 30,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    height: 100,
    width: '100%',
  },
  topHeader: {
    position: 'absolute',
    top: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 40,
    overflow: 'hidden',
    height: 75,
  },
  topLeft: {
    backgroundColor: 'transparent',
    position: 'absolute',
    top: 16,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bottomRight: {
    position: 'absolute',
    bottom: 14,
    right: 8,
    alignItems: 'center',
    gap: 16,
  },
  topRight: {
    position: 'absolute',
    top: 33,
    right: 40,
    alignItems: 'flex-end'
  },
  saveButton: {
    padding: 6,
    backgroundColor: "transparent",
    zIndex: 999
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
  reactionsContainer: {
    position: 'relative',
    left: 190,
    top: -20,
    width: containerSize,
    height: containerSize,
    backgroundColor: 'transparent',
    paddingHorizontal: 12,
    marginTop: -44,
  },
  reactionItem: {
    width: itemSize,
    height: itemSize,
    marginRight: 12,
    marginBottom: 12,
  },

  reactionAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
    zIndex: 100,
  },

  emojiOverlay: {
    position: 'absolute',
    top: -14,
    right: -4,
    backgroundColor: 'white',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 1,
    zIndex: 100
  },

  emojiText: {
    fontSize: 12,
    zIndex: 100,
  },
  relativeContainer: {
    position: 'relative',
    height: 40,
  },
  circleExclusive: {
    position: 'absolute',
    top: 55,
    left: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 24,
    overflow: 'hidden',
  },
});

export default Post