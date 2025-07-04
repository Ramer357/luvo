import { FlatList, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useTheme } from '@react-navigation/native'
import { Tables } from '@/types/types'
import { supabase } from '@/lib/supabase'
import Post from '@/components/Post'
import { useAuth } from '@/providers/AuthProvider'
import { Ionicons } from '@expo/vector-icons'
type PostType = Tables<'posts'>;
type Profile = Tables<'profiles'>
type PostWithProfile = PostType & {profiles: Profile};
const SnatchCircleHome = () => {
  const {colors} = useTheme();
  const {session} = useAuth();
  const [posts, setPosts] = useState<PostWithProfile[]>([]);
  const fetchPosts = async () => {
    const { data: friends, error } = await supabase
      .from('close-friends')
      .select('user_id')
      .eq('friend_id', session?.user.id ?? '');

    const friendUserIds = friends?.map(f => f.user_id) ?? [];

    const { data: postsData } = await supabase
      .from('posts')
      .select('*, profiles(*)')
      .in('user_id', friendUserIds)
      .eq('is_close_friends', true)
      .order('created_at', { ascending: false });

    if (!error) {
      setPosts(postsData|| []);
    } else {
      console.log('Error fetching posts:', error);
    }
  };
  useEffect(()=>{
    fetchPosts();
  },[])


  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingTop: 65, paddingBottom: 90, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topInput}>
          <TextInput placeholder='💬 How should I dress today?' style={{color: colors.text, fontSize: 20}} />
          <Pressable style={{position: 'absolute', bottom: 8, right: 16, backgroundColor: colors.cardElement, borderRadius: 10, padding: 8}}>
            <Ionicons name='send' size={20} color={colors.text} />
          </Pressable>
        </View>
        {posts.map((post) => (
          <Post key={post.id} post={post} avatarSize={56} usernameFontSize={24} isSnatchCircle={true} />
        ))}
      </ScrollView>
    </View>
  )
}

export default SnatchCircleHome

const styles = StyleSheet.create({
    container:{
      marginTop: 40,
      flex: 1,
    },
    topInput: {
      height: 100,
      width: '100%',
      backgroundColor: 'transparent',
      marginLeft:16,
    },
    
})