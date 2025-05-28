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
import TabTwoScreen from './two';
import wardrobe from './wardrobe';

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
        tabBarStyle:
        {
          position: 'absolute',
          bottom: 35,
          left: 30,
          right: 30,
          backgroundColor: isDarkMode ? '#222' : '#fff',
          borderRadius: 35,
          height: 70,
          width:"100%",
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
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <View style={{alignItems: 'center',justifyContent: 'center', height: 60, width: 60,}}>
              <MaterialCommunityIcons name="home" color={Colors.light.tint} size={35}/>
            </View>
          ),
          headerShown: false,
        }}
        component={IndexScreen}
      />  
      <Tab.Screen
        name="friendlist"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <View style={{alignItems: 'center',justifyContent: 'center', height: 60, width: 60,}}>
              <FontAwesome5 name="user-friends" color={Colors.light.tint} size={35}/>
            </View>
          ),
          headerShown: false,
        }}
        component={IndexScreen}
      />  
      <Tab.Screen
        name="post"
        options={{
          title: 'Account',
          tabBarIcon: ({ focused }) => (
            <View style={{alignItems: 'center',justifyContent: 'center', height: 70, width: 70,bottom:35, shadowColor: "#8900b9",shadowOffset: { width: 0, height: 7 },shadowOpacity: 0.55,elevation: 2,}}>
              <Entypo name="circle-with-plus" color={Colors.light.tint} size={75}/>
            </View>
          ),
        }}
        component={TabTwoScreen}
      />
      <Tab.Screen
        name="wardrobe"
        options={{
          title: 'Wardrobe',
          tabBarIcon: ({ focused }) => (
            <View style={{alignItems: 'center',justifyContent: 'center', height: 60, width: 60,}}>
              <MaterialCommunityIcons name="wardrobe" color={Colors.light.tint} size={35}/>
            </View>
          ),
          headerShown: false,
        }}
        component={wardrobe}
      />
      <Tab.Screen
        name="two"
        options={{
          title: 'Account',
          tabBarIcon: ({ focused }) => (
            <View style={{alignItems: 'center',justifyContent: 'center', height: 60, width: 60,}}>
              <MaterialCommunityIcons name="account" color={Colors.light.tint} size={35}/>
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
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    textShadowRadius: 5.5,
    elevation: 10,
  }
})
