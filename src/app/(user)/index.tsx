import { StyleSheet } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';

export default function TabOneScreen() {
  const router = useRouter();
  const {session, profile,isAdmin} = useAuth();
  return (
    <View style={styles.container}>
      <Button title={'GO TO SIGN IN'} onPress={()=> router.push("/(auth)/sign-in")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
