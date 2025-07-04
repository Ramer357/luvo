import { Animated, Dimensions, FlatList, RefreshControl, SafeAreaView, ScrollView, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Image } from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { useGetSaved } from '@/api/saved';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { useCallback, useEffect, useRef, useState } from 'react';
import Avatar from '@/components/Avatar';
import {  useQueryClient } from '@tanstack/react-query';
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
  const {data: posts,  isLoading, error} = useGetSaved();
  // const [posts, setPosts] = useState<any[]>([]);
  const queryClient = useQueryClient();
  useEffect(()=>{
    const channels = supabase.channel('saved-all-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'saved' },
        (payload) => {
          queryClient.invalidateQueries({queryKey: ['saved', session?.user.id]});
        }
      )
  .subscribe()
  return () => {
    supabase.removeChannel(channels);
  }
  },[]);
  return (
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        <Stack.Screen options={{headerShown: true, headerStyle:{backgroundColor: 'transparent'},headerTitleStyle:{fontSize: 20}}} />
        {posts?.map((post) => {
          if (!post.posts) return null;
          return (
          <Post key={post.id} post={post.posts} avatarSize={56} usernameFontSize={24}  />
          // <View key={post.id?.toString() ?? Math.random().toString()} style={styles.card}>
          //   <View style={styles.cardHeader}>
          //     <Image
          //       source={{ uri: getAvatarUrl(post.profiles?.avatar_url) }}
          //       style={styles.avatar}
          //     />
          //     <Text style={styles.profileName}>{post.profiles?.username || 'Unknown'}</Text>
          //   </View>
          //   <TouchableWithoutFeedback onPress={() => handleDoubleTapLike(post.id, post.likes ?? 0)}>
          //     <Image
          //       source={{ uri: post.photo_url }}
          //       style={styles.image}
          //       resizeMode="cover"
          //     />
          //   </TouchableWithoutFeedback>
          //   <Text style={styles.caption}>{post.bio}</Text>
          //   <View style={{ flexDirection: 'row', backgroundColor: "transparent", top: -53, marginRight: 270 }}>
          //     {/* Like Button */}
          //     <TouchableOpacity
          //       onPress={() => {
          //         Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          //         handleLike(post.id, post.likes ?? 0);
          //       }}
          //       style={{ marginRight: 20 }}
          //     >
          //       <Ionicons
          //         name={likedPosts[post.id] ? 'heart' : 'heart-outline'}
          //         size={28}
          //         color={likedPosts[post.id] ? '#FF0000' : '#fff'}
          //       />
          //     </TouchableOpacity>

          //     <Text style={{ color: '#fff', fontSize: 20, right: 16, top: 1 }}>
          //       {post.likes || 0}
          //     </Text>
          //     {/* Save Button */}
          //     <TouchableOpacity onPress={() => handleSave(post)}>
          //       <MaterialIcons
          //         name={savedPosts?.some(item => item.post_id === post.id) ? 'bookmark' : 'bookmark-outline'}
          //         size={28}
          //         color={savedPosts?.some(item => item.post_id === post.id) ? '#8900b9' : '#fff'}
          //       />
          //     </TouchableOpacity>
          //   </View>
          //   <Text style={styles.timeText}>{timeSince(post.created_at)}</Text>
          // </View>
        )})}
      </ScrollView>
    // <SafeAreaView style={styles.container}>
    //   {posts?.length===0 && (
    //     <Text style={{top: 50, fontWeight: '600', fontSize: 20}}>You wardrobe is empty! Go save some outfits</Text>
    //   )}
    //   <FlatList
    //     data={posts}
    //     renderItem={(post) =>{
    //       return(
    //       <View key={post.item.id?.toString() ?? Math.random().toString()} style={styles.card}>
    //         <View style={styles.cardHeader}>
    //           <Avatar
    //             size={64}
    //             url={post.item.posts?.profiles.avatar_url || ''}
    //             showButton={false}
    //             onUpload={() => {}}
    //           />
    //           <Text style={styles.profileName}>{post.item.posts?.profiles.username || 'Unknown'}</Text>
    //         </View>
    //         <View style={{backgroundColor: 'transparent'}}>
    //           <Image
    //             source={{uri: post.item.posts?.photo_url || ''}}
    //             style={styles.image}
    //             resizeMode="cover"
    //           />
    //         </View>
    //         <Text style={styles.caption}>{post.item.posts?.caption || ''}</Text>
    //       </View>
    //       )
    //     }
    //     }
        
    //   />
    // </SafeAreaView>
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
});
