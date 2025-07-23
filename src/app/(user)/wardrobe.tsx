import { ActivityIndicator, Animated, Dimensions, FlatList, Linking, Modal, RefreshControl, SafeAreaView, ScrollView, StyleSheet, TextInput, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Image } from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { useGetSaved } from '@/api/saved';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { useCallback, useEffect, useRef, useState } from 'react';
import Avatar from '@/components/Avatar';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/providers/AuthProvider';
import { Tables } from '@/types/types';
import Post from '@/components/Post';
import { Stack } from 'expo-router';
import { useTheme } from '@react-navigation/native';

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

export default function Wardrobe() {
  const { session, profile, isAdmin } = useAuth();
  const { data: posts, isLoading, error } = useGetSaved();
  const [selectedSection, setSelectedSection] = useState<'saved' | 'parts'>('saved');
  const [search, setSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [generatorVisible, setGeneratorVisible] = useState(false);
  const [generatedOutfit, setGeneratedOutfit] = useState<{ image: string; title: string; link: string }[]>([]);
  // const [posts, setPosts] = useState<any[]>([]);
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

  const handleGenerateOutfit = () => {
    // Define which types you want in an outfit
    const requiredTypes = ['top', 'bottom', 'shoes']; // add more as needed

    const selection: typeof allParts = [];
    requiredTypes.forEach(type => {
      const options = partsByType[type];
      if (options && options.length > 0) {
        // Pick a random part of this type
        const randomIdx = Math.floor(Math.random() * options.length);
        selection.push(options[randomIdx]);
      }
    });

    setGeneratedOutfit(selection);
    setGeneratorVisible(true);
  };

  const allParts = (Array.isArray(posts) ? posts : [])
    .flatMap(item => {
      const post = item.posts as PostType;
      let images = post.product_image;
      let links = post.product_link;
      let titles = post.product_title;
      if (typeof images === 'string') { try { images = JSON.parse(images); } catch { images = []; } }
      if (typeof links === 'string') { try { links = JSON.parse(links); } catch { links = []; } }
      if (typeof titles === 'string') { try { titles = JSON.parse(titles); } catch { titles = []; } }
      return Array.isArray(images)
        ? images.map((img, idx) => ({
          image: img,
          link: links?.[idx] || '',
          title: titles?.[idx] || '',
          type: guessType(titles?.[idx] || ''),
        }))
        : [];
    })
    .filter(part => !!part.image && !!part.link && !!part.title);

  // Filter by search
  const filteredParts = allParts.filter(part =>
    part.title.toLowerCase().includes(search.toLowerCase())
  );

  function guessType(title: string) {
    const t = title.toLowerCase();
    if (t.includes('shoe') || t.includes('sneaker') || t.includes('boot') || t.includes('air jordan') || t.includes('air force')) return 'shoes';
    if (t.includes('pant') || t.includes('jean') || t.includes('short') || t.includes('skirt')) return 'bottom';
    if (t.includes('shirt') || t.includes('tee') || t.includes('top') || t.includes('hoodie') || t.includes('jacket')) return 'top';
    // Add more rules as needed
    return 'other';
  }

  const partsByType: { [type: string]: typeof allParts } = {};
  allParts.forEach(part => {
    if (!part.type) return; // skip if no type
    if (!partsByType[part.type]) partsByType[part.type] = [];
    partsByType[part.type].push(part);
  });

  // Sort
  filteredParts.sort((a, b) =>
    sortAsc
      ? a.title.localeCompare(b.title)
      : b.title.localeCompare(a.title)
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
  const {colors} = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: 'transparent' },
          headerTitleStyle: { fontSize: 20 },
          headerShadowVisible: false
        }}
      />

      {/* Section Buttons */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          marginTop: 20,
          marginBottom: 10,
          backgroundColor: 'transparent'
        }}
      >
        <TouchableOpacity
          style={[
            styles.sectionButton,
            selectedSection === 'saved' && styles.sectionButtonActive,
          ]}
          onPress={() => setSelectedSection('saved')}
        >
          <Text
            style={[
              styles.sectionButtonText,
              selectedSection === 'saved' && styles.sectionButtonTextActive,
            ]}
          >
            Saved Posts
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.sectionButton,
            selectedSection === 'parts' && styles.sectionButtonActive,
          ]}
          onPress={() => setSelectedSection('parts')}
        >
          <Text
            style={[
              styles.sectionButtonText,
              selectedSection === 'parts' && styles.sectionButtonTextActive,
            ]}
          >
            Outfit Parts
          </Text>
        </TouchableOpacity>
      </View>

      {/* Section Content */}
      {selectedSection === 'saved' ? (
        <FlatList
          data={
            Array.isArray(posts)
              ? (posts.filter(
                (item) =>
                  !!item.posts &&
                  typeof item.posts === 'object' &&
                  !('error' in item.posts) &&
                  'id' in item.posts &&
                  'caption' in item.posts
              ) as SavedPostWithPost[])
              : []
          }
          numColumns={1}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingBottom: 120,
            alignItems: 'center',
          }}
          renderItem={({ item }) => {
            if (
              !item.posts ||
              typeof item.posts !== 'object' ||
              !('id' in item.posts) ||
              !('caption' in item.posts)
            ) {
              return null;
            }

            const post = item.posts as PostType;

            let images: string[] =
              typeof post.product_image === 'string'
                ? JSON.parse(post.product_image)
                : Array.isArray(post.product_image)
                  ? post.product_image
                  : [];

            let links: string[] =
              typeof post.product_link === 'string'
                ? JSON.parse(post.product_link)
                : Array.isArray(post.product_link)
                  ? post.product_link
                  : [];

            let titles: string[] =
              typeof post.product_title === 'string'
                ? JSON.parse(post.product_title)
                : Array.isArray(post.product_title)
                  ? post.product_title
                  : [];

            return (
              <View style={{ margin: 8 }}>
                <Post
                  post={{ ...post, profiles: item.posts?.profiles }}
                  avatarSize={56}
                  usernameFontSize={24}
                />

                {Array.isArray(images) && images.length > 0 ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      marginTop: 10,
                      justifyContent: 'center',
                    }}
                  >
                    {images.map((imageLink, idx) => (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => {
                          if (links && links[idx]) {
                            Linking.openURL(links[idx]);
                          }
                        }}
                        style={{
                          alignItems: 'center',
                          marginHorizontal: 8,
                          marginBottom: 8,
                        }}
                        activeOpacity={0.8}
                      >
                        <Image
                          source={{ uri: imageLink }}
                          style={{
                            width: 60,
                            height: 60,
                            borderRadius: 8,
                            backgroundColor: '#333',
                          }}
                          resizeMode="cover"
                        />
                        <Text
                          style={{
                            color: '#fff',
                            fontSize: 12,
                            marginTop: 4,
                            maxWidth: 70,
                            textAlign: 'center',
                          }}
                          numberOfLines={2}
                        >
                          {(titles && titles[idx]) ||
                            extractNameFromLink?.(imageLink)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : (
                  <Text style={{ color: '#fff', marginTop: 10 }}>
                    No outfit parts available.
                  </Text>
                )}
              </View>
            );
          }}
        />
      ) : (
        selectedSection === 'parts' && (
          <View style={{ flex: 1, width: '100%', alignItems: 'center' }}>
            {/* Search Bar */}
            <TextInput
              style={{
                width: '90%',
                backgroundColor: '#222',
                color: '#fff',
                borderRadius: 20,
                paddingHorizontal: 16,
                paddingVertical: 10,
                marginBottom: 16,
                marginTop: 10,
                fontSize: 16,
              }}
              placeholder="Search outfit parts..."
              placeholderTextColor="#aaa"
              value={search}
              onChangeText={setSearch}
            />
            {/* Sort Button */}
            <TouchableOpacity
              style={{
                backgroundColor: '#8900b9',
                borderRadius: 16,
                paddingVertical: 8,
                paddingHorizontal: 18,
                marginBottom: 16,
              }}
              onPress={() => setSortAsc((s) => !s)}
            >
              <Text style={{ color: '#fff', fontWeight: '600' }}>
                Sort: {sortAsc ? 'A-Z' : 'Z-A'}
              </Text>
            </TouchableOpacity>
            {/* Outfit Parts Count */}
            <Text style={{ color: '#fff', marginBottom: 8, fontSize: 14 }}>
              Showing {filteredParts.length} of {allParts.length} outfit parts
            </Text>

            {/* Outfit Generator Button */}
            <TouchableOpacity
              style={{
                backgroundColor: '#fff',
                borderRadius: 16,
                paddingVertical: 10,
                paddingHorizontal: 24,
                marginBottom: 16,
                borderWidth: 2,
                borderColor: '#8900b9',
                shadowColor: '#8900b9',
                shadowOpacity: 0.15,
                shadowRadius: 8,
                elevation: 4,
              }}
              onPress={handleGenerateOutfit}
              activeOpacity={0.85}
            >
              <Text style={{ color: '#8900b9', fontWeight: 'bold', fontSize: 16 }}>
                Outfit Generator
              </Text>
            </TouchableOpacity>

            {/* Outfit Generator Modal */}
            <Modal
              visible={generatorVisible}
              transparent
              animationType="slide"
              onRequestClose={() => setGeneratorVisible(false)}
            >
              <View style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.7)',
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <View style={{
                  backgroundColor: '#222',
                  borderRadius: 20,
                  padding: 24,
                  alignItems: 'center',
                  width: '85%',
                }}>
                  <Text style={{ color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>
                    Your Random Outfit
                  </Text>
                  {generatedOutfit.map((part, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => Linking.openURL(part.link)}
                      style={{ alignItems: 'center', marginBottom: 14 }}
                      activeOpacity={0.8}
                    >
                      <Image
                        source={{ uri: part.image }}
                        style={{
                          width: 70,
                          height: 70,
                          borderRadius: 10,
                          backgroundColor: '#333',
                          marginBottom: 6,
                          shadowColor: '#000',
                          shadowOpacity: 0.2,
                          shadowRadius: 6,
                        }}
                        resizeMode="cover"
                      />
                      <Text style={{ color: '#fff', fontSize: 14, textAlign: 'center', maxWidth: 120 }}>
                        {part.title}
                      </Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity
                    onPress={() => setGeneratorVisible(false)}
                    style={{
                      marginTop: 10,
                      backgroundColor: '#8900b9',
                      borderRadius: 12,
                      paddingVertical: 8,
                      paddingHorizontal: 24,
                    }}
                  >
                    <Text style={{ color: '#fff', fontWeight: 'bold' }}>Close</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>

            {/* Outfit Parts List */}
            {isLoading ? (
              <ActivityIndicator size="large" color="#8900b9" style={{ marginTop: 40 }} />
            ) : (
              <ScrollView
                contentContainerStyle={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                }}
              >
                {filteredParts.length === 0 && (
                  <Text style={{ color: '#fff', marginTop: 20 }}>
                    No outfit parts found.
                  </Text>
                )}
                {filteredParts.map((part, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => Linking.openURL(part.link)}
                    style={{ alignItems: 'center', margin: 8 }}
                    activeOpacity={0.8}
                  >
                    <Image
                      source={{ uri: part.image }}
                      style={{
                        width: 60,
                        height: 60,
                        borderRadius: 8,
                        backgroundColor: '#333',
                      }}
                      resizeMode="cover"
                    />
                    <Text
                      style={{
                        color: '#fff',
                        fontSize: 12,
                        marginTop: 4,
                        maxWidth: 70,
                        textAlign: 'center',
                      }}
                      numberOfLines={2}
                    >
                      {part.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        )
      )}
    </View>
  );
};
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
    marginLeft: 16,
  },
  sectionButton: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: '#222',
    marginHorizontal: 8,
  },
  sectionButtonActive: {
    backgroundColor: '#8900b9',
  },
  sectionButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  sectionButtonTextActive: {
    color: '#fff',
  },
});
