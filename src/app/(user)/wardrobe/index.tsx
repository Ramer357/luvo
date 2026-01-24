import { ActivityIndicator, Animated, Dimensions, FlatList, Linking, Modal, Pressable, RefreshControl, SafeAreaView, ScrollView, Share, StyleSheet, TextInput, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Image } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { useGetSaved } from '@/api/saved';
import { Ionicons, MaterialIcons, FontAwesome5, Feather } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { useCallback, useEffect, useRef, useState } from 'react';
import Avatar from '@/components/Avatar';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/providers/AuthProvider';
import { Tables } from '@/types/types';
import Post from '@/components/Post';
import { Stack, useRouter } from 'expo-router';
import { useTheme } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';
import Colors from '@/constants/Colors';
import { LinearGradient } from 'expo-linear-gradient';

type SavedType = Tables<'saved'>;
type PostType = Tables<'posts'> & {
  product_link?: string[];
  product_title?: string[];
  product_image?: string[];
};
type Profile = Tables<'profiles'>
type SavedPostWithPost = SavedType &
{
  posts: PostType &
  {
    profiles: Profile
  } & {
    product_image?: string[];
    product_link?: string[];
    product_title?: string[];
  }
};

type OutfitPart = {
  image: string;
  title: string;
  link: string;
  type: string;
};

