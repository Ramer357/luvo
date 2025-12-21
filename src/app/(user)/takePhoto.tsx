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
import Reanimated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { PanResponder, GestureResponderEvent, PanResponderGestureState, Modal } from 'react-native';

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
  const [displayedImageSize, setDisplayedImageSize] = useState<{ width: number; height: number } | null>(null);
  const [naturalImageSize, setNaturalImageSize] = useState<{ width: number; height: number } | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [showCropRect, setShowCropRect] = useState(false);
  const [cropPreviewUri, setCropPreviewUri] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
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

  const rectX = useSharedValue(50);
  const rectY = useSharedValue(50);
  const rectWidth = useSharedValue(200);
  const rectHeight = useSharedValue(200);
  const containerSize = displayedImageSize; // alias
  const imageFrameRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const [editing, setEditing] = useState(false);
  const editingRef = useRef(false);

  useEffect(() => {
    editingRef.current = editing;
  }, [editing]);

  // Calculate image frame (actual displayed image box when using resizeMode 'contain')
  useEffect(() => {
    const nat = naturalImageSize;
    const cont = containerSize;
    if (!nat || !cont) {
      imageFrameRef.current = null;
      return;
    }
    const scale = Math.min(cont.width / nat.width, cont.height / nat.height);
    const imageW = nat.width * scale;
    const imageH = nat.height * scale;
    const offsetX = (cont.width - imageW) / 2;
    const offsetY = (cont.height - imageH) / 2;
    imageFrameRef.current = { x: offsetX, y: offsetY, width: imageW, height: imageH };

    // Initialize rect to centered square inside image frame if default values haven't been set explicitly
    const cur = imageFrameRef.current;
    if (cur) {
      const defaultW = Math.min(cur.width * 0.6, cur.height * 0.6);
      rectWidth.value = defaultW;
      rectHeight.value = defaultW;
      rectX.value = cur.x + (cur.width - defaultW) / 2;
      rectY.value = cur.y + (cur.height - defaultW) / 2;
    }
  }, [naturalImageSize, containerSize]);

  // PanResponder for moving the rectangle
  const moveRef = useRef({
    startX: 0,
    startY: 0,
    startW: 0,
    startH: 0,
    mode: null as null | 'move' | 'tl' | 'tr' | 'bl' | 'br',
  });

  const moveResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => editingRef.current,
      onMoveShouldSetPanResponder: () => editingRef.current,
      onPanResponderGrant: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        moveRef.current.startX = rectX.value;
        moveRef.current.startY = rectY.value;
        moveRef.current.startW = rectWidth.value;
        moveRef.current.startH = rectHeight.value;

        const handleRadius = 24;
        const w = rectWidth.value;
        const h = rectHeight.value;
        if (locationX <= handleRadius && locationY <= handleRadius) moveRef.current.mode = 'tl';
        else if (locationX >= w - handleRadius && locationY <= handleRadius) moveRef.current.mode = 'tr';
        else if (locationX <= handleRadius && locationY >= h - handleRadius) moveRef.current.mode = 'bl';
        else if (locationX >= w - handleRadius && locationY >= h - handleRadius) moveRef.current.mode = 'br';
        else moveRef.current.mode = 'move';
      },
      onPanResponderMove: (_, gesture) => {
        if (!imageFrameRef.current) return;
        const cur = imageFrameRef.current;
        const minSize = 20;

        const dx = gesture.dx;
        const dy = gesture.dy;
        const mode = moveRef.current.mode;

        if (mode === 'move') {
          let nx = moveRef.current.startX + dx;
          let ny = moveRef.current.startY + dy;
          nx = Math.max(cur.x, Math.min(nx, cur.x + cur.width - rectWidth.value));
          ny = Math.max(cur.y, Math.min(ny, cur.y + cur.height - rectHeight.value));
          rectX.value = nx;
          rectY.value = ny;
        } else if (mode === 'tl') {
          let nx = moveRef.current.startX + dx;
          let ny = moveRef.current.startY + dy;
          let nw = moveRef.current.startW - dx;
          let nh = moveRef.current.startH - dy;
          // clamp
          nw = Math.max(minSize, Math.min(nw, cur.x + cur.width - nx));
          nh = Math.max(minSize, Math.min(nh, cur.y + cur.height - ny));
          nx = Math.max(cur.x, Math.min(nx, moveRef.current.startX + moveRef.current.startW - minSize));
          ny = Math.max(cur.y, Math.min(ny, moveRef.current.startY + moveRef.current.startH - minSize));
          rectX.value = nx;
          rectY.value = ny;
          rectWidth.value = nw;
          rectHeight.value = nh;
        } else if (mode === 'tr') {
          let ny = moveRef.current.startY + dy;
          let nw = moveRef.current.startW + dx;
          let nh = moveRef.current.startH - dy;
          nw = Math.max(minSize, Math.min(nw, cur.x + cur.width - moveRef.current.startX));
          nh = Math.max(minSize, Math.min(nh, cur.y + cur.height - ny));
          ny = Math.max(cur.y, Math.min(ny, moveRef.current.startY + moveRef.current.startH - minSize));
          rectY.value = ny;
          rectWidth.value = nw;
          rectHeight.value = nh;
        } else if (mode === 'bl') {
          let nx = moveRef.current.startX + dx;
          let nw = moveRef.current.startW - dx;
          let nh = moveRef.current.startH + dy;
          nw = Math.max(minSize, Math.min(nw, cur.x + cur.width - nx));
          nh = Math.max(minSize, Math.min(nh, cur.y + cur.height - moveRef.current.startY));
          nx = Math.max(cur.x, Math.min(nx, moveRef.current.startX + moveRef.current.startW - minSize));
          rectX.value = nx;
          rectWidth.value = nw;
          rectHeight.value = nh;
        } else if (mode === 'br') {
          let nw = moveRef.current.startW + dx;
          let nh = moveRef.current.startH + dy;
          nw = Math.max(minSize, Math.min(nw, cur.x + cur.width - moveRef.current.startX));
          nh = Math.max(minSize, Math.min(nh, cur.y + cur.height - moveRef.current.startY));
          rectWidth.value = nw;
          rectHeight.value = nh;
        }
      },
      onPanResponderRelease: () => {
        moveRef.current.mode = null;
      },
    })
  ).current;

  //RECTANGLE CROP SELECT COLOR AND MORE
  const rectStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: rectX.value,
    top: rectY.value,
    width: rectWidth.value,
    height: rectHeight.value,
    borderWidth: 2,
    borderColor: '#ffde59',
    backgroundColor: 'rgba(0,0,0,0.2)',
  }));

  async function scanWithSerpAPI(photoUri: string) {
    if (!photoUri?.trim()) return;
    setLensLoading(true);
    setLensResults({});
    setIsScanning(true);

    const fileName = `photo-${Date.now()}-${Math.floor(Math.random() * 100000)}.jpg`;
    const filePath = `${userId ?? 'anon'}/${fileName}`;

    try {
      // Read image as base64
      const fileData = await FileSystem.readAsStringAsync(photoUri, {
        encoding: 'base64',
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

      // Scan with SerpAPI
      const response = await fetch(
        `https://serpapi.com/search.json?engine=google_lens&url=${encodeURIComponent(
          publicUrlData.publicUrl
        )}&api_key=9b23eaba9b04a0dc64a7f10e8710b0605273d058e5ebdb48d7a51274583ceaf1`
      );

      const data = await response.json();

      // ✅ Filter results
      const allResults = [
        ...(data.shopping_results || []),
        ...(data.visual_matches || []),
        ...(data.image_results || []),
      ];

      const filteredResults = allResults.filter((item) => {
        const url = item?.link?.toLowerCase?.() || '';
        // Block excluded domains
        if (excludedDomains.some((domain) => url.includes(domain.toLowerCase()))) {
          return false;
        }
        // Allow only if matches allowed retailer
        return allowedRetailers.some((retailer) =>
          url.includes(retailer.toLowerCase())
        );
      });

      // ✅ Replace lensResults with filtered version
      setLensResults({
        ...data,
        filtered_results: filteredResults,
      });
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

  useEffect(() => {
    // Update natural image size when preview or selected image changes
    const uri = previewUri ?? selectedPhotoUri;
    if (!uri) {
      setNaturalImageSize(null);
      return;
    }

    Image.getSize(
      uri,
      (width, height) => setNaturalImageSize({ width, height }),
      (err) => {
        console.warn('Failed to get image size', err);
        setNaturalImageSize(null);
      }
    );
  }, [previewUri, selectedPhotoUri]);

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
    const { assets } = await MediaLibrary.getAssetsAsync({
      mediaType: 'photo',
      first: 100,
      sortBy: MediaLibrary.SortBy.creationTime,
    });

    setPhotos(assets); // assets already contains URI on most devices
  };


  const toggleFlash = () => {
    setFlash((prev) => (prev === 'on' ? 'off' : 'on'));
  };

  const takePicture = async () => {
    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,            // reduce IO time
        skipProcessing: true,    // HUGE speed boost if you don't need stabilization
      });

      // Optimistic UI update - show preview asap
      setPreviewUri(photo.uri);

      // Process image without blocking UI
      const croppedUri = await cropImage(photo.uri);

      if (croppedUri) {
        setPreviewUri(croppedUri);
      }
    } catch (err) {
      console.warn("takePicture error:", err);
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
    // Determine natural size
    const getNaturalSize = () =>
      new Promise<{ width: number; height: number }>((resolve, reject) => {
        Image.getSize(
          uri,
          (width, height) => resolve({ width, height }),
          (err) => reject(err)
        );
      });

    try {
      const nat = await getNaturalSize();
      // default square crop: use min dimension to keep inside bounds
      const size = Math.min(nat.width, nat.height);
      const originX = Math.max(0, Math.floor((nat.width - size) / 2));
      const originY = Math.max(0, Math.floor((nat.height - size) / 2));

      const cropOpts = { originX, originY, width: size, height: size };

      const cropped = await ImageManipulator.manipulateAsync(
        uri,
        [{ crop: cropOpts }],
        { compress: 1, format: ImageManipulator.SaveFormat.JPEG }
      );
      return cropped.uri;
    } catch (err) {
      console.error('Default crop failed, returning original uri', err);
      return uri;
    }
  };

  const openGallery = async () => {
    try {
      let { granted } = await ImagePicker.getMediaLibraryPermissionsAsync();

      if (!granted) {
        const request = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!request.granted) return;
        granted = true;
      }

      if (!granted) return;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.9, // 1 = full size, slow + heavy memory
      });

      if (result.canceled) return;

      const photo = result.assets?.[0];
      if (!photo) return;

      setSelectedPhotoUri(photo.uri);
    } catch (err) {
      console.warn("Gallery error:", err);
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
          <View style={{ flex: 1, width: '100%', position: 'relative' }}
            onLayout={(e) =>
              setDisplayedImageSize({
                width: e.nativeEvent.layout.width,
                height: e.nativeEvent.layout.height,
              })
            }
            pointerEvents="box-none"
          >
            <Image
              source={{ uri: (previewUri ?? selectedPhotoUri) || '' }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
              onLoadStart={() => { setImageLoading(true); setImageError(null); }}
              onLoadEnd={() => setImageLoading(false)}
              onError={(err) => { console.warn('Preview image load error', err); setImageError(String(err || 'load failed')); setImageLoading(false); }}
            />

            {imageLoading && (
              <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#fff" />
              </View>
            )}

            {imageError && (
              <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: '#fff' }}>Image failed to load</Text>
              </View>
            )}

            {(showCropRect || editing) && (
              <>
                <Reanimated.View style={[rectStyle, { zIndex: 20, backgroundColor: 'transparent', borderWidth: 3, borderColor: '#ffde59', shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 6 }]} pointerEvents="none" />

                {/* Touch area for moving the rect */}
                <Reanimated.View
                  style={[rectStyle, { backgroundColor: 'transparent', zIndex: 30 }]}
                  {...moveResponder.panHandlers}
                >
                  {/* Top-left */}
                  <Reanimated.View
                    pointerEvents="none"
                    style={{ position: 'absolute', left: -10, top: -10, width: 12, height: 12, borderRadius: 16, backgroundColor: '#ffde59', zIndex: 40 }}
                  />
                  {/* Top-right */}
                  <Reanimated.View
                    pointerEvents="none"
                    style={{ position: 'absolute', right: -10, top: -10, width: 12, height: 12, borderRadius: 16, backgroundColor: '#ffde59', zIndex: 40 }}
                  />
                  {/* Bottom-left */}
                  <Reanimated.View
                    pointerEvents="none"
                    style={{ position: 'absolute', left: -10, bottom: -10, width: 12, height: 12, borderRadius: 16, backgroundColor: '#ffde59', zIndex: 40 }}
                  />
                  {/* Bottom-right resize handle */}
                  <Reanimated.View
                    pointerEvents="none"
                    style={{ position: 'absolute', right: -10, bottom: -10, width: 12, height: 12, borderRadius: 16, backgroundColor: '#ffde59', zIndex: 40 }}
                  />
                </Reanimated.View>
              </>
            )}
          </View>

          <View style={styles.bottomControlsContainer} pointerEvents="box-none">
            <View style={styles.bottomControlsRow}>
              {/* Left: Retake (X) */}
              <View style={{ width: 84, alignItems: 'flex-start', backgroundColor: 'transparent' }}>
                <TouchableOpacity
                  style={styles.retakeButton}
                  onPress={() => {
                    // Exit edit/scan mode and clear preview to return to camera
                    setEditing(false);
                    setShowCropRect(false);
                    setPreviewing(false);
                    setPreviewUri(null);
                    setSelectedPhotoUri(null);
                    setLensResults(null);
                    setLensLoading(false);
                    setIsScanning(false);
                  }}
                  disabled={isUploading}
                >
                  <AntDesign name="close" size={22} color={"white"} />
                </TouchableOpacity>
              </View>

              {/* Center: Next */}
              <View style={{ width: 55, alignItems: 'flex-end', backgroundColor: 'transparent' }}>
                {!editing && (
                  <TouchableOpacity
                    style={styles.nextButton}
                    onPress={uploadPhoto}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Feather name="arrow-up" size={32} color="#fff" />
                    )}
                  </TouchableOpacity>
                )}
              </View>

              {/* Right: Scan */}
              <View style={{ alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' }}>
                <TouchableOpacity
                  style={editing ? [styles.scanButtonLarge] : [styles.scanButton]}
                  onPress={async () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

                    const imageUri = previewUri ?? selectedPhotoUri;
                    if (!imageUri) return; // early return if null

                    if (!editing) {
                      // Enter edit mode
                      setEditing(true);
                      setShowCropRect(true);
                      return;
                    }

                    try {
                      // Confirm crop and scan (allow border to render)
                      await new Promise((r) => setTimeout(r, 220));

                      const nat = naturalImageSize;
                      const frame = imageFrameRef.current;
                      const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

                      let cropOpts = null as any;

                      if (nat && frame) {
                        const relX = rectX.value - frame.x;
                        const relY = rectY.value - frame.y;
                        const scale = nat.width / frame.width;

                        const originX = Math.round(relX * scale);
                        const originY = Math.round(relY * scale);
                        let width = Math.round(rectWidth.value * scale);
                        let height = Math.round(rectHeight.value * scale);

                        // Ensure inside nat bounds
                        width = clamp(width, 1, Math.max(1, nat.width - originX));
                        height = clamp(height, 1, Math.max(1, nat.height - originY));
                        const ox = clamp(originX, 0, nat.width - 1);
                        const oy = clamp(originY, 0, nat.height - 1);
                        cropOpts = { originX: ox, originY: oy, width, height };
                      } else {
                        const ox = Math.max(0, Math.floor(rectX.value));
                        const oy = Math.max(0, Math.floor(rectY.value));
                        const width = Math.max(1, Math.floor(rectWidth.value));
                        const height = Math.max(1, Math.floor(rectHeight.value));
                        cropOpts = { originX: ox, originY: oy, width, height };
                      }

                      const cropped = await ImageManipulator.manipulateAsync(
                        imageUri,
                        [{ crop: cropOpts }],
                        { compress: 1, format: ImageManipulator.SaveFormat.JPEG }
                      );

                      await scanWithSerpAPI(cropped.uri);
                    } catch (err) {
                      console.error("Crop or scan error:", err, { displayedImageSize, naturalImageSize, rect: { x: rectX.value, y: rectY.value, w: rectWidth.value, h: rectHeight.value } });
                    } finally {
                      setEditing(false);
                      setShowCropRect(false);
                    }
                  }}
                  disabled={lensLoading || isUploading}
                >
                  {lensLoading ? (
                    <ActivityIndicator color={editing ? '#000' : '#fff'} />
                  ) : (
                    <AntDesign
                      name="scan"
                      size={editing ? 36 : 20}
                      color={editing ? '#000' : '#fff'}
                      style={{ marginRight: 0 }}
                    />
                  )}
                </TouchableOpacity>
              </View>
            </View>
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
                <TouchableOpacity
                  onPress={async () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    await takePicture();
                  }}
                  style={styles.captureButton}
                >
                  <View style={styles.innerCircle} />
                </TouchableOpacity>

                {/* Toggle Gallery */}
                <TouchableOpacity
                  onPress={async () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    openGallery();
                  }}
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
        <Modal visible={previewing} transparent animationType="fade">
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ width: '86%', backgroundColor: '#111', borderRadius: 12, overflow: 'hidden', padding: 12 }}>
              {cropPreviewUri ? (
                <Image source={{ uri: cropPreviewUri }} style={{ width: '100%', height: 300, backgroundColor: '#222' }} resizeMode="contain" />
              ) : (
                <View style={{ height: 300, justifyContent: 'center', alignItems: 'center' }}>
                  <ActivityIndicator color="#fff" />
                </View>
              )}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
                <TouchableOpacity style={{ padding: 10 }} onPress={() => setPreviewing(false)}>
                  <Text style={{ color: '#fff' }}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{ padding: 10 }}
                  onPress={async () => {
                    if (!cropPreviewUri) return;
                    setPreviewing(false);
                    try {
                      await scanWithSerpAPI(cropPreviewUri);
                    } catch (err) {
                      console.error('Scanning preview failed', err);
                    }
                  }}
                >
                  <Text style={{ color: '#ffde59' }}>Scan</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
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
  bottomControlsContainer: {
    position: 'absolute', left: 0, right: 0, bottom: 28, zIndex: 80, paddingHorizontal: 20, backgroundColor: 'transparent',
  },
  bottomControlsRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'transparent'
  },
  retakeButton: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center'
  },
  nextButton: {
    width: 70, height: 70, backgroundColor: "rgba(106, 0, 205, 1)", borderRadius: 99, alignItems: 'center', justifyContent: 'center'
  },
  scanButton: {
    width: 50, height: 50, backgroundColor: "rgba(106, 0, 205, 1)", borderRadius: 30, alignItems: 'center', justifyContent: 'center'
  },
  scanButtonLarge: {
    width: 110, height: 110, borderRadius: 55, backgroundColor: '#ffde59', alignItems: 'center', justifyContent: 'center'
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
