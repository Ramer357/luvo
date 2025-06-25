import { StyleSheet, Image, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';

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

export default function Post() {
  const router = useRouter();
  const { session, profile, isAdmin } = useAuth();
  const [latestUrl, setLatestUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState<string>("");
  const [imageLoading, setImageLoading] = useState(true);
  const [numParts, setNumParts] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const [links, setLinks] = useState<string[]>([""]);
  const dynamicMinHeight = 800 + links.length * 60;
  const { photoUri } = useLocalSearchParams();
  const [isWeeklyTheme, setIsWeeklyTheme] = useState(false);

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
      const filePath = `${session.user.id}/${fileName}`;
      const base64WithHeader = `data:${fileType};base64,${fileData}`;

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
          links,
          created_at: new Date().toISOString(),
          is_weekly_theme: isWeeklyTheme,
        }]);
      if (error) {
        console.error('Supabase insert error:', error);
        alert('Failed to save post!');
      } else {
        router.replace("/(user)")
        setIsUploading(false);
        Toast.show({
          type: 'success',
          text1: "Your fit is ready to be snatched! 🔥",
          text2: "Your fit just hit the grid! 💯👗👟"
        });
        // Optionally navigate away or reset form here
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      alert('Unexpected error!');
      setIsUploading(false);
    }
  };

  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });


  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: 'black' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24} // adjust if you have a header
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          { minHeight: dynamicMinHeight }
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.image}>
          <View style={{ flexDirection: 'row', width: '100%', justifyContent: 'space-between', marginBottom: 30, marginTop: -20 }}>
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
                <ActivityIndicator color="#fff" />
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
                style={{ width: 220, height: 300, borderRadius: 20, }}
              />
              <TextInput
                style={styles.input}
                placeholder="What's on your mind?"
                value={caption}
                onChangeText={setCaption}
                maxLength={200}
                placeholderTextColor="#888"
              />
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    setIsWeeklyTheme(!isWeeklyTheme);
                    scale.value = withSpring(1.2, { damping: 5 }, () => {
                      scale.value = withSpring(1);
                    });
                  }}
                >
                  <Animated.View
                    style={[
                      {
                        width: 34,
                        height: 34,
                        borderRadius: 17,
                        marginRight: 10,
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: isWeeklyTheme ? '#57B9FF' : '#222',
                        shadowColor: isWeeklyTheme ? '#8900b9' : 'transparent',
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.9,
                        shadowRadius: 6,
                        borderWidth: 2,
                        borderColor: isWeeklyTheme ? '#fff' : '#999',
                      },
                      animatedStyle,
                    ]}
                  >
                    {isWeeklyTheme && (
                      <MaterialCommunityIcons name="star-four-points" size={22} color="white" />
                    )}
                  </Animated.View>
                </TouchableOpacity>
                <Text style={{ color: 'white', fontSize: 17 }}>Weekly Theme</Text>
              </View>

              {/* Number Selector */}
              <View style={styles.selectorRow}>
                <TouchableOpacity
                  style={styles.selectorButton}
                  onPress={() => setNumParts(Math.max(1, numParts - 1))}
                >
                  <Text style={styles.selectorButtonText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.selectorLabel}>Parts: {numParts}</Text>
                <TouchableOpacity
                  style={styles.selectorButton}
                  onPress={() => setNumParts(numParts < 10 ? numParts + 1 : 10)}
                  disabled={numParts >= 10}
                >
                  <Text style={[styles.selectorButtonText, numParts >= 10 && { opacity: 0.5 }]}>+</Text>
                </TouchableOpacity>
              </View>
              {/* Outfit Links */}
              {links.map((link, idx) => (
                <View key={idx} style={styles.linkInputRow}>
                  <Entypo name="link" size={22} color="white" style={{ marginRight: 10 }} />
                  <TextInput
                    style={styles.linkInput}
                    placeholder={`Link for part ${idx + 1}`}
                    value={link}
                    onChangeText={text => {
                      const newLinks = [...links];
                      newLinks[idx] = text;
                      setLinks(newLinks);
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholderTextColor="#b5b5b5"
                  />
                </View>
              ))}
            </>
          ) : (
            <Text>No photo found</Text>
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
    width: '80%',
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
    marginRight: 30,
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
    paddingTop: 40,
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
});
