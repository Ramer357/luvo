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
import { MaterialIcons, Ionicons, AntDesign, Feather } from '@expo/vector-icons';
import { router, useNavigation } from 'expo-router';
import { CameraType, FlashMode } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '@/lib/supabase';
import { Buffer } from 'buffer';
import { Colors } from 'react-native/Libraries/NewAppScreen';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Facebook } from 'react-content-loader/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Client } from "@gradio/client";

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

  const excludedDomains = ['twitch', 'tiktok', 'youtube', 'reddit', 'twitter', 'Instagram', 'x', 'twitter', 'pinterest', 'SoundCloud', 'Facebook'];

  async function scanWithSerpAPI(photoUri: string) {
    if (!photoUri?.trim()) return;

    setLensLoading(true);
    setLensResults({});
    setIsScanning(true);

    try {
      //Resize/compress the image to reduce size
      const resized = await ImageManipulator.manipulateAsync(
        photoUri,
        [{ resize: { width: 512 } }], // shrink width to 512px
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
      );

      //Convert to base64
      const base64Image = await FileSystem.readAsStringAsync(resized.uri, {
        encoding: "base64",
      });

      //Send to local segmentation server
      const segResponse = await fetch("http://192.168.0.128:4000/segment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64Image }),
      });

      const segData = await segResponse.json();
      const segmentedItems = segData?.segmentedItems || [];

      if (!segmentedItems.length) {
        console.warn("No segmented items returned from local server");
        setLensResults({ items: [] });
        return;
      }

      const finalResults: any[] = [];

      //Loop over segmented items and query SerpAPI
      for (const item of segmentedItems) {
        try {
          const b64 = item.image.includes(",") ? item.image.split(",")[1] : item.image;

          console.log("Scanning segmented item:", item.label);
          console.log("Base64 preview:", b64.substring(0, 100));

          const API_KEY = "9b23eaba9b04a0dc64a7f10e8710b0605273d058e5ebdb48d7a51274583ceaf1";

          const serpResponse = await fetch(
            `https://serpapi.com/search?engine=google_lens&api_key=${API_KEY}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ image_content: b64 }),
            }
          );

          const serpData = await serpResponse.json();

          if (!serpData || typeof serpData !== "object") {
            console.warn("SerpAPI returned invalid data for item:", item.label, serpData);
            continue;
          }

          const allResults = [
            ...(serpData.shopping_results || []),
            ...(serpData.visual_matches || []),
            ...(serpData.image_results || []),
          ];

          const filteredResults = allResults.filter((result) => {
            const url = result?.link?.toLowerCase?.() || "";
            if (excludedDomains.some((domain) => url.includes(domain.toLowerCase()))) return false;
            return allowedRetailers.some((retailer) => url.includes(retailer.toLowerCase()));
          });

          finalResults.push({
            label: item.label,
            original: serpData,
            filtered: filteredResults,
          });
        } catch (err) {
          console.error("SerpAPI scan failed for", item.label, err);
          continue;
        }
      }

      setLensResults({ items: finalResults });
    } catch (err) {
      console.error("Full Scan Error:", err);
      setLensResults({ items: [] });
    } finally {
      setLensLoading(false);
      setIsScanning(false);
    }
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

  const cropImage = async (uri: string) => {
    // Open the manipulator for cropping
    const cropped = await ImageManipulator.manipulateAsync(
      uri,
      [{ crop: { originX: 0, originY: 0, width: 1000, height: 1000 } }], // Example: square crop
      { compress: 1, format: ImageManipulator.SaveFormat.JPEG }
    );
    return cropped.uri;
  };


  const openGallery = async () => {
    // Request permission (optional for iOS, required for Android)
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      alert("Permission to access gallery is required!");
      return;
    }

    // Launch default gallery
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, // Only images
      quality: 1,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets?.length > 0) {
      setSelectedPhotoUri(result.assets[0].uri); // Use the selected photo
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
              style={[styles.scanButton, { marginLeft: 0, backgroundColor: "rgba(106, 0, 205, 1)" }]}
              onPress={async () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                await scanWithSerpAPI(previewUri ?? selectedPhotoUri!);
              }}
              disabled={lensLoading || isUploading}
            >
              {lensLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <AntDesign
                  name="scan"
                  size={20}
                  color="#fff"
                  style={{ marginRight: 0 }}
                />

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
                  onPress={openGallery}
                  style={styles.toggleGalleryButton}
                >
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
            borderRadius: 100,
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
          <View style={{ alignItems: "center", marginBottom: 8, backgroundColor: "transparent", }}>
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
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              // Smoothly hide the scan modal
              Animated.timing(scanModalAnim, {
                toValue: scanModalHeight,
                duration: 250,
                useNativeDriver: true,
              }).start(() => setLensResults(null));
            }}
            style={{
              position: "absolute",
              top: 12,
              right: 12,
              zIndex: 10,
              padding: 6,
              backgroundColor: "rgba(255,255,255,0.12)",
              borderRadius: 20,
            }}
          >
            <Feather name="x" size={22} color="#fff" />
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
                  {matches
                    .filter((item: any) => {
                      const website = item.displayed_domain || item.source || item.domain || (item.link ? item.link.replace(/^https?:\/\//, '').split(/[/?#]/)[0] : '');
                      const lowerWebsite = website.toLowerCase();
                      const isAllowed = allowedRetailers.some(r => lowerWebsite.includes(r.toLowerCase()));
                      const isExcluded = excludedDomains.some(d => lowerWebsite.includes(d.toLowerCase()));
                      return isAllowed && !isExcluded;
                    })
                    .slice(0, 8)
                    .map((item: any, idx: number) => {

                      const title = item.title || item.name || "Similar Item";
                      const imgSrc = item.thumbnail || item.link || item.original || item.image;
                      const website = item.displayed_domain || item.source || item.domain || (item.link ? item.link.replace(/^https?:\/\//, '').split(/[/?#]/)[0] : '');
                      return (
                        <BlurView
                          key={imgSrc + idx}
                          intensity={70}
                          tint="dark"
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            marginBottom: 14,
                            borderRadius: 12,
                            padding: 8,
                            overflow: "hidden",
                            shadowColor: "#000",
                            shadowOpacity: 0.15,
                            shadowRadius: 6,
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
                          <View style={{ flex: 1, backgroundColor: "transparent", }}>
                            <Text style={{ color: "#fff", fontSize: 14, fontWeight: "600", backgroundColor: "transparent", }} numberOfLines={2}>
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
                        </BlurView>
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
    padding: 10, backgroundColor: "rgba(106, 0, 205, 1)", borderRadius: 27, marginBottom: 90, marginLeft: 0, width: 40, height: "30%"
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
