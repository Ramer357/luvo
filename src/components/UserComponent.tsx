import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import React, { useState, useEffect } from 'react';
import { useTheme } from '@react-navigation/native';
import Avatar from './Avatar';
import { useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { Skeleton } from 'moti/skeleton';
import { supabase } from '@/lib/supabase';

type ShortProfile = {
  id?: string;
  username?: string;
  avatar_url?: string | null;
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


  const handlePress = () => {
    if (!isStar && user?.id) {
      if (session?.user.id === user.id) router.push('/(user)/account');
      else router.push(`/profile/${user.id}`);
    } else if (isStar && star_id) {
      router.push(`/star/${star_id}`);
    }
  };

  useEffect(() => {
    const fetchStar = async () => {
      if (isStar && star_id) {
        try {
          const { data, error } = await supabase
            .from("star_accounts")
            .select("name, avatar")
            .eq("id", star_id)
            .single();

          if (error) {
            console.error("Error fetching star info:", error);
            return;
          }

          setDisplayName(data?.name ?? "Unknown Star");

          // ✅ Keep the avatar as the filename, just like in your FlatList
          setAvatarUrl(data?.avatar ?? null);
        } catch (err) {
          console.error("Unexpected error fetching star info:", err);
        }
      } else if (user) {
        setDisplayName(user.username ?? "Unknown");
        setAvatarUrl(user.avatar_url ?? null);
      }
    };

    fetchStar();
  }, [isStar, star_id, user]);

  const publicAvatarUrl = avatarUrl
    ? `https://dnypqbxkdjvxgnxykhia.supabase.co/storage/v1/object/public/avatars/${avatarUrl}`
    : null;

  if (!displayName) return null;  

  // Don't render anything if neither user nor star
  if (!user && !isStar) return null;

  console.log(avatarUrl);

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
