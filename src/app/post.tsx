import { StyleSheet, Image, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, FlatList, Dimensions, Keyboard } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import ContentLoader, { Rect } from 'react-content-loader/native';
import { AntDesign, Entypo, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, withSequence, withRepeat, Easing } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { Tables } from '@/types/types';
import { useCheckUserPostedOOTDToday, useCreateOOTDParticipation } from '@/api/ootd';
import { NotificationService } from '@/api/notificationAPI';
import { cancelOOTDReminder } from '@/lib/notifications';
import { PanResponder } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import { cancelAnimation } from 'react-native-reanimated';


const { width, height } = Dimensions.get('window');
type PostType = Tables<'posts'>;
export default function Post() {
  const router = useRouter();
  const { session, profile, isAdmin } = useAuth();
  const [latestUrl, setLatestUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState<string>("");
  const [imageLoading, setImageLoading] = useState(true);
  const [numParts, setNumParts] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const [links, setLinks] = useState<{ link: string; title: string; image: string }[]>([{ link: '', title: '', image: '' }]);
  const dynamicMinHeight = 800 + links.length * 60;
  const { photoUri } = useLocalSearchParams();
  const [isWeeklyTheme, setIsWeeklyTheme] = useState(false);
  const [isSnatchCircle, setIsSnatchCircle] = useState(false);
  const [isOOTD, setIsOOTD] = useState(false);
  const googleAPI = process.env.GOOGLE_API;
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const queryClient = useQueryClient();

  // OOTD hooks
  const { data: hasPostedOOTD } = useCheckUserPostedOOTDToday();
  const createOOTDParticipation = useCreateOOTDParticipation();

  const [selectedLocation, setSelectedLocation] = useState<{
    name: string;
    coordinates?: { latitude: number; longitude: number };
    shortName?: string;
  } | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [showLocationSelector, setShowLocationSelector] = useState(false);
  const locationOpacity = useSharedValue(0);
  const locationScale = useSharedValue(0.8);

  const locationAnimatedStyle = useAnimatedStyle(() => ({
    opacity: locationOpacity.value,
    transform: [{ scale: locationScale.value }],
  }));

  const [lensImageUrl, setLensImageUrl] = useState('');
  const [lensResults, setLensResults] = useState<any>({});
  const [lensLoading, setLensLoading] = useState(false);

  const [uploadedImagePath, setUploadedImagePath] = useState<string | null>(null);
  const [didPost, setDidPost] = useState(false);

  const imageTranslateY = useSharedValue(height);
  const imageOpacity = useSharedValue(0);

  const [showIntro, setShowIntro] = useState(true);
  const introOpacity = useSharedValue(0);
  const introScale = useSharedValue(0.8);
  const pageOpacity = useSharedValue(0);

  const [showCaption, setShowCaption] = useState(false);
  const captionOpacity = useSharedValue(0);
  const captionScale = useSharedValue(0.8);

  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [showAllProducts, setShowAllProducts] = useState(false);

  const [showManualSearch, setShowManualSearch] = useState(false);
  const manualSearchOpacity = useSharedValue(0);
  const manualSearchScale = useSharedValue(0.8);

  const [showPostOptions, setShowPostOptions] = useState(false);
  const postOptionsOpacity = useSharedValue(0);
  const postOptionsScale = useSharedValue(0.8);

  const postOptionsAnimatedStyle = useAnimatedStyle(() => ({
    opacity: postOptionsOpacity.value,
    transform: [{ scale: postOptionsScale.value }],
  }));

  const manualSearchAnimatedStyle = useAnimatedStyle(() => ({
    opacity: manualSearchOpacity.value,
    transform: [{ scale: manualSearchScale.value }],
  }));

  const captionAnimatedStyle = useAnimatedStyle(() => ({
    opacity: captionOpacity.value,
    transform: [{ scale: captionScale.value }],
  }));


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

  const excludedDomains = ['twitch', 'tiktok', 'youtube', 'reddit', 'twitter', 'instagram', 'x', 'twitter', 'pinterest', 'sadovodbaza'];


  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]/g, '');

  const [showStyleSelector, setShowStyleSelector] = useState(false);
  const styleSelectorOpacity = useSharedValue(0);
  const styleSelectorScale = useSharedValue(0.8);

  const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
  const [locationSearchQuery, setLocationSearchQuery] = useState('');
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const scanLineY = useSharedValue(0);
  const scanOpacity = useSharedValue(0);

  const scanAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scanLineY.value }],
    opacity: scanOpacity.value,
  }));

  const scanOverlayStyle = useAnimatedStyle(() => ({
    opacity: scanOpacity.value,
  }));

  const [showLinkOptions, setShowLinkOptions] = useState(false);
  const linkOptionsOpacity = useSharedValue(0);
  const linkOptionsScale = useSharedValue(0.8);

  // Crop preview states
  const [showCropPreview, setShowCropPreview] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [selectedPhotoUri, setSelectedPhotoUri] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [showCropRect, setShowCropRect] = useState(false);
  const [naturalImageSize, setNaturalImageSize] = useState({ width: 0, height: 0 });
  const [displayedImageSize, setDisplayedImageSize] = useState({ width: 0, height: 0 });

  // Crop rectangle animation values
  const rectX = useSharedValue(50);
  const rectY = useSharedValue(100);
  const rectWidth = useSharedValue(300);
  const rectHeight = useSharedValue(300);

  const imageFrameRef = React.useRef<any>(null);

  const linkOptionsAnimatedStyle = useAnimatedStyle(() => ({
    opacity: linkOptionsOpacity.value,
    transform: [{ scale: linkOptionsScale.value }],
  }));

  const [isButtonPressed, setIsButtonPressed] = useState(false);
  const shakeX = useSharedValue(0);
  const borderOpacity = useSharedValue(1);

  const shakeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const borderFlashStyle = useAnimatedStyle(() => ({
    borderColor: `rgba(255, 255, 255, ${borderOpacity.value})`,
    borderWidth: 3,
  }));

  const introAnimatedStyle = useAnimatedStyle(() => ({
    opacity: introOpacity.value,
    transform: [{ scale: introScale.value }],
  }));

  const styleSelectorAnimatedStyle = useAnimatedStyle(() => ({
    opacity: styleSelectorOpacity.value,
    transform: [{ scale: styleSelectorScale.value }],
  }));

  const pageAnimatedStyle = useAnimatedStyle(() => ({
    opacity: pageOpacity.value,
  }));

  const rectStyle = useAnimatedStyle(() => ({
    left: rectX.value,
    top: rectY.value,
    width: rectWidth.value,
    height: rectHeight.value,
  }));

  const dragOffsetX = React.useRef(0);
  const dragOffsetY = React.useRef(0);


  const moveResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      onPanResponderGrant: (evt) => {
        if (!imageFrameRef.current) return;

        const { pageX, pageY } = evt.nativeEvent;
        const { x = 0, y = 0 } = imageFrameRef.current;

        dragOffsetX.current = pageX - x - rectX.value;
        dragOffsetY.current = pageY - y - rectY.value;
      },

      onPanResponderMove: (evt) => {
        if (!imageFrameRef.current) return;

        const { pageX, pageY } = evt.nativeEvent;
        const frame = imageFrameRef.current;

        const frameX = frame.x || 0;
        const frameY = frame.y || 0;
        const frameW = frame.width || 0;
        const frameH = frame.height || 0;

        const touchX = pageX - frameX;
        const touchY = pageY - frameY;

        const minSize = 50;
        const cornerSize = 30;

        const left = rectX.value;
        const top = rectY.value;
        const right = left + rectWidth.value;
        const bottom = top + rectHeight.value;

        const distTL = Math.hypot(touchX - left, touchY - top);
        const distTR = Math.hypot(touchX - right, touchY - top);
        const distBL = Math.hypot(touchX - left, touchY - bottom);
        const distBR = Math.hypot(touchX - right, touchY - bottom);

        /* ─────────────── Resize ─────────────── */

        // Top-Left
        if (distTL < cornerSize) {
          const newLeft = Math.max(0, Math.min(touchX, right - minSize));
          const newTop = Math.max(0, Math.min(touchY, bottom - minSize));

          rectX.value = newLeft;
          rectY.value = newTop;
          rectWidth.value = right - newLeft;
          rectHeight.value = bottom - newTop;
          return;
        }

        // Top-Right
        if (distTR < cornerSize) {
          const newTop = Math.max(0, Math.min(touchY, bottom - minSize));
          const newWidth = Math.min(
            Math.max(minSize, touchX - left),
            frameW - left
          );

          rectY.value = newTop;
          rectWidth.value = newWidth;
          rectHeight.value = bottom - newTop;
          return;
        }

        // Bottom-Left
        if (distBL < cornerSize) {
          const newLeft = Math.max(0, Math.min(touchX, right - minSize));
          const newHeight = Math.min(
            Math.max(minSize, touchY - top),
            frameH - top
          );

          rectX.value = newLeft;
          rectWidth.value = right - newLeft;
          rectHeight.value = newHeight;
          return;
        }

        // Bottom-Right
        if (distBR < cornerSize) {
          rectWidth.value = Math.min(
            Math.max(minSize, touchX - left),
            frameW - left
          );
          rectHeight.value = Math.min(
            Math.max(minSize, touchY - top),
            frameH - top
          );
          return;
        }

        /* ─────────────── Drag ─────────────── */

        if (
          touchX > left &&
          touchX < right &&
          touchY > top &&
          touchY < bottom
        ) {
          const newX = touchX - dragOffsetX.current;
          const newY = touchY - dragOffsetY.current;

          rectX.value = Math.max(
            0,
            Math.min(newX, frameW - rectWidth.value)
          );
          rectY.value = Math.max(
            0,
            Math.min(newY, frameH - rectHeight.value)
          );
        }
      },
    })
  ).current;


  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: imageTranslateY.value }],
    opacity: imageOpacity.value,
  }));

  useEffect(() => {
    // Start intro animation - show image first
    introOpacity.value = withTiming(1, { duration: 800 });
    introScale.value = withTiming(1, { duration: 800, easing: Easing.out(Easing.back(1.5)) });

    // After 2 seconds, show style selector
    setTimeout(() => {
      setShowStyleSelector(true);
      styleSelectorOpacity.value = withTiming(1, { duration: 600 });
      styleSelectorScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.2)) });
    }, 2000);
  }, []);

  useEffect(() => {
    setLinks((prev) => {
      const arr = [...prev];
      if (arr.length < numParts) {
        return arr.concat(Array(numParts - arr.length).fill(""));
      } else {
        return arr.slice(0, numParts);
      }
    });
  }, [numParts]);

  useEffect(() => {
    return () => {
      if (!didPost && uploadedImagePath) {
        supabase.storage
          .from('images')
          .remove([uploadedImagePath])
          .then(({ error }) => {
            if (error) {
              console.error('Failed to delete unused image:', error);
            }
          });
      }
    };
  }, [uploadedImagePath, didPost]);


  async function runSearch(query: string) {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearchLoading(true);

    try {
      const res = await fetch(
        `https://www.googleapis.com/customsearch/v1?q=${encodeURIComponent(
          query
        )}&key=${process.env.GOOGLE_API}&cx=6244d8dfb5f2945f9&searchType=image`
      );
      const data = await res.json();

      if (data.items) {
        setSearchResults(data.items);
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    }
    setSearchLoading(false);
  }

  function isAllowedRetailer(item: any): boolean {
    const haystack = normalize(
      `${item.link || ''} ${item.source || ''} ${item.title || ''}`
    );

    //Block excluded domains
    for (const bad of excludedDomains) {
      if (haystack.includes(normalize(bad))) return false;
    }

    //Allow only known retailers
    return allowedRetailers.some(retailer =>
      haystack.includes(normalize(retailer))
    );
  }

  async function scanWithSerpAPI(url: string) {
    if (!url?.trim()) {
      console.log('[SCAN] ❌ Empty URL');
      return;
    }
    setLensLoading(true);

    try {
      const response = await fetch(
        `https://serpapi.com/search.json?engine=google_lens&url=${encodeURIComponent(
          url
        )}&api_key=${process.env.SERP_API}`
      );

      const data = await response.json();

      const rawVariants =
        data?.visual_matches ||
        data?.shopping_results ||
        [];

      const filteredVariants = rawVariants.filter(isAllowedRetailer);

      setLensResults({ variants: filteredVariants });
    } catch (err) {
      console.error('[SCAN] 💥 SerpAPI error:', err);

      // Always set a safe fallback shape
      setLensResults({ variants: [] });
    } finally {
      setLensLoading(false);
    }
  }

  useEffect(() => {
    setNumParts(links.filter(link => link.link.trim()).length);
  }, [links]);

  useEffect(() => {
    setLinks([{ link: '', title: '', image: '' }]);
    setCaption('');
    setSearchQuery('');
    setSearchResults([]);
  }, []);

  async function cropAndScan() {
    if (!selectedPhotoUri) return;

    try {
      const { width, height } = await new Promise<{ width: number; height: number }>((resolve, reject) => {
        Image.getSize(
          selectedPhotoUri,
          (w, h) => resolve({ width: w, height: h }), // success callback
          (err) => reject(err) // failure callback
        );
      });


      const scaleX = width / displayedImageSize.width;
      const scaleY = height / displayedImageSize.height;

      const cropRegion = {
        originX: Math.round(rectX.value * scaleX),
        originY: Math.round(rectY.value * scaleY),
        width: Math.round(rectWidth.value * scaleX),
        height: Math.round(rectHeight.value * scaleY),
      };

      const cropped = await ImageManipulator.manipulateAsync(
        selectedPhotoUri,
        [{ crop: cropRegion }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );

      setShowCropPreview(false);
      setEditing(false);
      setShowCropRect(false);

      setIsScanning(true);
      setIsUploading(true);
      setShowLinkOptions(false);
      setLensResults({ variants: [] });

      // Start scan animation
      scanOpacity.value = withTiming(1, { duration: 300 });
      scanLineY.value = withRepeat(
        withSequence(
          withTiming(-200, { duration: 100 }),
          withTiming(317, { duration: 1800 }),
          withTiming(-200, { duration: 400 })
        ),
        -1,
        false
      );

      // Upload to Supabase
      const fileName = `crop-${Date.now()}.jpg`;
      const filePath = `${session?.user?.id ?? 'anon'}/${fileName}`;

      const base64 = await FileSystem.readAsStringAsync(cropped.uri, { encoding: 'base64' });
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));

      const { error } = await supabase.storage.from('images').upload(filePath, bytes, {
        contentType: 'image/jpeg',
        upsert: true,
      });
      if (error) throw error;

      const { data } = supabase.storage.from('images').getPublicUrl(filePath);
      if (!data?.publicUrl) throw new Error('Public URL failed');

      // Scan with SerpAPI
      await scanWithSerpAPI(data.publicUrl);

      // Stop animation + finalize UI
      cancelAnimation(scanLineY);
      scanOpacity.value = withTiming(0, { duration: 300 });

      setIsScanning(false);
      setIsUploading(false);
      setShowLinkOptions(true);

    } catch (err) {
      console.error('Crop/Scan error:', err);

      cancelAnimation(scanLineY);
      scanOpacity.value = withTiming(0, { duration: 300 });

      setIsScanning(false);
      setIsUploading(false);
      setLensLoading(false);

      Toast.show({ type: 'error', text1: 'Failed to scan image' });
    }
  }



  async function handleGenerateOutfitLinks() {
    if (!photoUri) {
      Toast.show({ type: 'error', text1: 'No photo to scan!' });
      return;
    }

    // Open crop preview instead of directly scanning
    const photoUriStr = Array.isArray(photoUri) ? photoUri[0] : photoUri;
    setPreviewUri(photoUriStr);
    setSelectedPhotoUri(photoUriStr);
    setShowCropPreview(true);
    setEditing(true);
    setShowCropRect(true);

    // Reset crop rect to default position
    rectX.value = 50;
    rectY.value = 100;
    rectWidth.value = 300;
    rectHeight.value = 300;
  }

  type OutfitPart = {
    image: string;
    url: string;
    title: string;
  };

  function insertLinkToInputs(
    prevLinks: { link: string; title: string; image: string }[],
    newLink: string,
    newTitle: string,
    newImage: string
  ): { link: string; title: string; image: string }[] {
    let newLinks = [...prevLinks];
    const emptyIdx = newLinks.findIndex(l => !l.link.trim());
    const newPart = { link: newLink, title: newTitle, image: newImage };

    if (emptyIdx !== -1) {
      newLinks[emptyIdx] = newPart;
    } else {
      newLinks.push(newPart);
    }

    if (newLinks.every(l => l.link.trim())) {
      newLinks.push({ link: '', title: '', image: '' });
    }

    while (
      newLinks.length > 1 &&
      !newLinks[newLinks.length - 1].link.trim() &&
      !newLinks[newLinks.length - 2].link.trim()
    ) {
      newLinks.pop();
    }

    return newLinks;
  }

  function removeLinkFromInputs(
    prevLinks: { link: string; title: string; image: string }[],
    linkToRemove: string
  ): { link: string; title: string; image: string }[] {
    let newLinks = [...prevLinks];
    const indexToRemove = newLinks.findIndex(l => l.link === linkToRemove);

    if (indexToRemove !== -1) {
      newLinks[indexToRemove] = { link: '', title: '', image: '' };
    }

    while (
      newLinks.length > 1 &&
      !newLinks[newLinks.length - 1].link.trim() &&
      !newLinks[newLinks.length - 2].link.trim()
    ) {
      newLinks.pop();
    }

    return newLinks;
  }

  const toggleStyle = (style: string) => {
    setSelectedStyles(prev => {
      if (prev.includes(style)) {
        return prev.filter(s => s !== style);
      } else if (prev.length < 3) {
        return [...prev, style];
      } else {
        // Optionally show a message or haptic feedback
        Toast.show({
          type: 'info',
          text1: 'You can select up to 3 style tags only!',
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        return prev;
      }
    });
  };

  // Add these functions before your savePostToSupabase function
  const getCurrentLocation = async () => {
    setLocationLoading(true);
    try {
      // Check if location services are enabled
      const serviceEnabled = await Location.hasServicesEnabledAsync();
      if (!serviceEnabled) {
        Toast.show({
          type: 'error',
          text1: 'Location services disabled',
          text2: 'Please enable location services in your device settings',
        });
        setLocationLoading(false);
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({
          type: 'error',
          text1: 'Permission denied',
          text2: 'Location access is required to tag your location',
        });
        setLocationLoading(false);
        return;
      }

      // Get more accurate location
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const address = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (address.length > 0) {
        const place = address[0];
        // Create more detailed location name
        const locationParts = [
          place.name,
          place.street,
          place.streetNumber,
          place.district,
          place.city,
          place.region,
          place.country
        ].filter(Boolean);

        const detailedLocationName = locationParts.slice(0, 3).join(', '); // First 3 non-empty parts
        const shortLocationName = `${place.city || place.district || place.subregion}, ${place.region || place.country}`;

        setSelectedLocation({
          name: detailedLocationName,
          coordinates: {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          },
        });

        Toast.show({
          type: 'success',
          text1: 'Location added!',
          text2: detailedLocationName,
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Location error',
        text2: 'Unable to get your current location',
      });
    }
    setLocationLoading(false);
  };

  const searchLocationAutocomplete = async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setLocationSuggestions([]);
      setShowLocationSuggestions(false);
      return;
    }

    try {
      // First, try to get user's current location for proximity bias
      let userLocation = null;
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Low,
          });
          userLocation = {
            lat: location.coords.latitude,
            lng: location.coords.longitude
          };
        }
      } catch (locationError) {
        console.log('Could not get user location for bias');
      }

      // Enhanced Google Places API call with establishment focus
      let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&key=${process.env.GOOGLE_API}&types=establishment`;

      // Add location bias if available
      if (userLocation) {
        url += `&location=${userLocation.lat},${userLocation.lng}&radius=50000`; // 50km radius
      }

      const response = await fetch(url);

      if (response.ok) {
        const data = await response.json();
        if (data.predictions && data.predictions.length > 0) {
          // Filter and prioritize local establishments
          const establishments = data.predictions.filter((prediction: any) => {
            const types = prediction.types || [];
            const description = prediction.description.toLowerCase();

            // Prioritize specific local business types
            const localBusinessTypes = [
              'restaurant', 'cafe', 'bar', 'store', 'shopping_mall',
              'clothing_store', 'shoe_store', 'jewelry_store', 'beauty_salon',
              'gym', 'spa', 'hotel', 'tourist_attraction', 'museum',
              'library', 'school', 'university', 'hospital', 'park',
              'gas_station', 'bank', 'pharmacy', 'supermarket', 'bakery'
            ];

            // Check if it's a local business type or contains business keywords
            const hasBusinessType = types.some((type: string) => localBusinessTypes.includes(type));
            const hasBusinessKeywords = [
              'cafe', 'coffee', 'restaurant', 'shop', 'store', 'mall', 'center',
              'hotel', 'gym', 'spa', 'bar', 'pub', 'club', 'market', 'bakery',
              'salon', 'clinic', 'pharmacy', 'bank', 'gas', 'station'
            ].some(keyword => description.includes(keyword));

            return hasBusinessType || hasBusinessKeywords;
          });

          if (establishments.length > 0) {
            setLocationSuggestions(establishments.slice(0, 8));
            setShowLocationSuggestions(true);
            return;
          }
        }
      }

      // Secondary search with nearby places if first search yields no results
      if (userLocation) {
        const nearbyResponse = await fetch(
          `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${userLocation.lat},${userLocation.lng}&radius=10000&keyword=${encodeURIComponent(query)}&key=${process.env.GOOGLE_API}&type=establishment`
        );

        if (nearbyResponse.ok) {
          const nearbyData = await nearbyResponse.json();
          if (nearbyData.results && nearbyData.results.length > 0) {
            const formattedResults = nearbyData.results.slice(0, 6).map((place: any) => ({
              place_id: place.place_id,
              description: `${place.name}, ${place.vicinity}`,
              structured_formatting: {
                main_text: place.name,
                secondary_text: place.vicinity,
              },
              types: place.types,
            }));

            setLocationSuggestions(formattedResults);
            setShowLocationSuggestions(true);
            return;
          }
        }
      }

      // Fallback to text search for establishments
      const textSearchResponse = await fetch(
        `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${process.env.GOOGLE_API}&type=establishment${userLocation ? `&location=${userLocation.lat},${userLocation.lng}&radius=20000` : ''}`
      );

      if (textSearchResponse.ok) {
        const textData = await textSearchResponse.json();
        if (textData.results && textData.results.length > 0) {
          const formattedTextResults = textData.results.slice(0, 5).map((place: any) => ({
            place_id: place.place_id,
            description: `${place.name}, ${place.formatted_address}`,
            structured_formatting: {
              main_text: place.name,
              secondary_text: place.formatted_address,
            },
            types: place.types,
          }));

          setLocationSuggestions(formattedTextResults);
          setShowLocationSuggestions(true);
          return;
        }
      }

    } catch (error) {
      console.log('Google Places API failed, falling back to geocoding...');
    }

    // Enhanced fallback with location filtering
    try {
      const results = await Location.geocodeAsync(query);
      const locationPromises = results.slice(0, 3).map(async (result) => {
        const address = await Location.reverseGeocodeAsync({
          latitude: result.latitude,
          longitude: result.longitude,
        });

        if (address.length > 0) {
          const place = address[0];

          // Only include specific places, not generic addresses
          if (place.name && place.name !== place.street) {
            const locationParts = [
              place.name,
              place.street,
              place.district,
              place.city,
              place.region,
              place.country
            ].filter(Boolean);

            return {
              description: locationParts.slice(0, 3).join(', '),
              structured_formatting: {
                main_text: place.name,
                secondary_text: locationParts.slice(1, 3).join(', '),
              },
              coordinates: {
                latitude: result.latitude,
                longitude: result.longitude,
              },
              details: place,
            };
          }
        }
        return null;
      });

      const locations = await Promise.all(locationPromises);
      const validLocations = locations.filter(Boolean);
      setLocationSuggestions(validLocations);
      setShowLocationSuggestions(validLocations.length > 0);
    } catch (error) {
      console.error('Location search error:', error);
      setLocationSuggestions([]);
      setShowLocationSuggestions(false);
    }
  };

  const selectLocationFromSuggestion = async (suggestion: any) => {
    try {
      let coordinates = suggestion.coordinates;
      let details = suggestion.details;

      // If using Google Places API suggestion, get more details
      if (suggestion.place_id && !coordinates) {
        const detailsResponse = await fetch(
          `https://maps.googleapis.com/maps/api/place/details/json?place_id=${suggestion.place_id}&key=${process.env.GOOGLE_API}&fields=geometry,address_components,formatted_address,name`
        );

        if (detailsResponse.ok) {
          const detailsData = await detailsResponse.json();
          if (detailsData.result) {
            coordinates = {
              latitude: detailsData.result.geometry.location.lat,
              longitude: detailsData.result.geometry.location.lng,
            };

            // Convert Google address components to Expo format
            const components = detailsData.result.address_components;
            details = {
              name: detailsData.result.name || components.find((c: any) => c.types.includes('establishment'))?.long_name,
              street: components.find((c: any) => c.types.includes('route'))?.long_name,
              streetNumber: components.find((c: any) => c.types.includes('street_number'))?.long_name,
              city: components.find((c: any) => c.types.includes('locality'))?.long_name,
              district: components.find((c: any) => c.types.includes('sublocality'))?.long_name,
              region: components.find((c: any) => c.types.includes('administrative_area_level_1'))?.long_name,
              country: components.find((c: any) => c.types.includes('country'))?.long_name,
            };
          }
        }
      }

      const locationName = suggestion.structured_formatting?.main_text || suggestion.description || 'Selected Location';

      setSelectedLocation({
        name: locationName,
        coordinates: coordinates,
      });

      setLocationSearchQuery(locationName);
      setShowLocationSuggestions(false);
      setLocationSuggestions([]);

      Toast.show({
        type: 'success',
        text1: 'Location selected!',
        text2: locationName,
      });
    } catch (error) {
      console.error('Error selecting location:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Could not select this location',
      });
    }
  };

  const savePostToSupabase = async () => {
    if (!photoUri) {
      alert('No photo!');
      return;
    }
    if (!session?.user?.id) {
      alert('No user session!');
      return;
    }

    try {
      setIsUploading(true);
      setDidPost(true);
      const photoUriStr = Array.isArray(photoUri) ? photoUri[0] : photoUri;
      const fileName = photoUriStr.split('/').pop() || `photo-${Date.now()}.jpg`;
      const fileType = 'image/jpeg';
      const fileData = await FileSystem.readAsStringAsync(photoUriStr, {
        encoding: 'base64',
      });

      // MODERATION CHECK
      try {
        console.log('Checking content moderation before upload...');

        console.log('Original image data size:', fileData.length, 'characters');

        let compressedData = fileData;
        try {
          const compressedImage = await ImageManipulator.manipulateAsync(
            photoUriStr,
            [{ resize: { width: 1024 } }], // Resize to max width of 1024px
            { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
          );

          compressedData = await FileSystem.readAsStringAsync(compressedImage.uri, {
            encoding: 'base64',
          });

          console.log('Compressed image data size:', compressedData.length, 'characters');
          console.log('Size reduction:', Math.round((1 - compressedData.length / fileData.length) * 100) + '%');
        } catch (compressionError) {
          console.warn('Image compression failed, using original:', compressionError);
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch("https://luvo-moderation.vercel.app/moderate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageData: compressedData,
            useBase64: true
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          const moderation = await response.json();
          console.log('Moderation result:', moderation);

          const { detection } = moderation;
          if (detection && typeof detection === 'object') {
            console.log('Detection results:', {
              adult: detection.adult,
              violence: detection.violence,
              racy: detection.racy
            });

            const riskyContent =
              detection.adult === "LIKELY" ||
              detection.adult === "VERY_LIKELY" ||
              detection.violence === "LIKELY" ||
              detection.violence === "VERY_LIKELY" ||
              detection.racy === "VERY_LIKELY";

            if (riskyContent) {
              // STOP HERE - Don't upload the post
              alert("Content flagged as inappropriate and cannot be uploaded. Please try a different image.");
              setIsUploading(false);
              return; // Exit function without uploading
            } else {
              console.log('Content passed moderation checks - proceeding with upload');
            }
          } else {
            console.log('No detection data - proceeding with upload (moderation service issue)');
          }
        } else {
          console.log('Moderation service error - proceeding with upload');
        }
      } catch (moderationError) {
        console.log(
          "Moderation check failed - proceeding with upload:",
          typeof moderationError === "object" && moderationError !== null && "message" in moderationError
            ? (moderationError as { message?: string }).message
            : String(moderationError)
        );
      }

      const filePath = `${session.user.id}/${fileName}`;
      const byteCharacters = atob(fileData);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('images')
        .upload(filePath, byteArray, {
          contentType: fileType,
          upsert: true,
        });

      if (uploadError) {
        console.error('Supabase upload error:', uploadError);
        alert('Failed to upload photo!');
        setIsUploading(false);
        return;
      }

      const { data: publicUrlData } = supabase
        .storage
        .from('images')
        .getPublicUrl(filePath);

      // In your savePostToSupabase function, update the insert statement
      const { data: postData, error: postError } = await supabase
        .from('posts')
        .insert({
          user_id: session.user.id,
          photo_url: publicUrlData.publicUrl,
          caption: caption,
          links: links.filter(l => l.link.trim()).map(l => l.link),
          product_link: links.filter(l => l.link.trim()).map(l => l.link),
          product_title: links.filter(l => l.link.trim()).map(l => l.title),
          product_image: links.filter(l => l.link.trim()).map(l => l.image),
          created_at: new Date().toISOString(),
          is_weekly_theme: isWeeklyTheme,
          is_close_friends: isSnatchCircle,
          is_ootd: isOOTD,
          styles: selectedStyles,
          location_name: selectedLocation?.name || null,
          location_coordinates: selectedLocation?.coordinates || null,
        })
        .select()
        .single();

      if (postError) {
        console.error('Supabase insert error:', postError);
        alert('Failed to save post!');
        setIsUploading(false);
        return;
      }

      // **FIXED: Use postData instead of data**
      if (postData) {
        // **NEW: Automatically save the user's own post to their saved posts**
        try {
          const { error: saveError } = await supabase
            .from('saved')
            .insert({
              user_id: session.user.id,
              post_id: postData.id, // **FIXED: Use postData.id**
              created_at: new Date().toISOString()
            });

          if (saveError) {
            console.error('Failed to auto-save post:', saveError);
            // Don't fail the post if auto-save fails
          } else {
            console.log('Successfully auto-saved post to user\'s saved posts');
          }
        } catch (autoSaveErr) {
          console.error('Auto-save error:', autoSaveErr);
        }

        // **NEW: Create OOTD participation record if this is an OOTD post**
        if (isOOTD) {
          try {
            const today = new Date().toISOString().split('T')[0]; // UTC date YYYY-MM-DD
            await createOOTDParticipation.mutateAsync({
              postId: postData.id,
              date: today,
            });
            console.log('Successfully created OOTD participation record');

            // Also mark the user's profile as having posted today (ootd = true)
            try {
              const { error: profileUpdateError } = await supabase
                .from('profiles')
                .update({ ootd: true })
                .eq('id', session.user.id);

              if (profileUpdateError) {
                console.warn('Failed to update profile.ootd for user', session.user.id, profileUpdateError.message || profileUpdateError);
              } else {
                console.log('Marked profile.ootd = true for user', session.user.id);
                // Cancel any scheduled local reminder for today
                try {
                  await cancelOOTDReminder();
                } catch (e) {
                  console.warn('Failed to cancel local OOTD reminder:', e);
                }

                // Notify followers that this user posted an OOTD
                try {
                  const { data: followers, error: followersError } = await supabase
                    .from('follows')
                    .select('follower_id')
                    .eq('following_id', session.user.id)
                    .limit(1000);

                  if (followersError) {
                    console.warn('Failed to fetch followers for notifications:', followersError);
                  } else if (followers && followers.length > 0) {
                    for (const f of followers) {
                      const followerId = f.follower_id;
                      if (!followerId || followerId === session.user.id) continue;

                      try {
                        await NotificationService.createNotification({
                          user_id: followerId,
                          sender_id: session.user.id,
                          type: 'outfit_shared',
                          title: `${profile?.username || 'Someone'} posted an OOTD`,
                          message: `${profile?.username || 'Someone'} just shared their outfit of the day`,
                          action_data: { post_id: postData.id, type: 'post' },
                        });
                      } catch (notifErr) {
                        console.warn('Failed to create follower notification for', followerId, notifErr);
                      }
                    }
                  }
                } catch (notifFetchErr) {
                  console.error('Error notifying followers about OOTD:', notifFetchErr);
                }
              }
            } catch (profileErr) {
              console.warn('Error updating profile.ootd:', profileErr);
            }
          } catch (ootdError) {
            console.error('Failed to create OOTD participation:', ootdError);
            // Don't fail the post if OOTD participation fails
          }
        }

        queryClient.invalidateQueries({ queryKey: ['posts'] });
        queryClient.invalidateQueries({ queryKey: ['saved_posts'] }); // Refresh saved posts
        queryClient.invalidateQueries({ queryKey: ['ootd'] }); // Refresh OOTD queries
      }

      router.replace("/(user)");
      setIsUploading(false);
      Toast.show({
        type: 'success',
        text1: "Your fit just hit the grid! 🔥",
        text2: "Post saved to your collection! 💯👗👟"
      });

      setLinks([{ link: '', title: '', image: '' }]);
      setCaption('');
      setSearchQuery('');
      setSearchResults([]);
      setSelectedStyles([]);

    } catch (err) {
      console.error('Unexpected error:', err);
      alert('Unexpected error!');
      setIsUploading(false);
    }
  };

  const scaleWeekly = useSharedValue(1);
  const scaleCircle = useSharedValue(1);

  const animatedStyleWeekly = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scaleWeekly.value }],
    };
  });
  const animatedStyleCircle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scaleCircle.value }],
    };
  });


  return (
    <View style={styles.mainContainer}>
      {showIntro ? (
        // Intro Screen
        <Animated.View style={[styles.introContainer, introAnimatedStyle]}>

          {/* X Button */}
          <TouchableOpacity
            style={styles.introCloseButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowIntro(false);
              router.replace('/(user)')
              pageOpacity.value = withTiming(1, { duration: 800 });
              imageTranslateY.value = withTiming(0, {
                duration: 1200,
                easing: Easing.out(Easing.cubic)
              });
              imageOpacity.value = withTiming(1, { duration: 800 });
            }}
            activeOpacity={0.8}
          >
            <BlurView intensity={0} tint="dark" style={styles.introCloseButtonBlur}>
              <AntDesign name="close" size={20} color="white" />
            </BlurView>
          </TouchableOpacity>

          {!showStyleSelector && !isScanning && (
            <View style={{ alignItems: 'center' }}>
              <Image
                source={{ uri: Array.isArray(photoUri) ? photoUri[0] : photoUri }}
                style={styles.introImage}
              />
              <Text style={styles.introText}>Creating your post...</Text>
            </View>
          )}

          {/* Cool Style Selector */}
          {showStyleSelector && !showCaption && !isScanning && (
            <Animated.View style={[styles.introStyleContainer, styleSelectorAnimatedStyle]}>
              <Text style={styles.introStyleTitle}>Pick your style</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.introStyleScroll}
              >
                {[
                  { emoji: '👔', style: 'Business', color: '#3B82F6' },
                  { emoji: '🥂', style: 'Classy', color: '#450064ff' },
                  { emoji: '👟', style: 'Casual', color: '#10B981' },
                  { emoji: '🔥', style: 'Streetwear', color: '#343434ff' },
                  { emoji: '🌟', style: 'Glam', color: '#8B5CF6' },
                  { emoji: '🎨', style: 'Artistic', color: '#EF4444' },
                  { emoji: '🏖️', style: 'Beach', color: '#d4bc06ff' },
                  { emoji: '🎭', style: 'Vintage', color: '#84CC16' },
                  { emoji: '🌸', style: 'Soft', color: '#F472B6' },
                  { emoji: '🖤', style: 'Gothic', color: '#1F2937' },
                  { emoji: '🌼', style: 'Spring', color: '#00FF7F' },
                  { emoji: '☀️', style: 'Summer', color: '#FBBF24' },
                  { emoji: '🍂', style: 'Autumn', color: '#711100ff' },
                  { emoji: '☃️', style: 'Winter', color: '#00fbffff' },
                ].map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.introStyleBubble,
                      {
                        backgroundColor: selectedStyles.includes(item.style) ? item.color : 'rgba(255,255,255,0.1)',
                        borderColor: item.color,
                        borderWidth: selectedStyles.includes(item.style) ? 3 : 1,
                        shadowColor: selectedStyles.includes(item.style) ? item.color : 'transparent',
                      }
                    ]}
                    onPress={() => {
                      toggleStyle(item.style);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.introBubbleEmoji}>{item.emoji}</Text>
                    <Text style={[
                      styles.introBubbleText,
                      { color: selectedStyles.includes(item.style) ? 'white' : 'rgba(255,255,255,0.8)' }
                    ]}>
                      {item.style}
                    </Text>
                    {selectedStyles.includes(item.style) && (
                      <Ionicons name="checkmark-circle" size={16} color="white" style={{ marginLeft: 6 }} />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Next Button */}
              <TouchableOpacity
                style={styles.continueButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                  styleSelectorOpacity.value = withTiming(0, { duration: 600 });
                  setTimeout(() => {
                    setShowCaption(true);
                    captionOpacity.value = withTiming(1, { duration: 600 });
                    captionScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.2)) });
                  }, 600);
                }}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 1)']}
                  style={styles.continueButtonGradient}
                >
                  <Text style={styles.continueButtonText}>Next</Text>
                  <Ionicons name="arrow-forward" size={16} color="white" />
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* Caption Input Step */}
          {showCaption && !showLinkOptions && !isScanning && !showCropRect && (
            <Animated.View style={[styles.introCaptionStepContainer, captionAnimatedStyle]}>
              <Text style={styles.introStyleTitle}>What's on your mind?</Text>

              <BlurView intensity={0} tint="dark" style={styles.introCaptionContainer}>
                <TextInput
                  style={styles.introCaptionInput}
                  placeholder="Share your thoughts... "
                  value={caption}
                  onChangeText={setCaption}
                  returnKeyType='done'
                  maxLength={100}
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  multiline={false}
                  numberOfLines={1}
                  scrollEnabled={false}
                  autoFocus={true}
                />
              </BlurView>
            </Animated.View>
          )}

          {/* Add this after your Caption Input Step and before Link Options */}
          {showCaption && !showLocationSelector && !showLinkOptions && !isScanning && (
            <TouchableOpacity
              style={styles.continueButton}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                captionOpacity.value = withTiming(0, { duration: 600 });
                setTimeout(() => {
                  setShowLocationSelector(true);
                  locationOpacity.value = withTiming(1, { duration: 600 });
                  locationScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.2)) });
                }, 600);
              }}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 1)']}
                style={styles.continueButtonGradient}
              >
                <Text style={styles.continueButtonText}>Next</Text>
                <Ionicons name="arrow-forward" size={16} color="white" />
              </LinearGradient>
            </TouchableOpacity>
          )}

          {/* Location Selector Step */}
          {showLocationSelector && !showLinkOptions && !isScanning && (
            <Animated.View style={[styles.introCaptionStepContainer2, locationAnimatedStyle]}>
              <Text style={styles.introStyleTitle}>📍 Add Location</Text>

              {/* Current Location Button */}
              <TouchableOpacity
                style={styles.locationOptionCard}
                onPress={getCurrentLocation}
                disabled={locationLoading}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['rgba(16, 185, 129, 1)', 'rgba(5, 150, 105, 1)']}
                  style={styles.linkOptionGradient}
                >
                  <View style={styles.linkOptionIcon}>
                    {locationLoading ? (
                      <ActivityIndicator size={24} color="white" />
                    ) : (
                      <Ionicons name="location" size={32} color="white" />
                    )}
                  </View>
                  <Text style={styles.linkOptionTitle}>Use Current Location</Text>
                  <Text style={styles.linkOptionSubtitle}>Get exact address automatically</Text>
                </LinearGradient>
              </TouchableOpacity>

              {/* Enhanced Search Location with Autocomplete */}
              <View style={styles.locationSearchWrapper}>
                <BlurView intensity={0} tint="dark" style={styles.locationSearchContainer}>
                  <View style={styles.searchInputContainer2}>
                    <Ionicons name="search" size={20} color="rgba(255,255,255,0.6)" style={{ marginRight: 12 }} />
                    <KeyboardAvoidingView
                      style={{ flex: 1, width: '100%' }}
                      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
                    >
                      <TextInput
                        style={styles.locationSearchInput}
                        placeholder="Search location..."
                        placeholderTextColor="rgba(255,255,255,0.5)"
                        value={locationSearchQuery}
                        onChangeText={(text) => {
                          setLocationSearchQuery(text);
                          searchLocationAutocomplete(text);
                        }}
                        onFocus={() => {
                          if (locationSuggestions.length > 0) {
                            setShowLocationSuggestions(true);
                          }
                        }}
                      />
                    </KeyboardAvoidingView>
                    {locationSearchQuery.length > 0 && (
                      <TouchableOpacity
                        onPress={() => {
                          setLocationSearchQuery('');
                          setLocationSuggestions([]);
                          setShowLocationSuggestions(false);
                        }}
                        style={styles.clearSearchButton}
                      >
                        <AntDesign name="close" size={16} color="rgba(255,255,255,0.6)" />
                      </TouchableOpacity>
                    )}
                  </View>
                </BlurView>

                {/* Autocomplete Suggestions */}
                {showLocationSuggestions && locationSuggestions.length > 0 && !isScanning && (
                  <BlurView intensity={30} tint="dark" style={styles.locationSuggestionsContainer}>
                    <ScrollView
                      style={styles.locationSuggestionsScroll}
                      keyboardShouldPersistTaps="handled"
                      nestedScrollEnabled={true}
                    >
                      {locationSuggestions.map((suggestion, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.locationSuggestionItem}
                          onPress={() => selectLocationFromSuggestion(suggestion)}
                          activeOpacity={0.8}
                        >
                          <View style={styles.locationSuggestionContent}>
                            <Ionicons name="location-outline" size={16} color="rgba(106, 0, 205, 1)" />
                            <View style={styles.locationSuggestionText}>
                              <Text style={styles.locationSuggestionMain}>
                                {suggestion.structured_formatting?.main_text || suggestion.description?.split(',')[0] || 'Location'}
                              </Text>
                              <Text style={styles.locationSuggestionSecondary}>
                                {suggestion.structured_formatting?.secondary_text ||
                                  suggestion.description?.split(',').slice(1).join(',').trim() ||
                                  'Exact address'}
                              </Text>
                            </View>
                            <Ionicons name="arrow-forward" size={14} color="rgba(255,255,255,0.4)" />
                          </View>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </BlurView>
                )}
              </View>

              {/* Selected Location Display - Enhanced */}
              {selectedLocation && !isScanning && (
                <BlurView intensity={10} tint="dark" style={styles.selectedLocationContainer}>
                  <View style={styles.selectedLocationContent}>
                    <Ionicons name="location" size={20} color="rgba(106, 0, 205, 1)" />
                    <View style={styles.selectedLocationTextContainer}>
                      <Text style={styles.selectedLocationText}>{selectedLocation.name}</Text>
                      {selectedLocation.shortName && selectedLocation.shortName !== selectedLocation.name && (
                        <Text style={styles.selectedLocationSubtext}>{selectedLocation.shortName}</Text>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedLocation(null);
                        setLocationSearchQuery('');
                        setLocationSuggestions([]);
                        setShowLocationSuggestions(false);
                      }}
                      style={styles.removeLocationButton}
                    >
                      <AntDesign name="close" size={16} color="white" />
                    </TouchableOpacity>
                  </View>
                </BlurView>
              )}

              {/* Action Buttons */}
              {!showLocationSuggestions && !isScanning && (
                <>
                  <View style={styles.locationActions}>
                    <TouchableOpacity
                      style={[styles.linkOptionCard, { flex: 1, marginRight: 10 }]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        locationOpacity.value = withTiming(0, { duration: 600 });
                        setTimeout(() => {
                          setShowLocationSelector(false);
                          setShowCaption(true);
                          captionOpacity.value = withTiming(1, { duration: 600 });
                          captionScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.2)) });
                        }, 600);
                      }}
                      activeOpacity={0.8}
                    >
                      <LinearGradient
                        colors={['rgba(75, 85, 99, 1)', 'rgba(55, 65, 81, 1)']}
                        style={[styles.linkOptionGradient, { padding: 12, minHeight: 45 }]}
                      >
                        <Text style={[styles.linkOptionTitle, { fontSize: 14 }]}>Back</Text>
                      </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.linkOptionCard, { flex: 1, marginLeft: 10 }]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                        locationOpacity.value = withTiming(0, { duration: 600 });
                        setTimeout(() => {
                          setShowLocationSelector(false);
                          setShowLinkOptions(true);
                          linkOptionsOpacity.value = withTiming(1, { duration: 600 });
                          linkOptionsScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.2)) });
                        }, 600);
                      }}
                      activeOpacity={0.8}
                    >
                      <LinearGradient
                        colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 1)']}
                        style={[styles.linkOptionGradient, { padding: 12, minHeight: 45 }]}
                      >
                        <Text style={[styles.linkOptionTitle, { fontSize: 14 }]}>Next</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>

                  {/* Skip Button
                  <TouchableOpacity
                    style={styles.skipButton}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      locationOpacity.value = withTiming(0, { duration: 600 });
                      setTimeout(() => {
                        setShowLocationSelector(false);
                        setShowLinkOptions(true);
                        linkOptionsOpacity.value = withTiming(1, { duration: 600 });
                        linkOptionsScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.2)) });
                      }, 600);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.skipButtonText}>Skip location</Text>
                  </TouchableOpacity> */}
                </>
              )}
            </Animated.View>
          )}

          {/* Crop Preview Modal */}
          {showCropPreview && (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.95)', zIndex: 999, justifyContent: 'center', alignItems: 'center' }]}>
              <BlurView intensity={90} tint="dark" style={StyleSheet.absoluteFill} />

              <View style={{ flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center', padding: 0 }}>
                <Text style={{ color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 20 }}>Select the outfit part to scan</Text>

                {/* Image Container */}
                <View
                  onLayout={(e) => {
                    imageFrameRef.current = e.nativeEvent.layout;
                  }}
                  {...moveResponder.panHandlers}
                  style={{ width: '100%', height: 400, backgroundColor: 'black', borderRadius: 12, overflow: 'hidden', position: 'relative' }}
                >
                  <Image
                    source={{ uri: previewUri || '' }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="contain"
                    onLoad={(e) => {
                      setNaturalImageSize({
                        width: e.nativeEvent.source.width,
                        height: e.nativeEvent.source.height,
                      });
                    }}
                    onLayout={(e) => {
                      setDisplayedImageSize({
                        width: e.nativeEvent.layout.width,
                        height: e.nativeEvent.layout.height,
                      });
                    }}
                  />

                  {/* Crop Rectangle */}
                  {showCropRect && editing && (
                    <Animated.View
                      style={[
                        rectStyle,
                        {
                          position: 'absolute',
                          borderWidth: 2,
                          borderColor: '#ffde59',
                          backgroundColor: 'rgba(0,0,0,0.2)',
                        },
                      ]}
                    >
                      {/* Corner handles */}
                      <View style={{ position: 'absolute', width: 20, height: 20, backgroundColor: '#ffde59', top: -10, left: -10, borderRadius: 10 }} />
                      <View style={{ position: 'absolute', width: 20, height: 20, backgroundColor: '#ffde59', top: -10, right: -10, borderRadius: 10 }} />
                      <View style={{ position: 'absolute', width: 20, height: 20, backgroundColor: '#ffde59', bottom: -10, left: -10, borderRadius: 10 }} />
                      <View style={{ position: 'absolute', width: 20, height: 20, backgroundColor: '#ffde59', bottom: -10, right: -10, borderRadius: 10 }} />
                    </Animated.View>
                  )}
                </View>

                {/* Action Buttons */}
                <View style={{ flexDirection: 'row', marginTop: 30, gap: 12, width: '100%' }}>
                  <TouchableOpacity
                    style={{ flex: 1 }}
                    onPress={() => {
                      setShowCropPreview(false);
                      setEditing(false);
                      setShowCropRect(false);
                    }}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['rgba(75, 85, 99, 1)', 'rgba(55, 65, 81, 1)']}
                      style={{ padding: 15, borderRadius: 12, alignItems: 'center' }}
                    >
                      <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>Close</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{ flex: 1 }}
                    onPress={cropAndScan}
                    disabled={isScanning || isUploading}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={isScanning || isUploading ? ['#666', '#888'] : ['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 0.8)']}
                      style={{ padding: 15, borderRadius: 12, alignItems: 'center' }}
                    >
                      {isScanning || isUploading ? (
                        <ActivityIndicator color="white" size="small" />
                      ) : (
                        <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>Scan</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* Link Options Step */}
          {showLinkOptions && !isScanning && !lensResults.variants?.length && (
            <Animated.View style={[styles.introCaptionStepContainer, linkOptionsAnimatedStyle]}>
              <Text style={styles.introStyleTitle}>How do you want to add your outfit parts?</Text>

              <View style={styles.linkOptionsContainer}>
                {/* Generate Links Option */}
                <TouchableOpacity
                  style={styles.linkOptionCard}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    handleGenerateOutfitLinks();
                    setShowLinkOptions(false);
                  }}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['rgba(106, 0, 205, 1)', 'rgba(134, 25, 143, 1)']}
                    style={styles.linkOptionGradient}
                  >
                    <View style={styles.linkOptionIcon}>
                      <Ionicons name="sparkles" size={32} color="white" />
                    </View>
                    <Text style={styles.linkOptionTitle}>Auto-Generate</Text>
                    <Text style={styles.linkOptionSubtitle}> Our AI assistant will scan your outfit and find matching products</Text>
                  </LinearGradient>
                </TouchableOpacity>

                {/* Manual Search Option */}
                <TouchableOpacity
                  style={styles.linkOptionCard}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    setShowManualSearch(true);
                    manualSearchOpacity.value = withTiming(1, { duration: 600 });
                    manualSearchScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.2)) });
                  }}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['rgba(16, 185, 129, 1)', 'rgba(5, 150, 105, 1)']}
                    style={styles.linkOptionGradient}
                  >
                    <View style={styles.linkOptionIcon}>
                      <Ionicons name="search" size={32} color="white" />
                    </View>
                    <Text style={styles.linkOptionTitle}>Manual Search</Text>
                    <Text style={styles.linkOptionSubtitle}>Search and add product links yourself</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {/* Skip Button */}
              {/* <TouchableOpacity
                style={styles.skipButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  linkOptionsOpacity.value = withTiming(0, { duration: 600 });
                  setTimeout(() => {
                    setShowIntro(false);
                    pageOpacity.value = withTiming(1, { duration: 800 });
                    imageTranslateY.value = withTiming(0, {
                      duration: 1200,
                      easing: Easing.out(Easing.cubic)
                    });
                    imageOpacity.value = withTiming(1, { duration: 800 });
                  }, 600);
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.skipButtonText}>Skip for now</Text>
              </TouchableOpacity> */}
              <Text style={{
                color: '#fff',
                fontSize: 14,
                fontStyle: 'italic',
                marginVertical: 8,
                textAlign: 'center'
              }}>
                Note: Adding multiple outfit parts will increase the engagement with your post
              </Text>

            </Animated.View>
          )}

          {/* Manual Search Step - SEPARATE SECTION */}
          {showManualSearch && (
            <Animated.View style={[styles.introCaptionStepContainer, manualSearchAnimatedStyle, { position: 'absolute', width: '120%', height: '100%', backgroundColor: 'rgba(0, 0, 0, 1)', justifyContent: 'center', alignItems: 'center', alignSelf: 'center', zIndex: 1000 }]}>
              <Text style={styles.introStyleTitle2}>Search Products</Text>

              {/* Search Input */}
              <BlurView intensity={0} tint="dark" style={[styles.introSearchContainer, { alignSelf: 'center' }]}>
                <View style={styles.searchInputContainer2}>
                  <TextInput
                    style={styles.captionInput2}
                    placeholder="What are you looking for?"
                    value={searchQuery}
                    onChangeText={text => {
                      setSearchQuery(text);
                      runSearch(text);
                    }}
                    returnKeyType="search"
                    placeholderTextColor="rgba(255,255,255,0.5)"
                  // autoFocus={true}
                  />
                  {searchLoading && (
                    <ActivityIndicator size="small" color="rgba(255, 255, 255, 1)" style={styles.searchLoader} />
                  )}
                </View>
              </BlurView>

              {/* Search Results in Intro */}
              {searchResults.length > 0 && (
                <ScrollView style={[styles.introSearchResults, { alignSelf: 'center' }]} contentContainerStyle={[styles.introSearchResultsContainer]}>
                  {searchResults.slice(0, 8).map((item, idx) => {
                    const title = item.title;
                    const imgSrc = item.pagemap?.cse_thumbnail?.[0]?.src || item.link;
                    const website = item.displayLink || item.formattedUrl || '';
                    const productId = item.link || `search-product-${idx}`;
                    const isSelected = selectedProducts.has(productId);

                    return (
                      <TouchableOpacity
                        key={item.cacheId || item.link || idx}
                        style={[styles.introSearchResultItem]}
                        onPress={() => {
                          // Add haptic feedback
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

                          // Update selected products
                          setSelectedProducts(prev => {
                            const newSet = new Set(prev);
                            if (newSet.has(productId)) {
                              newSet.delete(productId);
                            } else {
                              newSet.add(productId);
                            }
                            return newSet;
                          });

                          setLinks(prev =>
                            insertLinkToInputs(
                              prev,
                              item.image?.contextLink || '',
                              item.title,
                              item.link
                            )
                          );
                          Toast.show({
                            type: 'success',
                            text1: isSelected ? 'Product removed! ✨' : 'Product added! ✨',
                            text2: title,
                          });
                        }}
                        activeOpacity={0.8}
                      >
                        <BlurView intensity={0} tint="dark" style={[
                          styles.introSearchResultContent,
                          { borderColor: isSelected ? 'rgba(106, 0, 205, 1)' : 'rgba(255,255,255,0.1)' }
                        ]}>
                          <Image
                            source={{ uri: imgSrc }}
                            style={styles.introSearchResultImage}
                            resizeMode="cover"
                          />
                          <View style={styles.introSearchResultText}>
                            <Text style={styles.introSearchResultTitle} numberOfLines={2}>
                              {title}
                            </Text>
                            <Text style={styles.introSearchResultWebsite} numberOfLines={1}>
                              {website}
                            </Text>
                          </View>

                          {/* Dynamic icon based on selection */}
                          <Ionicons
                            name={isSelected ? "checkmark-circle" : "add-circle"}
                            size={24}
                            color={isSelected ? "rgba(106, 0, 205, 1)" : "rgba(255,255,255,0.5)"}
                          />
                        </BlurView>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              {/* Back and Finish Buttons */}
              <View style={[styles.manualSearchActions, { alignSelf: 'center' }]}>
                <TouchableOpacity
                  style={[styles.linkOptionCard, { marginBottom: 15, flex: 1, marginRight: 10 }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowManualSearch(false);
                    manualSearchOpacity.value = withTiming(0, { duration: 600 });
                  }}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['rgba(75, 85, 99, 1)', 'rgba(55, 65, 81, 1)']}
                    style={[styles.linkOptionGradient, { padding: 12, minHeight: 0 }]}
                  >
                    <Text style={[styles.linkOptionTitle, { fontSize: 15 }]}>Back</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.linkOptionCard, { marginBottom: 15, flex: 1, marginLeft: 10 }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    // Go to post options instead of finishing
                    setShowPostOptions(true);
                    setShowManualSearch(false);
                    postOptionsOpacity.value = withTiming(1, { duration: 600 });
                    postOptionsScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.2)) });
                  }}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 1)']}
                    style={[styles.linkOptionGradient, { padding: 12, minHeight: 0 }]}
                  >
                    <Text style={[styles.linkOptionTitle, { fontSize: 15 }]}>Next</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </Animated.View>
          )}

          {/* Link Options Step */}
          {showLinkOptions && !isScanning && !lensResults.variants?.length && (
            <Animated.View style={[styles.introCaptionStepContainer, linkOptionsAnimatedStyle]}>

              {/* TEST ANIMATION BUTTON */}
              {/* <TouchableOpacity
                style={styles.testAnimationButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

                  // Start scanning animation only
                  setIsScanning(true);
                  scanOpacity.value = withTiming(1, { duration: 300 });
                  scanLineY.value = withRepeat(
                    withSequence(
                      withTiming(-200, { duration: 100, easing: Easing.out(Easing.quad) }), // Start at very top
                      withTiming(317, { duration: 1800, easing: Easing.linear }), // End at bottom (320 - 3 = 317)
                      withTiming(-200, { duration: 400, easing: Easing.in(Easing.quad) }) // Reset to top
                    ),
                    -1,
                    false
                  );

                  // Stop animation after 3 seconds
                  setTimeout(() => {
                    setIsScanning(false);
                    scanOpacity.value = withTiming(0, { duration: 300 });

                    // Set fake results for testing
                    setLensResults({
                      variants: [
                        {
                          title: "Test Product 1",
                          link: "https://example.com/product1",
                          thumbnail: "https://via.placeholder.com/150",
                          source: "Test Store",
                          price: "$29.99"
                        },
                        {
                          title: "Test Product 2",
                          link: "https://example.com/product2",
                          thumbnail: "https://via.placeholder.com/150",
                          source: "Another Store",
                          price: "$49.99"
                        }
                      ]
                    });
                  }, 3000);
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.testAnimationButtonText}>🧪 Test Animation</Text>
              </TouchableOpacity> */}
            </Animated.View>
          )}

          {/* Scanning Effect in Intro */}
          {isScanning && (
            <View style={styles.scanningContainer}>
              {/* Show the image being scanned */}
              <View style={styles.scanImageContainer}>
                <Image
                  source={{ uri: Array.isArray(photoUri) ? photoUri[0] : photoUri }}
                  style={styles.scanImage}
                />

                {/* Scanning Effect Overlay */}
                <Animated.View style={[styles.scanOverlay]}>
                  <View style={styles.scanGrid}>
                    {/* Grid lines */}
                    <View style={styles.scanGridLine} />
                    <View style={[styles.scanGridLine, { top: '33%' }]} />
                    <View style={[styles.scanGridLine, { top: '66%' }]} />
                    <View style={[styles.scanGridLine, { transform: [{ rotate: '90deg' }], left: '33%', top: '50%' }]} />
                    <View style={[styles.scanGridLine, { transform: [{ rotate: '90deg' }], left: '66%', top: '50%' }]} />
                  </View>

                  {/* Moving scan line*/}
                  <Animated.View style={[styles.scanLine, scanAnimatedStyle]} />

                  {/* Corner indicators */}
                  <View style={[styles.scanCorner, styles.scanCornerTopLeft]} />
                  <View style={[styles.scanCorner, styles.scanCornerTopRight]} />
                  <View style={[styles.scanCorner, styles.scanCornerBottomLeft]} />
                  <View style={[styles.scanCorner, styles.scanCornerBottomRight]} />
                </Animated.View>
              </View>

              {/* Scanning text */}
              <View style={styles.scanTextContainer}>
                <Text style={styles.scanText}>🔍 Scanning outfit...</Text>
                <Text style={styles.scanSubText}>Finding matching products for you</Text>
              </View>
            </View>
          )}

          {/* Results in Intro */}
          {!isScanning &&
            showLinkOptions &&
            Array.isArray(lensResults.variants) &&
            lensResults.variants.length > 0 && (
              <View style={styles.introResultsContainer}>
                <Text style={styles.introStyleTitle3}> Found Products</Text>

                <ScrollView style={styles.resultsScrollView} contentContainerStyle={styles.resultsContainer}>
                  {lensResults.variants.map((item: any, idx: number) => {
                    const productId = item.link || `product-${idx}`;
                    const isSelected = selectedProducts.has(productId);

                    return (
                      <TouchableOpacity
                        key={idx}
                        style={styles.introResultItem}
                        onPress={() => {
                          // Add haptic feedback
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

                          // Update selected products
                          setSelectedProducts(prev => {
                            const newSet = new Set(prev);
                            if (newSet.has(productId)) {
                              newSet.delete(productId);
                            } else {
                              newSet.add(productId);
                            }
                            return newSet;
                          });

                          // Update links based on selection state
                          if (isSelected) {
                            // Product was selected, now deselecting - remove from links
                            setLinks(prev =>
                              removeLinkFromInputs(prev, productId)
                            );
                          }
                          else {
                            // Product was not selected, now selecting - add to links
                            setLinks(prev =>
                              insertLinkToInputs(
                                prev,
                                item.link || '',
                                item.title || item.query || item.displayName || 'View Product',
                                item.thumbnail || ''
                              )
                            );
                          }


                          Toast.show({
                            type: 'success',
                            text1: isSelected ? 'Product removed!' : 'Product selected!',
                            text2: item.title || item.query || item.displayName || 'View Product',
                          });
                        }}
                        activeOpacity={0.8}
                      >
                        <BlurView intensity={0} tint="dark" style={[
                          styles.introResultContent,
                          { borderColor: isSelected ? 'rgba(106, 0, 205, 1)' : 'rgba(255,255,255,0.1)' }
                        ]}>
                          {item.thumbnail && (
                            <Image
                              source={{ uri: item.thumbnail }}
                              style={styles.introResultImage}
                            />
                          )}
                          <View style={styles.introResultText}>
                            <Text style={styles.introResultTitle} numberOfLines={2}>
                              {(item.title || item.query || item.displayName || 'View Product').slice(0, 40)}
                            </Text>
                            {item.source && (
                              <Text style={styles.introResultSource}>
                                {item.source}
                              </Text>
                            )}
                            {item.price && (
                              <Text style={styles.introResultPrice}>
                                {typeof item.price === 'string' ? item.price : item.price?.value}
                              </Text>
                            )}
                          </View>

                          {/* Dynamic icon based on selection */}
                          <Ionicons
                            name={isSelected ? "checkmark-circle" : "add-circle"}
                            size={24}
                            color={isSelected ? "rgba(106, 0, 205, 1)" : "rgba(255,255,255,0.5)"}
                          />
                        </BlurView>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Action Buttons */}
                <View style={styles.postScanActions}>
                  {/* Manual Search Button */}
                  <TouchableOpacity
                    style={[styles.linkOptionCard, { marginBottom: 15 }]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                      // Show manual search in intro
                      setShowManualSearch(true);
                      manualSearchOpacity.value = withTiming(1, { duration: 600 });
                      manualSearchScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.2)) });
                    }}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['rgba(16, 185, 129, 1)', 'rgba(5, 150, 105, 1)']}
                      style={[styles.linkOptionGradient, { padding: 12, minHeight: 65 }]} // Reduced height as requested
                    >
                      <View style={[styles.linkOptionIcon, { marginBottom: 8 }]}>
                        <Ionicons name="search" size={24} color="white" />
                      </View>
                      <Text style={[styles.linkOptionTitle, { fontSize: 16, marginBottom: 4 }]}>Add More Manually</Text>
                      <Text style={[styles.linkOptionSubtitle, { fontSize: 12 }]}>Search for additional products</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  {/* Finish Button */}
                  <TouchableOpacity
                    style={styles.finishButton}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                      // Go to post options instead of finishing
                      setShowPostOptions(true);
                      postOptionsOpacity.value = withTiming(1, { duration: 600 });
                      postOptionsScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.2)) });
                    }}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 1)']}
                      style={styles.continueButtonGradient}
                    >
                      <Text style={styles.continueButtonText}>Next</Text>
                      <Ionicons name="arrow-forward" size={16} color="white" />
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            )}

          {/* Post Options Step */}
          {showPostOptions && (
            <Animated.View style={[postOptionsAnimatedStyle, { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 1)', justifyContent: 'center', alignItems: 'center' }]}>
              <Text style={styles.introStyleTitle}>Where do you want to post?</Text>

              <View style={styles.postOptionsContainer}>
                {/* Regular Post Option */}
                <TouchableOpacity
                  style={[styles.linkOptionCard, { marginBottom: 20 }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    // Deselect both weekly theme and snatch circle for regular post
                    setIsWeeklyTheme(false);
                    setIsSnatchCircle(false);
                  }}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={!isWeeklyTheme && !isSnatchCircle ? ['rgba(16, 185, 129, 1)', 'rgba(16, 185, 129, 0.8)'] : ['rgba(16, 185, 129, 0.2)', 'rgba(16, 185, 129, 0.1)']}
                    style={[styles.linkOptionGradient, { padding: 20, minHeight: 100 }]}
                  >
                    <View style={[styles.linkOptionIcon, { marginBottom: 12 }]}>
                      <Ionicons name="globe" size={32} color={!isWeeklyTheme && !isSnatchCircle ? "white" : "#10B981"} />
                    </View>
                    <Text style={[styles.linkOptionTitle, { fontSize: 18, color: !isWeeklyTheme && !isSnatchCircle ? "white" : "#10B981" }]}>Regular Post</Text>
                    <Text style={[styles.linkOptionSubtitle, { fontSize: 13, color: !isWeeklyTheme && !isSnatchCircle ? "rgba(255,255,255,0.9)" : "rgba(16, 185, 129, 0.8)" }]}>Share with everyone</Text>
                    {!isWeeklyTheme && !isSnatchCircle && (
                      <View style={styles.selectedIndicator}>
                        <Ionicons name="checkmark-circle" size={20} color="white" />
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Weekly Theme Option */}
                {/* <TouchableOpacity
                  style={[styles.linkOptionCard, { marginBottom: 20 }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    // If weekly theme is not selected, select it and deselect snatch circle
                    if (!isWeeklyTheme) {
                      setIsWeeklyTheme(true);
                      setIsSnatchCircle(false); // Deselect snatch circle
                    } else {
                      // If already selected, deselect it
                      setIsWeeklyTheme(false);
                    }
                  }}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={isWeeklyTheme ? ['rgba(87, 185, 255, 1)', 'rgba(87, 185, 255, 0.8)'] : ['rgba(87, 185, 255, 0.2)', 'rgba(87, 185, 255, 0.1)']}
                    style={[styles.linkOptionGradient, { padding: 20, minHeight: 100 }]}
                  >
                    <View style={[styles.linkOptionIcon, { marginBottom: 12 }]}>
                      <Ionicons name="trophy" size={32} color={isWeeklyTheme ? "white" : "#57B9FF"} />
                    </View>
                    <Text style={[styles.linkOptionTitle, { fontSize: 18, color: isWeeklyTheme ? "white" : "#57B9FF" }]}>Outfit Clash</Text>
                    <Text style={[styles.linkOptionSubtitle, { fontSize: 13, color: isWeeklyTheme ? "rgba(255,255,255,0.9)" : "rgba(87, 185, 255, 0.8)" }]}>Join the weekly Outfit Clash challenge</Text>
                    {isWeeklyTheme && (
                      <View style={styles.selectedIndicator}>
                        <Ionicons name="checkmark-circle" size={20} color="white" />
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity> */}

                {/* OOTD Option */}
                <TouchableOpacity
                  style={[styles.linkOptionCard, { marginBottom: 20 }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    // Check if user already posted OOTD today
                    if (hasPostedOOTD && !isOOTD) {
                      Toast.show({
                        type: 'error',
                        text1: 'Already posted OOTD today',
                        text2: 'You can only post one OOTD per day',
                      });
                      return;
                    }
                    // If OOTD is not selected, select it and deselect others
                    if (!isOOTD) {
                      setIsOOTD(true);
                      setIsWeeklyTheme(false);
                      setIsSnatchCircle(false);
                    } else {
                      // If already selected, deselect it
                      setIsOOTD(false);
                    }
                  }}
                  activeOpacity={0.8}
                  disabled={hasPostedOOTD && !isOOTD}
                >
                  <LinearGradient
                    colors={isOOTD ? ['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 0.8)'] : hasPostedOOTD ? ['rgba(106, 0, 205, 0.1)', 'rgba(106, 0, 205, 0.05)'] : ['rgba(106, 0, 205, 0.2)', 'rgba(106, 0, 205, 0.1)']}
                    style={[styles.linkOptionGradient, { padding: 20, minHeight: 100 }]}
                  >
                    <View style={[styles.linkOptionIcon, { marginBottom: 12 }]}>
                      <Ionicons name="shirt" size={32} color={isOOTD ? "white" : hasPostedOOTD ? "rgba(106, 0, 205, 0.4)" : "#6A00CD"} />
                    </View>
                    <Text style={[styles.linkOptionTitle, { fontSize: 18, color: isOOTD ? "white" : hasPostedOOTD ? "rgba(106, 0, 205, 0.4)" : "#6A00CD" }]}>
                      OOTD {hasPostedOOTD && "(Posted Today)"}
                    </Text>
                    <Text style={[styles.linkOptionSubtitle, { fontSize: 13, color: isOOTD ? "rgba(255,255,255,0.9)" : hasPostedOOTD ? "rgba(106, 0, 205, 0.3)" : "rgba(106, 0, 205, 0.8)" }]}>
                      {hasPostedOOTD ? "You've already shared your outfit today" : "Join today's Outfit of the Day challenge"}
                    </Text>
                    {isOOTD && (
                      <View style={styles.selectedIndicator}>
                        <Ionicons name="checkmark-circle" size={20} color="white" />
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Snatch Circle Option
                <TouchableOpacity
                  style={[styles.linkOptionCard, { marginBottom: 20 }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    // If snatch circle is not selected, select it and deselect weekly theme
                    if (!isSnatchCircle) {
                      setIsSnatchCircle(true);
                      setIsWeeklyTheme(false); // Deselect weekly theme
                    } else {
                      // If already selected, deselect it
                      setIsSnatchCircle(false);
                    }
                  }}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={isSnatchCircle ? ['rgba(236, 72, 153, 1)', 'rgba(236, 72, 153, 0.8)'] : ['rgba(236, 72, 153, 0.2)', 'rgba(236, 72, 153, 0.1)']}
                    style={[styles.linkOptionGradient, { padding: 20, minHeight: 100 }]}
                  >
                    <View style={[styles.linkOptionIcon, { marginBottom: 12 }]}>
                      <Ionicons name="people" size={32} color={isSnatchCircle ? "white" : "#EC4899"} />
                    </View>
                    <Text style={[styles.linkOptionTitle, { fontSize: 18, color: isSnatchCircle ? "white" : "#EC4899" }]}>Close Friends</Text>
                    <Text style={[styles.linkOptionSubtitle, { fontSize: 13, color: isSnatchCircle ? "rgba(255,255,255,0.9)" : "rgba(236, 72, 153, 0.8)" }]}>Share with true friends only</Text>
                    {isSnatchCircle && (
                      <View style={styles.selectedIndicator}>
                        <Ionicons name="checkmark-circle" size={20} color="white" />
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity> */}
              </View>

              {/* Action Buttons */}
              <View style={[styles.manualSearchActions, { alignSelf: 'center', marginTop: 40 }]}>
                <TouchableOpacity
                  style={[styles.linkOptionCard, { marginBottom: 15, flex: 1, marginRight: 10 }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowPostOptions(false);
                    postOptionsOpacity.value = withTiming(0, { duration: 600 });
                  }}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['rgba(75, 85, 99, 1)', 'rgba(55, 65, 81, 1)']}
                    style={[styles.linkOptionGradient, { padding: 12, minHeight: 45 }]}
                  >
                    <Text style={[styles.linkOptionTitle, { fontSize: 14 }]}>Back</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.linkOptionCard, { marginBottom: 15, flex: 1, marginLeft: 10 }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    setShowIntro(false);
                    pageOpacity.value = withTiming(1, { duration: 800 });
                    imageTranslateY.value = withTiming(0, {
                      duration: 1200,
                      easing: Easing.out(Easing.cubic)
                    });
                    imageOpacity.value = withTiming(1, { duration: 800 });
                  }}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 1)']}
                    style={[styles.linkOptionGradient, { padding: 12, minHeight: 45 }]}
                  >
                    <Text style={[styles.linkOptionTitle, { fontSize: 14 }]}>Finish</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </Animated.View>
          )}
        </Animated.View>
      ) : (

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
        >
          <ScrollView
            contentContainerStyle={[styles.scrollContainer, { minHeight: dynamicMinHeight, paddingBottom: 20 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Enhanced Header */}
            <BlurView intensity={20} tint="dark" style={styles.headerContainer}>
              <View style={styles.headerContent}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    router.replace("/(user)/takePhoto")
                  }}
                  activeOpacity={0.8}
                >
                  <View style={styles.cancelButtonContainer}>
                    <AntDesign name="close" size={22} color="white" />
                  </View>
                </TouchableOpacity>

                <Text style={styles.headerTitle}>Create Post</Text>

                <TouchableOpacity
                  style={styles.postButton}
                  onPress={savePostToSupabase}
                  disabled={isUploading}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={isUploading ? ['#666', '#888'] : ['rgba(106, 0, 205, 1)', '#600069ff']}
                    style={styles.postButtonGradient}
                  >
                    {isUploading ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : (
                      <>
                        <Text style={styles.postButtonText}>Post</Text>
                        <Ionicons name="send" size={16} color="white" />
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </BlurView>

            <View style={styles.contentContainer}>
              {photoUri ? (
                <>
                  {/* Enhanced Photo Container */}
                  <BlurView intensity={15} tint="dark" style={styles.photoContainer}>
                    <LinearGradient
                      colors={['rgba(137, 0, 185, 0.1)', 'transparent']}
                      style={styles.photoGradient}
                    >
                      <Animated.View style={[styles.imageWrapper, animatedImageStyle]}>
                        <Image
                          source={{ uri: Array.isArray(photoUri) ? photoUri[0] : photoUri }}
                          style={styles.mainImage}
                        />
                        <LinearGradient
                          colors={['transparent', 'rgba(0,0,0,0.3)']}
                          style={styles.imageOverlay}
                        />
                      </Animated.View>
                    </LinearGradient>
                  </BlurView>

                  {/* Enhanced Caption Input */}
                  <BlurView intensity={15} tint="dark" style={styles.captionContainer}>
                    <TextInput
                      style={styles.captionInput}
                      placeholder="What do you want to share with the world?"
                      value={caption}
                      onChangeText={setCaption}
                      maxLength={100}
                      placeholderTextColor="rgba(255,255,255,0.5)"
                      multiline={false}
                      numberOfLines={1}
                      scrollEnabled={false}
                    />
                    <Text style={styles.characterCount}>{caption.length}/100</Text>
                  </BlurView>

                  {/* Enhanced Style Bubbles */}
                  <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>🎨 Style Tags</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.styleBubblesScroll}
                      contentContainerStyle={styles.styleBubblesContent}
                    >
                      {[
                        { emoji: '👔', style: 'Business', color: '#3B82F6' },
                        { emoji: '🥂', style: 'Classy', color: '#450064ff' },
                        { emoji: '👟', style: 'Casual', color: '#10B981' },
                        { emoji: '🔥', style: 'Streetwear', color: '#343434ff' },
                        { emoji: '🌟', style: 'Glam', color: '#8B5CF6' },
                        { emoji: '🎨', style: 'Artistic', color: '#EF4444' },
                        { emoji: '🏖️', style: 'Beach', color: '#d4bc06ff' },
                        { emoji: '🎭', style: 'Vintage', color: '#84CC16' },
                        { emoji: '🌸', style: 'Soft', color: '#F472B6' },
                        { emoji: '🖤', style: 'Gothic', color: '#1F2937' },
                        { emoji: '🌼', style: 'Spring', color: '#00FF7F' },
                        { emoji: '☀️', style: 'Summer', color: '#FBBF24' },
                        { emoji: '🍂', style: 'Autumn', color: '#711100ff' },
                        { emoji: '☃️', style: 'Winter', color: '#00fbffff' },
                      ].map((item, index) => (
                        <TouchableOpacity
                          key={index}
                          style={[
                            styles.styleBubble,
                            {
                              backgroundColor: selectedStyles.includes(item.style) ? item.color : 'rgba(255,255,255,0.1)',
                              borderColor: item.color,
                              borderWidth: selectedStyles.includes(item.style) ? 2 : 1,
                            }
                          ]}
                          onPress={() => toggleStyle(item.style)}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.bubbleEmoji}>{item.emoji}</Text>
                          <Text style={[
                            styles.bubbleText,
                            { color: selectedStyles.includes(item.style) ? 'white' : 'rgba(255,255,255,0.8)' }
                          ]}>
                            {item.style}
                          </Text>
                          {selectedStyles.includes(item.style) && (
                            <Ionicons name="checkmark" size={14} color="white" style={{ marginLeft: 4 }} />
                          )}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>

                  {lensResults.variants?.length > 0 && (
                    <View style={[styles.searchResultsContainer, { alignSelf: 'center', marginTop: 16 }]}>
                      <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16, marginBottom: 8, textAlign: 'center' }}>
                        Select your products from the scan results:
                      </Text>
                      {(() => {
                        // Sort products: selected items first, then the rest
                        const sortedVariants = [...lensResults.variants].sort((a: any, b: any) => {
                          const aId = a.link || `product-${lensResults.variants.indexOf(a)}`;
                          const bId = b.link || `product-${lensResults.variants.indexOf(b)}`;
                          const aSelected = selectedProducts.has(aId);
                          const bSelected = selectedProducts.has(bId);

                          if (aSelected && !bSelected) return -1;
                          if (!aSelected && bSelected) return 1;
                          return 0;
                        });

                        // Show only first 10 items or all if showAllProducts is true
                        const displayedVariants = showAllProducts ? sortedVariants : sortedVariants.slice(0, 5);

                        return (
                          <>
                            {displayedVariants.map((item: any, idx: number) => {
                              const productId = item.link || `product-${lensResults.variants.indexOf(item)}`;
                              const isSelected = selectedProducts.has(productId);

                              return (
                                <TouchableOpacity
                                  key={idx}
                                  style={[
                                    styles.searchResultItem,
                                    { width: '100%' },
                                    isSelected && { borderColor: 'rgba(106, 0, 205, 1)', borderWidth: 2 }
                                  ]}
                                  onPress={() => {
                                    // Toggle selected state
                                    setSelectedProducts(prev => {
                                      const newSet = new Set(prev);
                                      if (newSet.has(productId)) {
                                        newSet.delete(productId);
                                      } else {
                                        newSet.add(productId);
                                      }
                                      return newSet;
                                    });

                                    // Update links based on selection state
                                    if (isSelected) {
                                      setLinks(prev =>
                                        removeLinkFromInputs(
                                          prev,
                                          item.link || ''
                                        )
                                      );
                                    }
                                    else {
                                      setLinks(prev =>
                                        insertLinkToInputs(
                                          prev,
                                          item.link || '',
                                          item.title || item.query || item.displayName || 'View Product',
                                          item.thumbnail || ''
                                        )
                                      );
                                    }

                                    Toast.show({
                                      type: 'success',
                                      text1: isSelected ? 'Product removed!' : 'Product selected!',
                                      text2: item.title || item.query || item.displayName || 'View Product',
                                    });
                                  }}
                                >
                                  {item.thumbnail && (
                                    <Image
                                      source={{ uri: item.thumbnail }}
                                      style={{ width: 60, height: 60, borderRadius: 8, marginBottom: 6 }}
                                    />
                                  )}
                                  <Text style={{ color: "white", fontSize: 15, fontWeight: 'bold' }} numberOfLines={2} ellipsizeMode="tail">
                                    {(item.title || item.query || item.displayName || 'View Product').slice(0, 40)}
                                  </Text>
                                  {item.source && (
                                    <Text style={{ color: '#aaa', fontSize: 12, marginTop: 2 }}>
                                      Source: {item.source}
                                    </Text>
                                  )}
                                  {item.price && (
                                    <Text style={{ color: '#aaa', fontSize: 12, marginTop: 2 }}>
                                      Price: {typeof item.price === 'string' ? item.price : item.price?.value}
                                    </Text>
                                  )}
                                </TouchableOpacity>
                              );
                            })}

                            {sortedVariants.length > 10 && (
                              <TouchableOpacity
                                style={{
                                  backgroundColor: 'rgba(106, 0, 205, 0.2)',
                                  borderColor: 'rgba(106, 0, 205, 1)',
                                  borderWidth: 1,
                                  borderRadius: 12,
                                  padding: 12,
                                  marginTop: 12,
                                  alignItems: 'center',
                                }}
                                onPress={() => setShowAllProducts(!showAllProducts)}
                              >
                                <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 14 }}>
                                  {showAllProducts ? 'Show Less' : `Show ${sortedVariants.length - 5} More Products`}
                                </Text>
                              </TouchableOpacity>
                            )}
                          </>
                        );
                      })()}
                    </View>
                  )}

                  {!lensLoading && lensResults.variants?.length === 0 && (
                    <Text style={{ color: 'white', textAlign: 'center', marginTop: 16 }}>
                      No outfit links found. Try a different photo or check your filters.
                    </Text>
                  )}

                  {/* Enhanced Search Section */}
                  {/* <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>🛍️ Product Search</Text>

                    <BlurView intensity={15} tint="dark" style={styles.searchContainer}>
                      <View style={styles.searchInputContainer}>
                        <Ionicons name="search" size={20} color="rgba(255,255,255,0.6)" style={styles.searchIcon} />
                        <TextInput
                          style={styles.searchInput}
                          placeholder="What are you wearing?"
                          placeholderTextColor="rgba(255,255,255,0.5)"
                          value={searchQuery}
                          onChangeText={text => {
                            setSearchQuery(text);
                            runSearch(text);
                          }}
                          returnKeyType="search"
                        />
                        {searchLoading && (
                          <ActivityIndicator size="small" color="rgba(106, 0, 205, 1)" style={styles.searchLoader} />
                        )}
                      </View>
                    </BlurView> */}


                    {/* Search Results */}
                    {/* {searchResults.length > 0 && (
                      <View style={styles.searchResultsContainer}>
                        {searchResults.slice(0, 5).map((item, idx) => {
                          const title = item.title;
                          const imgSrc = item.pagemap?.cse_thumbnail?.[0]?.src || item.link;
                          const website = item.displayLink || item.formattedUrl || '';

                          const productId = item.image?.contextLink || item.link || `product-${idx}`;
                          const isSelected = selectedProducts.has(productId);
                          return (
                            <BlurView key={item.cacheId || item.link || idx} intensity={10} tint="dark" style={{ ...styles.searchResultItem, borderColor: isSelected ? 'rgba(106, 0, 205, 1)' : 'rgba(255,255,255,0.1)' }}>
                              <Image
                                source={{ uri: imgSrc }}
                                style={styles.searchResultImage}
                                resizeMode="cover"
                              />
                              <View style={styles.searchResultContent}>
                                <Text style={styles.searchResultTitle} numberOfLines={1} ellipsizeMode="tail">
                                  {title}
                                </Text>
                                <Text style={styles.searchResultWebsite} numberOfLines={1} ellipsizeMode="tail">
                                  {website}
                                </Text>
                              </View>
                              <TouchableOpacity
                                onPress={() => {
                                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

                                  setSelectedProducts(prev => {
                                    const newSet = new Set(prev);
                                    if (newSet.has(productId)) {
                                      newSet.delete(productId);
                                    } else {
                                      newSet.add(productId);
                                    }
                                    return newSet;
                                  });

                                  if (isSelected) {
                                    setLinks(prev =>
                                      removeLinkFromInputs(
                                        prev,
                                        productId
                                      )
                                    );
                                  }
                                  else {
                                    setLinks(prev =>
                                      insertLinkToInputs(
                                        prev,
                                        productId,
                                        item.title,
                                        item.link
                                      )
                                    );
                                  }

                                  Toast.show({
                                    type: 'success',
                                    text1: 'Link selected ✨',
                                    text2: `Added from ${website}`,
                                  });
                                }}
                                style={styles.selectButton}
                                activeOpacity={0.8}
                              >
                                <LinearGradient
                                  colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 1)']}
                                  style={styles.selectButtonGradient}
                                >
                                  <Text style={styles.selectButtonText}>{isSelected ? 'Selected' : 'Select'}</Text>
                                  <Ionicons name={isSelected ? "checkmark-done" : "add"} size={14} color="white" />
                                </LinearGradient>
                              </TouchableOpacity>
                            </BlurView>
                          );
                        })}
                      </View>
                    )}
                  </View> */}

                  {/* Enhanced Options */}
                  {/* <BlurView intensity={15} tint="dark" style={styles.optionsContainer}>
                    <Text style={styles.sectionTitle}>🎯 Post Options</Text>

                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
                        setIsWeeklyTheme(!isWeeklyTheme);
                        scaleWeekly.value = withSpring(1.2, { damping: 5 }, () => {
                          scaleWeekly.value = withSpring(1);
                        });
                      }}
                      style={styles.optionRow}
                    >
                      <Animated.View style={[styles.optionToggle, animatedStyleWeekly, {
                        backgroundColor: isWeeklyTheme ? '#57B9FF' : 'rgba(255,255,255,0.1)',
                        borderColor: '#57B9FF'
                      }]}>
                        {isWeeklyTheme && (
                          <Ionicons name='trophy-outline' color={'white'} size={18} style={{ marginRight: 8 }} />
                        )}
                      </Animated.View>
                      <View style={styles.optionTextContainer}>
                        <Text style={styles.optionTitle}>Outfit Clash</Text>
                        <Text style={styles.optionSubtitle}>Join the weekly Outfit Clash challenge</Text>
                      </View>
                    </TouchableOpacity> */}

                    {/* <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
                        setIsSnatchCircle(!isSnatchCircle);
                        scaleCircle.value = withSpring(1.2, { damping: 5 }, () => {
                          scaleCircle.value = withSpring(1);
                        });
                      }}
                      style={styles.optionRow}
                    >
                      <Animated.View style={[styles.optionToggle, animatedStyleCircle, {
                        backgroundColor: isSnatchCircle ? '#EC4899' : 'rgba(255,255,255,0.1)',
                        borderColor: '#EC4899'
                      }]}>
                        {isSnatchCircle && (
                          <MaterialCommunityIcons name="star-four-points" size={18} color="white" />
                        )}
                      </Animated.View>
                      <View style={styles.optionTextContainer}>
                        <Text style={styles.optionTitle}>Close Friends</Text>
                        <Text style={styles.optionSubtitle}>Share with true friends only</Text>
                      </View>
                    </TouchableOpacity> */}
                  {/* </BlurView> */}

                  {/* Location Section */}
                  <BlurView intensity={15} tint="dark" style={styles.optionsContainer}>
                    <Text style={styles.sectionTitle}>📍 Location</Text>

                    {selectedLocation ? (
                      <View style={styles.selectedLocationDisplay}>
                        <Ionicons name="location" size={20} color="rgba(106, 0, 205, 1)" />
                        <Text style={styles.selectedLocationDisplayText}>{selectedLocation.name}</Text>
                        <TouchableOpacity
                          onPress={() => setSelectedLocation(null)}
                          style={styles.removeLocationButton}
                        >
                          <AntDesign name="close" size={16} color="white" />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.addLocationButton}
                        onPress={getCurrentLocation}
                        disabled={locationLoading}
                        activeOpacity={0.8}
                      >
                        <LinearGradient
                          colors={['rgba(106, 0, 205, 1)', 'rgba(106, 0, 205, 0.8)']}
                          style={styles.addLocationGradient}
                        >
                          {locationLoading ? (
                            <ActivityIndicator size={20} color="white" />
                          ) : (
                            <Ionicons name="location-outline" size={20} color="white" />
                          )}
                          <Text style={styles.addLocationText}>Add Location</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    )}
                  </BlurView>

                  {/* Enhanced Product Links */}
                  {links.some(link => link.link.trim()) && (
                    <View style={styles.sectionContainer}>
                      <Text style={styles.sectionTitle}>🔗 Selected Products ({links.filter(l => l.link.trim()).length})</Text>

                      {links.map((part, idx) => {
                        if (!part.link.trim()) return null;
                        return (
                          <BlurView key={idx} intensity={10} tint="dark" style={styles.productLinkItem}>
                            <View style={styles.productLinkContent}>
                              <Text style={styles.productLinkTitle} numberOfLines={1}>
                                {part.title || `Product ${idx + 1}`}
                              </Text>
                              <Text style={styles.productLinkUrl} numberOfLines={1}>
                                {part.link}
                              </Text>
                            </View>
                            <TouchableOpacity
                              onPress={() => {
                                setLinks(prev => {
                                  const newLinks = prev.filter((_, i) => i !== idx);
                                  if (newLinks.length === 0 || newLinks.every(l => l.link.trim())) {
                                    newLinks.push({ link: '', title: '', image: '' });
                                  }
                                  return newLinks;
                                });
                              }}
                              style={styles.removeButton}
                              activeOpacity={0.7}
                            >
                              <AntDesign name="close" size={16} color="white" />
                            </TouchableOpacity>
                          </BlurView>
                        );
                      })}
                    </View>
                  )}
                </>
              ) : (
                <BlurView intensity={20} tint="dark" style={styles.noPhotoContainer}>
                  <Ionicons name="image-outline" size={80} color="rgba(255,255,255,0.5)" />
                  <Text style={styles.noPhotoText}>No photo found</Text>
                </BlurView>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: 'black',
  },
  headerContainer: {
    marginTop: Platform.OS === 'ios' ? 50 : 30,
    marginHorizontal: 10,
    borderRadius: 40,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 20,
    width: 350
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: 'transparent',
  },
  cancelButton: {
    width: 40,
    height: 40,
  },
  cancelButtonContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  postButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  postButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  postButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  contentContainer: {
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  photoContainer: {
    borderRadius: 25,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  photoGradient: {
    padding: 20,
    alignItems: 'center',
  },
  imageWrapper: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  mainImage: {
    width: 250,
    height: 320,
    borderRadius: 20,
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '30%',
  },
  captionContainer: {
    width: '100%',
    maxWidth: 360,
    minWidth: 360,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  captionInput: {
    padding: 20,
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    backgroundColor: 'transparent',
  },
  captionInput2: {
    padding: 20,
    fontSize: 26,
    color: 'white',
    textAlign: 'center',
    backgroundColor: 'transparent',
  },
  characterCount: {
    textAlign: 'right',
    paddingHorizontal: 20,
    paddingBottom: 15,
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
  },
  sectionContainer: {
    width: '100%',
    marginTop: 32,
    marginBottom: 25,
  },
  sectionTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  styleBubblesScroll: {
    marginBottom: 10,
  },
  styleBubblesContent: {
    paddingHorizontal: 15,
    gap: 12,
  },
  styleBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 25,
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  bubbleEmoji: {
    fontSize: 16,
    marginRight: 8,
  },
  bubbleText: {
    fontSize: 14,
    fontWeight: '600',
  },
  optionsContainer: {
    width: 300,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 20,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    backgroundColor: 'transparent',
  },
  optionToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    marginRight: 15,
  },
  optionTextContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  optionTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  optionSubtitle: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
  },
  searchContainer: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 15,
    marginHorizontal: -40,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'transparent',
  },
  searchInputContainer2: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'transparent',
    alignContent: 'center',
    alignSelf: 'center',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    color: 'white',
    fontSize: 16,
    backgroundColor: 'transparent',
  },
  searchInput2: {
    flex: 1,
    color: 'white',
    fontSize: 16,
    backgroundColor: 'transparent',
    alignContent: 'center',
    alignSelf: 'center',
    alignItems: 'center',
  },
  searchLoader: {
    marginLeft: 10,
  },
  searchResultsContainer: {
    gap: 10,
    width: 300
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    overflow: 'hidden',
    borderWidth: 1,
    padding: 12,
  },
  searchResultImage: {
    width: 45,
    height: 45,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#333',
  },
  searchResultContent: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  searchResultTitle: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
    marginBottom: 2,
  },
  searchResultWebsite: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
  },
  selectButton: {
    borderRadius: 15,
    overflow: 'hidden',
  },
  selectButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  selectButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 12,
  },
  productLinkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 15,
    marginBottom: 10,
  },
  productLinkContent: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  productLinkTitle: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
    marginBottom: 2,
  },
  productLinkUrl: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
  },
  removeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,0,0,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,0,0,0.3)',
  },
  noPhotoContainer: {
    padding: 60,
    borderRadius: 25,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  noPhotoText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 18,
    marginTop: 20,
    textAlign: 'center',
  },

  // Legacy styles for compatibility
  scrollContainer: {
    alignItems: 'center',
    paddingTop: 0,
    backgroundColor: 'transparent',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    flex: 1,
    alignItems: 'center',
  },
  input: {
    marginTop: 12,
    width: '100%',
    minHeight: 48,
    padding: 12,
    fontSize: 16,
    color: 'white',
    textAlign: "center",
    marginBottom: 30,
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
  linkInput: {
    width: '80%',
    minHeight: 40,
    padding: 10,
    fontSize: 15,
    color: 'white',
    textAlign: "center",
    marginRight: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(106, 0, 205, 1)',
    marginTop: 10,
    marginBottom: 4,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    justifyContent: 'center',
    marginTop: 30,
  },
  selectorButton: {
    backgroundColor: 'rgba(106, 0, 205, 1)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginHorizontal: 16,
  },
  selectorButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  selectorLabel: {
    color: '#fff',
    fontSize: 16,
  },
  linkInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '80%',
    marginTop: 10,
    marginBottom: 4,
  },
  themeToggle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111',
    borderColor: '#57B9FF',
    borderWidth: 2,
    shadowColor: '#57B9FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    marginRight: 10,
  },
  circleToggle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111',
    borderColor: '#57B9FF',
    borderWidth: 2,
    shadowColor: '#57B9FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    marginRight: 10,
  },
  detectButton: {
    backgroundColor: 'rgba(106, 0, 205, 1)',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 25,
    alignSelf: 'center',
    marginTop: 15,
    marginBottom: 30,
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  styleBubblesContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    gap: 12,
  },
  introContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  introImage: {
    width: 300,
    height: 400,
    borderRadius: 25,
    marginBottom: 30,
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 15,
  },
  introText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    opacity: 0.8,
  },
  introStyleContainer: {
    marginTop: 0,
    width: '200%',
    alignItems: 'center',
  },
  introStyleTitle: {
    color: 'white',
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 80,
    marginBottom: 10,
    textAlign: 'center',
    textShadowColor: 'rgba(106, 0, 205, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    width: 400,
  },
  introStyleTitle2: {
    color: 'white',
    fontSize: 35,
    fontWeight: 'bold',
    marginTop: -200,
    marginBottom: 0,
    textAlign: 'center',
    textShadowColor: 'rgba(106, 0, 205, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    width: 300
  },
  introStyleTitle3: {
    color: 'white',
    fontSize: 35,
    fontWeight: 'bold',
    marginTop: 80,
    marginBottom: 0,
    marginLeft: 8,
    marginRight: 30,
    textShadowColor: 'rgba(106, 0, 205, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    width: 300
  },
  introStyleScroll: {
    paddingHorizontal: 150,
    marginTop: 30,
    gap: 15,
  },
  introStyleBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 30,
    marginRight: 15,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  introBubbleEmoji: {
    fontSize: 18,
    marginRight: 10,
  },
  introBubbleText: {
    fontSize: 16,
    fontWeight: '700',
  },
  continueButton: {
    marginTop: 60,
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  finishButton: {
    marginTop: 100,
    width: '55%',
    alignContent: 'center',
    alignSelf: 'center',
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  continueButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingVertical: 15,
    gap: 8,
  },
  continueButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  introCaptionContainer: {
    width: '132%',
    borderRadius: 20,
    overflow: 'hidden',
    marginTop: 32,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: -10
  },
  introCaptionInput: {
    padding: 20,
    fontSize: 26,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    backgroundColor: 'transparent',
  },
  introCaptionStepContainer: {
    marginTop: 0,
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  introCaptionStepContainer2: {
    marginTop: -500,
    width: '100%',
    // backgroundColor: 'gray',
    alignItems: 'center',
    paddingHorizontal: 0,
  },
  linkOptionsContainer: {
    width: '100%',
    marginTop: 40,
    marginBottom: 40,
    gap: 20,
  },
  linkOptionCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  linkOptionGradient: {
    padding: 20,
    alignItems: 'center',
    minHeight: 12,
    justifyContent: 'center',
    alignContent: 'center'
  },
  linkOptionIcon: {
    marginBottom: 15,
    backgroundColor: 'transparent'
  },
  linkOptionTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  linkOptionSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  skipButton: {
    paddingVertical: 15,
    paddingHorizontal: 30,
  },
  skipButtonText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 16,
    textAlign: 'center',
    textDecorationLine: 'underline',
    marginTop: 20
  },
  scanningContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  scanImageContainer: {
    position: 'relative',
    marginBottom: 40,
  },
  scanImage: {
    width: 250,
    height: 320,
    borderRadius: 20,
  },
  scanOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    overflow: 'hidden',
  },
  scanGrid: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
  },
  scanGridLine: {
    position: 'absolute',
    height: 1,
    width: '100%',
    backgroundColor: 'rgba(106, 0, 205, 0.5)',
    top: 0,
  },
  scanLine: {
    position: 'absolute',
    height: 3,
    width: '100%',
    backgroundColor: 'rgba(106, 0, 205, 1)',
    shadowColor: 'rgba(106, 0, 205, 1)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  scanCorner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderColor: 'rgba(106, 0, 205, 1)',
    borderWidth: 2,
  },
  scanCornerTopLeft: {
    top: 10,
    left: 10,
    borderBottomWidth: 0,
    borderRightWidth: 0,
  },
  scanCornerTopRight: {
    top: 10,
    right: 10,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
  },
  scanCornerBottomLeft: {
    bottom: 10,
    left: 10,
    borderTopWidth: 0,
    borderRightWidth: 0,
  },
  scanCornerBottomRight: {
    bottom: 10,
    right: 10,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  scanTextContainer: {
    alignItems: 'center',
  },
  scanText: {
    color: 'rgba(106, 0, 205, 1)',
    fontSize: 20,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  scanSubText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  resultsScrollView: {
    flex: 1,
    width: '100%',
    marginBottom: 20,
  },
  resultsContainer: {
    gap: 15,
  },
  introResultItem: {
    borderRadius: 15,
    overflow: 'hidden',
  },
  introResultContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 30
  },
  introResultImage: {
    width: 60,
    height: 60,
    borderRadius: 10,
    marginRight: 15,
  },
  introResultText: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  introResultTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  introResultSource: {
    color: '#aaa',
    fontSize: 12,
    marginBottom: 2,
  },
  introResultPrice: {
    color: 'rgba(106, 0, 205, 1)',
    fontSize: 12,
    fontWeight: '600',
  },
  postScanActions: {
    width: '100%',
    paddingHorizontal: 20,
  },
  introResultsContainer: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 20,
  },
  testAnimationButton: {
    backgroundColor: 'rgba(255, 165, 0, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 165, 0, 0.5)',
    marginTop: 20,
    alignSelf: 'center',
  },
  testAnimationButtonText: {
    color: 'orange',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  introSearchContainer: {
    width: '200%',
    borderRadius: 20,
    overflow: 'hidden',
    marginTop: 200,
    marginBottom: 20,
    alignSelf: 'center',
    alignContent: 'center',
    alignItems: 'center',
    backgroundColor: 'black'
  },
  introSearchResults: {
    flex: 1,
    maxHeight: 400,
    width: '100%',
  },
  introSearchResultsContainer: {
    padding: 20,
    gap: 15,
    width: '90%',
  },
  introSearchResultItem: {
    borderRadius: 15,
    overflow: 'hidden',
    width: '110%',
  },
  introSearchResultContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 30,
    width: '100%',
  },
  introSearchResultImage: {
    width: 50,
    height: 50,
    borderRadius: 10,
    marginRight: 15,
    backgroundColor: '#333',
  },
  introSearchResultText: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  introSearchResultTitle: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  introSearchResultWebsite: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
  },
  manualSearchActions: {
    flexDirection: 'row',
    width: '100%',
    paddingHorizontal: 20,
    marginTop: 20,
  },
  postOptionsContainer: {
    width: '100%',
    marginTop: 40,
    paddingHorizontal: 20,
  },
  selectedIndicator: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 15,
    padding: 5,
  },
  introCloseButton: {
    position: 'absolute',
    top: 60,
    left: 30,
    zIndex: 1000,
    borderRadius: 20,
    overflow: 'hidden',
  },
  introCloseButtonBlur: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  // Add these to your StyleSheet
  locationOptionCard: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
    marginTop: 20,
    shadowColor: 'rgba(16, 185, 129, 1)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  locationSearchContainer: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  locationSearchInput: {
    flex: 1,
    color: 'white',
    fontSize: 16,
    backgroundColor: 'transparent',
  },
  selectedLocationContainer: {
    width: '100%',
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(106, 0, 205, 0.3)',
  },
  selectedLocationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: 'transparent',
  },
  selectedLocationText: {
    flex: 1,
    color: 'white',
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 10,
  },
  removeLocationButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,0,0,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationActions: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 20,
  },
  selectedLocationDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: 'rgba(106, 0, 205, 0.1)',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(106, 0, 205, 0.3)',
  },
  selectedLocationDisplayText: {
    flex: 1,
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 10,
  },
  addLocationButton: {
    borderRadius: 15,
    overflow: 'hidden',
  },
  addLocationGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    gap: 8,
  },
  addLocationText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  // Add these new styles to your StyleSheet
  locationSearchWrapper: {
    width: '100%',
    position: 'relative',
    zIndex: 1000,
  },
  locationSuggestionsContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    borderRadius: 15,
    overflow: 'hidden',
    marginTop: 5,
    borderWidth: 1,
    borderColor: 'rgba(106, 0, 205, 0.3)',
    maxHeight: 200,
    zIndex: 1001,
  },
  locationSuggestionsScroll: {
    maxHeight: 200,
  },
  locationSuggestionItem: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  locationSuggestionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'transparent',
  },
  locationSuggestionText: {
    flex: 1,
    marginLeft: 10,
    backgroundColor: 'transparent',
  },
  locationSuggestionMain: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  locationSuggestionSecondary: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
  },
  clearSearchButton: {
    padding: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  selectedLocationTextContainer: {
    flex: 1,
    marginLeft: 10,
    backgroundColor: 'transparent',
  },
  selectedLocationSubtext: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    marginTop: 2,
  },
});