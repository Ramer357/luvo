import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, ImageBackground } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AntDesign } from '@expo/vector-icons';

const THEME_POPUP_KEY = 'lastThemePopup';
const themes = [
  "Streetwear",
  "Minimalist",
  "Retro",
  "Sporty",
  "Boho",
  "Preppy",
  "Monochrome",
  "Denim",
  "Y2K",
  "Business Casual",
  "Grunge",
  "Cottagecore",
  "Athleisure",
  "Punk",
  "Classic",
  "Layered",
  "Pastel",
  "Earth Tones",
  "All Black",
  "All White",
  "Pattern Mix",
  "Oversized",
  "Vintage",
  "Festival",
  "Chic",
  "Urban",
  "Color Pop",
  "Utility",
  "Luxe",
  "Casual Friday"
];

export default function WeeklyThemePopup() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const checkPopup = async () => {
      const lastShown = await AsyncStorage.getItem(THEME_POPUP_KEY);
      const now = Date.now();
      if (!lastShown || now - Number(lastShown) > 7 * 24 * 60 * 60 * 1000) {
        setVisible(true);
      }
    };
    checkPopup();
  }, []);

  const closePopup = async () => {
    setVisible(false);
    await AsyncStorage.setItem(THEME_POPUP_KEY, Date.now().toString());
  };

  function getCurrentThemeIndex() {
  const startDate = new Date(2025, 5, 1); // june 1, 2025 (change as needed)
  const now = new Date();
  const msInWeek = 7 * 24 * 60 * 60 * 1000;
  const weekNumber = Math.floor((now.getTime() - startDate.getTime()) / msInWeek);
  return weekNumber % themes.length;
}

const currentTheme = themes[getCurrentThemeIndex()];

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <ImageBackground
          source={require('assets/images/gradient4.png')} 
          style={styles.popup}
          imageStyle={styles.imageBg}
        >
          <TouchableOpacity style={styles.closeButton} onPress={closePopup}>
            <AntDesign name='close' size={20}/>
          </TouchableOpacity>
          <View style={{marginBottom:20}}>
             <Text style={styles.themeText}>This week's theme is {currentTheme}</Text>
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
    width:'120%',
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