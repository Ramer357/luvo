import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Dimensions,
  Animated,
  ActivityIndicator,
  Linking,
  ScrollView,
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
import * as Haptics from 'expo-haptics';

const screenHeight = Dimensions.get('window').height;

export default function TakePhoto() {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [galleryPermission, requestGalleryPermission] = MediaLibrary.usePermissions();
  const [galleryVisible, setGalleryVisible] = useState(false);
  const [lensResults, setLensResults] = useState<any>({});
  const [lensLoading, setLensLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [photos, setPhotos] = useState<MediaLibrary.Asset[]>([]);
  const [flash, setFlash] = useState<FlashMode>('off');
  const modalHeight = screenHeight * 0.4;
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const isFocused = useIsFocused();
  const scanModalHeight = 440; // or match your modal's maxHeight
  const scanModalAnim = useRef(new Animated.Value(scanModalHeight)).current;
  const modalAnim = useRef(new Animated.Value(modalHeight)).current;
  const [userId, setUserId] = useState<string | null>(null);
  const [selectedPhotoUri, setSelectedPhotoUri] = useState<string | null>(null);
  const [cameraType, setCameraType] = useState<CameraType>('back');
  const toggleCameraType = () => {
    setCameraType((prev) => (prev === 'back' ? 'front' : 'back'));
  };
  const navigation = useNavigation();

  const allowedRetailers = [
    // Global brands & marketplaces
    "hm", "h&m", "zara", "shein", "primark", "bershka", "stradivarius", "pullandbear", "massimodutti", "uniqlo",
    "nike", "adidas", "puma", "reebok", "fila", "vans", "converse", "newbalance", "ugg", "timberland",
    "gucci", "prada", "dior", "balenciaga", "burberry", "fendi", "versace", "valentino", "hermes", "saintlaurent", "ysl", "moncler", "lacoste",
    "supreme", "offwhite", "bape", "farfetch", "footlocker", "jd", "jd sports", "aboutyou",
    "lululemon", "columbia",
    "levis", "dockers",

    // European multi-brand
    'yoox', '24s', 'flannels', 'courir', 'snipes', 'deichmann', 'otrium', 'spartoo',
    'zalora', 'lamoda', 'vinted', 'capodopera12',

    // Romanian fashion e-shops & marketplaces
    'fashiondays', 'answear', 'epantofi', 'ccc', 'sizeer', 'buzzsneakers', 'sportvision',
    'sportcouture', 'modivo', 'starshiners', 'dyfashion', 'hainedelight', 'outmag',
    'fashionup', 'ereto', 'b-mall', 'somproduct', 'mycloset', 'newyorker',

    // Romanian sport/outdoor
    'intersport', 'decathlon', 'hervis', 'sportisimo',

    // Romanian luxury / boutique shops
    'sportcouture', 'tezyo', 'humanic', 'sportlover', 'nissa', 'musette',
    'bman', 'trenchcoat', 'bigotti', 'seroussi', 'tinar', 'poema',
    'kapa', 'sense', 'echitextil', 'ladycozac', 'atelierstoica'
  ];

  const excludedDomains = ['twitch', 'tiktok', 'youtube', 'reddit', 'twitter', 'instagram', 'x', 'twitter', 'pinterest'];

  async function scanWithSerpAPI(photoUri: string) {
    if (!photoUri?.trim()) return;
    setLensLoading(true);
    setLensResults({});
    setIsScanning(true);

    // Generate a unique filename
    const fileName = `photo-${Date.now()}-${Math.floor(Math.random() * 100000)}.jpg`;
    const filePath = `${userId ?? 'anon'}/${fileName}`;

    try {
      // Read image as base64
      const fileData = await FileSystem.readAsStringAsync(photoUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      // Convert base64 to Uint8Array
      const byteCharacters = atob(fileData);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);

      // Upload to Supabase
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('images')
        .upload(filePath, byteArray, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) throw new Error('Supabase upload error');

      // Get public URL
      const { data: publicUrlData } = supabase
        .storage
        .from('images')
        .getPublicUrl(filePath);

      if (!publicUrlData?.publicUrl) throw new Error('Could not get image URL');

      // 3. Scan with SerpAPI
      const response = await fetch(
        `https://serpapi.com/search.json?engine=google_lens&url=${encodeURIComponent(publicUrlData.publicUrl)}&api_key=9b23eaba9b04a0dc64a7f10e8710b0605273d058e5ebdb48d7a51274583ceaf1`
      );
      const data = await response.json();
      setLensResults(data);
    } catch (err) {
      console.error('Scan error:', err);
      setLensResults({});
    }
    setLensLoading(false);
    setIsScanning(false);
  }

  useEffect(() => {
    navigation.setOptions({ tabBarStyle: { display: 'none' } });
    return () => {
      navigation.setOptions({ tabBarStyle: { display: 'flex' } });
    };
  }, []);

  useEffect(() => {
    if (lensResults && (
      (Array.isArray(lensResults.visual_matches) && lensResults.visual_matches.length > 0) ||
      (Array.isArray(lensResults.shopping_results) && lensResults.shopping_results.length > 0) ||
      (Array.isArray(lensResults.image_results) && lensResults.image_results.length > 0)
    )) {
      Animated.timing(scanModalAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(scanModalAnim, {
        toValue: scanModalHeight,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [lensResults]);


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
              style={[styles.scanButton, { marginLeft: 0, backgroundColor: "#1e90ff" }]}
              onPress={() => scanWithSerpAPI(previewUri ?? selectedPhotoUri!)}
              disabled={lensLoading || isUploading}
            >
              {lensLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.permissionButtonText}>Scan</Text>
              )}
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
      <Animated.View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1000,
          transform: [{ translateY: scanModalAnim }],
        }}
        pointerEvents="box-none"
      >
        <BlurView
          intensity={50}
          tint="dark"
          style={{
            ...StyleSheet.absoluteFillObject,
            zIndex: 1,
            borderRadius:100,
          }}
        />
        <View
          style={{
            backgroundColor: "transparent",
            padding: 18,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: scanModalHeight,
            width: "100%",
            alignSelf: "center",
            zIndex: 2,
            shadowColor: "#000",
            shadowOpacity: 0.3,
            shadowRadius: 16,
            elevation: 10,
          }}
        >
          <View style={{ alignItems: "center", marginBottom: 8,backgroundColor: "transparent", }}>
            <View style={{
              width: 48,
              height: 5,
              borderRadius: 3,
              backgroundColor: "#444",
              marginBottom: 8,
            }} />
          </View>
          <TouchableOpacity
            onPress={() => setLensResults(null)}
            style={{
              position: "absolute",
              top: 10,
              right: 10,
              zIndex: 10,
              padding: 6,
            }}
          >
            <AntDesign name="closecircle" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={{ color: "#fff", fontSize: 17, fontWeight: "bold", marginBottom: 16, alignSelf: "center" }}>
            Scan Results
          </Text>
          {(() => {
            const matches =
              (Array.isArray(lensResults?.visual_matches) && lensResults.visual_matches.length > 0 && lensResults.visual_matches) ||
              (Array.isArray(lensResults?.shopping_results) && lensResults.shopping_results.length > 0 && lensResults.shopping_results) ||
              (Array.isArray(lensResults?.image_results) && lensResults.image_results.length > 0 && lensResults.image_results) ||
              [];
            if (matches.length > 0) {
              return (
                <ScrollView
                  style={{ maxHeight: 320, alignSelf: 'center', width: '100%' }}
                  contentContainerStyle={{ paddingBottom: 12 }}
                  showsVerticalScrollIndicator={false}
                >
                  {matches.slice(0, 8).map((item: any, idx: number) => {
                    const title = item.title || item.name || "Similar Item";
                    const imgSrc = item.thumbnail || item.link || item.original || item.image;
                    const website = item.displayed_domain || item.source || item.domain || (item.link ? item.link.replace(/^https?:\/\//, '').split(/[/?#]/)[0] : '');
                    return (
                      <View
                        key={imgSrc + idx}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          marginBottom: 14,
                          backgroundColor: "#000000ff",
                          borderRadius: 12,
                          padding: 8,
                          shadowColor: "#000",
                          shadowOpacity: 0.1,
                          shadowRadius: 4,
                        }}
                      >
                        <Image
                          source={{ uri: imgSrc }}
                          style={{
                            width: 54,
                            height: 54,
                            borderRadius: 10,
                            backgroundColor: "#333",
                            marginRight: 14,
                          }}
                          resizeMode="cover"
                        />
                        <View style={{ flex: 1 ,backgroundColor: "transparent",}}>
                          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "600",backgroundColor: "transparent", }} numberOfLines={2}>
                            {title}
                          </Text>
                          <Text
                            style={{ color: "#8900b9", fontSize: 12 }}
                            numberOfLines={1}
                            onPress={() => {
                              if (item.link) Linking.openURL(item.link);
                            }}
                          >
                            {website}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              );
            } else {
              return (
                <Text style={{ color: "#fff", fontSize: 14, textAlign: "center" }}>
                  No clothing matches found.
                </Text>
              );
            }
          })()}
          {lensResults?.query && (
            <Text style={{ color: "#aaa", fontSize: 11, marginTop: 10, alignSelf: "center" }}>
              Query: {lensResults.query}
            </Text>
          )}
        </View>
      </Animated.View>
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
    padding: 10, backgroundColor: "rgba(106, 0, 205, 1)", borderRadius: 27, marginBottom: 90, marginLeft: 180, width: 70, height: "30%"
  },
  scanButton: {
    padding: 10, backgroundColor: "rgba(106, 0, 205, 1)", borderRadius: 27, marginBottom: 90, marginLeft: 0, width: 70, height: "30%"
  },
  permissionButtonText: {
    color: '#fff', textAlign: 'center',
  },
  flipButton: {
    position: 'absolute', bottom: 110, left: 15, backgroundColor: 'transparent',
    padding: 10, borderRadius: 30, zIndex: 10,
  },
  introResultsContainer: {
    backgroundColor: "#181828ee",
    borderRadius: 20,
    padding: 18,
    marginTop: 20,
    alignSelf: "center",
    width: "92%",
    maxHeight: 440,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },

  introResultItem: {
    marginBottom: 14,
    borderRadius: 12,
    overflow: "hidden",
  },

  introResultContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    borderRadius: 12,
    borderWidth: 2,
    backgroundColor: "#23234a",
  },

  introResultImage: {
    width: 54,
    height: 54,
    borderRadius: 10,
    backgroundColor: "#333",
    marginRight: 14,
  },

  introResultText: {
    flex: 1,
    justifyContent: "center",
  },

  introResultTitle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },

  introResultSource: {
    color: "#8ab4f8",
    fontSize: 12,
    marginBottom: 2,
  },

  introResultPrice: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "bold",
  },
});
