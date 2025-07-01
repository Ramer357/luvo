import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useGetFollowingListById } from '@/api/follows'
import UserComponent from '@/components/UserComponent'
import { useGetUserById, useGetUsers } from '@/api/profiles'
import { useAuth } from '@/providers/AuthProvider'
import { supabase } from '@/lib/supabase'
import { Ionicons } from '@expo/vector-icons'
import { useTheme } from '@react-navigation/native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Tables } from '@/types/database.types'
type Profile = Tables<'profiles'>
type User = {
  item: Profile
}
const Followers = () => {
  const {id: idString} = useLocalSearchParams();
  const id = typeof(idString) === 'string' ? idString : Array.isArray(idString) ? idString[0] : idString;
  const {data: users} = useGetUsers();
  const {data: following} = useGetFollowingListById(id);
  const {colors} = useTheme();
  const router = useRouter();
  // console.log(following[0].follower_id);
  const [filteredUsers, setFilteredUsers] = useState<Profile[]>();
  
  useEffect(() => {
    const fetchUsers = async () => {
      if (!following) return;
      const users: Profile[] = [];
      for (const item of following) {
        const followingId = item.following_id;
        const { data, error } = await supabase.from('profiles').select().eq('id', followingId).single();
        if (data && !error) {
          users.push(data as Profile);
        }
      }
      setFilteredUsers(users);
    };
    fetchUsers();
  }, [following]);
  
  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{headerShown: false}} />
      <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 15}}>
        <Pressable onPress={()=>router.back()} style={({pressed}) => [
          pressed ? {opacity : 0.17} : {opacity: 1},
          {marginRight: 10,}
        ]}>
          <Ionicons name='chevron-back' size={35} color={colors.text}/>
        </Pressable>
        <Text style={{fontSize: 30, fontWeight: '500', color: colors.text}}>Following</Text>
      </View>

      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id}
        renderItem={({item} : User) => (
          <UserComponent user={item} avatarSize={48} usernameFontSize={20} />
        )}
        contentContainerStyle={{gap: 15, marginLeft: 10}}
      />
    </SafeAreaView>
  )
}

export default Followers

const styles = StyleSheet.create({
  container:{
    flex: 1,
  },
})