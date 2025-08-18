import React, { useCallback, useEffect, useState } from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Link, Stack, Tabs, useFocusEffect } from 'expo-router';
import { StyleSheet, View, Text, Pressable, Image } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  withTiming,
  interpolateColor,
  interpolate,
  withSequence
} from 'react-native-reanimated';

import Colors from '@/constants/Colors';
import { useColorScheme } from 'react-native';
import { AntDesign, Entypo, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import UniversalHeader from '../universalHeader';
import { useAuth } from '@/providers/AuthProvider';
import { NotificationService } from '@/api/notificationAPI';
import { useNotificationCount } from '@/providers/NotificationCountContext';
import { Icon } from 'react-native-elements';

// Animated Tab Icon Component
const AnimatedTabIcon = ({ focused, icon, badge = 0 } : {focused: boolean, icon: React.ReactNode, badge: number}) => {
  const scale = useSharedValue(focused ? 1 : 0.85);
  const translateY = useSharedValue(focused ? -8 : 0);
  const glowOpacity = useSharedValue(focused ? 1 : 0);
  const badgeScale = useSharedValue(badge > 0 ? 1 : 0);

  useEffect(() => {
    scale.value = withSpring(focused ? 1 : 0.85, {
      damping: 15,
      stiffness: 200,
    });
    translateY.value = withSpring(focused ? -8 : 0, {
      damping: 20,
      stiffness: 300,
    });
    glowOpacity.value = withTiming(focused ? 1 : 0, { duration: 300 });
    badgeScale.value = withSpring(badge > 0 ? 1 : 0, {
      damping: 15,
      stiffness: 200,
    });
  }, [focused, badge]);

  const animatedIconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateY: translateY.value }
    ],
  }));

  const animatedGlowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: interpolate(glowOpacity.value, [0, 1], [0.8, 1]) }],
  }));

  const animatedBadgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  return (
    <View style={styles.iconContainer}>
      {/* Glow effect */}
      <Animated.View style={[styles.glowEffect, animatedGlowStyle]} />
      
      {/* Icon */}
      <Animated.View style={animatedIconStyle}>
        {icon}
      </Animated.View>
      
      {/* Badge */}
      {badge > 0 && (
        <Animated.View style={[styles.modernBadge, animatedBadgeStyle]}>
          <Text style={styles.badgeText}>
            {badge > 99 ? '99+' : badge}
          </Text>
        </Animated.View>
      )}
    </View>
  );
};

// Center Button Component
const CenterButton = ({ focused, onPress } : {focused: boolean, onPress: () => void}) => {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  const handlePress = () => {
    scale.value = withSequence(
      withTiming(0.9, { duration: 100 }),
      withTiming(1, { duration: 100 })
    );
    rotate.value = withTiming(rotate.value + 180, { duration: 300 });
    onPress();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${rotate.value}deg` }
    ],
  }));

  return (
    <Pressable onPress={handlePress} style={styles.centerButtonContainer}>
      <Animated.View style={[styles.centerButton, animatedStyle]}>
        <LinearGradient
          colors={['#8900b9', '#c93bfc', '#e052fc']}
          style={styles.centerButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Entypo name="plus" color="#fff" size={32} />
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
};

// Custom Tab Bar Component
const CustomTabBar = ({ state, descriptors, navigation } : {state: any, descriptors: any, navigation: any}) => {
  const { unreadCount } = useNotificationCount();

  return (
    <View style={styles.tabBarContainer}>
      <BlurView intensity={80} tint="dark" style={styles.tabBarBlur}>
        <LinearGradient
          colors={[
            'rgba(137, 0, 185, 0.15)',
            'rgba(201, 59, 252, 0.1)',
            'rgba(0, 0, 0, 0.2)'
          ]}
          style={StyleSheet.absoluteFillObject}
        />
        
        <View style={styles.tabBarContent}>
          {state.routes.map((route:any, index:any) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            // Tab icons configuration
            const getTabIcon = () => {
              switch (route.name) {
              case 'index':
                return (
                  <MaterialCommunityIcons
                    name={isFocused ? "home" : "home-outline"}
                    color={isFocused ? '#fff' : Colors.light.tint}
                    size={40}
                  />
                );
                case 'userlist':
                  return (
                    <FontAwesome5 
                      name="search" 
                      color={isFocused ? '#fff' : Colors.light.tint} 
                      size={isFocused ? 32 : 32}

                    />
                  );
                case 'takePhoto':
                  return <CenterButton focused={isFocused} onPress={onPress} />;
                case 'wardrobe':
                  return (
                    <MaterialCommunityIcons 
                      name="wardrobe" 
                      color={isFocused ? '#fff' : Colors.light.tint} 
                      size={isFocused ? 32 : 32}
                    />
                  );
                case 'account':
                  return (
                    <MaterialCommunityIcons
                      name="account"
                      color={isFocused ? '#fff' : Colors.light.tint}
                      size={isFocused ? 40 : 40}
                    />
                  );
                default:
                  return <AntDesign name='question' size={isFocused ? 26 : 22} />;
              }
            };

            // Skip hidden tabs
            if (options.tabBarButton === null || options.tabBarItemStyle?.display === 'none') {
              return null;
            }

            // Handle center button differently
            if (route.name === 'takePhoto') {
              return (
                <View key={route.name} style={styles.centerTabContainer}>
                  {getTabIcon()}
                </View>
              );
            }

            return (
              <Pressable
                key={route.name}
                onPress={onPress}
                style={styles.tabButton}
              >
                <AnimatedTabIcon
                  focused={isFocused}
                  icon={getTabIcon()}
                  badge={route.name === 'account' ? unreadCount : 0}/>
              </Pressable>
            );
          })}
        </View>
      </BlurView>
    </View>
  );
};

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { usePathname } = require('expo-router');
  const pathname = usePathname();
  const showHeader = pathname === '/' || pathname === '/weeklyTheme' || pathname === '/snatchCircle';
  const { session } = useAuth();
  const { unreadCount } = useNotificationCount();

  return (
    <>
      {showHeader && <UniversalHeader />}
      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="userlist" />
        <Tabs.Screen 
          name="takePhoto"
          options={{
            tabBarStyle: { display: 'none' },
          }}
        />
        <Tabs.Screen name="wardrobe" />
        <Tabs.Screen name="account" />
        <Tabs.Screen
          name="weeklyTheme"
          options={{
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
          }}
        />
        <Tabs.Screen
          name="snatchCircle"
          options={{
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
          }}
        />
        <Tabs.Screen
          name="compatibility/[userId1]/[userId2]"
          options={{
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
            headerShown: true,
          }}
        />
      </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    height: 75,
    borderRadius: 40,
    overflow: 'hidden',
  },
  tabBarBlur: {
    flex: 1,
    borderRadius: 40,
  },
  tabBarContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 15,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  iconContainer: {
    width: 55,
    height: 55,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glowEffect: {
    position: 'absolute',
    bottom: 10,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(201, 59, 252, 0.2)',
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 8,
  },
  centerTabContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerButton: {
    width: 65,
    height: 65,
    borderRadius: 32,
    overflow: 'hidden',
    elevation: 12,
    shadowColor: '#8900b9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  centerButtonGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modernBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: '#FF3B30',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
});