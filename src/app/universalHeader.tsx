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

const { width } = Dimensions.get('window');

// Animated Tab Component
const AnimatedTab = ({ 
    title, 
    isActive,
    onPress, 
    index } : {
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
      damping: 15,
      stiffness: 200,
    });
    opacity.value = withTiming(isActive ? 1 : 0.7, { duration: 200 });
    indicatorWidth.value = withSpring(isActive ? 1 : 0, {
      damping: 20,
      stiffness: 300,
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
        marginHorizontal: 8,
        paddingHorizontal: 16,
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
            fontSize: 20,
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
            shadowOffset: { width: 0, height: 1},
            shadowOpacity: 0.6,
            shadowRadius: 4,
          },
          animatedIndicatorStyle
        ]} />
      </Animated.View>
    </TouchableOpacity>
  );
};

// Floating particles background
const FloatingParticle = ({ index } : {index: number}) => {
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    const animateParticle = () => {
      translateY.value = withTiming(
        -50 + Math.random() * 100,
        { duration: 3000 + Math.random() * 2000 }
      );
      translateX.value = withTiming(
        -20 + Math.random() * 40,
        { duration: 4000 + Math.random() * 2000 }
      );
      opacity.value = withTiming(
        0.2 + Math.random() * 0.3,
        { duration: 2000 }
      );
    };

    animateParticle();
    const interval = setInterval(animateParticle, 5000);
    return () => clearInterval(interval);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value }
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[
      {
        position: 'absolute',
        left: `${20 + index * 15}%`,
        top: `${30 + index * 10}%`,
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#c93bfc',
      },
      animatedStyle
    ]} />
  );
};

export default function UniversalHeader() {
    const router = useRouter();
    const pathname = usePathname();
    const scrollX = useSharedValue(0);

    const isForYou = pathname === '/';
    const isWeeklyTheme = pathname === '/weeklyTheme';
    const isCircle = pathname === '/snatchCircle';

    const tabs = [
        { title: 'For You', route: '/', isActive: isForYou },
        { title: 'Weekly Theme', route: '/weeklyTheme', isActive: isWeeklyTheme },
        { title: 'Snatch Circle', route: '/snatchCircle', isActive: isCircle },
    ];

    const scrollHandler = useAnimatedScrollHandler((event) => {
        scrollX.value = event.contentOffset.x;
    });

    const headerBackgroundStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: -scrollX.value * 0.1 }],
    }));

    return (
        <View style={{
            width: '100%',
            height: 110,
            paddingTop: 50, 
            paddingHorizontal: 16,
            position: 'absolute',
            top: 0,
            left: 0,
            zIndex: 10,
            overflow: 'hidden',
            
        }}>
            {/* Animated Background */}
            <Animated.View style={[
                {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                },
                headerBackgroundStyle
            ]}>
                <LinearGradient
                    colors={[
                        'rgba(137, 0, 185, 0.3)',
                        'rgba(201, 59, 252, 0.2)',
                        'transparent'
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                        flex: 1,
                        borderBottomLeftRadius: 20,
                        borderBottomRightRadius: 20,
                    }}
                />
                
                {/* Floating particles */}
                {Array.from({ length: 8 }, (_, i) => (
                    <FloatingParticle key={i} index={i} />
                ))}
            </Animated.View>

            <BlurView 
                intensity={50} 
                tint="dark" 
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    borderBottomLeftRadius: 20,
                    borderBottomRightRadius: 20,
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
                style={{ flex: 1 }}
            >
                {tabs.map((tab, index) => (
                    <AnimatedTab
                        key={tab.route}
                        title={tab.title}
                        isActive={tab.isActive}
                        onPress={() => router.push(tab.route as any)}
                        index={index}
                    />
                ))}
            </Animated.ScrollView>

            {/* Bottom border glow */}
            <View style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: 2,
                backgroundColor: '#c93bfc',
                opacity: 0.2,
                shadowColor: '#c93bfc',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.6,
                shadowRadius: 8,
            }} />
        </View>
    );
}