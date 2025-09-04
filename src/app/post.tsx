import { StyleSheet, Image, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, FlatList, Dimensions } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import ContentLoader, { Rect } from 'react-content-loader/native';
import { AntDesign, Entypo, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system';
import { Animated, Easing } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring, withTiming, withSequence, withRepeat } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import React from 'react';
import { useQueryClient } from '@tanstack/react-query';

const { width, height } = Dimensions.get('window');

export default function Post() {
  const router = useRouter();
  const { session, profile, isAdmin } = useAuth();
  const [latestUrl, setLatestUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState<string>("");
  const [imageLoading, setImageLoading] = useState(true);
  const [numParts, setNumParts] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const [links, setLinks] = useState<{ link: string; title: string; image: string }[]>([{ link: '', title: '', image: '' }]);
  const dynamicMinHeight = 800 + links.length * 60;
  const { photoUri } = useLocalSearchParams();
  const [isWeeklyTheme, setIsWeeklyTheme] = useState(false);
  const [isSnatchCircle, setIsSnatchCircle] = useState(false);
  const googleAPI = process.env.GOOGLE_API;
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const queryClient = useQueryClient();

  // Enhanced particle background
  const ParticleBackground = () => {
    const particles = React.useMemo(() =>
      Array.from({ length: 12 }, (_, i) => ({
        id: i,
        left: Math.random() * width,
        top: Math.random() * height,
        size: Math.random() * 3 + 1,
        animatedOpacity: new Animated.Value(Math.random() * 0.3 + 0.1),
        animatedY: new Animated.Value(0),
        color: ['rgba(106, 0, 205, 1)', '#EC4899', '#8B5CF6'][Math.floor(Math.random() * 3)],
      })), []
    );

    React.useEffect(() => {
      particles.forEach((particle) => {
        // Floating animation
        const floatAnimation = Animated.loop(
          Animated.sequence([
            Animated.timing(particle.animatedY, {
              toValue: -15,
              duration: 3000 + Math.random() * 2000,
              useNativeDriver: true,
            }),
            Animated.timing(particle.animatedY, {
              toValue: 15,
              duration: 3000 + Math.random() * 2000,
              useNativeDriver: true,
            }),
          ]),
          { iterations: -1 }
        );

        // Opacity animation
        const opacityAnimation = Animated.loop(
          Animated.sequence([
            Animated.timing(particle.animatedOpacity, {
              toValue: 0.4,
              duration: 2500,
              useNativeDriver: true,
            }),
            Animated.timing(particle.animatedOpacity, {
              toValue: 0.1,
              duration: 2500,
              useNativeDriver: true,
            }),
          ]),
          { iterations: -1 }
        );

        // Start animations with random delays
        setTimeout(() => {
          floatAnimation.start();
          opacityAnimation.start();
        }, Math.random() * 2000);
      });
    }, [particles]);

    return (
      <View style={StyleSheet.absoluteFill}>
        {particles.map((particle) => (
          <Animated.View
            key={particle.id}
            style={{
              position: 'absolute',
              left: particle.left,
              top: particle.top,
              width: particle.size,
              height: particle.size,
              backgroundColor: particle.color,
              borderRadius: particle.size / 2,
              opacity: particle.animatedOpacity,
              transform: [{ translateY: particle.animatedY }],
            }}
          />
        ))}
      </View>
    );
  };

  useEffect(() => {
    setLinks((prev) => {
      const arr = [...prev];
      if (arr.length < numParts) {
        return arr.concat(Array(numParts - arr.length).fill(""));
      } else {
        return arr.slice(0, numParts);
      }
    });
  }, [numParts]);

  async function runSearch(query: string) {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearchLoading(true);

    try {
      const res = await fetch(
        `https://www.googleapis.com/customsearch/v1?q=${encodeURIComponent(
          query
        )}&key=AIzaSyDe5nUC7KKAhkysUfBB9ofQ2FKRM9rE_Qc&cx=6244d8dfb5f2945f9&searchType=image`
      );
      const data = await res.json();

      if (data.items) {
        setSearchResults(data.items);
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    }
    setSearchLoading(false);
  }

  useEffect(() => {
    setNumParts(links.filter(link => link.link.trim()).length);
  }, [links]);

  useEffect(() => {
    setLinks([{ link: '', title: '', image: '' }]);
    setCaption('');
    setSearchQuery('');
    setSearchResults([]);
  }, []);

  type OutfitPart = {
    image: string;
    url: string;
    title: string;
  };

  function insertLinkToInputs(
    prevLinks: { link: string; title: string; image: string }[],
    newLink: string,
    newTitle: string,
    newImage: string
  ): { link: string; title: string; image: string }[] {
    let newLinks = [...prevLinks];
    const emptyIdx = newLinks.findIndex(l => !l.link.trim());
    const newPart = { link: newLink, title: newTitle, image: newImage };

    if (emptyIdx !== -1) {
      newLinks[emptyIdx] = newPart;
    } else {
      newLinks.push(newPart);
    }

    if (newLinks.every(l => l.link.trim())) {
      newLinks.push({ link: '', title: '', image: '' });
    }

    while (
      newLinks.length > 1 &&
      !newLinks[newLinks.length - 1].link.trim() &&
      !newLinks[newLinks.length - 2].link.trim()
    ) {
      newLinks.pop();
    }

    return newLinks;
  }

  const toggleStyle = (style: string) => {
    setSelectedStyles(prev => {
      if (prev.includes(style)) {
        return prev.filter(s => s !== style);
      } else if (prev.length < 3) {
        return [...prev, style];
      } else {
        // Optionally show a message or haptic feedback
        Toast.show({
          type: 'info',
          text1: 'You can select up to 3 style tags only!',
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        return prev;
      }
    });
  };

  const savePostToSupabase = async () => {
    if (!photoUri) {
      alert('No photo!');
      return;
    }
    if (!session?.user?.id) {
      alert('No user session!');
      return;
    }

    try {
      setIsUploading(true);
      const photoUriStr = Array.isArray(photoUri) ? photoUri[0] : photoUri;
      const fileName = photoUriStr.split('/').pop() || `photo-${Date.now()}.jpg`;
      const fileType = 'image/jpeg';
      const fileData = await FileSystem.readAsStringAsync(photoUriStr, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // MODERATION CHECK
      try {
        console.log('Checking content moderation before upload...');

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch("http://192.168.0.128:3000/moderate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageData: fileData,
            useBase64: true
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          const moderation = await response.json();
          console.log('Moderation result:', moderation);

          const { detection } = moderation;
          if (detection && typeof detection === 'object') {
            console.log('Detection results:', {
              adult: detection.adult,
              violence: detection.violence,
              racy: detection.racy
            });

            const riskyContent =
              detection.adult === "LIKELY" ||
              detection.adult === "VERY_LIKELY" ||
              detection.violence === "LIKELY" ||
              detection.violence === "VERY_LIKELY" ||
              detection.racy === "VERY_LIKELY";

            if (riskyContent) {
              alert("Content flagged as inappropriate and cannot be uploaded. Please try a different image.");
              setIsUploading(false);
              return;
            } else {
              console.log('Content passed moderation checks - proceeding with upload');
            }
          } else {
            console.log('No detection data - proceeding with upload (moderation service issue)');
          }
        } else {
          console.log('Moderation service error - proceeding with upload');
        }
      } catch (moderationError) {
        console.log(
          "Moderation check failed - proceeding with upload:",
          typeof moderationError === "object" && moderationError !== null && "message" in moderationError
            ? (moderationError as { message?: string }).message
            : String(moderationError)
        );
      }

      const filePath = `${session.user.id}/${fileName}`;
      const byteCharacters = atob(fileData);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('images')
        .upload(filePath, byteArray, {
          contentType: fileType,
          upsert: true,
        });

      if (uploadError) {
        console.error('Supabase upload error:', uploadError);
        alert('Failed to upload photo!');
        setIsUploading(false);
        return;
      }

      const { data: publicUrlData } = supabase
        .storage
        .from('images')
        .getPublicUrl(filePath);

      const { data, error } = await supabase
        .from('posts')
        .insert({
          user_id: session.user.id,
          photo_url: publicUrlData.publicUrl,
          caption: caption,
          links: links.filter(l => l.link.trim()).map(l => l.link),
          product_link: links.filter(l => l.link.trim()).map(l => l.link),
          product_title: links.filter(l => l.link.trim()).map(l => l.title),
          product_image: links.filter(l => l.link.trim()).map(l => l.image),
          created_at: new Date().toISOString(),
          is_weekly_theme: isWeeklyTheme,
          is_close_friends: isSnatchCircle,
          styles: selectedStyles
        });

      if (!error) {
        queryClient.invalidateQueries({queryKey: ['posts']});
      }

      if (error) {
        console.error('Supabase insert error:', error);
        alert('Failed to save post!');
        setIsUploading(false);
        return;
      }

      router.replace("/(user)");
      setIsUploading(false);
      Toast.show({
        type: 'success',
        text1: "Your fit just hit the grid! 🔥",
        text2: "Your fit is posted! 💯👗👟"
      });

      setLinks([{ link: '', title: '', image: '' }]);
      setCaption('');
      setSearchQuery('');
      setSearchResults([]);
      setSelectedStyles([]);

    } catch (err) {
      console.error('Unexpected error:', err);
      alert('Unexpected error!');
      setIsUploading(false);
    }
  };

  const scaleWeekly = useSharedValue(1);
  const scaleCircle = useSharedValue(1);

  const animatedStyleWeekly = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scaleWeekly.value }],
    };
  });
  const animatedStyleCircle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scaleCircle.value }],
    };
  });

  return (
    <View style={styles.mainContainer}>
      <ParticleBackground />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContainer, { minHeight: dynamicMinHeight, paddingBottom: 20 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Enhanced Header */}
          <BlurView intensity={20} tint="dark" style={styles.headerContainer}>
            <View style={styles.headerContent}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => router.replace("/(user)/takePhoto")}
                activeOpacity={0.8}
              >
                <View style={styles.cancelButtonContainer}>
                  <AntDesign name="close" size={22} color="white" />
                </View>
              </TouchableOpacity>

              <Text style={styles.headerTitle}>Create Post</Text>

              <TouchableOpacity
                style={styles.postButton}
                onPress={savePostToSupabase}
                disabled={isUploading}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={isUploading ? ['#666', '#888'] : ['rgba(106, 0, 205, 1)', '#600069ff']}
                  style={styles.postButtonGradient}
                >
                  {isUploading ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <>
                      <Text style={styles.postButtonText}>Post</Text>
                      <Ionicons name="send" size={16} color="white" />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </BlurView>

          <View style={styles.contentContainer}>
            {photoUri ? (
              <>
                {/* Enhanced Photo Container */}
                <BlurView intensity={15} tint="dark" style={styles.photoContainer}>
                  <LinearGradient
                    colors={['rgba(137, 0, 185, 0.1)', 'transparent']}
                    style={styles.photoGradient}
                  >
                    <View style={styles.imageWrapper}>
                      <Image
                        source={{ uri: Array.isArray(photoUri) ? photoUri[0] : photoUri }}
                        style={styles.mainImage}
                      />
                      <LinearGradient
                        colors={['transparent', 'rgba(0,0,0,0.3)']}
                        style={styles.imageOverlay}
                      />
                    </View>
                  </LinearGradient>
                </BlurView>

                {/* Enhanced Caption Input */}
                <BlurView intensity={15} tint="dark" style={styles.captionContainer}>
                  <TextInput
                    style={styles.captionInput}
                    placeholder="What's on your mind? ✨"
                    value={caption}
                    onChangeText={setCaption}
                    maxLength={100}
                    placeholderTextColor="rgba(255,255,255,0.5)"
                    multiline={false}
                    numberOfLines={1}
                    scrollEnabled={false}
                  />
                  <Text style={styles.characterCount}>{caption.length}/100</Text>
                </BlurView>

                {/* Enhanced Style Bubbles */}
                <View style={styles.sectionContainer}>
                  <Text style={styles.sectionTitle}>🎨 Style Tags</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.styleBubblesScroll}
                    contentContainerStyle={styles.styleBubblesContent}
                  >
                    {[
                      { emoji: '👔', style: 'Business', color: '#3B82F6' },
                      { emoji: '👗', style: 'Classy', color: '#ffb700ff' },
                      { emoji: '👟', style: 'Casual', color: '#10B981' },
                      { emoji: '🔥', style: 'Streetwear', color: '#343434ff' },
                      { emoji: '🌟', style: 'Glam', color: '#8B5CF6' },
                      { emoji: '🎨', style: 'Artistic', color: '#EF4444' },
                      { emoji: '🏖️', style: 'Beach', color: '#06B6D4' },
                      { emoji: '🎭', style: 'Vintage', color: '#84CC16' },
                      { emoji: '🌸', style: 'Soft', color: '#F472B6' },
                      { emoji: '🖤', style: 'Gothic', color: '#1F2937' },
                      { emoji: '☀️', style: 'Summer', color: '#FBBF24' }
                    ].map((item, index) => (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.styleBubble,
                          {
                            backgroundColor: selectedStyles.includes(item.style) ? item.color : 'rgba(255,255,255,0.1)',
                            borderColor: item.color,
                            borderWidth: selectedStyles.includes(item.style) ? 2 : 1,
                          }
                        ]}
                        onPress={() => toggleStyle(item.style)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.bubbleEmoji}>{item.emoji}</Text>
                        <Text style={[
                          styles.bubbleText,
                          { color: selectedStyles.includes(item.style) ? 'white' : 'rgba(255,255,255,0.8)' }
                        ]}>
                          {item.style}
                        </Text>
                        {selectedStyles.includes(item.style) && (
                          <Ionicons name="checkmark" size={14} color="white" style={{ marginLeft: 4 }} />
                        )}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* Enhanced Search Section */}
                <View style={styles.sectionContainer}>
                  <Text style={styles.sectionTitle}>🛍️ Product Search</Text>

                  <BlurView intensity={15} tint="dark" style={styles.searchContainer}>
                    <View style={styles.searchInputContainer}>
                      <Ionicons name="search" size={20} color="rgba(255,255,255,0.6)" style={styles.searchIcon} />
                      <TextInput
                        style={styles.searchInput}
                        placeholder="What are you wearing?"
                        placeholderTextColor="rgba(255,255,255,0.5)"
                        value={searchQuery}
                        onChangeText={text => {
                          setSearchQuery(text);
                          runSearch(text);
                        }}
                        returnKeyType="search"
                      />
                      {searchLoading && (
                        <ActivityIndicator size="small" color="rgba(106, 0, 205, 1)" style={styles.searchLoader} />
                      )}
                    </View>
                  </BlurView>

                  {/* Search Results */}
                  {searchResults.length > 0 && (
                    <View style={styles.searchResultsContainer}>
                      {searchResults.slice(0, 5).map((item, idx) => {
                        const title = item.title;
                        const imgSrc = item.pagemap?.cse_thumbnail?.[0]?.src || item.link;
                        const website = item.displayLink || item.formattedUrl || '';
                        return (
                          <BlurView key={item.cacheId || item.link || idx} intensity={10} tint="dark" style={styles.searchResultItem}>
                            <Image
                              source={{ uri: imgSrc }}
                              style={styles.searchResultImage}
                              resizeMode="cover"
                            />
                            <View style={styles.searchResultContent}>
                              <Text style={styles.searchResultTitle} numberOfLines={1} ellipsizeMode="tail">
                                {title}
                              </Text>
                              <Text style={styles.searchResultWebsite} numberOfLines={1} ellipsizeMode="tail">
                                {website}
                              </Text>
                            </View>
                            <TouchableOpacity
                              onPress={() => {
                                setLinks(prev =>
                                  insertLinkToInputs(
                                    prev,
                                    item.image?.contextLink || '',
                                    item.title,
                                    item.link
                                  )
                                );
                                Toast.show({
                                  type: 'success',
                                  text1: 'Link selected ✨',
                                  text2: `Added from ${website}`,
                                });
                              }}
                              style={styles.selectButton}
                              activeOpacity={0.8}
                            >
                              <LinearGradient
                                colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 1)']}
                                style={styles.selectButtonGradient}
                              >
                                <Text style={styles.selectButtonText}>Select</Text>
                                <Ionicons name="add" size={14} color="white" />
                              </LinearGradient>
                            </TouchableOpacity>
                          </BlurView>
                        );
                      })}
                    </View>
                  )}
                </View>

                {/* Enhanced Options */}
                <BlurView intensity={15} tint="dark" style={styles.optionsContainer}>
                  <Text style={styles.sectionTitle}>🎯 Post Options</Text>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
                      setIsWeeklyTheme(!isWeeklyTheme);
                      scaleWeekly.value = withSpring(1.2, { damping: 5 }, () => {
                        scaleWeekly.value = withSpring(1);
                      });
                    }}
                    style={styles.optionRow}
                  >
                    <Animated.View style={[styles.optionToggle, animatedStyleWeekly, {
                      backgroundColor: isWeeklyTheme ? '#57B9FF' : 'rgba(255,255,255,0.1)',
                      borderColor: '#57B9FF'
                    }]}>
                      {isWeeklyTheme && (
                        <MaterialCommunityIcons name="star-four-points" size={18} color="white" />
                      )}
                    </Animated.View>
                    <View style={styles.optionTextContainer}>
                      <Text style={styles.optionTitle}>Weekly Theme</Text>
                      <Text style={styles.optionSubtitle}>Join the weekly style challenge</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
                      setIsSnatchCircle(!isSnatchCircle);
                      scaleCircle.value = withSpring(1.2, { damping: 5 }, () => {
                        scaleCircle.value = withSpring(1);
                      });
                    }}
                    style={styles.optionRow}
                  >
                    <Animated.View style={[styles.optionToggle, animatedStyleCircle, {
                      backgroundColor: isSnatchCircle ? '#EC4899' : 'rgba(255,255,255,0.1)',
                      borderColor: '#EC4899'
                    }]}>
                      {isSnatchCircle && (
                        <MaterialCommunityIcons name="star-four-points" size={18} color="white" />
                      )}
                    </Animated.View>
                    <View style={styles.optionTextContainer}>
                      <Text style={styles.optionTitle}>Snatch Circle</Text>
                      <Text style={styles.optionSubtitle}>Share with close friends only</Text>
                    </View>
                  </TouchableOpacity>
                </BlurView>

                {/* Enhanced Product Links */}
                {links.some(link => link.link.trim()) && (
                  <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>🔗 Selected Products ({links.filter(l => l.link.trim()).length})</Text>

                    {links.map((part, idx) => {
                      if (!part.link.trim()) return null;
                      return (
                        <BlurView key={idx} intensity={10} tint="dark" style={styles.productLinkItem}>
                          <View style={styles.productLinkContent}>
                            <Text style={styles.productLinkTitle} numberOfLines={1}>
                              {part.title || `Product ${idx + 1}`}
                            </Text>
                            <Text style={styles.productLinkUrl} numberOfLines={1}>
                              {part.link}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => {
                              setLinks(prev => {
                                const newLinks = prev.filter((_, i) => i !== idx);
                                if (newLinks.length === 0 || newLinks.every(l => l.link.trim())) {
                                  newLinks.push({ link: '', title: '', image: '' });
                                }
                                return newLinks;
                              });
                            }}
                            style={styles.removeButton}
                            activeOpacity={0.7}
                          >
                            <AntDesign name="close" size={16} color="white" />
                          </TouchableOpacity>
                        </BlurView>
                      );
                    })}
                  </View>
                )}
              </>
            ) : (
              <BlurView intensity={20} tint="dark" style={styles.noPhotoContainer}>
                <Ionicons name="image-outline" size={80} color="rgba(255,255,255,0.5)" />
                <Text style={styles.noPhotoText}>No photo found</Text>
              </BlurView>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: 'black',
  },
  headerContainer: {
    marginTop: Platform.OS === 'ios' ? 50 : 30,
    marginHorizontal: 10,
    borderRadius: 40,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 20,
    width: 350
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: 'transparent',
  },
  cancelButton: {
    width: 40,
    height: 40,
  },
  cancelButtonContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  postButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  postButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  postButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  contentContainer: {
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  photoContainer: {
    borderRadius: 25,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  photoGradient: {
    padding: 20,
    alignItems: 'center',
  },
  imageWrapper: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  mainImage: {
    width: 250,
    height: 320,
    borderRadius: 20,
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '30%',
  },
  captionContainer: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  captionInput: {
    padding: 20,
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    backgroundColor: 'transparent',
  },
  characterCount: {
    textAlign: 'right',
    paddingHorizontal: 20,
    paddingBottom: 15,
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
  },
  sectionContainer: {
    width: '100%',
    marginBottom: 25,
  },
  sectionTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  styleBubblesScroll: {
    marginBottom: 10,
  },
  styleBubblesContent: {
    paddingHorizontal: 15,
    gap: 12,
  },
  styleBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 25,
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  bubbleEmoji: {
    fontSize: 16,
    marginRight: 8,
  },
  bubbleText: {
    fontSize: 14,
    fontWeight: '600',
  },
  optionsContainer: {
    width: 300,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 20,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    backgroundColor: 'transparent',
  },
  optionToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    marginRight: 15,
  },
  optionTextContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  optionTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  optionSubtitle: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
  },
  searchContainer: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 15,
    marginHorizontal: -40,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'transparent',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    color: 'white',
    fontSize: 16,
    backgroundColor: 'transparent',
  },
  searchLoader: {
    marginLeft: 10,
  },
  searchResultsContainer: {
    gap: 10,
    width: 300
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 12,
  },
  searchResultImage: {
    width: 45,
    height: 45,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#333',
  },
  searchResultContent: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  searchResultTitle: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
    marginBottom: 2,
  },
  searchResultWebsite: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
  },
  selectButton: {
    borderRadius: 15,
    overflow: 'hidden',
  },
  selectButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  selectButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 12,
  },
  productLinkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 15,
    marginBottom: 10,
  },
  productLinkContent: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  productLinkTitle: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
    marginBottom: 2,
  },
  productLinkUrl: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
  },
  removeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,0,0,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,0,0,0.3)',
  },
  noPhotoContainer: {
    padding: 60,
    borderRadius: 25,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  noPhotoText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 18,
    marginTop: 20,
    textAlign: 'center',
  },

  // Legacy styles for compatibility
  scrollContainer: {
    alignItems: 'center',
    paddingTop: 0,
    backgroundColor: 'transparent',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    flex: 1,
    alignItems: 'center',
  },
  input: {
    marginTop: 12,
    width: '100%',
    minHeight: 48,
    padding: 12,
    fontSize: 16,
    color: 'white',
    textAlign: "center",
    marginBottom: 30,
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
  linkInput: {
    width: '80%',
    minHeight: 40,
    padding: 10,
    fontSize: 15,
    color: 'white',
    textAlign: "center",
    marginRight: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(106, 0, 205, 1)',
    marginTop: 10,
    marginBottom: 4,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    justifyContent: 'center',
    marginTop: 30,
  },
  selectorButton: {
    backgroundColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginHorizontal: 16,
  },
  selectorButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  selectorLabel: {
    color: '#fff',
    fontSize: 16,
  },
  linkInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '80%',
    marginTop: 10,
    marginBottom: 4,
  },
  themeToggle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111',
    borderColor: '#57B9FF',
    borderWidth: 2,
    shadowColor: '#57B9FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    marginRight: 10,
  },
  circleToggle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111',
    borderColor: '#57B9FF',
    borderWidth: 2,
    shadowColor: '#57B9FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    marginRight: 10,
  },
  detectButton: {
    backgroundColor: '#FF6F61',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 25,
    alignSelf: 'center',
    marginTop: 15,
    shadowColor: '#FF6F61',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  styleBubblesContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    gap: 12,
  },
});