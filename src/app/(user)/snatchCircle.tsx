import { FlatList, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { useTheme } from '@react-navigation/native'
import { Tables } from '@/types/types'
import { supabase } from '@/lib/supabase'
import Post from '@/components/Post'
import { useAuth } from '@/providers/AuthProvider'
import { Ionicons } from '@expo/vector-icons'
import FeedChat from '@/components/FeedChat'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
type PostType = Tables<'posts'>;
type Profile = Tables<'profiles'>
type FeedChatType = Tables<'feed_chats'>
type FeedChatTypeWithProfile = FeedChatType & {profiles: Profile};
type PostWithProfile = PostType & {profiles: Profile};
const SnatchCircleHome = () => {
  const {colors} = useTheme();
  const {session} = useAuth();
  // const [posts, setPosts] = useState<PostWithProfile[]>([]);
  const [showSendButton, setShowSendButton] = useState<boolean>(false);
  const [feedChatText, setFeedChatText] = useState<string>();
  // const [feedChats, setFeedChats] = useState<FeedChatTypeWithProfile[]>();
  const [items, setItems] = useState<any[]>([]);
  const inputRef = useRef<TextInput>(null);

  


  // const fetchPosts = async () => {
  //   const { data: friends, error } = await supabase
  //     .from('close-friends')
  //     .select('user_id')
  //     .eq('friend_id', session?.user.id ?? '');

  //   const friendUserIds = friends?.map(f => f.user_id) ?? [];

  //   const { data: postsData } = await supabase
  //     .from('posts')
  //     .select('*, profiles(*)')
  //     .in('user_id', friendUserIds)
  //     .eq('is_close_friends', true)
  //     .order('created_at', { ascending: false });

  //   if (!error) {
  //     setPosts(postsData|| []);
  //   } else {
  //     console.log('Error fetching posts:', error);
  //   }
  // };
  // useEffect(()=>{
  //   fetchPosts();
  // },[])

  // const fetchFeedChats = async () => {
  //   const {data: friends, error} = await supabase
  //   .from('close-friends')
  //   .select('user_id')
  //   .eq('friend_id', session?.user.id ?? '');
    
  //   const friendUserIds = friends?.map(f => f.user_id) ?? [];

  //   const {data: feedChatsData} = await supabase
  //   .from('feed-chats')
  //   .select('*, profiles(*)')
  //   .in('user_id', friendUserIds)
  //   .eq('is_close_friends', true)
  //   .order('created_at', {ascending: false});

  //   if(!error){
  //     setFeedChats(feedChatsData || []);
  //   }else{
  //     console.log("Error fetching feed chats: ", error);
  //   }
  // }

  if(!session?.user.id) return null;

  const resetFields = () => {
    setFeedChatText('');
  }

  const handlePostFeed = async () => {
    if (!feedChatText) return;
    animateSendButton();
    const {data, error} = await supabase.from('feed_chats').insert({user_id: session.user.id, text: feedChatText});
    if(error) return console.error(error.message);
    inputRef.current?.blur();
    resetFields();
    fetchAll();
  }

  const fetchAll = async () => {
    const { data: friends, error } = await supabase
      .from('close-friends')
      .select('user_id')
      .eq('friend_id', session?.user.id ?? '');

    const friendUserIds = [...friends?.map(f => f.user_id) ?? [], session.user.id];

    const { data: postsData } = await supabase
      .from('posts')
      .select('*, profiles(*)')
      .in('user_id', friendUserIds)
      .eq('is_close_friends', true)
      .order('created_at', { ascending: false });

    const {data: feedChatsData} = await supabase
    .from('feed_chats')
    .select('*, profiles(*)')
    .in('user_id', friendUserIds)
    .order('created_at', {ascending: false});

    const postsWithType = (postsData ?? []).map(p => ({...p, _type: 'post'}));
    const chatsWithType = (feedChatsData ?? []).map(c => ({...c, _type: 'chat'}));

    const combined = [...postsWithType, ...chatsWithType].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    if (!error) {
      setItems(combined|| []);
    } else {
      console.log('Error fetching posts:', error);
    }
  };

  const sendAnimation = useSharedValue(0);

  const sendButton = useAnimatedStyle(()=> ({
    transform: [{translateX: sendAnimation.value}]
  }))

  const animateSendButton = () => {
    sendAnimation.value = withSpring(sendAnimation.value+50, {}, () => {
        sendAnimation.value=sendAnimation.value-50;
    })
  }

  useEffect(()=>{
    fetchAll();
  },[])

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingTop: 65, paddingBottom: 90, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topInput}>
          <TextInput onChangeText={(text) => {
              setFeedChatText(text);
              if(text.length > 0){
                setShowSendButton(true);
              }
              else setShowSendButton(false);
            }
          }
          ref={inputRef}
          multiline={true}
          placeholder='💬 How should I dress today?' 
          placeholderTextColor={colors.card}
          style={{color: colors.text, fontSize: 20}}
          value={feedChatText}
          />
          {showSendButton && (
            <Pressable onPress={handlePostFeed} style={{position: 'absolute', bottom: 8, right: 16, backgroundColor: colors.cardElement, borderRadius: 10, padding: 8}}>
              <Animated.View style={sendButton}>
                <Ionicons name='send' size={20} color={colors.text} />
              </Animated.View>
            </Pressable>
          )}

        </View>
        {items.map((item) => {
        const {_type, ...post} = item;
        if(item._type === 'post')
          return (
            <Post key={post.id} post={post} avatarSize={32} usernameFontSize={18} isSnatchCircle={true} />
          )
        else
          return (
            <FeedChat key={item.id} feedChat={item} user={item.profiles} />
          )
        
        })}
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