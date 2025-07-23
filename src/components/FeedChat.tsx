import { Pressable, StyleSheet, Text, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useTheme } from '@react-navigation/native'
import { Tables } from '@/types/types'
import UserComponent from './UserComponent'
import { supabase } from '@/lib/supabase'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import useLikeFeedChat, { useGetFeedChatLikes, useGetIsLiked, useUnLikeFeedChat } from '@/api/feed_chat_likes'
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import LottieView from 'lottie-react-native'

type Profile = Tables<'profiles'>
type FeedChatType = Tables<'feed_chats'>
const FeedChat = ({feedChat, user} : {feedChat : FeedChatType, user : Profile}) => {
    const {colors} = useTheme();
    const {mutate: likeChat} = useLikeFeedChat();
    const {mutate: unLikeChat} = useUnLikeFeedChat();
    const {data: likeCountQuery} = useGetFeedChatLikes(feedChat.id);
    const {data: isLikedQuery} = useGetIsLiked(feedChat.id);

    const [showLikeAnimation, setShowLikeAnimation] = useState<boolean>(false);

    const likeAnim = useSharedValue(1);

    // const handleLikeChat = () => {
    //     setIsLiked((prev) => !prev);
    //     if(isLiked){
    //         setLikeCount((prev) => prev-1);
    //         try {
    //             unLikeChat({chat_id: feedChat.id});     
    //         }catch(e){
    //             console.error(e);
    //             setIsLiked((prev) => !prev);
    //             setLikeCount((prev) => prev+1);
    //         }
    //     }
    //     else{
    //         setLikeCount((prev) => prev+1);
    //         try {
    //             likeChat({chat_id: feedChat.id});     
    //         }catch(e){
    //             console.error(e);
    //             setIsLiked((prev) => !prev);
    //             setLikeCount((prev) => prev-1);
    //         }
    //     }
    // }
const animateLikeButton = () => {
    likeAnim.value = withSpring(1.5, {}, () => {
      likeAnim.value = withSpring(1);
    });
}
const handleLikeChat = async () => {
    animateLikeButton();
    if (isLikedQuery) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await unLikeChat({ chat_id: feedChat.id });
  } else {
    setShowLikeAnimation(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await likeChat({ chat_id: feedChat.id });
  }
};

  const likeAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(likeAnim.value)}],
  }));

    return (
        <View style={styles.container}>
            <View style={styles.topUser}>
                {user && (
                    <UserComponent user={user} usernameFontSize={18} avatarSize={32} />
                )}
            </View>
            <View style={{flexDirection: "row", alignItems: 'center', justifyContent: 'space-between',}}>
                <Text style={{color: colors.text, fontSize: 18, marginLeft: 48, marginTop: 8}}>{feedChat.text}</Text>
                <View style={{alignItems: "center"}}>
                    <Pressable style={styles.likeButton} onPress={handleLikeChat}>
                        <View style={{ width: 60, height: 24, justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
                            {showLikeAnimation ? (
                                <LottieView
                                source={require('@assets/animations/likeanimation.json')}
                                autoPlay
                                loop={false}
                                onAnimationFinish={() => setShowLikeAnimation(false)}
                                style={{
                                    width: 60,
                                    height: 60,
                                    position: 'absolute',
                                    zIndex: 1,
                                    pointerEvents: 'none',
                                    // backgroundColor: "blue"
                                }}
                                />
                            ) : (
                                <Animated.View style={likeAnimStyle}>
                                    <MaterialCommunityIcons name='heart' size={24} color={isLikedQuery ? '#FF3144' : 'gainsboro'} />
                                </Animated.View>
                            )}
                        </View>

                    </Pressable>
                    <Text style={{color: colors.text, marginTop: 8}}>{likeCountQuery?.toString() ?? '0'}</Text>
                </View>
            </View>
            <View style={styles.separator} />
        </View>
    )
}

export default FeedChat

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'transparent',
        width: '100%',
        // marginTop: 24,
        paddingVertical: 16,

    },
    topUser:{
        marginLeft: 8,
        width: '50%',
    },
    separator: {
        borderWidth: 0.5,
        opacity: 0.5,
        borderColor: 'gray',
        top: 24,
    },
    likeButton:{
        // marginHorizontal: 12,
    },
    likeIcon : {
    }
})