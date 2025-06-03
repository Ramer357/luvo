import { StyleSheet } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';

export default function TabOneScreen() {
  const router = useRouter();
  const { session, profile, isAdmin } = useAuth();

  React.useEffect(() => {
    const checkAndShowToast = async () => {
      const shown = await AsyncStorage.getItem('welcome_toast_shown');
      if (!shown && session) {
        Toast.show({
          type: 'success',
          text1: "Hello!👋",
          text2: "Welcome to FitSnatch👕"
        });
        await AsyncStorage.setItem('welcome_toast_shown', 'true');
      }
    };
    checkAndShowToast();
  }, [session]);

  return (
    <View style={styles.container}>
      <Button title={'GO TO SIGN IN'} onPress={() => router.push("/(auth)/sign-in")} />
      <Button
        title="Reset Welcome Toast"
        onPress={async () => {
          await AsyncStorage.removeItem('welcome_toast_shown');
          Toast.show({
            type: 'info',
            text1: 'Welcome toast flag cleared!',
          });
        }}
      />
      <Button
        title="Show Welcome Toast"
        onPress={() => {
          Toast.show({
            type: 'success',
            text1: "Hello!👋",
            text2: "Welcome to FitSnatch👕"
          });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    top: 20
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
