import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { TouchableOpacity, Text, View, Image, TouchableWithoutFeedback, StyleSheet, Dimensions, Pressable, Modal, Animated as RNAnimated, ScrollView } from 'react-native'
import { supabase } from '@/lib/supabase'
import { Tables } from '@/types/types'
import * as Haptics from 'expo-haptics';
import { Entypo, Feather, FontAwesome, FontAwesome5, FontAwesome6, Ionicons, MaterialCommunityIcons, MaterialIcons, Octicons } from '@expo/vector-icons';
import Avatar from './Avatar';
import useSavePost, { useGetSaved, useUnSavePost } from '@/api/saved';
import { useAuth } from '@/providers/AuthProvider';
import Animated, { Extrapolation, FadeInUp, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming, withRepeat, Easing, withSequence, withDelay, FadeIn, FadeOut, FadeOutDown, runOnJS } from 'react-native-reanimated';
import { useTheme } from '@react-navigation/native';
import UserComponent from './UserComponent';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import ImageViewer from 'react-native-image-zoom-viewer';
import { Gesture, GestureDetector, GestureHandlerRootView, PinchGestureHandler, type PinchGestureHandlerGestureEvent } from 'react-native-gesture-handler';
import { useHeartAnimation } from './useHeartAnimation';
import LottieView from 'lottie-react-native';
import Colors from '@/constants/Colors';
import { NotificationHelpers, NotificationService } from '@/api/notificationAPI';
import { router } from 'expo-router';
import { Share, Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';


type Post = Tables<'posts'>;
type Profile = Tables<'profiles'>
type ShortProfile = {
  id: string,
  username: string,
  avatar_url: string | null,
  influence_score: number | null,
} | null
type PostWithProfile = Post & {
  profiles: ShortProfile;
  location_name?: string | null;
  // Optional fields used in the component - added to satisfy type checks
  isStar?: boolean;
  star_id?: string | null;
  user?: any;
};
type Reaction = {
  id: string;
  userId: string;
  avatarUrl: string;
  emoji: string;
};

type PostProps =
  {
    post: PostWithProfile,
    avatarSize?: number,
    usernameFontSize?: number,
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
const containerSize = 120;
const itemSize = 36;
const margin = 12;

const supabaseUrl = 'https://dnypqbxkdjvxgnxykhia.supabase.co';

function formatCount(n: number): string {
  if (n < 1000) return n.toString();
  if (n < 1_000_000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'K';
  return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + 'M';
}

const getTypeColor = (type: string) => {
  switch (type) {
    case 'top': return '#FF6B6B';
    case 'bottom': return '#4ECDC4';
    case 'shoes': return '#45B7D1';
    case 'other': return '#FFA07A';
    default: return 'rgba(106, 0, 205, 1)';
  }
};


// Add this component after the OutfitPartsInlineMenu component
const ProductDetailsModal = ({
  visible,
  onClose,
  product
}: {
  visible: boolean;
  onClose: () => void;
  product: any;
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    if (product?.link) {
      await Clipboard.setStringAsync(product.link);
      setCopied(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out this ${product?.title || 'item'}: ${product?.link || ''}`,
        url: product?.link,
        title: product?.title,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleBuyNow = () => {
    if (product?.link) {
      Linking.openURL(product.link);
    }
  };

  if (!visible || !product) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <Pressable style={styles.productModalOverlay} onPress={onClose}>
        <Animated.View
          style={styles.productModalContainer}
          entering={FadeInUp.springify()}
          exiting={FadeOutDown.duration(200)}
        >
          <BlurView intensity={30} tint="dark" style={styles.productModalBlur}>
            <LinearGradient
              colors={[
                'rgba(137, 0, 185, 0.4)',
                'rgba(255, 255, 255, 0.1)',
                'rgba(0, 0, 0, 0.3)'
              ]}
              style={StyleSheet.absoluteFill}
            />

            {/* Header */}
            <View style={styles.productModalHeader}>
              <Text style={styles.productModalTitle}>Product Details</Text>
              <Pressable onPress={onClose} style={styles.productModalClose}>
                <Ionicons name="close" size={24} color="white" />
              </Pressable>
            </View>

            <ScrollView style={styles.productModalContent} showsVerticalScrollIndicator={false}>
              {/* Product Image */}
              {product.image && (
                <View style={styles.productImageContainer}>
                  <Image
                    source={{ uri: product.image }}
                    style={styles.productModalImage}
                    resizeMode="cover"
                  />
                </View>
              )}

              {/* Product Info */}
              <View style={styles.productInfo}>
                <Text style={styles.productTitle}>{product.title || 'Untitled Item'}</Text>

                {product.brand && (
                  <View style={styles.productBrandContainer}>
                    <MaterialCommunityIcons name="store" size={16} color="white" />
                    <Text style={styles.productBrand}>{product.brand}</Text>
                  </View>
                )}

                {/* Product Type Tag */}
                <View style={styles.productTypeContainer}>
                  <View style={[styles.productTypeTag, { backgroundColor: getTypeColor(guessType(product.title)) }]}>
                    <Text style={styles.productTypeText}>{product.type || 'other'}</Text>
                  </View>
                </View>

                {/* Product Description */}
                <View style={styles.productDescription}>
                  <Text style={styles.productDescriptionTitle}>Details</Text>
                  <Text style={styles.productDescriptionText}>
                    {product.description || 'A stylish piece from your favorite outfit collection.'}
                  </Text>
                </View>

                {/* Additional Tags */}
                <View style={styles.productTags}>
                  <Text style={styles.productTagsTitle}>Tags</Text>
                  <View style={styles.productTagsContainer}>
                    <View style={styles.productTag}>
                      <Text style={styles.productTagText}>#{product.type || 'fashion'}</Text>
                    </View>
                    <View style={styles.productTag}>
                      <Text style={styles.productTagText}>#outfit</Text>
                    </View>
                    <View style={styles.productTag}>
                      <Text style={styles.productTagText}>#style</Text>
                    </View>
                    {product.brand && (
                      <View style={styles.productTag}>
                        <Text style={styles.productTagText}>#{product.brand.toLowerCase()}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </ScrollView>

            {/* Action Buttons */}
            <View style={styles.productModalActions}>
              {/* Share and Copy Row */}
              <View style={styles.productActionRow}>
                <Pressable onPress={handleShare} style={styles.productActionButton}>
                  <Feather name="share" size={20} color="white" />
                  <Text style={styles.productActionText}>Share</Text>
                </Pressable>

                <Pressable onPress={handleCopyLink} style={styles.productActionButton}>
                  <MaterialCommunityIcons
                    name={copied ? "check" : "content-copy"}
                    size={20}
                    color={copied ? "#4CAF50" : "white"}
                  />
                  <Text style={[styles.productActionText, { color: copied ? "#4CAF50" : "white" }]}>
                    {copied ? "Copied!" : "Copy Link"}
                  </Text>
                </Pressable>
              </View>

              {/* Buy Now Button */}
              {product.link && (
                <Pressable onPress={handleBuyNow} style={styles.buyNowButton}>
                  <LinearGradient
                    colors={['#8900b9', '#d946ef']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.buyNowGradient}
                  >
                    <MaterialCommunityIcons name="shopping" size={24} color="white" />
                    <Text style={styles.buyNowText}>Buy Now</Text>
                  </LinearGradient>
                </Pressable>
              )}
            </View>
          </BlurView>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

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

const IndividualReaction = ({
  userId,
  avatarUrl,
  emoji,
  position,
  index,
  onRemove
}: {
  userId: string;
  avatarUrl: string;
  emoji: string;
  position: { top: number; left: number };
  index: number;
  onRemove: () => void;
}) => {
  // Individual animation values for each reaction
  const floatY = useSharedValue(0);
  const floatX = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);

  useEffect(() => {
    // Entry animation - immediate appearance
    opacity.value = withSpring(1, { duration: 300 });
    scale.value = withSequence(
      withSpring(1.3, { duration: 200 }),
      withSpring(1, { duration: 200 })
    );

    // Unique floating pattern for each reaction
    const randomYDuration = 1800 + (index * 200) + Math.random() * 800;
    const randomXDuration = 2200 + (index * 150) + Math.random() * 600;
    const randomYDirection = index % 2 === 0 ? 1 : -1;
    const randomXDirection = index % 3 === 0 ? 1 : -1;
    const yIntensity = 4 + (index * 2) + Math.random() * 6;
    const xIntensity = 3 + (index * 1.5) + Math.random() * 4;

    // Start floating animations with unique patterns
    floatY.value = withRepeat(
      withTiming(-yIntensity * randomYDirection, {
        duration: randomYDuration,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true
    );

    floatX.value = withRepeat(
      withTiming(xIntensity * randomXDirection, {
        duration: randomXDuration,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true
    );
  }, []);

  // Enhanced pinch gesture for removal
  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      'worklet';
      scale.value = e.scale;

      // Fade out as the user pinches smaller
      if (e.scale < 0.8) {
        opacity.value = 0.5 + (e.scale * 0.5); // Gradually fade as pinching
      } else {
        opacity.value = 1;
      }
    })
    .onEnd((e) => {
      'worklet';
      if (e.scale < 0.6) { // Reduced threshold for easier removal
        // If pinched small enough, fade out and remove
        opacity.value = withTiming(0, { duration: 200 });
        scale.value = withTiming(0, { duration: 200 }, (finished) => {
          if (finished) {
            // Call remove function after animation
            runOnJS(onRemove)();
          }
        });
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
      } else {
        // Return to normal size and opacity
        scale.value = withSpring(1, { duration: 300 });
        opacity.value = withSpring(1, { duration: 300 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateY: floatY.value },
        { translateX: floatX.value },
        { scale: scale.value },
      ],
      opacity: opacity.value,
    };
  });

  const getAvatarUrl = (avatarPath: string) => {
    if (!avatarPath) return 'https://ui-avatars.com/api/?name=User';
    if (avatarPath.startsWith('http')) return avatarPath;
    return `${supabaseUrl}/storage/v1/object/public/avatars/${avatarPath}`;
  };

  return (
    <GestureDetector gesture={pinchGesture}>
      <Animated.View
        style={[
          styles.reactionItem,
          {
            position: 'absolute',
            top: position.top,
            left: position.left,
          },
          animatedStyle,
        ]}
      >
        <Image
          source={{ uri: getAvatarUrl(avatarUrl) }}
          style={styles.reactionAvatar}
          onError={() => console.log('Avatar failed to load:', avatarUrl)}
        />
        <View style={styles.emojiOverlay}>
          <Text style={styles.emojiText}>{emoji}</Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
};

function guessType(title: string) {
  const t = title.toLowerCase();
  if (t.includes('shoe') || t.includes('sneaker') || t.includes('boot') || t.includes('air jordan') || t.includes('air force')) return 'shoes';
  if (t.includes('pant') || t.includes('jean') || t.includes('shorts') || t.includes('skirt')) return 'bottom';
  if (t.includes('shirt') || t.includes('tee') || t.includes('top') || t.includes('hoodie') || t.includes('jacket') || t.includes('short-sleeved')) return 'top';
  return 'other';
}

function extractBrandFromLink(link: string) {
  try {
    const url = new URL(link);
    const hostname = url.hostname;

    if (hostname.includes('nike.com')) return 'Nike';
    if (hostname.includes('adidas.com')) return 'Adidas';
    if (hostname.includes('amazon.com')) return 'Amazon';
    if (hostname.includes('zara.com')) return 'Zara';
    if (hostname.includes('hm.com')) return 'H&M';
    if (hostname.includes('uniqlo.com')) return 'Uniqlo';
    if (hostname.includes('gap.com')) return 'Gap';
    if (hostname.includes('target.com')) return 'Target';

    // Extract domain name as fallback
    return hostname.replace('www.', '').split('.')[0].charAt(0).toUpperCase() + hostname.replace('www.', '').split('.')[0].slice(1);
  } catch {
    return 'Shop';
  }
}
// Add this component inside your Post component, after the main container
// Update this component to accept props
const OutfitPartsInlineMenu = ({
  menuHeight,
  menuOpacity,
  showOutfitPartsMenu,
  outfitParts,
  closeOutfitPartsMenu,
  post,
  setSelectedProduct,
  setShowProductDetails
}: {
  menuHeight: any;
  menuOpacity: any;
  showOutfitPartsMenu: boolean;
  outfitParts: any[];
  closeOutfitPartsMenu: () => void;
  post: PostWithProfile;
  setSelectedProduct: (product: any) => void;
  setShowProductDetails: (show: boolean) => void;
}) => {
  const animatedStyle = useAnimatedStyle(() => ({
    height: menuHeight.value,
    opacity: menuOpacity.value,
  }));

  if (!showOutfitPartsMenu) return null;

  return (
    <Animated.View style={[styles.inlineMenuContainer, animatedStyle]}>
      <BlurView intensity={35} tint="dark" style={styles.inlineMenuBlur}>
        <LinearGradient
          colors={[
            'rgba(137, 0, 185, 0.4)',
            'rgba(255, 255, 255, 0.15)',
            'rgba(0, 0, 0, 0.3)'
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Subtle border overlay */}
        <View style={[StyleSheet.absoluteFill, {
          borderRadius: 25,
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.25)',
        }]} />

        <View style={styles.inlineMenuHeader}>
          <View style={styles.menuHeaderLeft}>
            <MaterialCommunityIcons name="hanger" size={20} color="white" />
            <Text style={styles.inlineMenuTitle}>Outfit Parts</Text>
            <View style={styles.partsBadge}>
              <Text style={styles.partsBadgeText}>{outfitParts.length}</Text>
            </View>
          </View>
          <Pressable onPress={closeOutfitPartsMenu} style={styles.inlineMenuClose}>
            <Ionicons name="close" size={20} color="white" />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.inlineMenuScroll}
          contentContainerStyle={styles.inlineMenuContent}
          decelerationRate="fast"
          snapToInterval={168} // Width of item + gap
          snapToAlignment="start"
        >
          {outfitParts.map((part, index) => (
            <Animated.View
              key={index}
              style={styles.inlinePartItem}
              entering={FadeInUp.delay(index * 100).springify()}
            >
              <Pressable
                style={styles.inlinePartContent}
                onPress={() => {
                  setSelectedProduct(part);
                  setShowProductDetails(true);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <View style={styles.partImageContainer}>
                  {part.image ? (
                    <Image
                      source={{ uri: part.image }}
                      style={styles.partImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.placeholderImage}>
                      <MaterialCommunityIcons name="tshirt-crew" size={40} color="rgba(255,255,255,0.5)" />
                    </View>
                  )}

                  {/* Product type badge */}
                  <View style={[styles.typeBadge, { backgroundColor: getTypeColor(part.type) }]}>
                    <Text style={styles.typeBadgeText}>{part.type}</Text>
                  </View>
                </View>

                <View style={styles.partInfo}>
                  <Text style={styles.inlinePartName} numberOfLines={2}>
                    {part.title || `Item ${index + 1}`}
                  </Text>

                  {part.brand && (
                    <View style={styles.brandContainer}>
                      <MaterialCommunityIcons name="store" size={12} color="rgba(255,255,255,0.7)" />
                      <Text style={styles.inlinePartBrand} numberOfLines={1}>
                        {part.brand}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Action buttons */}
                <View style={styles.partActions}>
                  {part.link && (
                    <Pressable
                      style={styles.linkButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        Linking.openURL(part.link);
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      }}
                    >
                      <Entypo name="link" size={16} color="white" />
                    </Pressable>
                  )}

                  <Pressable style={styles.viewButton}>
                    <MaterialCommunityIcons name="eye" size={16} color="white" />
                  </Pressable>
                </View>
              </Pressable>
            </Animated.View>
          ))}

          {outfitParts.length === 0 && (
            <View style={styles.inlineMenuEmpty}>
              <MaterialCommunityIcons name="hanger" size={48} color="rgba(255,255,255,0.3)" />
              <Text style={styles.inlineMenuEmptyText}>No outfit parts available</Text>
              <Text style={styles.inlineMenuEmptySubtext}>Add product links to your post</Text>
            </View>
          )}
        </ScrollView>
      </BlurView>
    </Animated.View>
  );
};

const Post = ({ post, avatarSize = 32, usernameFontSize = 22, isSnatchCircle = false, onReport = () => { return; }, onLikeAnimations }: PostProps) => {
  const { session } = useAuth();
  const getAvatarUrl = (avatarPath: string) => {
    if (!avatarPath) return 'https://ui-avatars.com/api/?name=User';
    if (avatarPath.startsWith('http')) return avatarPath;
    return `${supabaseUrl}/storage/v1/object/public/avatars/${avatarPath}`;
  };

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [reportModal, setReportModal] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);

  const [isZoomingState, setIsZoomingState] = useState(false);

  const [showProductDetails, setShowProductDetails] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);

  const [showLikesModal, setShowLikesModal] = useState(false);
  const [showReactionsModal, setShowReactionsModal] = useState(false);
  const [likesList, setLikesList] = useState<any[]>([]);
  const [reactionsList, setReactionsList] = useState<any[]>([]);

  const [showOutfitInfo, setShowOutfitInfo] = useState(false);

  const { mutate: savePost } = useSavePost();
  const { mutate: unsavePost } = useUnSavePost();
  const { data: savedPosts } = useGetSaved();
  const isZooming = useSharedValue(false);
  const [reactions, setReactions] = useState<(Reaction & { id: string })[]>([]);
  const [reactionPopupVisible, setReactionPopupVisible] = useState(false);
  const { colors } = useTheme();
  const { showHeartAnimation, setShowHeartAnimation } = useHeartAnimation();
  const bounce = useSharedValue(1);
  const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);
  const [isZoomVisible, setIsZoomVisible] = useState(false);
  const reactionsToShow = useMemo(() => {
    return reactions.length > 3 ? getRandomSubset(reactions, 3) : reactions;
  }, [reactions]);
  const username = post.profiles?.username || 'Unknown';
  // Add this with your other state declarations
  const [showOutfitPartsMenu, setShowOutfitPartsMenu] = useState(false);
  const [outfitParts, setOutfitParts] = useState<any[]>([]);

  // Add animation values for the inline menu
  const menuHeight = useSharedValue(0);
  const menuOpacity = useSharedValue(0);

  const [expanded, setExpanded] = useState(false);
  const width = useSharedValue(40); // collapsed width  

  const animatedWidth = useAnimatedStyle(() => ({
    width: withTiming(width.value, { duration: 250 }),
  }));

  const handleToggle = () => {
    setExpanded(!expanded);
    width.value = expanded ? 40 : 180; // retract or expand
  };

  const openOutfitPartsMenu = () => {

    // Parse the product links to get outfit parts
    const productLinks = Array.isArray(post.product_link)
      ? post.product_link
      : (() => {
        try {
          return JSON.parse(post.product_link || '[]');
        } catch {
          return [];
        }
      })();

    const productImages = Array.isArray(post.product_image)
      ? post.product_image
      : (() => {
        try {
          return JSON.parse(post.product_image || '[]');
        } catch {
          return [];
        }
      })();

    const productTitles = Array.isArray(post.product_title)
      ? post.product_title
      : (() => {
        try {
          return JSON.parse(post.product_title || '[]');
        } catch {
          return [];
        }
      })();
    const parts = [];

    // Create parts array by combining the three arrays
    const maxLength = Math.max(
      productLinks.length,
      productImages.length,
      productTitles.length
    );

    for (let i = 0; i < maxLength; i++) {
      parts.push({
        id: i,
        title: productTitles[i] || `Item ${i + 1}`,
        image: productImages[i] || null,
        link: productLinks[i] || null,
        // Add any additional properties you might need
        brand: productLinks[i] ? extractBrandFromLink(productLinks[i]) : null,
        type: productTitles[i] ? guessType(productTitles[i]) : 'other',
      });
    }
    setOutfitParts(parts);
    setShowOutfitPartsMenu(true);

    // Animate menu in
    menuHeight.value = withSpring(250, { duration: 400 });
    menuOpacity.value = withTiming(1, { duration: 300 });

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const closeOutfitPartsMenu = () => {
    // Animate menu out
    menuHeight.value = withTiming(0, { duration: 300 });
    menuOpacity.value = withTiming(0, { duration: 200 });

    setTimeout(() => {
      setShowOutfitPartsMenu(false);
    }, 300);
  };

  const bounceStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bounce.value }],
  }));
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


  const generatePositions = useCallback((count: number) => {
    const positions: { top: number; left: number }[] = [];
    const maxAttempts = 50;

    // Use a seed based on count for consistent positioning
    const seed = count * 42; // Simple seed to make positions more predictable

    for (let i = 0; i < count; i++) {
      let attempts = 0;
      let validPosition = false;

      while (!validPosition && attempts < maxAttempts) {
        // Use seeded random for more consistent positioning
        const randomSeed = (seed + i + attempts) * 9301 + 49297;
        const random1 = (randomSeed % 233280) / 233280;
        const random2 = ((randomSeed * 2) % 233280) / 233280;

        const top = random1 * Math.max(containerSize - itemSize, 0);
        const left = random2 * Math.max(containerSize - itemSize, 0);

        // Check overlap with existing positions
        const overlapping = positions.some(pos =>
          Math.abs(pos.top - top) < itemSize + margin &&
          Math.abs(pos.left - left) < itemSize + margin
        );

        if (!overlapping) {
          positions.push({ top, left });
          validPosition = true;
        }

        attempts++;
      }

      // If we can't find a valid position, use a deterministic fallback
      if (!validPosition) {
        positions.push({
          top: (i * (itemSize + 5)) % (containerSize - itemSize),
          left: (i * (itemSize + 8)) % (containerSize - itemSize),
        });
      }
    }

    return positions;
  }, []);

  const calculateOffset = (username: string) => {
    const baseOffset = 15; // Minimum offset
    const maxOffset = 80;   // Maximum offset for very short names

    // More nuanced calculation based on username length ranges
    if (username.length <= 4) return maxOffset;           // Very short names: wide spacing
    if (username.length <= 8) return 30;                  // Short names: medium spacing  
    if (username.length <= 12) return 20;                 // Medium names: closer spacing
    if (username.length <= 16) return 10;                 // Long names: tight spacing
    return baseOffset;                                     // Very long names: minimum spacing
  };

  const dynamicOffset = calculateOffset(username);

  const positions = useMemo(() => {
    return generatePositions(Math.min(reactionsToShow.length, 3));
  }, [reactionsToShow.length]);

  const getRandomSubset = useCallback((arr: any[], size: number) => {
    if (arr.length <= size) return arr;

    // Use a more deterministic shuffle based on the array content
    const seed = arr.reduce((acc, item) => acc + item.id.charCodeAt(0), 0);
    const shuffled = [...arr].sort((a, b) => {
      const hashA = (a.userId.charCodeAt(0) + seed) % 1000;
      const hashB = (b.userId.charCodeAt(0) + seed) % 1000;
      return hashA - hashB;
    });

    return shuffled.slice(0, size);
  }, []);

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

  const fetchLikesList = async () => {
    const { data, error } = await supabase
      .from('likes')
      .select('user_id, profiles(username, avatar_url)')
      .eq('post_id', post.id);

    if (!error && data) setLikesList(data);
  };

  const fetchReactionsList = async () => {
    const { data, error } = await supabase
      .from('post_reactions')
      .select('user_id, reaction_key, profiles(username, avatar_url)')
      .eq('post_id', post.id);

    if (!error && data) setReactionsList(data);
  };

  async function fetchReactions() {
    try {
      const { data, error } = await supabase
        .from('post_reactions')
        .select(`
        user_id,
        reaction_key,
        profiles!post_reactions_user_id_fkey (
          avatar_url
        )
      `)
        .eq('post_id', post.id)
        .limit(10);

      if (error) {
        console.error('❌ Error fetching reactions:', error);
        return;
      }

      if (!data) {
        console.log('📭 No reactions found');
        setReactions([]);
        return;
      }

      const processedReactions = data
        .filter(r => {
          const isValid = r.profiles && r.user_id;
          if (!isValid) {
            console.log('⚠️ Skipping invalid reaction:', r);
          }
          return isValid;
        })
        .map((r: any) => ({
          id: `${r.user_id}-${r.reaction_key}-${Date.now()}`,
          userId: r.user_id,
          avatarUrl: getAvatarUrl(r.profiles?.avatar_url),
          emoji: REACTIONS.find(x => x.key === r.reaction_key)?.icon || '❤️',
        }))
        .slice(0, 5);
      setReactions(processedReactions);
    } catch (error) {
      console.error('💥 Unexpected error in fetchReactions:', error);
      setReactions([]);
    }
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

  const [showConfetti, setShowConfetti] = useState(false);

  const handleReaction = async (reactionKey: string) => {
    setTimeout(() => setShowConfetti(false), 1800);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const userId = session?.user.id;
    if (!userId) {
      console.log('❌ No user ID found');
      return;
    }

    if (post.profiles?.id && post.profiles.id !== userId) {
      try {
        const reactionEmoji = REACTIONS.find(r => r.key === reactionKey)?.icon || '❤️';

        // Get user info for notification
        const { data: userProfile } = await supabase
          .from('profiles')
          .select('username')
          .eq('id', userId)
          .single();
        await NotificationService.createNotification({
          user_id: post.profiles.id,
          sender_id: userId,
          type: 'like', // You could create a new 'reaction' type if you prefer
          title: 'New Reaction',
          message: `${userProfile?.username || 'Someone'} reacted ${reactionEmoji} to your post`,
          action_data: { post_id: post.id, type: 'post', reaction: reactionKey }
        });

        console.log('✅ Reaction notification created');
      } catch (notificationError) {
        console.error('❌ Failed to create reaction notification:', notificationError);
      }
    }

    console.log(`🎯 Starting handleReaction for ${reactionKey} by user ${userId} on post ${post.id}`);

    try {
      // 1. Check if user has any reaction on this post already
      console.log('🔍 Checking for existing reaction...');
      const { data: existingReaction, error: fetchError } = await supabase
        .from('post_reactions')
        .select('id, reaction_key')
        .eq('post_id', post.id)
        .eq('user_id', userId)
        .maybeSingle();

      if (fetchError) {
        console.error('❌ Error fetching user reaction:', fetchError);
        console.error('❌ Full error:', JSON.stringify(fetchError, null, 2));
        return;
      }

      console.log('📊 Existing reaction:', existingReaction);

      // Get user profile for UI updates
      console.log('👤 Fetching user profile...');
      const { data: userProfile, error: profileError } = await supabase
        .from('profiles')
        .select('avatar_url')
        .eq('id', userId)
        .single();

      if (profileError || !userProfile) {
        console.error('❌ Could not fetch user profile:', profileError);
        return;
      }

      // 2. If user clicked the same reaction => delete reaction
      if (existingReaction && existingReaction.reaction_key === reactionKey) {
        console.log('🗑️ Removing same reaction...');

        // Remove from UI immediately
        setReactions(prev => prev.filter(r => r.userId !== userId));

        // Delete reaction row
        const { error: deleteError } = await supabase
          .from('post_reactions')
          .delete()
          .eq('id', existingReaction.id);

        if (deleteError) {
          console.error('❌ Error deleting reaction:', deleteError);
          console.error('❌ Full delete error:', JSON.stringify(deleteError, null, 2));
          // Rollback UI change
          fetchReactions();
          return;
        }

        console.log('✅ Reaction deleted successfully');
        return;
      }

      const newReaction = {
        id: `${userId}-${Date.now()}-${Math.random()}`,
        userId: userId,
        avatarUrl: getAvatarUrl(userProfile?.avatar_url ?? ''),
        emoji: REACTIONS.find(x => x.key === reactionKey)?.icon || '❤️',
      };

      // 3. If user has different reaction, update to new one
      if (existingReaction && existingReaction.reaction_key !== reactionKey) {
        console.log(`🔄 Changing reaction from ${existingReaction.reaction_key} to ${reactionKey}`);
        setReactionPopupVisible(false);
        setShowConfetti(true);

        // Update UI immediately - remove old reaction and add new one
        setReactions(prev => {
          const filtered = prev.filter(r => r.userId !== userId);
          return [...filtered, newReaction];
        });

        // Update user's reaction key in post_reactions
        const { data: updateData, error: updateReactionError } = await supabase
          .from('post_reactions')
          .update({ reaction_key: reactionKey })
          .eq('id', existingReaction.id)
          .select();

        if (updateReactionError) {
          console.error('❌ Error updating user reaction:', updateReactionError);
          console.error('❌ Full update error:', JSON.stringify(updateReactionError, null, 2));
          // Rollback UI change
          fetchReactions();
          return;
        }

        console.log('✅ Reaction updated successfully in database:', updateData);
        return;
      }

      // 4. If user has no reaction yet, insert new reaction
      if (!existingReaction) {
        console.log('➕ Adding new reaction...');
        setReactionPopupVisible(false);
        setShowConfetti(true);

        // Add to UI immediately
        setReactions(prev => [...prev, newReaction]);

        const { data: insertData, error: insertError } = await supabase
          .from('post_reactions')
          .insert({
            post_id: post.id,
            user_id: userId,
            reaction_key: reactionKey,
          })
          .select();

        if (insertError) {
          console.error('❌ Error inserting user reaction:', insertError);
          setReactions(prev => prev.filter(r => r.id !== newReaction.id));
          return;
        }

        // CREATE NOTIFICATION FOR REACTION (Updated)
        if (post.profiles?.id && post.profiles.id !== userId) {
          try {
            await NotificationHelpers.createReactionNotification(
              post.profiles.id,  // Post owner (recipient)
              userId,           // Person who reacted (sender)
              post.id,          // Post ID
              reactionKey       // Reaction type
            );
            console.log('✅ Reaction notification created');
          } catch (notificationError) {
            console.error('❌ Failed to create reaction notification:', notificationError);
          }
        }

        console.log('✅ New reaction inserted successfully:', insertData);
      }

      // Force a manual refresh to verify the data was saved
      setTimeout(() => {
        console.log('🔄 Force refreshing reactions...');
        fetchReactions();
      }, 500);

    } catch (err) {
      console.error('💥 Unexpected error in handleReaction:', err);
      console.error('💥 Full error details:', JSON.stringify(err, null, 2));
      // Rollback any UI changes on error
      fetchReactions();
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
    // Create varied animations for each reaction
    reactions.forEach((_, index) => {
      const randomDuration = 1500 + Math.random() * 1000; // 1.5-2.5 seconds
      const randomDirection = Math.random() > 0.5 ? 1 : -1; // Random direction
      const randomIntensity = 3 + Math.random() * 8; // 3-11 pixel movement

      floatY.value = withRepeat(
        withTiming(-randomIntensity * randomDirection, {
          duration: randomDuration,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true
      );

      floatX.value = withRepeat(
        withTiming(randomIntensity * randomDirection * 0.7, {
          duration: randomDuration * 1.2,
          easing: Easing.inOut(Easing.quad),
        }),
        -1,
        true
      );
    });
  }, [reactions]);

  useEffect(() => {
    if (showOutfitInfo) {
      const timer = setTimeout(() => setShowOutfitInfo(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [showOutfitInfo]);

  useEffect(() => {
    // Listen for changes in isZooming.value and update React state
    const interval = setInterval(() => {
      setIsZoomingState(isZooming.value);
    }, 50); // Poll every 50ms

    return () => clearInterval(interval);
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
    const currentUserId = session?.user.id;

    if (!currentUserId) {
      console.log('No user session found');
      return;
    }

    if (wasLiked) {
      // Unliking - remove notification and like
      setLikeCount(likeCount - 1);
      try {
        // Remove like from database
        await supabase
          .from('likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', currentUserId);

        // Optional: Remove the like notification when unliked
        // You can decide if you want to keep notifications even after unlike
        if (post.profiles?.id && post.profiles.id !== currentUserId) {
          await supabase
            .from('notifications')
            .delete()
            .eq('user_id', post.profiles.id)
            .eq('sender_id', currentUserId)
            .eq('type', 'like')
            .eq('action_data->post_id', post.id);
        }
      } catch (e) {
        console.log('Error removing like:', e);
        setLikeCount(likeCount + 1); // Rollback on error
      }
    } else {
      // Liking - add like and create notification
      setLikeCount(likeCount + 1);
      setShowHeartAnimation(true);

      try {
        // Add like to database
        await supabase.from('likes').insert([
          {
            post_id: post.id,
            user_id: currentUserId,
          },
        ]);

        // Create notification ONLY if it's not the user's own post
        if (post.profiles?.id && post.profiles.id !== currentUserId) {
          console.log('🔔 Creating like notification for post owner:', post.profiles.id);

          try {
            await NotificationHelpers.createLikeNotification(
              post.profiles.id,  // Post owner (recipient)
              currentUserId,     // Person who liked (sender)
              post.id            // Post ID
            );
          } catch (notificationError) {
            console.error('❌ Failed to create like notification:', notificationError);
            // Don't fail the like action if notification fails
          }
        }

        // Haptic feedback only when liked
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (e) {
        console.log('Error adding like:', e);
        setLikeCount(likeCount - 1); // Rollback on error
      }
    }

    setLiked(!wasLiked);
    if (!wasLiked) animateLikeButton();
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

  // State for post image error
  const [imageError, setImageError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const photoUri = post?.photo_url || '';

  // Show skeleton while loading
  if (isLoading) {
    return <PostSkeleton />;
  }

  const TAG_COLORS: { [key: string]: string } = {
    business: '#3B82F6',
    classy: '#ffb700ff',
    casual: '#10B981',
    streetwear: '#343434ff',
    glam: '#8B5CF6',
    artistic: '#EF4444',
    beach: '#06B6D4',
    vintage: '#84CC16',
    soft: '#F472B6',
    gothic: '#000000ff',
    summer: '#fba524ff',
    // Add more tags and colors as needed
  };

  function getTagColor(tag: string) {
    return TAG_COLORS[tag.toLowerCase()] || '#fff2';
  }

  const parsedStyles = Array.isArray(post.styles)
    ? post.styles
    : (() => {
      try {
        return JSON.parse(post.styles || '[]');
      } catch {
        return [];
      }
    })();

  const productLinks = Array.isArray(post.product_link)
    ? post.product_link
    : (() => {
      try {
        return JSON.parse(post.product_link || '[]');
      } catch {
        return [];
      }
    })();

  return (
    <Animated.View entering={FadeInUp.delay(100)}>
      <Animated.View style={[styles.container, shakeAndShadowStyle]}>
        <Modal visible={showLikesModal} transparent animationType="fade" onRequestClose={() => setShowLikesModal(false)}>
          <Pressable style={styles.reactionOverlay} onPress={() => setShowLikesModal(false)}>
            <View style={styles.reactionBackdrop}>
              <BlurView intensity={20} tint="dark" style={styles.reactionPopupContainer}>
                <Text style={styles.reactionHeaderText}>Liked by</Text>
                {likesList.length === 0 ? (
                  <Text style={{ color: '#fff', textAlign: 'center', margin: 20 }}>No likes yet</Text>
                ) : (
                  <ScrollView style={{ maxHeight: 320 }}>
                    {likesList.map((like, idx) => (
                      <TouchableOpacity
                        key={like.user_id}
                        style={{ flexDirection: 'row', alignItems: 'center', margin: 8 }}
                        onPress={() => {
                          router.push(`/profile/${like.user_id}`);
                          setShowLikesModal(false)
                        }}
                      >
                        <Avatar url={like.profiles?.avatar_url} size={32} showButton={false} />
                        <Text style={{ color: '#fff', marginLeft: 10 }}>{like.profiles?.username || 'Unknown'}</Text>
                        <Text style={{ marginLeft: 10 }}>❤️</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </BlurView>
            </View>
          </Pressable>
        </Modal>

        <Modal visible={showReactionsModal} transparent animationType="fade" onRequestClose={() => setShowReactionsModal(false)}>
          <Pressable style={styles.reactionOverlay} onPress={() => setShowReactionsModal(false)}>
            <View style={styles.reactionBackdrop}>
              <BlurView intensity={20} tint="dark" style={styles.reactionPopupContainer}>
                <Text style={styles.reactionHeaderText}>Reactions</Text>
                {reactionsList.length === 0 ? (
                  <Text style={{ color: '#fff', textAlign: 'center', margin: 20 }}>No reactions yet</Text>
                ) : (
                  <ScrollView style={{ maxHeight: 320 }}>
                    {reactionsList.map((reaction, idx) => (
                      <TouchableOpacity
                        key={reaction.user_id + reaction.reaction_key}
                        style={{ flexDirection: 'row', alignItems: 'center', margin: 8 }}
                        onPress={() => {
                          router.push(`/profile/${reaction.user_id}`);
                          setShowReactionsModal(false)
                        }}
                      >
                        <Avatar url={reaction.profiles?.avatar_url} size={32} showButton={false} />
                        <Text style={{ color: '#fff', marginLeft: 10 }}>{reaction.profiles?.username || 'Unknown'}</Text>
                        <Text style={{ marginLeft: 10, fontSize: 18 }}>{REACTIONS.find(r => r.key === reaction.reaction_key)?.icon || '❤️'}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </BlurView>
            </View>
          </Pressable>
        </Modal>

        {showConfetti && (
          <LottieView
            source={require('@assets/animations/confettiAnimation.json')}
            autoPlay
            loop={true}
            style={{
              position: 'absolute',
              alignContent: 'center',
              alignSelf: 'center',
              width: 620,
              height: 620,
              zIndex: 200,
              pointerEvents: 'none',
            }}
            onAnimationFinish={() => setShowConfetti(false)}
          />
        )}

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
            <View style={[
              styles.topHeaderContainer,
              {
                left: dynamicOffset,
                right: dynamicOffset,
                shadowColor: '#8900b9',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
                elevation: 8,
              }
            ]}>
              <BlurView intensity={20} tint="dark" style={styles.topHeader}>
                <LinearGradient
                  colors={[
                    'rgba(255, 255, 255, 0.15)',
                    'rgba(137, 0, 185, 0.25)',
                    'rgba(0, 0, 0, 0.2)'
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: 40 }]}
                />

                {/* Subtle border */}
                <View style={[StyleSheet.absoluteFill, {
                  borderRadius: 40,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                }]} />

                <View style={styles.topCardContent}>
                  {post.isStar ? (
                    // Star post — only pass star_id, do NOT pass user
                    <UserComponent
                      star_id={post.star_id ?? undefined}
                      isStar={true}
                      avatarSize={avatarSize}
                      usernameFontSize={usernameFontSize}
                    />
                  ) : (
                    // Normal post
                    <UserComponent
                      user={post.profiles ?? undefined}
                      avatarSize={avatarSize}
                      usernameFontSize={usernameFontSize}
                      isStar={false}
                    />
                  )}

                  <Pressable onPress={() => onReport()} style={{ marginTop: 5 }}>
                    <Octicons name="report" size={20} color={'white'} />
                  </Pressable>
                </View>
              </BlurView>
            </View>

            {/* Location Display - Under Top Header */}
            {post.location_name && (
              <Animated.View
                style={[styles.locationContainer, fadedOutStyle, animatedWidth]}
              >
                <BlurView intensity={25} tint="dark" style={styles.locationBlur}>
                  <TouchableOpacity onPress={handleToggle}>
                    <Ionicons name="location" size={17} color="#fff" />
                    {expanded && (
                      <Text style={styles.locationText} numberOfLines={1}>
                        {" "}{post.location_name}
                      </Text>
                    )}
                  </TouchableOpacity>
                </BlurView>
              </Animated.View>
            )}

            {/* {isSnatchCircle && (
              <BlurView intensity={45} tint="dark" style={styles.circleExclusive}>
                <Text style={{ fontSize: 12, color: colors.text }}><FontAwesome5 name="user-friends" size={16} color="white" />  CIRCLE EXCLUSIVE</Text>
              </BlurView>
            )} */}
            {/* {post.is_weekly_theme && (
              <Pressable
                onPress={() => router.push('/(user)/weeklyTheme')}
                style={{ position: 'absolute', right: 80, zIndex: 20, top: -8 }}
              >
                <BlurView intensity={45} tint="dark" style={styles.circleExclusive}>
                  <Text style={{ fontSize: 16, color: colors.text }}>
                    <FontAwesome name='trophy' size={14} color={'#FFD700'} /> 
                    ⚔️
                  </Text>
                </BlurView>
              </Pressable>
            )} */}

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
            <Modal
              visible={showOutfitInfo}
              transparent
              animationType="fade"
              onRequestClose={() => setShowOutfitInfo(false)}
            >
              <Pressable style={styles.reactionOverlay} onPress={() => setShowOutfitInfo(false)}>
                <BlurView style={[styles.reactionBackdrop, { justifyContent: 'center', alignItems: 'center', }]}>
                  <BlurView intensity={0} tint="dark" style={{ borderRadius: 48, padding: 24, minWidth: 220, overflow: 'hidden' }}>
                    <Text style={{ color: '#ffffffff', fontSize: 16, textAlign: 'center', marginBottom: 10, }}>
                      This post contains outfit parts.
                    </Text>
                    <Text style={{ color: '#fff', fontSize: 14, textAlign: 'center' }}>
                      Save the post to get them in your wardrobe.
                    </Text>
                  </BlurView>
                </BlurView>
              </Pressable>
            </Modal>

            {/* Like + Save */}
            <Animated.View style={[styles.bottomRight, fadedOutStyle]}>
              <View style={styles.bottomRight}>
                <View style={styles.iconWithLabel}>
                  {/* Like Button */}
                  <TouchableOpacity
                    onPress={toggleLike}
                    onLongPress={() => {
                      fetchLikesList();
                      setShowLikesModal(true);
                    }}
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
                        <Animated.View style={[likeBounceStyle, { elevation: 10, shadowOpacity: 0.5, shadowOffset: { width: 0, height: 0 } }]}>
                          <MaterialCommunityIcons
                            name="heart"
                            size={32}
                            color={liked ? '#FF3144' : 'white'}
                          />
                        </Animated.View>
                      )}
                    </View>
                  </TouchableOpacity>
                  <Text style={styles.iconLabel}>{formatCount(likeCount)}</Text>
                </View>

                {/* Reaction Button */}
                <TouchableOpacity
                  onPress={() => setReactionPopupVisible(true)}
                  onLongPress={() => {
                    fetchReactionsList();
                    setShowReactionsModal(true);
                  }}
                  style={styles.saveButton}
                >
                  <MaterialCommunityIcons
                    name="emoticon-happy-outline"
                    size={28}
                    color="#fff"
                  />
                </TouchableOpacity>

                {/* Save Button */}
                <TouchableOpacity onPress={() => handleSave(post)} style={styles.saveButton}>
                  <MaterialIcons
                    name={savedPosts?.some(p => p.post_id === post.id) ? 'bookmark' : 'bookmark-outline'}
                    size={28}
                    color="#fff"
                  />
                </TouchableOpacity>
              </View>
            </Animated.View>

            {/* Moving reactions */}
            <Animated.View style={[styles.reactionsContainer, styles.relativeContainer, fadedOutStyle]} pointerEvents="box-none">
              {reactionsToShow.length > 0 && reactionsToShow.map(({ id, userId, avatarUrl, emoji }: Reaction & { id: string }, i: number) => {
                // Safety check for positions array
                const position = positions[i] || { top: 0, left: 0 };

                return (
                  <IndividualReaction
                    key={id}
                    userId={userId}
                    avatarUrl={avatarUrl}
                    emoji={emoji}
                    position={position}
                    index={i}
                    onRemove={() => {
                      // Remove this specific reaction by ID instead of index
                      setReactions(prev => prev.filter(reaction => reaction.id !== id));
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    }}
                  />
                );
              })}
            </Animated.View>

            <Animated.View style={[styles.bottomContainer, fadedOutStyle]} pointerEvents="box-none">
              {!isZoomingState && Array.isArray(productLinks) && productLinks.length > 0 && (
                <Pressable
                  onPress={openOutfitPartsMenu}
                  style={[styles.circleExclusive, {
                    marginTop: -55,
                    marginLeft: -20,
                    shadowColor: 'black',
                    shadowOpacity: 0.1,
                    shadowOffset: { width: 0, height: 0 }
                  }]}
                >
                  <Image
                    source={require('@assets/images/hasLinks.png')}
                    style={{ width: 40, height: 40, resizeMode: 'contain' }}
                  />
                </Pressable>
              )}
              <BlurView intensity={45} tint="dark" style={styles.captionBox}>
                {post.caption ? (
                  <Text style={[styles.caption, { maxWidth: 150 }]}>{post.caption}</Text>
                ) : null}

                <Text style={styles.time}>{timeSince(post.created_at)}</Text>
              </BlurView>
              {/* Style tags block goes here */}
              {parsedStyles.length > 0 && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4, marginBottom: 2 }}>
                  {parsedStyles.map((tag: string, idx: number) => (
                    <View
                      key={tag + idx}
                      style={{
                        backgroundColor: getTagColor(tag),
                        borderRadius: 8,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        marginRight: 6,
                        marginBottom: 4,
                        marginTop: 7,
                        left: 3,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.3,
                        shadowRadius: 4,
                        elevation: 4,
                      }}
                    >
                      <Text style={{ color: '#fff', fontSize: 13 }}>{tag}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Animated.View>
          </View>
        </TouchableWithoutFeedback>

        {/*Reaction Bar*/}
        {reactionPopupVisible && (
          <Pressable
            style={styles.simpleReactionOverlay}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setReactionPopupVisible(false);
            }}
          >
            <Animated.View
              style={styles.simpleReactionContainer}
              entering={FadeInUp.springify().damping(15)}
              exiting={FadeOutDown.duration(150)}
              onStartShouldSetResponder={() => true}
              onTouchEnd={e => e.stopPropagation()}
            >
              <BlurView intensity={20} tint="dark" style={styles.simpleReactionBlur}>
                <View style={styles.simpleReactionsRow}>
                  {REACTIONS.map((r) => (
                    <TouchableOpacity
                      key={r.key}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                        handleReaction(r.key);
                      }}
                      style={styles.simpleReactionButton}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.simpleReactionEmoji}>{r.icon}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </BlurView>
            </Animated.View>
          </Pressable>
        )}
      </Animated.View>
      <OutfitPartsInlineMenu
        menuHeight={menuHeight}
        menuOpacity={menuOpacity}
        showOutfitPartsMenu={showOutfitPartsMenu}
        outfitParts={outfitParts}
        closeOutfitPartsMenu={closeOutfitPartsMenu}
        setSelectedProduct={setSelectedProduct}
        setShowProductDetails={setShowProductDetails}
        post={post}
      />
      <ProductDetailsModal
        visible={showProductDetails}
        onClose={() => setShowProductDetails(false)}
        product={selectedProduct}
      />
    </Animated.View>

  );
}

const styles = StyleSheet.create({
  container: {
    width: 380,
    marginBottom: 0,
    shadowColor: "rgba(106, 0, 205, 1)",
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
    width: 380,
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
    top: 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 40,
    overflow: 'hidden',
    height: 56,
  },
  topCardContent: {
    backgroundColor: 'transparent',
    position: 'relative',
    paddingHorizontal: 8,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topHeaderContainer: {
    position: 'absolute',
    top: 8,
    borderRadius: 40,
  },
  bottomRight: {
    position: 'absolute',
    bottom: 14,
    right: 8,
    alignItems: 'center',
    gap: 16,
  },
  topRight: {
    position: 'relative',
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
    marginLeft: 150,
    top: -100,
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
    marginTop: 100,
    left: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 24,
    overflow: 'hidden',
  },
  reactionOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  reactionBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  reactionPopupContainer: {
    width: '85%',
    maxWidth: 320,
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  reactionPopupBlur: {
    overflow: 'hidden',
  },
  reactionPopupGradient: {
    padding: 25,
  },
  reactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  reactionHeaderText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  reactionCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reactionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 20,
    gap: 15,
  },
  reactionButton: {
    alignItems: 'center',
    minWidth: 60,
  },
  reactionButtonInner: {
    position: 'relative',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  reactionEmoji: {
    fontSize: 24,
    zIndex: 2,
  },
  reactionRipple: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 25,
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    opacity: 0,
  },
  reactionLabel: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  reactionFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  reactionFooterText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 13,
    fontStyle: 'italic',
  },
  simpleReactionOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  simpleReactionContainer: {
    borderRadius: 30,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    marginTop: 200
  },
  simpleReactionBlur: {
    padding: 15,
  },
  simpleReactionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  simpleReactionButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  simpleReactionEmoji: {
    fontSize: 28,
  },
  inlineMenuContainer: {
    width: 350,
    alignSelf: 'center',
    marginTop: 15,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  inlineMenuBlur: {
    flex: 1,
    position: 'relative',
  },
  inlineMenuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  menuHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineMenuTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  partsBadge: {
    backgroundColor: 'rgba(137, 0, 185, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 4,
  },
  partsBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  inlineMenuClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  inlineMenuScroll: {
    flex: 1,
  },
  inlineMenuContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 16,
  },
  inlinePartItem: {
    width: 152,
    height: 176,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  inlinePartContent: {
    flex: 1,
    padding: 12,
  },
  partImageContainer: {
    position: 'relative',
    width: '100%',
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginBottom: 12,
  },
  partImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  typeBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  typeBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  partInfo: {
    flex: 1,
    gap: 6,
    marginBottom: 12,
  },
  inlinePartName: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlinePartBrand: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    fontWeight: '500',
  },
  partActions: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
    bottom: 16,
  },
  linkButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(137, 0, 185, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  viewButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  inlineMenuEmpty: {
    width: 280,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  inlineMenuEmptyText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
  },
  inlineMenuEmptySubtext: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
  },
  productModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  productModalContainer: {
    height: '85%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  productModalBlur: {
    flex: 1,
  },
  productModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 30,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  productModalTitle: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
  },
  productModalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productModalContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  productImageContainer: {
    height: 300,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 24,
    position: 'relative',
  },
  productModalImage: {
    width: '100%',
    height: '100%',
  },
  productInfo: {
    gap: 16,
  },
  productTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 30,
  },
  productBrandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  productBrand: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    fontWeight: '600',
  },
  productTypeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  productTypeTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  productTypeText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  productDescription: {
    gap: 8,
  },
  productDescriptionTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  productDescriptionText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    lineHeight: 24,
  },
  productTags: {
    gap: 12,
  },
  productTagsTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  productTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  productTag: {
    backgroundColor: 'rgba(137, 0, 185, 0.3)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  productTagText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  productModalActions: {
    padding: 20,
    paddingTop: 16,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  productActionRow: {
    flexDirection: 'row',
    gap: 16,
  },
  productActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  productActionText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  buyNowButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buyNowGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 8,
  },
  buyNowText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  locationContainer: {
    position: 'absolute',
    top: 60, 
    left: 20,
    right: 20,
    zIndex: 15,
  },
  locationBlur: {
    position: 'absolute',
    marginTop: 20,
    marginLeft: -10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 24,
    overflow: 'hidden',
  },
  locationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'transparent',
  },
  locationText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
});

export default Post