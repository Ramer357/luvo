import { View, Text, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter, usePathname } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolateColor,
  runOnJS,
  useAnimatedScrollHandler
} from 'react-native-reanimated';
import { useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { useRef } from 'react';
import * as Device from 'expo-device';
const { width } = Dimensions.get('window');

// Animated Tab Component
const AnimatedTab = ({
  title,
  isActive,
  onPress,
  index }: {
    title: string,
    isActive: boolean,
    onPress: () => void,
    index: number
  }) => {
  const scale = useSharedValue(isActive ? 1 : 0.9);
  const opacity = useSharedValue(isActive ? 1 : 0.7);
  const indicatorWidth = useSharedValue(isActive ? 1 : 0);


  useEffect(() => {
    scale.value = withSpring(isActive ? 1 : 0.9, {
      damping: 50,
      stiffness: 200,
    });
    opacity.value = withTiming(isActive ? 1 : 0.7, { duration: 50 });
    indicatorWidth.value = withSpring(isActive ? 1 : 0, {
      damping: 100,
      stiffness: 500,
    });
  }, [isActive]);

  const animatedTextStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const animatedIndicatorStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: indicatorWidth.value }],
  }));

  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        marginHorizontal: 5,
        paddingHorizontal: 5,
        paddingVertical: 8,
      }}
    >
      <Animated.View style={[
        {
          borderRadius: 20,
          paddingHorizontal: 8,
          paddingVertical: 4,
        },
      ]}>
        <Animated.Text style={[
          {
            color: 'white',
            fontSize: 25,
            fontWeight: '600',
            textAlign: 'center',
            textShadowColor: 'rgba(0, 0, 0, 0.3)',
            textShadowOffset: { width: 1, height: 1 },
            textShadowRadius: 3,
          },
          animatedTextStyle
        ]}>
          {title}
        </Animated.Text>

        {/* Active indicator */}
        <Animated.View style={[
          {
            height: 3,
            backgroundColor: '#ffffffff',
            borderRadius: 2,
            marginTop: 4,
            shadowColor: '#ffffffff',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.6,
            shadowRadius: 4,
          },
          animatedIndicatorStyle
        ]} />
      </Animated.View>
    </TouchableOpacity>
  );
};


export default function UniversalHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const scrollX = useSharedValue(0);

  const isForYou = pathname === '/';
  const isOOTD = pathname === '/ootd';
  const isWeeklyTheme = pathname === '/weeklyTheme';
  const isCircle = pathname === '/snatchCircle';
  const isVault = pathname === '/theVault';

  const tabs = [
    { title: 'For You', route: '/', isActive: isForYou },
    { title: 'OOTD', route: '/ootd', isActive: isOOTD },
    // { title: 'Outfit Clash', route: '/weeklyTheme', isActive: isWeeklyTheme },
    // { title: 'The Vault', route: '/theVault', isActive: isVault },
    // { title: 'Friends Circle', route: '/snatchCircle', isActive: isCircle },
  ];

  const lastHapticX = useSharedValue(0);
  const TAB_WIDTH = 20; // approximate width of one tab
  const lastTabIndex = useRef(0);

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x;

    const currentIndex = Math.round(event.contentOffset.x / TAB_WIDTH);

    if (currentIndex !== lastTabIndex.current) {
      lastTabIndex.current = currentIndex;
      // Run haptic feedback on JS thread
      runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
    }
  });

  const headerBackgroundStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -scrollX.value * 0.1 }],
  }));

  return (
    <View style={[{
      width: '100%',
      height: 110,
      paddingTop: 50,
      paddingHorizontal: 0,
      position: 'absolute',
      backgroundColor: 'transparent',
      left: 0,
      zIndex: 10,
      overflow: 'hidden',
    }, (Device.deviceType === Device.DeviceType.TABLET) ? {bottom: 0, paddingTop: 0, height: 100} : {top: 0}]}>
      <BlurView
        intensity={20}
        tint="dark"
        style={{
          position: 'absolute',
          backgroundColor: 'transparent',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          borderBottomLeftRadius: 20,
          borderBottomRightRadius: 20,
        }}
      />

      {/* Left shadow */}
      <LinearGradient
        colors={['rgba(0,0,0,0.7)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 70,
          zIndex: 20,
        }}
      />

      {/* Right shadow */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.7)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: 70,
          zIndex: 20,
        }}
      />

      {/* Content */}
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={{
          alignItems: 'center',
          paddingHorizontal: 20,
          justifyContent: 'center',
          flexGrow: 1,
        }}
        style={{ flex: 1, backgroundColor: 'transparent' }}
      >
        {tabs.map((tab, index) => (
          <AnimatedTab
            key={tab.route}
            title={tab.title}
            isActive={tab.isActive}
            onPress={() => router.replace(tab.route as any)}
            index={index}
          />
        ))}
      </Animated.ScrollView>
    </View>
  );
}