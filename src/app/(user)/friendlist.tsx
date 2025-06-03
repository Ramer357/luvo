import { FlatList, StyleSheet } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import UserComponent from '@/components/UserComponent';
import { useGetUsers } from '@/api/profiles';
import { useEffect } from 'react';

export default function FriendList() {
  const {data: users, error} = useGetUsers();
  return (
    <View style={styles.container}>
      <FlatList
        data={users}
        renderItem={({item}) => (
          <UserComponent userId={item.id} avatarUrl={item.avatar_url} username={item.username} />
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
