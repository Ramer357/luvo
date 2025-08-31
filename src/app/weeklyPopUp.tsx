import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, ImageBackground } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AntDesign } from '@expo/vector-icons';
import { getCurrentTheme } from '@/constants/weeklyThemes';

const THEME_POPUP_KEY = 'lastThemePopup';

export default function WeeklyThemePopup() {
  const [visible, setVisible] = useState(true);   //set to false so it works

  // useEffect(() => {
  //   const checkPopup = async () => {
  //     const lastShown = await AsyncStorage.getItem(THEME_POPUP_KEY);
  //     const now = Date.now();
  //     if (!lastShown || now - Number(lastShown) > 7 * 24 * 60 * 60 * 1000) {     //uncomment to work properly
  //       setVisible(true);
  //     }
  //   };
  //   checkPopup();
  // }, []);

  const closePopup = async () => {
    setVisible(false);
    await AsyncStorage.setItem(THEME_POPUP_KEY, Date.now().toString());
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <ImageBackground
          source={require('assets/images/gradient4.png')}
          style={styles.popup}
          imageStyle={styles.imageBg}
        >
          <TouchableOpacity style={styles.closeButton} onPress={closePopup}>
            <AntDesign name='close' size={20} />
          </TouchableOpacity>
          <View style={{ marginBottom: 20 }}>
            <Text style={styles.themeText}>This week's theme is {getCurrentTheme()[0]}</Text>
          </View>
        </ImageBackground>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.4,
    shadowRadius: 10
  },
  popup: {
    width: "90%",
    minHeight: "80%",
    borderRadius: 30,
    backgroundColor: '#222', // fallback color
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    position: 'relative',
    overflow: 'hidden',
  },
  imageBg: {
    borderRadius: 30,
    width: '120%',
    opacity: 1, // adjust as needed
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    zIndex: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.34)',
    borderRadius: 16,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  themeText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 32,
  },
});