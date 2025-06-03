import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Text, View } from 'react-native';

export default function ProfilePage() {
  const { id } = useLocalSearchParams(); 
  type Profile = {
    id: string;
    username: string;
    created_at: string;
  };

  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (id) {
      if (typeof id === 'string') {
        fetchProfile(id);
      } else if (Array.isArray(id) && id.length > 0) {
        fetchProfile(id[0]);
      }
    }
  }, [id]);

  const fetchProfile = async (userId:string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) console.error(error);
    else setProfile(data);
  };

  if (!profile) return <Text>Loading...</Text>;

  return (
    <View>
      <Text>{profile.username}</Text>
      <Text>Joined: {new Date(profile.created_at).toDateString()}</Text>
    </View>
  );
}
