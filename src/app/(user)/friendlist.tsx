import { FlatList, StyleSheet } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import UserComponent from '@/components/UserComponent';
import { useGetUsers } from '@/api/profiles';
import { useEffect } from 'react';
import { useAuth } from '@/providers/AuthProvider';

type Profile = {
  id: string
  username: string,
  avatar_url: string,
  email: string,
}
type User = {
  item: Profile
}

export default function FriendList() {
  const {data: users, error} = useGetUsers();
  const {session} = useAuth();
  const filteredUsers = users?.filter(user=> user.id !== session?.user.id) ?? [];
  return (
    <View style={styles.container}>
      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id}
        renderItem={({item} : User) => (
          <UserComponent user={item} />
        )}
        contentContainerStyle={{gap: 0}}
      />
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
});
