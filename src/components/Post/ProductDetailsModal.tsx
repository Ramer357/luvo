import React, { useState, useCallback } from 'react';
import { Modal, Pressable, ScrollView, Image, StyleSheet, Share, Linking } from 'react-native';
import { Text, View } from '@/components/Themed';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import Animated, {
  FadeInUp,
  FadeOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { getTypeColor, guessProductType } from '@/utils/postUtils';
import { TIMEOUTS } from '@/constants/PostConstants';

type ProductDetailsModalProps = {
  visible: boolean;
  onClose: () => void;
  product: any;
};

const ProductDetailsModal = ({ visible, onClose, product }: ProductDetailsModalProps) => {
  const [copied, setCopied] = useState(false);
  const [titleExpanded, setTitleExpanded] = useState(false);

  const handleCopyLink = useCallback(async () => {
    if (product?.link) {
      await Clipboard.setStringAsync(product.link);
      setCopied(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTimeout(() => setCopied(false), TIMEOUTS.COPIED_INDICATOR);
    }
  }, [product?.link]);

  const handleShare = useCallback(async () => {
    try {
      await Share.share({
        message: `Check out this ${product?.title || 'item'}: ${product?.link || ''}`,
        url: product?.link,
        title: product?.title,
      });
    } catch (error) {
      // Handle share error silently
    }
  }, [product]);

  const handleBuyNow = useCallback(() => {
    if (product?.link) {
      Linking.openURL(product.link);
    }
  }, [product?.link]);

  if (!visible || !product) return null;

  const productType = guessProductType(product.title);
  const typeColor = getTypeColor(productType);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={styles.modalContent}
          onPress={(e) => e.stopPropagation()}
        >
          <Animated.View
            style={styles.container}
            entering={FadeInUp.springify().damping(20).stiffness(90)}
            exiting={FadeOutDown.duration(250)}
          >
            <BlurView intensity={80} tint="dark" style={styles.blur}>
              <LinearGradient
                colors={[
                  'rgba(137, 0, 185, 0.3)',
                  'rgba(0, 0, 0, 0.5)',
                  'rgba(0, 0, 0, 0.7)'
                ]}
                locations={[0, 0.5, 1]}
                style={StyleSheet.absoluteFill}
              />

              {/* Drag Indicator */}
              <View style={styles.dragIndicator}>
                <View style={styles.dragBar} />
              </View>

              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <View style={[styles.headerIconBadge, { backgroundColor: `${typeColor}40` }]}>
                    <MaterialCommunityIcons name="hanger" size={20} color={typeColor} />
                  </View>
                  <Text style={styles.title}>Product Details</Text>
                </View>
                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [
                    styles.closeButton,
                    pressed && styles.closeButtonPressed
                  ]}
                >
                  <Ionicons name="close" size={22} color="white" />
                </Pressable>
              </View>

              <ScrollView
                style={styles.content}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.contentContainer}
              >
                {/* Product Image */}
                {product.image && (
                  <View style={styles.imageContainer}>
                    <Image
                      source={{ uri: product.image }}
                      style={styles.image}
                      resizeMode="cover"
                    />
                    <LinearGradient
                      colors={['transparent', 'rgba(0, 0, 0, 0.4)']}
                      style={styles.imageGradient}
                    />
                    {product.brand && (
                      <View style={styles.imageBrandBadge}>
                        <MaterialCommunityIcons name="store-outline" size={14} color="white" />
                        <Text style={styles.imageBrandText}>{product.brand}</Text>
                      </View>
                    )}
                  </View>
                )}

                {/* Product Info */}
                <View style={styles.info}>
                  <View style={styles.titleSection}>
                    <View>
                      <Text
                        style={styles.productTitle}
                        numberOfLines={titleExpanded ? undefined : 2}
                      >
                        {product.title || 'Untitled Item'}
                      </Text>
                      {product.title && product.title.length > 50 && (
                        <Pressable
                          onPress={() => setTitleExpanded(!titleExpanded)}
                          style={styles.readMoreButton}
                        >
                          <Text style={styles.readMoreText}>
                            {titleExpanded ? 'Show less' : 'Read more'}
                          </Text>
                          <Ionicons
                            name={titleExpanded ? "chevron-up" : "chevron-down"}
                            size={14}
                            color="#d946ef"
                          />
                        </Pressable>
                      )}
                    </View>
                    <View style={[styles.typeTag, { backgroundColor: `${typeColor}30`, borderColor: typeColor }]}>
                      <Text style={[styles.typeText, { color: typeColor }]}>
                        {product.type || 'other'}
                      </Text>
                    </View>
                  </View>

                  {/* Divider */}
                  <View style={styles.divider} />
                  {/* Tags Section */}
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <Ionicons name="pricetag-outline" size={18} color="#d946ef" />
                      <Text style={styles.sectionTitle}>Tags</Text>
                    </View>
                    <View style={styles.tagsContainer}>
                      <View style={styles.tag}>
                        <Text style={styles.tagText}>#{product.type || 'fashion'}</Text>
                      </View>
                      <View style={styles.tag}>
                        <Text style={styles.tagText}>#outfit</Text>
                      </View>
                      <View style={styles.tag}>
                        <Text style={styles.tagText}>#style</Text>
                      </View>
                      {product.brand && (
                        <View style={styles.tag}>
                          <Text style={styles.tagText}>#{product.brand.toLowerCase().replace(/\s/g, '')}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </ScrollView>

              {/* Action Buttons */}
              <View style={styles.actions}>
                <View style={styles.actionRow}>
                  <Pressable
                    onPress={handleShare}
                    style={({ pressed }) => [
                      styles.actionButton,
                      pressed && styles.actionButtonPressed
                    ]}
                  >
                    <Feather name="share-2" size={20} color="white" />
                    <Text style={styles.actionText}>Share</Text>
                  </Pressable>

                  <Pressable
                    onPress={handleCopyLink}
                    style={({ pressed }) => [
                      styles.actionButton,
                      pressed && styles.actionButtonPressed,
                      copied && styles.actionButtonCopied
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={copied ? "check-circle" : "link-variant"}
                      size={20}
                      color={copied ? "#4CAF50" : "white"}
                    />
                    <Text style={[styles.actionText, copied && styles.actionTextCopied]}>
                      {copied ? "Copied!" : "Copy Link"}
                    </Text>
                  </Pressable>
                </View>

                {/* Buy Now Button */}
                {product.link && (
                  <Pressable
                    onPress={handleBuyNow}
                    style={({ pressed }) => [
                      styles.buyNowButton,
                      pressed && styles.buyNowButtonPressed
                    ]}
                  >
                    <LinearGradient
                      colors={['#8900b9', '#d946ef', '#e879f9']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.buyNowGradient}
                    >
                      <MaterialCommunityIcons name="shopping-outline" size={24} color="white" />
                      <Text style={styles.buyNowText}>Shop This Item</Text>
                      <Ionicons name="arrow-forward" size={20} color="white" />
                    </LinearGradient>
                  </Pressable>
                )}
              </View>
            </BlurView>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  container: {
    height: '90%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 16,
  },
  blur: {
    flex: 1,
  },
  dragIndicator: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 4,
  },
  dragBar: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  title: {
    color: 'white',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  closeButtonPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    transform: [{ scale: 0.95 }],
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  imageContainer: {
    height: 320,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  imageBrandBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  imageBrandText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  info: {
    gap: 20,
  },
  titleSection: {
    gap: 12,
  },
  productTitle: {
    color: 'white',
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 32,
    letterSpacing: 0.3,
  },
  typeTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  typeText: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 4,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionTitle: {
    color: 'white',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  descriptionText: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0.2,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tag: {
    backgroundColor: 'rgba(137, 0, 185, 0.25)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(217, 70, 239, 0.3)',
  },
  tagText: {
    color: '#e879f9',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  actions: {
    padding: 20,
    paddingTop: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 18,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  actionButtonPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    transform: [{ scale: 0.97 }],
  },
  actionButtonCopied: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderColor: 'rgba(76, 175, 80, 0.4)',
  },
  actionText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  actionTextCopied: {
    color: '#4CAF50',
  },
  buyNowButton: {
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#d946ef',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  buyNowButtonPressed: {
    transform: [{ scale: 0.98 }],
  },
  buyNowGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
    gap: 10,
  },
  buyNowText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
    flex: 1,
    textAlign: 'center',
  },
  readMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  readMoreText: {
    color: '#d946ef',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});

export default ProductDetailsModal;
