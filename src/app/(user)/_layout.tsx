import React, { useCallback, useEffect, useState } from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Link, Stack, Tabs, useFocusEffect } from 'expo-router';
import { StyleSheet, View, Text } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from 'react-native';
import { Entypo, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import UniversalHeader from '../universalHeader';
import { useAuth } from '@/providers/AuthProvider';
import { NotificationService } from '@/api/notificationAPI';
import { Animated } from 'react-native';
import { useNotificationCount } from '@/providers/NotificationCountContext';
// import ProfilePage from './profile/[userId]';

// You can explore the built-in icon families and icons on the web at https://icons.expo.fyi/
function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={28} style={{ marginBottom: -3 }} {...props} />;
}

// const Tab = createBottomTabNavigator();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const { usePathname } = require('expo-router');
  const pathname = usePathname();
  const showHeader = pathname === '/' || pathname === '/weeklyTheme' || pathname === '/snatchCircle';
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const { session } = useAuth();
  const [badgeScale] = useState(new Animated.Value(1));
  const { unreadCount } = useNotificationCount();
  // const showHeader =
  //   pathname === '/homepage' ||
  //   pathname === '/homepage/weeklyTheme' ||
  //   pathname === '/homepage/snatch-circle';

  const fetchUnreadCount = async () => {
    if (!session?.user?.id) return;

    try {
      const count = await NotificationService.getUnreadCount(session.user.id);
      setUnreadNotifications(count);
      console.log('📊 Unread notifications count:', count);
    } catch (error) {
      console.error('❌ Error fetching unread count:', error);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchUnreadCount();
  }, [session?.user?.id]);

  // Real-time updates for notification count
  useEffect(() => {
    if (!session?.user?.id) return;

    const subscription = NotificationService.subscribeToNotifications(
      session.user.id,
      (notification) => {
        console.log('🔔 New notification received:', notification);
        // Increment unread count
        setUnreadNotifications((prev: number) => prev + 1);
      }
    );

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [session?.user?.id]);

  useEffect(() => {
    if (unreadNotifications > 0) {
      Animated.sequence([
        Animated.timing(badgeScale, {
          toValue: 1.2,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(badgeScale, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [unreadNotifications]);

  // Refresh count when tab is focused
  useFocusEffect(
    useCallback(() => {
      fetchUnreadCount();
    }, [session?.user?.id])
  );

  return (
    <>
      {showHeader && <UniversalHeader />}
      <Tabs
        screenOptions={{
          tabBarShowLabel: false,
          tabBarBackground: () => (
            <BlurView
              intensity={45}
              style={{
                ...StyleSheet.absoluteFillObject,
                borderRadius: 36,
                overflow: "hidden",
                backgroundColor: "transparent",
              }}
            />
          ),
          tabBarStyle: {
            position: 'absolute',
            bottom: 35,
            marginHorizontal: '5%',
            height: 71,
            borderRadius: 36,
            backgroundColor: 'transparent',
            borderTopWidth: 0,
            paddingBottom: 0,
            ...styles.shadow,
          },
          tabBarIconStyle: {
            alignItems: 'center',
            justifyContent: 'center',
            //flex: 1,
            top: 15,
          },
        }}>
        <Tabs.Screen
          name="index"
          listeners={({ navigation, route }) => ({
            tabPress: (e) => {
            },
          })}
          options={{
            title: 'For you',
            tabBarIcon: ({ focused }) => (
              <View style={{ alignItems: 'center', justifyContent: 'center', height: 60, width: 60 }}>
                <MaterialCommunityIcons
                  name={focused ? "home" : "home-outline"}
                  color={Colors.light.tint}
                  size={focused ? 47 : 40}
                />
              </View>
            ),
            headerShown: false,
            header: () => (
              <BlurView
                intensity={0}
                tint="dark"
                style={{
                  width: '100%',
                  height: 90,
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  paddingBottom: 10,
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  backgroundColor: 'transparent',
                }}
              >
              </BlurView>
            ),
          }}
        // component={IndexScreen}
        />
        <Tabs.Screen
          name="userlist"
          options={{
            title: 'Userlist',
            tabBarIcon: ({ focused }) => (
              <View style={{ alignItems: 'center', justifyContent: 'center', height: 60, width: 60, }}>
                <FontAwesome5 name="search" color={Colors.light.tint} size={focused ? 37 : 30} />
              </View>
            ),
            headerShown: false,
          }}
        // component={FriendList}
        />
        <Tabs.Screen
          name="takePhoto"
          options={{
            title: 'TakePhoto',
            tabBarIcon: ({ focused }) => (
              <View style={{ alignItems: 'center', justifyContent: 'center', height: 70, width: 70, bottom: 0 }}>
                <Entypo name="circle-with-plus" color={Colors.light.tint} size={70} />
              </View>
            ),
            headerShown: false,
            tabBarStyle: { display: 'none' }, // Hide the tab bar on this screen
          }}
        // component={TakePhoto}
        />
        <Tabs.Screen
          name="wardrobe"
          options={{
            title: 'Wardrobe',
            tabBarIcon: ({ focused }) => (
              <View style={{ alignItems: 'center', justifyContent: 'center', height: 60, width: 60, }}>
                <MaterialCommunityIcons name="wardrobe" color={Colors.light.tint} size={focused ? 37 : 30} />
              </View>
            ),
            headerShown: false,
          }}
        // component={wardrobe}
        />
        <Tabs.Screen
          name="account"
          options={{
            title: 'Account',
            headerShown: false,
            tabBarIcon: ({ focused }) => (
              <View style={{ alignItems: 'center', justifyContent: 'center', height: 60, width: 60, position: 'relative' }}>
                <MaterialCommunityIcons
                  name="account"
                  color={Colors.light.tint}
                  size={focused ? 42 : 35}
                />
                {/* Notification Badge */}
                {unreadCount > 0 && (
                  <View style={styles.notificationBadge}>
                    <Text style={styles.notificationBadgeText}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                )}
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="weeklyTheme"
          options={{
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
            tabBarIcon: ({ focused }) => (
              <View style={{ alignItems: 'center', justifyContent: 'center', height: 60, width: 60 }}>
                <MaterialCommunityIcons
                  name={focused ? "home" : "home-outline"}
                  color={Colors.light.tint}
                  size={focused ? 47 : 40}
                />
              </View>
            ),
            headerShown: false,
            header: () => (
              <BlurView
                intensity={45}
                tint="dark"
                style={{
                  width: '100%',
                  height: 90,
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  paddingBottom: 10,
                  position: 'absolute',
                  top: 0,
                  left: 0,
                }}
              >
              </BlurView>
            ),
          }}
        // component={IndexScreen}
        />
        <Tabs.Screen
          name="snatchCircle"
          options={{
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
            tabBarIcon: ({ focused }) => (
              <View style={{ alignItems: 'center', justifyContent: 'center', height: 60, width: 60 }}>
                <MaterialCommunityIcons
                  name={focused ? "home" : "home-outline"}
                  color={Colors.light.tint}
                  size={focused ? 47 : 40}
                />
              </View>
            ),
            headerShown: false,
            header: () => (
              <BlurView
                intensity={45}
                tint="dark"
                style={{
                  width: '100%',
                  height: 90,
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  paddingBottom: 10,
                  position: 'absolute',
                  top: 0,
                  left: 0,
                }}
              >
              </BlurView>
            ),
          }}
        // component={IndexScreen}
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
  shadow:
  {
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 15,
    textShadowRadius: 4,
    elevation: 10,
  },
  notificationBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#FF3B30', // Red color for notifications
    borderRadius: 10,
    minWidth: 17,
    height: 17,
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: 'white',
  },
  notificationBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
})
