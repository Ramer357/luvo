import { Animated, Dimensions, FlatList, Linking, RefreshControl, SafeAreaView, ScrollView, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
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

  return (
    <View style={{ flex: 1, backgroundColor: 'black' }}>
      <Stack.Screen options={{ headerShown: true, headerStyle: { backgroundColor: 'transparent' }, headerTitleStyle: { fontSize: 20 } }} />
      {/* Section Buttons */}
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 20, marginBottom: 10 }}>
        <TouchableOpacity
          style={[
            styles.sectionButton,
            selectedSection === 'saved' && styles.sectionButtonActive
          ]}
          onPress={() => setSelectedSection('saved')}
        >
          <Text style={[
            styles.sectionButtonText,
            selectedSection === 'saved' && styles.sectionButtonTextActive
          ]}>Saved Posts</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.sectionButton,
            selectedSection === 'parts' && styles.sectionButtonActive
          ]}
          onPress={() => setSelectedSection('parts')}
        >
          <Text style={[
            styles.sectionButtonText,
            selectedSection === 'parts' && styles.sectionButtonTextActive
          ]}>Outfit Parts</Text>
        </TouchableOpacity>
      </View>

      {/* Section Content */}
      {selectedSection === 'saved' ? (
        <FlatList<SavedPostWithPost>
          data={
            Array.isArray(posts)
              ? (posts.filter(
                (item) =>
                  !!item.posts &&
                  typeof item.posts === 'object' &&
                  !('error' in item.posts) &&
                  'id' in item.posts &&
                  'caption' in item.posts
              ) as unknown as SavedPostWithPost[])
              : []
          }
          numColumns={1}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={{ paddingBottom: 120, alignItems: 'center' }}

          renderItem={({ item }) => {
            // Check if item.posts is a valid post object (not an error)
            if (
              !item.posts ||
              typeof item.posts !== 'object' ||
              !('id' in item.posts) ||
              !('caption' in item.posts)
            ) {
              return null;
            }

            const post = item.posts as PostType;
            let images = post.product_image;
            let links = post.product_link;
            let titles = post.product_title;

            if (typeof images === 'string') {
              try { images = JSON.parse(images); } catch { images = []; }
            }
            if (typeof links === 'string') {
              try { links = JSON.parse(links); } catch { links = []; }
            }
            if (typeof titles === 'string') {
              try { titles = JSON.parse(titles); } catch { titles = []; }
            }

            return (
              <View style={{ margin: 8 }}>
                <Post post={{ ...post, profiles: item.posts.profiles }} avatarSize={56} usernameFontSize={24} />

                {Array.isArray(images) && images.length > 0 ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, justifyContent: 'center' }}>
                    {images.map((imageLink, idx) => (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => {
                          if (links && links[idx]) {
                            Linking.openURL(links[idx]);
                          }
                        }}
                        style={{ alignItems: 'center', marginHorizontal: 8, marginBottom: 8 }}
                        activeOpacity={0.8}
                      >
                        <Image
                          source={{ uri: imageLink }}
                          style={{ width: 60, height: 60, borderRadius: 8, backgroundColor: '#333' }}
                          resizeMode="cover"
                        />
                        <Text
                          style={{ color: '#fff', fontSize: 12, marginTop: 4, maxWidth: 70, textAlign: 'center' }}
                          numberOfLines={2}
                        >
                          {(titles && titles[idx]) || extractNameFromLink(imageLink)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : (
                  <Text style={{ color: '#fff', marginTop: 10 }}>No outfit parts available.</Text>
                )}
              </View>
            );
          }}
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, alignItems: 'center' }}>
          {/* Outfit Parts Section - Replace with your actual outfit parts rendering */}
          <Text style={{ color: '#fff', fontSize: 18, marginTop: 20 }}>Outfit parts will go here.</Text>
        </ScrollView>
      )}
    </View>
  );
}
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
