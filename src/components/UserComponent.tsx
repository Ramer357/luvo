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
  star_id?: string; // pass star_id if it's a star post
  avatarSize: number;
  usernameFontSize: number;
  weeklyTheme?: boolean;
  likes?: number;
  isStar?: boolean; // true → get info from star_accounts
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
    if (user?.id && !isStar) {
      if (session?.user.id === user.id) router.push('/(user)/account');
      else router.push(`/profile/${user.id}`);
    } else if (star_id && isStar) {
      router.push(`/star/${star_id}`);
    }
  };

  useEffect(() => {
    // fetch star info only if it's a star post or user is missing
    if (isStar && star_id) {
      const fetchStarInfo = async () => {
        try {
          const { data: star, error } = await supabase
            .from('star_accounts')
            .select('name, avatar')
            .eq('id', star_id)
            .single();

          if (!error && star) {
            type StarRow = { name?: string | null; avatar?: string | null };
            const s = star as unknown as StarRow;
            setDisplayName(s.name ?? 'Unknown Star');
            setAvatarUrl(s.avatar ?? null);
          } else if (error) {
            console.error('Error fetching star info:', error.message);
          }
        } catch (err) {
          console.error('Unexpected error fetching star info:', err);
        }
      };

      fetchStarInfo();
    }
  }, [isStar, star_id]);

  // don't render anything if there's no user and it's not a star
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
          url={avatarUrl}
          showButton={false}
          onUpload={() => {}}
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
