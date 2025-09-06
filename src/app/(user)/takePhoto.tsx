import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Dimensions,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, Ionicons, AntDesign } from '@expo/vector-icons';
import { router, useNavigation } from 'expo-router';
import { CameraType, FlashMode } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system';
import { supabase } from '@/lib/supabase';
import { Buffer } from 'buffer';
import { Colors } from 'react-native/Libraries/NewAppScreen';
import { BlurView } from 'expo-blur';

const screenHeight = Dimensions.get('window').height;

export default function TakePhoto() {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [galleryPermission, requestGalleryPermission] = MediaLibrary.usePermissions();
  const [galleryVisible, setGalleryVisible] = useState(false);
  const [photos, setPhotos] = useState<MediaLibrary.Asset[]>([]);
  const [flash, setFlash] = useState<FlashMode>('off');
  const modalHeight = screenHeight * 0.4;
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const isFocused = useIsFocused();
  const modalAnim = useRef(new Animated.Value(modalHeight)).current;
  const [userId, setUserId] = useState<string | null>(null);
  const [selectedPhotoUri, setSelectedPhotoUri] = useState<string | null>(null);
  const [cameraType, setCameraType] = useState<CameraType>('back');
  const toggleCameraType = () => {
    setCameraType((prev) => (prev === 'back' ? 'front' : 'back'));
  };
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ tabBarStyle: { display: 'none' } });
    return () => {
      navigation.setOptions({ tabBarStyle: { display: 'flex' } });
    };
  }, []);


  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data?.user?.id ?? null);
    };
    fetchUser();
  }, []);
  

  // Remove filePath here, use userId where needed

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
      first: 100,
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
    setFlash((prev) => (prev === 'on' ? 'off' : 'on'));
  };

  const takePicture = async () => {
    if (cameraRef.current) {
      const photo = await cameraRef.current.takePictureAsync({});
      setPreviewUri(photo.uri);
    }
  };

  const uploadPhoto = async () => {
    const uriToUpload = previewUri ?? selectedPhotoUri;
    if (!uriToUpload) return;

    setIsUploading(true);
    router.push({ pathname: "/post", params: { photoUri: uriToUpload } });
    setIsUploading(false);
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
      {(previewUri || selectedPhotoUri) ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
          <Image
            source={{ uri: previewUri ?? selectedPhotoUri! }}
            style={{ width: "100%", height: "100%", borderRadius: 20 }}
          />
          <View style={{ flexDirection: 'row', marginTop: 20 }}>
            <TouchableOpacity
              style={[styles.retakeButton, { marginRight: 10, zIndex: 20 }]}
              onPress={() => {
                setPreviewUri(null);
                setSelectedPhotoUri(null);
              }}
              disabled={isUploading}
            >
              <AntDesign name="close" size={25} color={"white"} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.nextButton}
              onPress={uploadPhoto}
              disabled={isUploading}
            >
              {isUploading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.permissionButtonText}>Next</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <>
          <TouchableOpacity
            activeOpacity={1}
            style={styles.cameraContainer}
            onPress={() => setGalleryVisible(false)}
          >
            {isFocused && (
              <CameraView
                ref={cameraRef}
                style={StyleSheet.absoluteFill}
                facing={cameraType}
                flash={flash}
              />
            )}
            {/* Back */}
            <TouchableOpacity onPress={() => router.replace('/(user)')} style={styles.backButton}>
              <BlurView
                intensity={50}
                tint="dark"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: 50,
                  height: 50,
                  borderRadius: 35,
                  zIndex: -10,
                  overflow: 'hidden'
                }}
                pointerEvents="box-none"
              />
              <MaterialIcons name="arrow-back" size={32} color="#fff" />
            </TouchableOpacity>

            {/* Flash */}
            <TouchableOpacity onPress={toggleFlash} style={styles.flashButton}>
              <BlurView
                intensity={50}
                tint="dark"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: 50,
                  height: 50,
                  borderRadius: 35,
                  zIndex: -10,
                  overflow: 'hidden'
                }}
                pointerEvents="box-none"
              />
              <Ionicons name={flash === 'on' ? 'flash' : 'flash-off'} size={28} color="#fff" />
            </TouchableOpacity>

            {!galleryVisible && (
              <>
                {/* Capture */}
                <TouchableOpacity onPress={takePicture} style={styles.captureButton}>
                  <View style={styles.innerCircle} />
                </TouchableOpacity>

                {/* Toggle Gallery */}
                <TouchableOpacity
                  onPress={() => setGalleryVisible(true)}
                  style={styles.toggleGalleryButton}
                >
                  <BlurView
                    intensity={50}
                    tint="dark"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: 50,
                      height: 50,
                      borderRadius: 35,
                      zIndex: -10,
                      overflow: 'hidden'
                    }}
                    pointerEvents="box-none"
                  />
                  <MaterialIcons name="photo-library" size={28} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity onPress={toggleCameraType} style={styles.flipButton}>
                  <BlurView
                    intensity={50}
                    tint="dark"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: 50,
                      height: 50,
                      borderRadius: 35,
                      zIndex: -10,
                      overflow: 'hidden'
                    }}
                    pointerEvents="box-none"
                  />
                  <MaterialIcons name="flip-camera-ios" size={30} color="#fff" />
                </TouchableOpacity>
              </>
            )}
          </TouchableOpacity>

          {/* Gallery Modal */}
          {galleryVisible && (
            <Animated.View
              style={[styles.galleryContainer, { transform: [{ translateY: modalAnim }] }]}
            >
              <BlurView
                intensity={40}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.galleryTitle}>Gallery</Text>
              <FlatList
                data={photos}
                horizontal
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity onPress={() => {
                    setSelectedPhotoUri(item.uri);
                    setGalleryVisible(false); // hide gallery on select
                  }}>
                    <Image source={{ uri: item.uri }} style={styles.imageThumbnail} />
                  </TouchableOpacity>
                )}
                showsHorizontalScrollIndicator={false}
              />
            </Animated.View>
          )}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  cameraContainer: { flex: 1, width: '100%' },
  backButton: {
    position: 'absolute', top: 40, left: 15, backgroundColor: 'transparent',
    padding: 10, borderRadius: 30, zIndex: 10,
  },
  flashButton: {
    position: 'absolute', top: 40, right: 15, backgroundColor: 'transparent',
    padding: 10, borderRadius: 30,
  },
  captureButton: {
    position: 'absolute', bottom: 100, alignSelf: 'center',
    width: 70, height: 70, backgroundColor: 'transparent', borderRadius: 35,
    borderWidth: 3, borderColor: 'white', justifyContent: 'center', alignItems: 'center',
  },
  innerCircle: {
    width: 60, height: 60, backgroundColor: 'white', borderRadius: 335,
  },
  toggleGalleryButton: {
    position: 'absolute', bottom: 110, right: 25,
    backgroundColor: 'transparent', padding: 10, borderRadius: 30,
  },
  galleryContainer: {
    position: 'absolute', bottom: -90, left: 0, right: 0, backgroundColor: 'transparent',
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
  retakeButton: {
    padding: 10, borderRadius: 100, marginBottom: 83, opacity: 30,
  },
  nextButton: {
    padding: 10, backgroundColor: "rgba(106, 0, 205, 1)", borderRadius: 27, marginBottom: 90, marginLeft: 250, width: 70, height: "30%"
  },
  permissionButtonText: {
    color: '#fff', textAlign: 'center',
  },
  flipButton: {
    position: 'absolute', bottom: 110, left: 15, backgroundColor: 'transparent',
    padding: 10, borderRadius: 30, zIndex: 10,
  },
});
