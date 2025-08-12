import { FlatList, Pressable, StyleSheet, TextInput } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import UserComponent from '@/components/UserComponent';
import { useGetUsers } from '@/api/profiles';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@react-navigation/native';
import { AntDesign, FontAwesome } from '@expo/vector-icons';
import { Tables } from '@/types/database.types';
import { Stack } from 'expo-router';

type Profile = Tables<'profiles'>;
type User = {
  item: Profile
}

export default function FriendList() {
  const {colors} = useTheme();
  const {session} = useAuth();
  const {data: users, error} = useGetUsers();

  const searchRef = useRef<TextInput>(null);

  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const filteredUsers = users?.filter(user=> user.id !== session?.user.id) ?? [];
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const filteredUsersBySearch = filteredUsers.filter((item) => item.username.toLowerCase().includes(debouncedSearch.toLowerCase().trim()));
  
  // useEffect(()=>{
  //   setLoading(true);
  // },[])

  const clearSearch = () => {
    setSearch('');
    searchRef.current?.clear();
  }

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => clearTimeout(handler);
  }, [search]);

  // useEffect(() => {
  //   setSearch(debouncedSearch);
  // }, [debouncedSearch]);
  return (
    <View style={{...styles.container, backgroundColor: colors.background}}>
      <Stack.Screen options={
      {
        headerSearchBarOptions: {
          placeholder: "Search",
          onChangeText(e) {
            setSearch(e.nativeEvent.text);  
          },
        },
        headerLargeTitle: false,
        headerTitle: 'Search user',
        headerStyle: {
          backgroundColor: 'transparent'
        }
      }} />
      {/* <View style={{backgroundColor: colors.card, ...styles.searchBar}}>
        <View style={{flexDirection: 'row', borderRadius: 16, backgroundColor: colors.card}}>
          <FontAwesome name='search' size={24} color={colors.cardElement} style={{margin: 8}}/>
          <TextInput ref={searchRef} placeholder='Search user...' placeholderTextColor={colors.cardElement} style={{color: colors.text, fontSize: 16}} onChangeText={setSearch}  />
        </View>
        <Pressable onPress={clearSearch} style={({pressed}) => [
            pressed ? {opacity : 0.17} : {opacity: 1},
            {marginRight: 10,}
          ]}>
          <AntDesign name='closecircle' size={20} color={colors.cardElement} />
        </Pressable>
      </View> */}
      
      {debouncedSearch.trim() && (
        <FlatList
          data={filteredUsersBySearch}
          keyExtractor={(item) => item.id}
          renderItem={({item}:User) => (
            <UserComponent user={item} avatarSize={48} usernameFontSize={20} />
          )}
          style={{marginTop: 50}}
          contentContainerStyle={{gap: 15, marginTop: 20, marginLeft: 5}}
        />
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    left: 10,
    top: 50,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  separator: {
    marginVertical: 30,
    height: 1,
    width: '80%',
  },
  searchBar:{
    top: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    width: '95%',
    justifyContent: 'space-between'
  },
});
