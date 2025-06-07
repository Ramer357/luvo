import React from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Link, Tabs } from 'expo-router';
import { Pressable, StyleSheet, View, Text } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from '@components/useColorScheme';
import { useClientOnlyValue } from '@components/useClientOnlyValue';
import { Entypo, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import IndexScreen from './index';
import TabTwoScreen from './account';
import wardrobe from './wardrobe';
import Post from '../post';
import FriendList from './friendlist';
import TakePhoto from './takePhoto';
import { BlurView } from 'expo-blur';
// import ProfilePage from './profile/[userId]';

// You can explore the built-in icon families and icons on the web at https://icons.expo.fyi/
function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={28} style={{ marginBottom: -3 }} {...props} />;
}

const Tab = createBottomTabNavigator();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  return (
    <Tab.Navigator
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
        tabBarStyle:
        {
          position: 'absolute',
          bottom: 35,
          left: 30,
          right: 30,
          borderRadius: 36,
          height: 71,
          width: "100%",
          borderTopWidth: 0,
          ...styles.shadow
        },
        tabBarIconStyle: {
          alignItems: 'center',
          justifyContent: 'center',
          //flex: 1,
          top: 15,
        },
      }}>
      <Tab.Screen
        name="index"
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
          headerShown: true,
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
              <Text style={{
                color: 'white',
                fontSize: 28,
                fontWeight: 'bold',
                letterSpacing: 1,
              }}>
                For you
              </Text>
            </BlurView>
          ),
        }}
        component={IndexScreen}
      />
      <Tab.Screen
        name="profile"
        options={{
          title: 'Friendlist',
          tabBarIcon: ({ focused }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center', height: 60, width: 60, }}>
              <FontAwesome5 name="search" color={Colors.light.tint} size={focused ? 37 : 30} />
            </View>
          ),
          headerShown: false,
        }}
        component={FriendList}
      />
      <Tab.Screen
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
        component={TakePhoto}
      />
      <Tab.Screen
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
        component={wardrobe}
      />
      <Tab.Screen
        name="account"
        options={{
          title: 'Account',
          headerShown: false,
          tabBarIcon: ({ focused }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center', height: 60, width: 60, }}>
              <MaterialCommunityIcons name="account" color={Colors.light.tint} size={focused ? 42 : 35} />
            </View>
          ),
        }}
        component={TabTwoScreen}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  shadow:
  {
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    textShadowRadius: 5.5,
    elevation: 10,
  }
})
