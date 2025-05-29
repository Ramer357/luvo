import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Dimensions,
  Animated,
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { CameraType, FlashMode } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';

const screenHeight = Dimensions.get('window').height;

export default function Post() {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [galleryPermission, requestGalleryPermission] = MediaLibrary.usePermissions();
  const [galleryVisible, setGalleryVisible] = useState(true);
  const [photos, setPhotos] = useState<MediaLibrary.Asset[]>([]);
  const [flash, setFlash] = useState<FlashMode>('off');
  const modalHeight = screenHeight * 0.4;
  const isFocused = useIsFocused();
  const modalAnim = useRef(new Animated.Value(modalHeight)).current;

  useEffect(() => {
    if (!galleryPermission?.granted) {
      requestGalleryPermission();
    }
  }, []);

  useEffect(() => {
    if (galleryPermission?.granted) {
      loadGallery();
    }
  }, [galleryPermission]);

  useEffect(() => {
    if (galleryVisible) {
      Animated.timing(modalAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(modalAnim, {
        toValue: modalHeight,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [galleryVisible]);

  const loadGallery = async () => {
    const album = await MediaLibrary.getAssetsAsync({
      mediaType: 'photo',
      first: 50,
      sortBy: [['creationTime', false]],
    });

    const assetsWithUris = await Promise.all(
      album.assets.map(async (asset) => {
        const info = await MediaLibrary.getAssetInfoAsync(asset.id);
        return { ...asset, uri: info.localUri || asset.uri };
      })
    );

    setPhotos(assetsWithUris);
  };

  const toggleFlash = () => {
    setFlash((prev) => (prev === 'off' ? 'on' : 'off'));
  };

  const takePicture = async () => {
  if (cameraRef.current) {
    const photo = await cameraRef.current.takePictureAsync({});
    const asset = await MediaLibrary.createAssetAsync(photo.uri);
    const info = await MediaLibrary.getAssetInfoAsync(asset.id)
    await loadGallery(); 
  }
};

  if (!permission || !galleryPermission) {
    return <Text>Requesting permissions...</Text>;
  }

  if (!permission.granted || !galleryPermission.granted) {
    return (
      <View style={styles.container}>
        <Text>Permissions not granted. Please change them in settings.</Text>
        <TouchableOpacity onPress={requestPermission} style={styles.permissionButton}>
          <Text style={styles.permissionButtonText}>Grant Camera Permission</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={requestGalleryPermission} style={styles.permissionButton}>
          <Text style={styles.permissionButtonText}>Grant Gallery Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        activeOpacity={1}
        style={styles.cameraContainer}
        onPress={() => setGalleryVisible(false)}
      >
        {isFocused && (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            flash={flash}
          />
        )}

        {/* Back */}
        <TouchableOpacity onPress={() => router.push('/(user)')} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={32} color="#fff" />
        </TouchableOpacity>

        {/* Flash */}
        <TouchableOpacity onPress={toggleFlash} style={styles.flashButton}>
          <Ionicons name={flash === 'on' ? 'flash' : 'flash-off'} size={28} color="#fff" />
        </TouchableOpacity>

        {/* Capture */}
        <TouchableOpacity onPress={takePicture} style={styles.captureButton}>
          <View style={styles.innerCircle} />
        </TouchableOpacity>

        {/* Toggle Gallery */}
        <TouchableOpacity
          onPress={() => setGalleryVisible(true)}
          style={styles.toggleGalleryButton}
        >
          <MaterialIcons name="photo-library" size={28} color="#fff" />
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Gallery Modal */}
      {galleryVisible && (
        <Animated.View
          style={[styles.galleryContainer, { transform: [{ translateY: modalAnim }] }]}
        >
          <Text style={styles.galleryTitle}>Gallery</Text>
          <FlatList
            data={photos}
            horizontal
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Image source={{ uri: item.uri }} style={styles.imageThumbnail} />
            )}
            showsHorizontalScrollIndicator={false}
          />
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  cameraContainer: { flex: 1, width: '100%' },
  backButton: {
    position: 'absolute', top: 40, left: 15, backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 10, borderRadius: 30, zIndex: 10,
  },
  flashButton: {
    position: 'absolute', top: 40, right: 15, backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 10, borderRadius: 30,
  },
  captureButton: {
    position: 'absolute', bottom: 100, alignSelf: 'center',
    width: 70, height: 70, backgroundColor: 'transparent', borderRadius: 35,
    borderWidth: 3, borderColor: 'white', justifyContent: 'center', alignItems: 'center',
  },
  innerCircle: {
    width: 60, height:60, backgroundColor: 'white', borderRadius: 335,
  },
  toggleGalleryButton: {
    position: 'absolute', bottom: 110, right: 25,
    backgroundColor: 'rgba(0,0,0,0.5)', padding: 10, borderRadius: 30,
  },
  galleryContainer: {
    position: 'absolute', bottom: -90, left: 0, right: 0, backgroundColor: '#111',
    paddingTop: 15, paddingHorizontal: 10, height: '40%',
    borderTopLeftRadius: 20, borderTopRightRadius: 20, zIndex: 20,
  },
  galleryTitle: {
    color: '#fff', fontSize: 20, marginBottom: 10, alignSelf: 'center',
  },
  imageThumbnail: {
    width: 100, height: 100, marginRight: 10, borderRadius: 10,
  },
  permissionButton: {
    marginTop: 20, padding: 10, backgroundColor: '#1e90ff', borderRadius: 5,
  },
  permissionButtonText: {
    color: '#fff', textAlign: 'center',
  },
});
