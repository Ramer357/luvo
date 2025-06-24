import { Animated, Dimensions, FlatList, SafeAreaView, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Image } from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { useGetSaved } from '@/api/saved';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { useEffect, useRef, useState } from 'react';
import Avatar from '@/components/Avatar';
import {  useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/providers/AuthProvider';

export default function Wardrobe() {
  const { session, profile, isAdmin } = useAuth();
  const {data: posts,  isLoading, error} = useGetSaved();
  const queryClient = useQueryClient();
  if(error) throw new Error(error.message);
  if(isLoading) return <Text>Loading...</Text>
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
    <SafeAreaView style={styles.container}>
      {posts?.length===0 && (
        <Text style={{top: 50, fontWeight: '600', fontSize: 20}}>You wardrobe is empty! Go save some outfits</Text>
      )}
      <FlatList
        data={posts}
        renderItem={(post) =>{
          return(
          <View key={post.item.id?.toString() ?? Math.random().toString()} style={styles.card}>
            <View style={styles.cardHeader}>
              <Avatar
                size={64}
                url={post.item.posts?.profiles.avatar_url || ''}
                showButton={false}
                onUpload={() => {}}
              />
              <Text style={styles.profileName}>{post.item.posts?.profiles.username || 'Unknown'}</Text>
            </View>
            <View style={{backgroundColor: 'transparent'}}>
              <Image
                source={{uri: post.item.posts?.photo_url || ''}}
                style={styles.image}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.caption}>{post.item.posts?.caption || ''}</Text>
          </View>
          )
        }
        }
        
      />
    </SafeAreaView>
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