export default function Wardrobe() {
  const { session, profile, isAdmin } = useAuth();
  const { data: posts, isLoading, error } = useGetSaved();
  const [selectedSection, setSelectedSection] = useState<'saved' | 'parts'>('saved');
  const [search, setSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [generatorVisible, setGeneratorVisible] = useState(false);
  const [generatedOutfit, setGeneratedOutfit] = useState<OutfitPart[]>([]);
  const [selectedPart, setSelectedPart] = useState<OutfitPart | null>(null);
  const [partDetailsVisible, setPartDetailsVisible] = useState(false);

  // Animation values for the slider
  const sliderAnim = useRef(new Animated.Value(0)).current; // 0 = saved, 1 = parts
  const scaleAnim1 = useRef(new Animated.Value(1)).current;
  const scaleAnim2 = useRef(new Animated.Value(0.95)).current;
  const opacityAnim1 = useRef(new Animated.Value(1)).current;
  const opacityAnim2 = useRef(new Animated.Value(0.6)).current;

  // Animation values for part details modal
  const detailsSlideAnim = useRef(new Animated.Value(Dimensions.get('window').height)).current;
  const detailsOpacityAnim = useRef(new Animated.Value(0)).current;
  const detailsScaleAnim = useRef(new Animated.Value(0.9)).current;

  const queryClient = useQueryClient();

  useEffect(() => {
    const channels = supabase.channel('saved-all-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'saved' },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ['saved', session?.user.id] });
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channels);
    }
  }, []);

  // Animate part details modal
  const showPartDetails = (part: OutfitPart) => {
    setSelectedPart(part);
    setPartDetailsVisible(true);

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Animated.parallel([
      Animated.spring(detailsSlideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
      Animated.timing(detailsOpacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(detailsScaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
    ]).start();
  };

  const hidePartDetails = () => {
    Animated.parallel([
      Animated.timing(detailsSlideAnim, {
        toValue: Dimensions.get('window').height,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(detailsOpacityAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.spring(detailsScaleAnim, {
        toValue: 0.9,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
    ]).start(() => {
      setPartDetailsVisible(false);
      setSelectedPart(null);
    });
  };

  // Animate slider when section changes
  const animateSlider = (toSection: 'saved' | 'parts') => {
    const toValue = toSection === 'saved' ? 0 : 1;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    Animated.parallel([
      Animated.spring(sliderAnim, {
        toValue,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }),
      // Scale animations
      Animated.spring(scaleAnim1, {
        toValue: toSection === 'saved' ? 1 : 0.95,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
      Animated.spring(scaleAnim2, {
        toValue: toSection === 'parts' ? 1 : 0.95,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
      // Opacity animations
      Animated.timing(opacityAnim1, {
        toValue: toSection === 'saved' ? 1 : 0.6,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim2, {
        toValue: toSection === 'parts' ? 1 : 0.6,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleSectionChange = (section: 'saved' | 'parts') => {
    setSelectedSection(section);
    animateSlider(section);
  };

  const handleGenerateOutfit = () => {
    const requiredTypes = ['top', 'bottom', 'shoes'];
    const selection: OutfitPart[] = [];

    requiredTypes.forEach(type => {
      const options = partsByType[type];
      if (options && options.length > 0) {
        const randomIdx = Math.floor(Math.random() * options.length);
        selection.push(options[randomIdx]);
      }
    });

    setGeneratedOutfit(selection);
    setGeneratorVisible(true);
  };

  const handleBuyNow = (link: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Linking.openURL(link);
  };

  const allParts = (Array.isArray(posts) ? posts : [])
    .flatMap(item => {
      const post = item.posts as unknown as PostType;
      let images = post.product_image;
      let links = post.product_link;
      let titles = post.product_title;
      const parsedImages: string[] =
        typeof images === 'string'
          ? (() => { try { return JSON.parse(images) as string[]; } catch { return []; } })()
          : Array.isArray(images) ? images : [];

      const parsedLinks: string[] =
        typeof links === 'string'
          ? (() => { try { return JSON.parse(links) as string[]; } catch { return []; } })()
          : Array.isArray(links) ? links : [];

      const parsedTitles: string[] =
        typeof titles === 'string'
          ? (() => { try { return JSON.parse(titles) as string[]; } catch { return []; } })()
          : Array.isArray(titles) ? titles : [];

      return Array.isArray(parsedImages)
        ? parsedImages.map((img, idx) => ({
          image: img,
          link: parsedLinks?.[idx] || '',
          title: parsedTitles?.[idx] || '',
          type: guessType(parsedTitles?.[idx] || ''),
        }))
        : [];
    })
    .filter(part => !!part.image && !!part.link && !!part.title);

  const filteredParts = allParts.filter(part =>
    part.title.toLowerCase().includes(search.toLowerCase())
  );

  function guessType(title: string) {
    const t = title.toLowerCase();
    if (t.includes('shoe') || t.includes('sneaker') || t.includes('boot') || t.includes('air jordan') || t.includes('air force')) return 'shoes';
    if (t.includes('pant') || t.includes('jean') || t.includes('shorts') || t.includes('skirt')) return 'bottom';
    if (t.includes('shirt') || t.includes('tee') || t.includes('top') || t.includes('hoodie') || t.includes('jacket') || t.includes('short-sleeved')) return 'top';
    return 'other';
  }

  const getTypeEmoji = (type: string) => {
    switch (type) {
      case 'top': return '👕';
      case 'bottom': return '👖';
      case 'shoes': return '👟';
      case 'other': return '🎽';
      default: return '👔';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'top': return '#FF6B6B';
      case 'bottom': return '#4ECDC4';
      case 'shoes': return '#45B7D1';
      case 'other': return '#FFA07A';
      default: return 'rgba(106, 0, 205, 1)';
    }
  };

  const partsByType: { [type: string]: OutfitPart[] } = {};
  allParts.forEach(part => {
    if (!part.type) return;
    if (!partsByType[part.type]) partsByType[part.type] = [];
    partsByType[part.type].push(part);
  });

  filteredParts.sort((a, b) =>
    sortAsc ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title)
  );

  function extractNameFromLink(link: string) {
    try {
      const url = new URL(link);
      const parts = url.pathname.split('/');
      let name = parts[parts.length - 1] || link;
      name = decodeURIComponent(name.replace(/[-_]/g, ' ')).split('.')[0];
      return name;
    } catch {
      return link;
    }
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

  const { colors } = useTheme();

  function generateRealisticDescription(title: string, type: string, brand: string) {
    const t = title.toLowerCase();

    // Specific product descriptions based on keywords
    if (t.includes('nike') || t.includes('air jordan') || t.includes('air force')) {
      return `Iconic Nike design with premium materials and superior comfort. Perfect for both athletic performance and street style.`;
    }

    if (t.includes('adidas')) {
      return `Adidas quality with three-stripe heritage. Combines innovative technology with classic sporty aesthetics.`;
    }

    if (t.includes('hoodie') || t.includes('sweatshirt')) {
      return `Cozy and versatile ${type} perfect for layering. Made with soft materials for all-day comfort and warmth.`;
    }

    if (t.includes('jeans') || t.includes('denim')) {
      return `Classic denim construction with modern fit. Durable and timeless, these ${type}s work with any outfit.`;
    }

    if (t.includes('dress') || t.includes('skirt')) {
      return `Elegant and flattering ${type} that transitions seamlessly from day to night. Perfect for making a statement.`;
    }

    if (t.includes('sneaker') || t.includes('shoe')) {
      return `Comfortable and stylish footwear designed for both performance and fashion. Quality construction meets modern design.`;
    }

    if (t.includes('jacket') || t.includes('coat')) {
      return `Stylish outerwear piece that adds sophistication to any look. Perfect for changing weather and seasons.`;
    }

    if (t.includes('shirt') || t.includes('tee') || t.includes('top')) {
      return `Versatile ${type} that serves as a wardrobe essential. Quality fabric and cut for comfortable everyday wear.`;
    }

    if (t.includes('pants') || t.includes('trousers')) {
      return `Well-tailored ${type} with a comfortable fit. Perfect for both casual and more polished occasions.`;
    }

    // Brand-specific descriptions
    if (brand.toLowerCase().includes('zara')) {
      return `Contemporary fashion piece with European styling. Trendy design that captures current fashion movements.`;
    }

    if (brand.toLowerCase().includes('h&m')) {
      return `Affordable fashion with sustainable practices. Modern style that doesn't compromise on quality or ethics.`;
    }

    if (brand.toLowerCase().includes('uniqlo')) {
      return `Japanese minimalist design with functional innovation. Simple, clean lines with attention to detail.`;
    }

    // Default descriptions by type
    switch (type) {
      case 'top':
        return `Stylish ${type} piece that elevates your wardrobe. Comfortable fit with modern design elements.`;
      case 'bottom':
        return `Well-designed ${type} with excellent fit and durability. A versatile piece for your collection.`;
      case 'shoes':
        return `Quality footwear that combines comfort with style. Perfect for completing your outfit.`;
      default:
        return `High-quality ${type} piece that adds character to your wardrobe. Thoughtfully designed for modern living.`;
    }
  }

  function generateRealisticFeatures(title: string, type: string, brand: string) {
    const t = title.toLowerCase();
    const features = [];

    // Brand-based features
    if (t.includes('nike') || t.includes('adidas')) {
      features.push({ icon: 'flash', color: '#FFC107', text: 'Athletic Performance' });
      features.push({ icon: 'star', color: '#FFD700', text: 'Premium Brand' });
    } else if (brand.toLowerCase().includes('amazon')) {
      features.push({ icon: 'flash', color: '#FFC107', text: 'Fast Shipping' });
      features.push({ icon: 'shield-checkmark', color: '#4CAF50', text: 'Easy Returns' });
    } else if (brand.toLowerCase().includes('zara') || brand.toLowerCase().includes('h&m')) {
      features.push({ icon: 'trending-up', color: '#E91E63', text: 'Trending' });
      features.push({ icon: 'leaf', color: '#4CAF50', text: 'Sustainable' });
    } else if (brand.toLowerCase().includes('uniqlo')) {
      features.push({ icon: 'checkmark-circle', color: '#4CAF50', text: 'Quality Basics' });
      features.push({ icon: 'snow', color: '#00BCD4', text: 'Climate Tech' });
    }

    // Product type features
    if (type === 'shoes') {
      features.push({ icon: 'walk', color: '#FF6B6B', text: 'Comfortable Fit' });
    } else if (type === 'top' && (t.includes('hoodie') || t.includes('sweatshirt'))) {
      features.push({ icon: 'thermometer', color: '#FF9800', text: 'Warm & Cozy' });
    } else if (type === 'bottom' && t.includes('jeans')) {
      features.push({ icon: 'infinite', color: '#9C27B0', text: 'Durable' });
    }

    // Price point indicators (based on brand)
    if (t.includes('nike') || t.includes('adidas') || brand.toLowerCase().includes('zara')) {
      features.push({ icon: 'diamond', color: '#E91E63', text: 'Premium Quality' });
    } else if (brand.toLowerCase().includes('target') || brand.toLowerCase().includes('h&m')) {
      features.push({ icon: 'pricetag', color: '#4CAF50', text: 'Great Value' });
    }

    // Material-based features
    if (t.includes('cotton')) {
      features.push({ icon: 'leaf', color: '#4CAF50', text: 'Natural Cotton' });
    } else if (t.includes('leather')) {
      features.push({ icon: 'star', color: '#8D6E63', text: 'Genuine Leather' });
    } else if (t.includes('denim')) {
      features.push({ icon: 'shield', color: '#3F51B5', text: 'Durable Denim' });
    }

    // Seasonal features
    const currentMonth = new Date().getMonth();
    if (currentMonth >= 10 || currentMonth <= 2) { // Winter months
      if (t.includes('jacket') || t.includes('coat') || t.includes('hoodie')) {
        features.push({ icon: 'snow', color: '#00BCD4', text: 'Winter Ready' });
      }
    } else if (currentMonth >= 5 && currentMonth <= 8) { // Summer months
      if (t.includes('shorts') || t.includes('tee') || t.includes('tank')) {
        features.push({ icon: 'sunny', color: '#FFC107', text: 'Summer Style' });
      }
    }

    // Default features if none match
    if (features.length === 0) {
      features.push({ icon: 'checkmark-circle', color: '#4CAF50', text: 'Quality Made' });
      features.push({ icon: 'heart', color: '#E91E63', text: 'Customer Favorite' });
    }

    // Return max 3 features
    return features.slice(0, 3);
  }

  function generateRealisticStats(title: string, brand: string) {
    const t = title.toLowerCase();
    const stats = [];

    // Rating based on brand reputation
    let rating = '4.2/5';
    if (t.includes('nike') || t.includes('adidas')) {
      rating = '4.7/5';
    } else if (brand.toLowerCase().includes('zara') || brand.toLowerCase().includes('uniqlo')) {
      rating = '4.5/5';
    } else if (brand.toLowerCase().includes('amazon')) {
      rating = '4.3/5';
    } else if (brand.toLowerCase().includes('h&m') || brand.toLowerCase().includes('target')) {
      rating = '4.1/5';
    }

    stats.push({ icon: 'star', color: '#FFD700', text: rating });

    // Popularity indicator
    if (t.includes('nike') || t.includes('adidas') || t.includes('air jordan')) {
      stats.push({ icon: 'trending-up', color: '#4CAF50', text: 'Bestseller' });
    } else if (t.includes('hoodie') || t.includes('jeans') || t.includes('sneaker')) {
      stats.push({ icon: 'people', color: '#2196F3', text: 'Popular' });
    } else {
      stats.push({ icon: 'eye', color: '#9E9E9E', text: 'Viewed' });
    }

    // Special designations
    if (brand.toLowerCase().includes('nike') || brand.toLowerCase().includes('adidas')) {
      stats.push({ icon: 'medal', color: '#FF9800', text: 'Athletic' });
    } else if (brand.toLowerCase().includes('zara')) {
      stats.push({ icon: 'sparkles', color: '#E91E63', text: 'Trendy' });
    } else if (brand.toLowerCase().includes('uniqlo')) {
      stats.push({ icon: 'checkmark-done', color: '#4CAF50', text: 'Essential' });
    } else {
      stats.push({ icon: 'thumbs-up', color: '#2196F3', text: 'Recommended' });
    }

    return stats;
  }

  // Outfit Part Details Modal Component
  const OutfitPartDetailsModal = () => (
    <Modal
      visible={partDetailsVisible}
      transparent
      animationType="none"
      onRequestClose={hidePartDetails}
    >
      <Animated.View
        style={[
          styles.detailsModalOverlay,
          { opacity: detailsOpacityAnim }
        ]}
      >
        <TouchableWithoutFeedback onPress={hidePartDetails}>
          <View style={styles.detailsModalBackdrop} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.detailsModalContent,
            {
              transform: [
                { translateY: detailsSlideAnim },
                { scale: detailsScaleAnim }
              ],
            },
          ]}
        >
          <BlurView intensity={40} tint="dark" style={styles.detailsBlur}>
            {selectedPart && (() => {
              const brand = extractBrandFromLink(selectedPart.link);
              const features = generateRealisticFeatures(selectedPart.title, selectedPart.type, brand);
              const stats = generateRealisticStats(selectedPart.title, brand);
              const description = generateRealisticDescription(selectedPart.title, selectedPart.type, brand);

              return (
                <View style={styles.detailsContainer}>
                  {/* Header - Fixed at top */}
                  <View style={styles.detailsHeader}>
                    <View style={styles.detailsHeaderLeft}>
                      <View style={[styles.typeChip, { backgroundColor: getTypeColor(selectedPart.type) }]}>
                        <Text style={styles.typeEmoji}>{getTypeEmoji(selectedPart.type)}</Text>
                        <Text style={styles.typeText}>{selectedPart.type.toUpperCase()}</Text>
                      </View>
                    </View>
                    <TouchableOpacity onPress={hidePartDetails} style={styles.detailsCloseButton}>
                      <Ionicons name="close" size={24} color="white" />
                    </TouchableOpacity>
                  </View>

                  {/* Scrollable Content */}
                  <ScrollView
                    style={styles.detailsScrollView}
                    showsVerticalScrollIndicator={false}
                    bounces={true}
                    contentContainerStyle={styles.detailsScrollContent}
                  >
                    {/* Product Image */}
                    <View style={styles.detailsImageContainer}>
                      <Image
                        source={{ uri: selectedPart.image }}
                        style={styles.detailsImage}
                        resizeMode="cover"
                      />
                      <View style={styles.imageOverlay}>
                        <View style={styles.brandBadge}>
                          <FontAwesome5 name="store" size={12} color="white" />
                          <Text style={styles.brandText}>{brand}</Text>
                        </View>
                      </View>
                    </View>

                    {/* Product Info */}
                    <View style={styles.detailsInfo}>
                      <Text style={styles.detailsTitle}>{selectedPart.title}</Text>

                      {/* Horizontally Scrollable Features */}
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.detailsFeaturesScroll}
                        contentContainerStyle={styles.detailsFeaturesContent}
                      >
                        {features.map((feature, idx) => (
                          <View key={idx} style={styles.featureChip}>
                            <Ionicons name={feature.icon as any} size={16} color={feature.color} />
                            <Text style={styles.featureChipText}>{feature.text}</Text>
                          </View>
                        ))}
                      </ScrollView>

                      <View style={styles.detailsDescription}>
                        <Text style={styles.descriptionText}>{description}</Text>
                      </View>
                    </View>

                    {/* Quick Stats - Also scrollable horizontally */}
                    <View style={styles.quickStatsContainer}>
                      <Text style={styles.quickStatsTitle}>Product Stats</Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.quickStatsContent}
                      >
                        {stats.map((stat, idx) => (
                          <View key={idx} style={styles.statChip}>
                            <Ionicons name={stat.icon as any} size={18} color={stat.color} />
                            <Text style={styles.statChipText}>{stat.text}</Text>
                          </View>
                        ))}
                      </ScrollView>
                    </View>

                    {/* Add some extra space at bottom for better scrolling */}
                    <View style={styles.scrollBottomPadding} />
                  </ScrollView>

                  {/* Action Buttons - Fixed at bottom */}
                  <View style={styles.detailsActions}>
                    <TouchableOpacity
                      style={styles.shareButton}
                      onPress={async () => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

                        if (!selectedPart) return;

                        try {
                          // Copy link to clipboard first
                          await Clipboard.setString(selectedPart.link);

                          // Show clipboard feedback
                          Toast.show({
                            type: 'info',
                            text1: 'Link Copied! 📋',
                            text2: 'Product link copied to clipboard',
                            visibilityTime: 2000,
                          });

                          // Create enhanced share content
                          const brand = extractBrandFromLink(selectedPart.link);
                          const shareContent = {
                            title: 'Check out this stylish piece!',
                            message: `🛍️ ${selectedPart.title}\n\n👗 From: ${brand}\n🔗 Shop now: ${selectedPart.link}\n\n#Fashion #Style #OOTD`,
                            url: selectedPart.link,
                          };

                          // Open native share menu
                          const result = await Share.share(shareContent, {
                            dialogTitle: `Share ${selectedPart.title}`,
                            subject: `Fashion Find: ${selectedPart.title}`,
                          });

                          // Handle share result with feedback
                          if (result.action === Share.sharedAction) {
                            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

                            Toast.show({
                              type: 'success',
                              text1: 'Shared Successfully! ✨',
                              visibilityTime: 3000,
                            });

                            // Log analytics (optional)
                            console.log('Product shared:', {
                              title: selectedPart.title,
                              type: selectedPart.type,
                              brand,
                              platform: result.activityType || 'unknown'
                            });

                          } else if (result.action === Share.dismissedAction) {
                            // User cancelled - no feedback needed
                            console.log('Share cancelled by user');
                          }

                        } catch (error) {
                          console.error('Share error:', error);
                          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

                          // Enhanced fallback with user feedback
                          try {
                            await Clipboard.setString(selectedPart.link);
                            Toast.show({
                              type: 'info',
                              text1: 'Link Copied Instead 📋',
                              text2: 'Share menu unavailable, but link is ready to paste!',
                              visibilityTime: 4000,
                            });
                          } catch (clipboardError) {
                            Toast.show({
                              type: 'error',
                              text1: 'Share Failed 😔',
                              text2: 'Unable to share or copy link. Please try again.',
                              visibilityTime: 4000,
                            });
                          }
                        }
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="share-outline" size={20} color="rgba(106, 0, 205, 1)" />
                      <Text style={styles.shareButtonText}>Share</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.buyButton}
                      onPress={() => handleBuyNow(selectedPart.link)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.buyButtonContent}>
                        <FontAwesome5 name="shopping-bag" size={20} color="white" />
                        <Text style={styles.buyButtonText}>Buy Now</Text>
                        <Ionicons name="arrow-forward" size={20} color="white" />
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })()}
          </BlurView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: 'black' }}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: 'black' },
          headerTitle: 'Wardrobe',
          headerTitleStyle: { fontSize: 20, color: 'white' },
          headerShadowVisible: false,
          // headerLeft: () => {
          //   return (
          //     <Pressable
          //       style={styles.tryButtonWrapper}
          //       onPress={() => {
          //         router.push("/(user)/wardrobe/tryon")
          //         Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          //       }}
          //     >
          //       <BlurView intensity={20} tint="dark" style={styles.tryButtonBlur}>
          //         <LinearGradient
          //           colors={[
          //             'rgba(137, 0, 185, 0.4)',
          //             // 'rgba(255, 255, 255, 0.1)',
          //             Colors.light.tint,
          //           ]}
          //           start={{ x: 0, y: 0 }}
          //           end={{ x: 1, y: 1 }}
          //           style={styles.tryButtonGradient}
          //         >
          //           <View style={styles.tryButtonContent}>
          //             <Ionicons name="sparkles" size={16} color={'pink'} />
          //             <Text style={styles.tryButtonText}>AI tryon</Text>
          //           </View>
          //         </LinearGradient>
          //       </BlurView>
          //     </Pressable>
          //   )
          // },
        }}
      />

      <OutfitPartDetailsModal />

      {/* Cool Animated Slider */}
      <View style={styles.sliderContainer}>
        <BlurView intensity={20} tint="dark" style={styles.sliderBlur}>
          {/* Background slider track */}
          <View style={styles.sliderTrack}>
            <Animated.View
              style={[
                styles.sliderIndicator,
                {
                  transform: [
                    {
                      translateX: sliderAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, (Dimensions.get('window').width - 80) / 2],
                      }),
                    },
                  ],
                },
              ]}
            />
          </View>

          {/* Slider buttons */}
          <View style={styles.sliderButtons}>
            <TouchableOpacity
              style={styles.sliderButton}
              onPress={() => handleSectionChange('saved')}
              activeOpacity={0.8}
            >
              <Animated.View
                style={[
                  styles.sliderButtonContent,
                  {
                    transform: [{ scale: scaleAnim1 }],
                    opacity: opacityAnim1,
                  },
                ]}
              >
                <Ionicons
                  name="bookmark"
                  size={20}
                  color={selectedSection === 'saved' ? '#fff' : 'rgba(106, 0, 205, 1)'}
                />
                <Text
                  style={[
                    styles.sliderButtonText,
                    { color: selectedSection === 'saved' ? '#fff' : 'rgba(106, 0, 205, 1)' },
                  ]}
                >
                  Saved Posts
                </Text>
                {selectedSection === 'saved' && (
                  <View style={styles.activeIndicator}>
                    <Text style={styles.activeIndicatorText}>
                      {Array.isArray(posts) ? posts.length : 0}
                    </Text>
                  </View>
                )}
              </Animated.View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sliderButton}
              onPress={() => handleSectionChange('parts')}
              activeOpacity={0.8}
            >
              <Animated.View
                style={[
                  styles.sliderButtonContent,
                  {
                    transform: [{ scale: scaleAnim2 }],
                    opacity: opacityAnim2,
                  },
                ]}
              >
                <FontAwesome5
                  name="tshirt"
                  size={18}
                  color={selectedSection === 'parts' ? '#fff' : 'rgba(106, 0, 205, 1)'}
                />
                <Text
                  style={[
                    styles.sliderButtonText,
                    { color: selectedSection === 'parts' ? '#fff' : 'rgba(106, 0, 205, 1)' },
                  ]}
                >
                  Outfit Parts
                </Text>
                {selectedSection === 'parts' && (
                  <View style={styles.activeIndicator}>
                    <Text style={styles.activeIndicatorText}>
                      {allParts.length}
                    </Text>
                  </View>
                )}
              </Animated.View>
            </TouchableOpacity>
          </View>
        </BlurView>
      </View>

      {/* Section Content */}
      {selectedSection === 'saved' ? (
        <FlatList
          style={{ alignSelf: 'center', width: '100%' }}
          data={
            Array.isArray(posts)
              ? posts.filter((item) => {
                return (
                  !!item.posts &&
                  typeof item.posts === 'object' &&
                  !('error' in item.posts) &&
                  'id' in item.posts &&
                  'caption' in item.posts
                );
              }) as SavedPostWithPost[]
              : []
          }
          numColumns={1}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            alignItems: 'center',
            paddingBottom: 120,
            paddingTop: 20, // Add top padding
          }}
          // Add these props to fix rendering issues
          removeClippedSubviews={false}
          windowSize={5}
          initialNumToRender={3}
          maxToRenderPerBatch={2}
          updateCellsBatchingPeriod={50}
          showsVerticalScrollIndicator={true}
          bounces={true}
          renderItem={({ item, index }) => {

            if (
              !item.posts ||
              typeof item.posts !== 'object' ||
              !('id' in item.posts) ||
              !('caption' in item.posts)
            ) {
              console.log('Item filtered out:', item.id);
              return null;
            }

            const post = item.posts as PostType;
            let images: string[] = typeof post.product_image === 'string' ? JSON.parse(post.product_image) : Array.isArray(post.product_image) ? post.product_image : [];
            let links: string[] = typeof post.product_link === 'string' ? JSON.parse(post.product_link) : Array.isArray(post.product_link) ? post.product_link : [];
            let titles: string[] = typeof post.product_title === 'string' ? JSON.parse(post.product_title) : Array.isArray(post.product_title) ? post.product_title : [];

            return (
              <View style={[styles.savedPostCard, {
                width: width * 0.95,
                marginBottom: 0,
                minHeight: 600,
                alignSelf: 'center',
                justifyContent: 'center',
                alignItems: 'center'
              }]}>
                <Post
                  post={{ ...post, profiles: item.posts?.profiles }}
                  avatarSize={45}
                  usernameFontSize={22}
                />
              </View>
            );
          }}
        />
      ) : (
        <View style={{ flex: 1, width: '100%', alignItems: 'center' }}>
          {/* Search Bar */}
          <BlurView intensity={15} tint="dark" style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <Ionicons name="search" size={20} color="rgba(106, 0, 205, 1)" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search outfit parts..."
                placeholderTextColor="#666"
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={20} color="#666" />
                </TouchableOpacity>
              )}
            </View>
          </BlurView>

          {/* Controls */}
          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={styles.sortButton}
              onPress={() => setSortAsc((s) => !s)}
            >
              <Ionicons
                name={sortAsc ? "arrow-up" : "arrow-down"}
                size={16}
                color="rgba(106, 0, 205, 1)"
              />
              <Text style={styles.sortText}>
                {sortAsc ? 'A-Z' : 'Z-A'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.generatorButton}
              onPress={handleGenerateOutfit}
              activeOpacity={0.8}
            >
              <FontAwesome5 name="magic" size={16} color="white" />
              <Text style={styles.generatorText}>Generate Outfit</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.resultsText}>
            Showing {filteredParts.length} of {allParts.length} items
          </Text>

          {/* Outfit Generator Modal */}
          <Modal
            visible={generatorVisible}
            transparent
            animationType="slide"
            onRequestClose={() => setGeneratorVisible(false)}
          >
            <View style={styles.modalOverlay}>
              <BlurView intensity={30} tint="dark" style={styles.generatorModal}>
                <Text style={styles.modalTitle}>✨ Your Perfect Outfit</Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {generatedOutfit.length === 0 ? (
                    <Text style={styles.noOutfitText}>Add more items to generate outfits!</Text>
                  ) : (
                    generatedOutfit.map((part, idx) => (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => showPartDetails(part)}
                        style={styles.outfitItem}
                        activeOpacity={0.8}
                      >
                        <Image
                          source={{ uri: part.image }}
                          style={styles.outfitImage}
                          resizeMode="cover"
                        />
                        <Text style={styles.outfitTitle}>{part.title}</Text>
                      </TouchableOpacity>
                    ))
                  )}
                </ScrollView>
                <TouchableOpacity
                  onPress={() => setGeneratorVisible(false)}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
              </BlurView>
            </View>
          </Modal>

          {/* Outfit Parts List */}
          {isLoading ? (
            <ActivityIndicator size="large" color="rgba(106, 0, 205, 1)" style={{ marginTop: 40 }} />
          ) : (
            <ScrollView
              contentContainerStyle={styles.partsGrid}
              showsVerticalScrollIndicator={false}
            >
              {filteredParts.length === 0 && (
                <Text style={styles.emptyText}>No outfit parts found.</Text>
              )}
              {filteredParts.map((part, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => showPartDetails(part)}
                  style={styles.partItem}
                  activeOpacity={0.8}
                >
                  <Image
                    source={{ uri: part.image }}
                    style={styles.partImage}
                    resizeMode="cover"
                  />
                  <Text style={styles.partTitle} numberOfLines={2}>
                    {part.title}
                  </Text>
                  <View style={[styles.partTypeChip, { backgroundColor: getTypeColor(part.type) }]}>
                    <Text style={styles.partTypeText}>{getTypeEmoji(part.type)}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
}

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  // ... existing styles ...
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
// Add these styles to your StyleSheet
tryButtonWrapper: {
  borderRadius: 20,
  overflow: 'hidden',
  // marginLeft: 16,
  // marginRight: 24,
},

tryButtonBlur: {
  overflow: 'hidden',
  borderRadius: 20,
},

tryButtonGradient: {
  borderRadius: 20,
  borderWidth: 2,
  borderColor: 'rgba(255, 255, 255, 0.15)',
},

tryButtonContent: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: 16,
  paddingVertical: 7,
  gap: 8,
  backgroundColor: 'rgba(255, 0, 195, 0.0005)'
},

tryButtonText: {
  color: 'white',
  fontSize: 14,
  fontWeight: '600',
},
  // Cool Slider Styles
  sliderContainer: {
    margin: 20,
    marginBottom: 10,
    borderRadius: 30,
    overflow: 'hidden',
  },
  sliderBlur: {
    borderRadius: 30,
    overflow: 'hidden',
    position: 'relative',
  },
  sliderTrack: {
    height: 60,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 30,
    position: 'relative',
    overflow: 'hidden',
  },
  sliderIndicator: {
    position: 'absolute',
    top: 4,
    left: 4,
    bottom: 4,
    width: (width - 88) / 2,
    backgroundColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 26,
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  sliderButtons: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  sliderButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sliderButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  activeIndicator: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 6,
  },
  activeIndicatorText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },

  // Part Details Modal Styles
  detailsModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'flex-end',
  },
  detailsModalBackdrop: {
    flex: 1,
  },
  detailsModalContent: {
    height: height * 0.85,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: 'hidden',
  },
  detailsBlur: {
    flex: 1,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  detailsHeaderLeft: {
    flex: 1,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
    gap: 6,
  },
  typeEmoji: {
    fontSize: 16,
  },
  typeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  detailsCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 16,
    right: 16,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    gap: 6,
  },
  brandText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 8,
  },
  shareButtonText: {
    color: 'rgba(106, 0, 205, 1)',
    fontSize: 16,
    fontWeight: '600',
  },
  buyButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(106, 0, 205, 1)',
  },
  buyButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 12,
  },
  buyButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  // Content Styles
  savedPostCard: {
    margin: 8,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  productsContainer: {
    marginTop: 15,
    borderRadius: 15,
    overflow: 'hidden',
    padding: 15,
  },
  productsTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  productsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  productItem: {
    alignItems: 'center',
    width: 80,
  },
  productImage: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: '#333',
    marginBottom: 6,
  },
  productTitle: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },

  // Search and Controls
  searchContainer: {
    width: '90%',
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 15,
    marginTop: 10,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
  },
  controlsRow: {
    flexDirection: 'row',
    width: '90%',
    gap: 12,
    marginBottom: 15,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 18,
    gap: 6,
  },
  sortText: {
    color: 'rgba(106, 0, 205, 1)',
    fontWeight: '600',
  },
  generatorButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 24,
    gap: 8,
  },
  generatorText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  resultsText: {
    color: '#ccc',
    fontSize: 14,
    marginBottom: 15,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  generatorModal: {
    width: '85%',
    maxHeight: '70%',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  noOutfitText: {
    color: '#ccc',
    fontSize: 16,
    textAlign: 'center',
    marginVertical: 20,
  },
  outfitItem: {
    alignItems: 'center',
    marginBottom: 14,
    backgroundColor: 'rgba(137, 0, 185, 0.1)',
    borderRadius: 12,
    padding: 12,
  },
  outfitImage: {
    width: 70,
    height: 70,
    borderRadius: 10,
    backgroundColor: '#333',
    marginBottom: 6,
  },
  outfitTitle: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 120,
  },
  closeButton: {
    marginTop: 10,
    backgroundColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  closeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },

  // Parts Grid
  partsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingBottom: 100,
  },
  partItem: {
    alignItems: 'center',
    margin: 8,
    backgroundColor: 'rgba(137, 0, 185, 0.1)',
    borderRadius: 12,
    padding: 8,
    position: 'relative',
  },
  partImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#333',
    marginBottom: 4,
  },
  partTitle: {
    color: '#fff',
    fontSize: 12,
    maxWidth: 70,
    textAlign: 'center',
    marginBottom: 6,
  },
  partTypeChip: {
    position: 'absolute',
    top: 4,
    right: 4,
    borderRadius: 10,
    padding: 3,
  },
  partTypeText: {
    fontSize: 12,
  },
  emptyText: {
    color: '#fff',
    marginTop: 20,
    fontSize: 16,
  },

  // Legacy styles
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
    aspectRatio: 0.6,
    borderRadius: 12,
    marginBottom: 16,
  },
  caption: {
    color: 'white',
    fontSize: 18,
    marginTop: 20,
    textAlign: 'center',
  },
  link: {
    color: 'rgba(106, 0, 205, 1)',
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
    marginLeft: 16,
  },
  detailsContainer: {
    flex: 1,
    padding: 24,
  },
  detailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    zIndex: 10,
  },
  detailsScrollView: {
    flex: 1,
  },
  detailsScrollContent: {
    paddingBottom: 20,
  },
  detailsImageContainer: {
    height: 300,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 24,
    position: 'relative',
  },
  detailsInfo: {
    marginBottom: 24,
  },
  detailsTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    lineHeight: 30,
  },

  // Horizontally Scrollable Features
  detailsFeaturesScroll: {
    marginBottom: 16,
  },
  detailsFeaturesContent: {
    paddingRight: 20,
  },
  featureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 12,
    gap: 6,
  },
  featureChipText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },

  // Legacy feature styles (kept for compatibility)
  detailsFeatures: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  featureText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
  },

  detailsDescription: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 16,
  },
  descriptionText: {
    color: '#ccc',
    fontSize: 16,
    lineHeight: 24,
  },

  // Updated Quick Stats Styles
  quickStatsContainer: {
    marginBottom: 20,
  },
  quickStatsTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    paddingLeft: 4,
  },
  quickStatsContent: {
    paddingRight: 20,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 12,
    gap: 8,
  },
  statChipText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // Legacy quick stats (kept for compatibility)
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    paddingVertical: 16,
  },
  statItem: {
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500',
  },

  scrollBottomPadding: {
    height: 20,
  },

  // Fixed Action Buttons
  detailsActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
});