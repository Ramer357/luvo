import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import React, { useState, useEffect } from 'react';
import { useTheme } from '@react-navigation/native';
import Avatar from './Avatar';
import { useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { Skeleton } from 'moti/skeleton';
import { supabase } from '@/lib/supabase';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'react-native';
import Toast from 'react-native-toast-message';

type ShortProfile = {
  id?: string;
  username?: string;
  avatar_url?: string | null;
  isVerified?: boolean | null;
  isCEO?: boolean | null;
};

type Profile = {
  id: string;
  username?: string;
  avatar_url?: string | null;
  isVerified?: boolean;
  isCEO?: boolean;
};

type Props = {
  user?: ShortProfile | null;
  star_id?: string;
  avatarSize: number;
  usernameFontSize: number;
  weeklyTheme?: boolean;
  likes?: number;
  isStar?: boolean;
};

const UserComponent = ({
  user,
  star_id,
  avatarSize,
  usernameFontSize,
  weeklyTheme,
  likes,
  isStar = false,
}: Props) => {
  const { colors } = useTheme();
  const { session } = useAuth();
  const router = useRouter();

  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatar_url ?? null);
  const [displayName, setDisplayName] = useState<string>(user?.username ?? '');
  const [avatarLoading, setAvatarLoading] = useState<boolean>(true);
  const [profile, setProfile] = useState<Profile | null>(null);

  const handlePress = () => {
    if (!isStar && user?.id) {
      if (session?.user.id === user.id) router.push('/(user)/account');
      else router.push(`/profile/${user.id}`);
    } else if (isStar && star_id) {
      router.push(`/star/${star_id}`);
    }
  };

  // useEffect(() => {
  //   const fetchUserProfile = async () => {
  //     if (!user?.id) return;
  //     try {
  //       const { data, error } = await supabase
  //         .from<Profile>('profiles')
  //         .select('username, avatar_url, isVerified, isCEO')
  //         .eq('id', user.id)
  //         .maybeSingle();

  //       if (error) {
  //         console.error('Error fetching profile:', error);
  //       } else if (data) {
  //         setProfile(data);
  //         setDisplayName(data.username ?? 'Unknown');
  //         setAvatarUrl(data.avatar_url ?? null);
  //       }
  //     } catch (err) {
  //       console.error('Unexpected error fetching profile:', err);
  //     }
  //   };

  //   const fetchStarProfile = async () => {
  //     if (!isStar || !star_id) return;

  //     try {
  //       const { data, error } = await supabase
  //         .from('star_accounts')
  //         .select('name, avatar')
  //         .eq('id', star_id)
  //         .maybeSingle();

  //       if (error) console.error('Error fetching star account:', error);

  //       if (!data) {
  //         setDisplayName('Unknown Star');
  //         setAvatarUrl(null);
  //       } else {
  //         setDisplayName(data.name ?? 'Unknown Star');
  //         setAvatarUrl(data.avatar ?? null);
  //       }
  //     } catch (err) {
  //       console.error('Unexpected error fetching star account:', err);
  //     }
  //   };

  //   fetchStarProfile();
  //   fetchUserProfile();
  // }, [isStar, star_id, user]);

  const publicAvatarUrl = avatarUrl
    ? `https://dnypqbxkdjvxgnxykhia.supabase.co/storage/v1/object/public/avatars/${avatarUrl}`
    : null;

  if (!displayName) return null;
  if (!user && !isStar) return null;

  return (
    <TouchableOpacity onPress={handlePress}>
      <View style={[styles.container, { backgroundColor: 'transparent' }]}>
        {avatarLoading && (
          <View style={{ position: 'absolute' }}>
            <Skeleton radius="round" height={avatarSize} width={avatarSize} colorMode="dark" />
          </View>
        )}

        <Avatar
          size={avatarSize}
          url={avatarUrl ?? null}
          showButton={false}
          onUpload={() => { }}
          onLoadEnd={() => setAvatarLoading(false)}
        />

        <Text
          style={{
            fontSize: usernameFontSize,
            fontWeight: '500',
            marginLeft: 8,
            color: colors.text,
          }}
        >
          {displayName || 'Unknown'}
        </Text>

        {profile?.isVerified && (
          <TouchableOpacity
            onPress={() => {
              Toast.show({
                type: 'info',
                text1: 'Verified Account',
                text2: 'This account is verified',
                position: 'bottom',
                visibilityTime: 2000,
              });
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialIcons name="verified" size={20} color="#0af" style={{ marginLeft: 4, marginBottom:-3 }} />
          </TouchableOpacity>
        )}
        {/* {profile?.isCEO && (
          <TouchableOpacity
            onPress={() => {
              Toast.show({
                type: 'info',
                text1: 'CO-FOUNDER',
                text2: 'This is one of the co-founders of Luvo',
                position: 'bottom',
                visibilityTime: 2000,
              });
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Image
              source={require('@assets/images/L.png')}
              style={{ width: 35, height: 35, marginBottom:-1, marginLeft:-5 }}
              resizeMode="contain"
            />
          </TouchableOpacity>
        )} */}

        {weeklyTheme && (
          <Text style={{ color: 'white', fontWeight: '400', marginLeft: 8 }}>
            {likes} likes
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '90%',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 0,
  },
});

export default UserComponent;
