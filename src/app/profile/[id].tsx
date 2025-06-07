import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Entypo, Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import Avatar from '@/components/Avatar';

export default function ProfilePage() {
  const {colors} = useTheme();
  const { id } = useLocalSearchParams();
  const userId = Array.isArray(id) ? id[0] : id;

  type Profile = {
    id: string,
    avatar_url:string,
    username: string,
    updated_at: string,
    email: string,
  };

  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (userId) {
      fetchProfile(userId);
    }
  }, [userId]);

  const fetchProfile = async (userId: string) => {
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
    <SafeAreaView style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.header, {backgroundColor: colors.background}]}>
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <Pressable onPress={()=>router.back()} style={({pressed}) => [
            pressed ? {opacity : 0.17} : {opacity: 1},
            {marginRight: 10,}
          ]}>
            <Ionicons name='chevron-back' size={30} color={colors.text}/>
          </Pressable>
          <Text style={{fontSize: 30, fontWeight: '600', color: colors.text}}>User Profile</Text>
        </View>

        <View style={{flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background}}>
          <TouchableOpacity style={styles.topButton}>
            <Entypo name='dots-three-vertical' size={30} color={colors.text} />
          </TouchableOpacity>

        </View>
      </View>


      <View style={styles.topStats}>
          <Avatar
            size={100}
            url={profile.avatar_url}
            showButton={false}
            onUpload={()=>{}}
          />
        <View style={styles.credentials}>
          <Text style={styles.userStyle}>{profile?.username}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: 'white'
  },
  userStyle: {
    fontSize: 25,
    fontWeight: '600',
    marginLeft: 20,
  },
  emailStyle:{
    fontSize: 20,
    fontWeight: '400',
  },
  profilePic: {
    width: 100,
    aspectRatio: 1,
    marginRight: 10,
    alignSelf: 'flex-start',
  },
  credentials:{
      backgroundColor: 'transparent'
  },
  topStats:{
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 30,
    backgroundColor: 'transparent',
    borderRadius: 20,
    justifyContent: 'flex-start',
  },
  header:{
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },

  topButton: {
    marginHorizontal: 10,
  }, 
  logOutButton: {
    position: 'absolute',
    bottom: 150,
    backgroundColor: 'transparent',
    padding: 1,
    width: 100,
    alignItems: 'center',
    marginLeft: 20,
  },
});
