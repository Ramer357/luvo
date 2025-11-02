import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuth } from '@/providers/AuthProvider';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';

export const options = {
  tabBarButton: () => null,
};

export default function UserProfile() {
  const { username } = useLocalSearchParams();
  const router = useRouter();
  const { session } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarUri, setAvatarUri] = useState(null); // removed TS type annotation

  useEffect(() => {
    if (!username) return;
    let mounted = true;

    const load = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url')
          .eq('username', username)
          .maybeSingle();

        if (error) throw error;
        if (!mounted) return;
        setProfile(data ?? null);

        // check follow state if logged in
        if (session?.user?.id && data?.id) {
          const { data: followData } = await supabase
            .from('follows')
            .select('id')
            .eq('follower_id', session.user.id)
            .eq('following_id', data.id)
            .limit(1);

          setIsFollowing(Array.isArray(followData) && followData.length > 0);
        }
      } catch (e) {
        console.warn('Profile load error', e);
        setProfile(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [username, session?.user?.id]);

  useEffect(() => {
    if (!profile) {
      setAvatarUri(null);
      return;
    }

    const fallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(
      profile.display_name || profile.username
    )}&background=5B21B6&color=fff&size=256`;

    const avatar = profile.avatar_url;

    // if no avatar -> fallback
    if (!avatar) {
      setAvatarUri(fallback);
      return;
    }

    // already a full URL
    if (typeof avatar === 'string' && (avatar.startsWith('http://') || avatar.startsWith('https://'))) {
      setAvatarUri(avatar);
      return;
    }

    // assume Supabase storage path
    const resolveAvatar = async () => {
      try {
        const { data, publicURL } = await supabase.storage
          .from('avatars')
          .getPublicUrl(avatar);

        setAvatarUri(data?.publicUrl ?? publicURL ?? fallback);
      } catch (err) {
        console.warn('⚠️ Failed to resolve avatar URL:', err);
        setAvatarUri(fallback);
      }
    };

    resolveAvatar();
  }, [profile]);


  const toggleFollow = async () => {
    if (!session?.user?.id) {
      router.push('/login');
      return;
    }
    if (!profile?.id) return;
    setSaving(true);
    try {
      if (isFollowing) {
        await supabase
          .from('follows')
          .delete()
          .eq('follower_id', session.user.id)
          .eq('following_id', profile.id);
        setIsFollowing(false);
      } else {
        await supabase
          .from('follows')
          .insert({
            follower_id: session.user.id,
            following_id: profile.id,
          });

        setIsFollowing(true);

        if (profile?.username) {
          // ensure navigation resolves even if already on a similar route
          router.replace({
            pathname: '/(user)/u/[username]',
            params: { username: profile.username },
          });
        }
      }
    } catch (e) {
      console.warn('Follow toggle error', e);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6A00CD" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>User not found</Text>
      </View>
    );
  }

  // Don't reassign state variable directly — compute displayedAvatar instead
  const displayedAvatar = avatarUri ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.display_name || profile.username)}&background=5B21B6&color=fff&size=256`;

  return (
    <View style={styles.container}>
      <Image source={{ uri: displayedAvatar }} style={styles.avatar} />
      <Text style={styles.displayName}>{profile.display_name || profile.username}</Text>
      <Text style={styles.username}>@{profile.username}</Text>

      <TouchableOpacity
        style={[styles.followButton, isFollowing ? styles.following : styles.notFollowing]}
        onPress={toggleFollow}
        disabled={saving}
      >
        <Text style={[styles.followText, isFollowing ? styles.followingText : styles.notFollowingText]}>
          {saving ? '…' : isFollowing ? 'Following' : 'Follow'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent' },
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'transparent' },
  avatar: { width: 120, height: 120, borderRadius: 60, marginBottom: 16, borderWidth: 2, borderColor: 'rgba(106,0,205,0.12)' },
  displayName: { fontSize: 22, fontWeight: '700', color: '#fff' },
  username: { fontSize: 16, color: '#aaa', marginBottom: 18 },
  followButton: { paddingVertical: 10, paddingHorizontal: 28, borderRadius: 14, minWidth: 140, alignItems: 'center' },
  notFollowing: { backgroundColor: 'rgba(106,0,205,1)' },
  following: { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  followText: { fontSize: 16, fontWeight: '700' },
  notFollowingText: { color: '#fff' },
  followingText: { color: '#fff' },
  text: { color: '#fff' },
});