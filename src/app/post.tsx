import { StyleSheet, Image, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, FlatList } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import ContentLoader, { Rect } from 'react-content-loader/native';
import { AntDesign, Entypo, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Easing } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import * as Haptics from 'expo-haptics';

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
      } else {
        return [...prev, style];
      }
    });

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
      // Prepare file for upload
      setIsUploading(true);
      const photoUriStr = Array.isArray(photoUri) ? photoUri[0] : photoUri;
      const fileName = photoUriStr.split('/').pop() || `photo-${Date.now()}.jpg`;
      const fileType = 'image/jpeg';
      const fileData = await FileSystem.readAsStringAsync(photoUriStr, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // MODERATION CHECK FIRST - BEFORE UPLOADING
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
              // STOP HERE - Don't upload the post
              alert("Content flagged as inappropriate and cannot be uploaded. Please try a different image.");
              setIsUploading(false);
              return; // Exit function without uploading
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

      // Get public URL
      const { data: publicUrlData } = supabase
        .storage
        .from('images')
        .getPublicUrl(filePath);

      // Save post info to Supabase table
      const { data, error } = await supabase
        .from('posts')
        .insert([{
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
        }]);

      if (error) {
        console.error('Supabase insert error:', error);
        alert('Failed to save post!');
        setIsUploading(false);
        return;
      }

      // Success - post uploaded and saved
      router.replace("/(user)");
      setIsUploading(false);
      Toast.show({
        type: 'success',
        text1: "Your fit is ready to be snatched! 🔥",
        text2: "Your fit just hit the grid! 💯👗👟"
      });

      // Reset form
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
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: 'black' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24} // adjust if you have a header
    >
      <ScrollView
        contentContainerStyle={[styles.scrollContainer, { minHeight: dynamicMinHeight, paddingBottom: 20 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.image}>
          <View style={{ flexDirection: 'row', width: '100%', justifyContent: 'space-between', marginBottom: 30, marginTop: 0 }}>
            <TouchableOpacity
              style={[styles.cancelButton, { marginLeft: 30, zIndex: 20 }]}
              onPress={() => router.replace("/(user)/takePhoto")}
            >
              <AntDesign name="close" size={25} color={"white"} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.postButton, { marginRight: 20, marginTop: 25, minWidth: 80, alignItems: 'center', justifyContent: 'center' }]}
              onPress={savePostToSupabase}
              disabled={isUploading}
            >
              {isUploading ? (
                <ActivityIndicator color="#ffffffff" />
              ) : (
                <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 18, textAlign: 'center' }}>
                  Post
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {photoUri ? (
            <>
              <Image
                source={{ uri: Array.isArray(photoUri) ? photoUri[0] : photoUri }}
                style={{ width: 220, height: 300, borderRadius: 20 }}
              />
              <TextInput
                style={styles.input}
                placeholder="What's on your mind?"
                value={caption}
                onChangeText={setCaption}
                maxLength={100}
                placeholderTextColor="#888"
                multiline={false}
                numberOfLines={1}
                scrollEnabled={false}
              />
              <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} style={{ marginTop: 20, marginBottom: 20 }}>
                <View style={styles.styleBubblesContainer}>
                  {[
                    { emoji: '👔', style: 'Business', color: '#3B82F6' },
                    { emoji: '👗', style: 'Elegant', color: '#EC4899' },
                    { emoji: '👟', style: 'Casual', color: '#10B981' },
                    { emoji: '🔥', style: 'Streetwear', color: '#F59E0B' },
                    { emoji: '🌟', style: 'Glam', color: '#8B5CF6' },
                    { emoji: '🎨', style: 'Artistic', color: '#EF4444' },
                    { emoji: '🏖️', style: 'Beach', color: '#06B6D4' },
                    { emoji: '🎭', style: 'Vintage', color: '#84CC16' },
                    { emoji: '⚡', style: 'Edgy', color: '#6B7280' },
                    { emoji: '🌸', style: 'Soft', color: '#F472B6' },
                    { emoji: '🖤', style: 'Gothic', color: '#1F2937' },
                    { emoji: '☀️', style: 'Summer', color: '#FBBF24' }
                  ].map((item, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.styleBubble,
                        {
                          backgroundColor: item.color,
                          opacity: selectedStyles.includes(item.style) ? 1 : 0.7
                        }
                      ]}
                      onPress={() => toggleStyle(item.style)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.bubbleEmoji}>{item.emoji}</Text>
                      <Text style={styles.bubbleText}>{item.style}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
              <View style={{ alignItems: 'flex-start' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
                      setIsWeeklyTheme(!isWeeklyTheme);
                      scaleWeekly.value = withSpring(1.2, { damping: 5 }, () => {
                        scaleWeekly.value = withSpring(1);
                      });
                    }}
                  >
                    <Animated.View style={[styles.themeToggle, animatedStyleWeekly]}>
                      {isWeeklyTheme && (
                        <MaterialCommunityIcons name="star-four-points" size={22} color="white" />
                      )}
                    </Animated.View>
                  </TouchableOpacity>
                  <Text style={{ color: 'white', fontSize: 17, marginLeft: 8 }}>Weekly Theme</Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
                      setIsSnatchCircle((prev) => !prev);
                      scaleCircle.value = withSpring(1.2, { damping: 5 }, () => {
                        scaleCircle.value = withSpring(1);
                      });
                    }}
                  >
                    <Animated.View style={[styles.circleToggle, animatedStyleCircle]}>
                      {isSnatchCircle && (
                        <MaterialCommunityIcons name="star-four-points" size={22} color="white" />
                      )}
                    </Animated.View>
                  </TouchableOpacity>
                  <Text style={{ color: 'white', fontSize: 17, marginLeft: 8 }}>Snatch Circle</Text>
                </View>
              </View>

              {/*Search Bar*/}
              <TextInput
                style={{
                  width: '90%',
                  marginTop: 40,
                  backgroundColor: '#2a2a2a',
                  color: '#fff',
                  fontSize: 18,
                  paddingVertical: 14,
                  paddingHorizontal: 25,
                  borderRadius: 30,
                  borderWidth: 2,
                  borderColor: '#8900b9',
                  shadowColor: '#8900b9',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.5,
                  shadowRadius: 8,
                  elevation: 8,
                  letterSpacing: 0.5,
                  fontWeight: '600',
                  textShadowColor: 'rgba(0,0,0,0.4)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 1,
                }}
                placeholder="What are you wearing?"
                placeholderTextColor="gray"
                value={searchQuery}
                onChangeText={text => {
                  setSearchQuery(text);
                  runSearch(text);
                }}
                returnKeyType="search"
              />

              {searchLoading && <ActivityIndicator size="small" color="#8900b9" style={{ marginTop: 10 }} />}

              {searchResults.length > 0 && (
                <View style={{ width: '100%', marginTop: 10 }}>
                  {searchResults.slice(0, 5).map((item, idx) => {
                    const title = item.title;
                    const imgSrc = item.pagemap?.cse_thumbnail?.[0]?.src || item.link;
                    const website = item.displayLink || item.formattedUrl || '';
                    return (
                      <View
                        key={item.cacheId || item.link || idx}
                        style={{
                          flexDirection: 'row',
                          width: 300,
                          alignItems: 'center',
                          marginBottom: 8,
                          backgroundColor: '#1e1e1e',
                          borderRadius: 17,
                          padding: 10,
                          marginHorizontal: '5%',
                        }}
                      >
                        <Image
                          source={{ uri: imgSrc }}
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 8,
                            marginRight: 10,
                            backgroundColor: '#333',
                          }}
                          resizeMode="cover"
                        />
                        <View style={{ flex: 1, justifyContent: 'center', backgroundColor: 'transparent' }}>
                          <Text
                            style={{
                              color: 'white',
                              fontWeight: '700',
                              fontSize: 14,
                              marginBottom: 2,
                            }}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            {title}
                          </Text>
                          <Text
                            style={{
                              color: '#bbb',
                              fontSize: 11,
                              fontStyle: 'italic',
                            }}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            {website}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => {
                            setLinks(prev =>
                              insertLinkToInputs(
                                prev,
                                item.image?.contextLink || '', // product link
                                item.title,
                                item.link // image link
                              )
                            );
                            Toast.show({
                              type: 'success',
                              text1: 'Link selected',
                              text2: `Added from ${website}`,
                            });
                          }}
                          style={{
                            backgroundColor: '#8900b9',
                            paddingVertical: 6,
                            paddingHorizontal: 12,
                            borderRadius: 16,
                            justifyContent: 'center',
                            alignItems: 'center',
                            marginLeft: 6,
                          }}
                          activeOpacity={0.8}
                        >
                          <Text style={{ color: 'white', fontWeight: '600', fontSize: 12 }}>
                            Select
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              )}
              {/* Number Selector */}
              <View style={styles.selectorRow}>
                <Text style={styles.selectorLabel}>Parts: {numParts}</Text>
              </View>
              {/* Outfit Links */}
              {links.map((part, idx) => (
                <View key={idx} style={styles.linkInputRow}>
                  <TextInput
                    style={styles.linkInput}
                    placeholder={`Link for part ${idx + 1}`}
                    value={part.title || part.link}
                    editable={false}
                    selectTextOnFocus={false}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholderTextColor="#b5b5b5"
                  />
                  {/* Remove button, only show if part is filled */}
                  {part.link.trim() !== '' && (
                    <TouchableOpacity
                      onPress={() => {
                        setLinks(prev => {
                          // Remove the selected part and always keep at least one empty input
                          const newLinks = prev.filter((_, i) => i !== idx);
                          if (newLinks.length === 0 || newLinks.every(l => l.link.trim())) {
                            newLinks.push({ link: '', title: '', image: '' });
                          }
                          return newLinks;
                        });
                      }}
                      style={{
                        marginLeft: 0,
                        backgroundColor: '#8900b9',
                        borderRadius: 16,
                        padding: 6,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                      activeOpacity={0.7}
                    >
                      <AntDesign name="close" size={18} color="white" />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </>
          ) : (
            <Text style={{ color: 'white', textAlign: 'center' }}>No photo found</Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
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
    backgroundColor: '#8900b9',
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
    backgroundColor: '#8900b9',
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
  cancelButton: {
    padding: 10, borderRadius: 100, opacity: 30, marginTop: 55, marginBottom: 30,
  },
  scrollContainer: {
    alignItems: 'center',
    paddingTop: 0,
    backgroundColor: 'black',
  },
  linkInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '80%',
    marginTop: 10,
    marginBottom: 4,
  },
  postButton: {
    backgroundColor: '#8900b9',
    borderRadius: 32,
    paddingVertical: 10,
    paddingHorizontal: 30,
    alignSelf: 'center',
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
  styleBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  bubbleEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  bubbleText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});
