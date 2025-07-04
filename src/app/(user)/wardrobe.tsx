import { Animated, Dimensions, FlatList, RefreshControl, SafeAreaView, ScrollView, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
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
type PostType = Tables<'posts'>
type Profile = Tables<'profiles'>
type SavedPostWithPost = SavedType &
{
  posts: PostType &
  {
    profiles: Profile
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
        <FlatList
          data={posts}
          numColumns={2}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={{ paddingBottom: 120, alignItems: 'center' }}
          renderItem={({ item }) => (
            item.posts ? (
              <View style={{ margin: 8 }}>
                <Post post={item.posts} avatarSize={56} usernameFontSize={24} />
              </View>
            ) : null
          )}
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
