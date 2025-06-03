import { StyleSheet , Image, TouchableOpacity, useColorScheme} from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/providers/AuthProvider';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/Colors';
import { Feather } from '@expo/vector-icons';
import { Avatar } from 'react-native-paper';
import { useTheme } from '@react-navigation/native';
import { useContext, useState } from 'react';

export default function TabTwoScreen() {
  const {colors} = useTheme();
  const colorScheme = useColorScheme();
  const {profile, session} = useAuth();
  return (
    <SafeAreaView style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.header, {backgroundColor: colors.background}]}>
        <Text style={{fontSize: 30, fontWeight: '600', color: colors.text}}>Profile</Text>
        <View style={{flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background}}>

          <TouchableOpacity style={styles.topButton}>
            <Feather name='settings' size={30} color={colors.text} />
          </TouchableOpacity>

        </View>
      </View>
      <View style={styles.topStats}>
        <Image style={styles.profilePic} source={require('@assets/images/defaultavatar.png')} />
        {/* <Avatar.Image size={200} source={require('@assets/images/defaultavatar.png')} /> */}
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
});
