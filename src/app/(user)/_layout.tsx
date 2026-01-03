import React, { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  withSequence
} from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';
import Colors from '@/constants/Colors';
import { useColorScheme } from 'react-native';
import { AntDesign, Entypo, FontAwesome5, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import UniversalHeader from '../universalHeader';
import { useAuth } from '@/providers/AuthProvider';
import { NotificationService } from '@/api/notificationAPI';
import { useNotificationCount } from '@/providers/NotificationCountContext';
import HomeFillIcon from '@/constants/home-fill-icon';
import HomeOutlineIcon from '@/constants/home-outline-icon';
import {NativeTabs, Icon, Label, Badge, VectorIcon} from 'expo-router/unstable-native-tabs'


// // Animated Tab Icon Component
// const AnimatedTabIcon = ({ focused, icon, badge = 0 }: { focused: boolean, icon: React.ReactNode, badge: number }) => {
//   const scale = useSharedValue(focused ? 1 : 0.85);
//   const translateY = useSharedValue(focused ? -3 : 0);
//   const glowOpacity = useSharedValue(focused ? 1 : 0);
//   const badgeScale = useSharedValue(badge > 0 ? 1 : 0);

//   useEffect(() => {
//     scale.value = withSpring(focused ? 1 : 0.85, {
//       damping: 100,
//       velocity: 3,
//       stiffness: 1000,
//     });
//     translateY.value = withSpring(focused ? -3 : 0, {
//       damping: 20,
//       stiffness: 300,
//     });
//     badgeScale.value = withSpring(badge > 0 ? 1 : 0, {
//       damping: 15,
//       stiffness: 200,
//     });
//   }, [focused, badge]);

//   const animatedIconStyle = useAnimatedStyle(() => ({
//     transform: [
//       { scale: scale.value },
//       { translateY: translateY.value }
//     ],
//   }));

//   const animatedBadgeStyle = useAnimatedStyle(() => ({
//     transform: [{ scale: badgeScale.value }],
//   }));

//   return (
//     <View style={styles.iconContainer}>

//       {/* Icon */}
//       <Animated.View style={animatedIconStyle}>
//         {icon}
//       </Animated.View>

//       {/* Badge */}
//       {badge > 0 && (
//         <Animated.View style={[styles.modernBadge, animatedBadgeStyle]}>
//           <Text style={styles.badgeText}>
//             {badge > 99 ? '99+' : badge}
//           </Text>
//         </Animated.View>
//       )}
//     </View>
//   );
// };

// Center Button Component
// const CenterButton = ({ focused, onPress }: { focused: boolean, onPress: () => void }) => {
//   const scale = useSharedValue(1);
//   const rotate = useSharedValue(0);

//   const handlePress = () => {
//     scale.value = withSequence(
//       withTiming(0.9, { duration: 100 }),
//       withTiming(1, { duration: 100 })
//     );
//     rotate.value = withTiming(rotate.value + 180, { duration: 300 });
//     onPress();
//   };

//   const animatedStyle = useAnimatedStyle(() => ({
//     transform: [
//       { scale: scale.value },
//       { rotate: `${rotate.value}deg` }
//     ],
//   }));

//   return (
//     <Pressable onPress={handlePress} style={styles.centerButtonContainer}>
//       <Animated.View style={[styles.centerButton, animatedStyle]}>
//         <Entypo name="plus" color="#fff" size={32} />
//       </Animated.View>
//     </Pressable>
//   );
// };

// Custom Tab Bar Component
// const CustomTabBar = ({ state, descriptors, navigation }: { state: any, descriptors: any, navigation: any }) => {
//   const { unreadCount } = useNotificationCount();

//   return (
//     <View style={styles.tabBarContainer}>
//       <BlurView intensity={70} tint="dark" style={styles.tabBarBlur}>
//         <LinearGradient
//           colors={[
//             'rgba(137, 0, 185, 0.15)',
//             'rgba(201, 59, 252, 0.1)',
//             'rgba(0, 0, 0, 0.2)'
//           ]}
//           style={StyleSheet.absoluteFillObject}
//         />

//         <View style={styles.tabBarContent}>
//           {state.routes.map((route: any, index: any) => {
//             const { options } = descriptors[route.key];
//             const isFocused = state.index === index;

//             const onPress = () => {
//               const event = navigation.emit({
//                 type: 'tabPress',
//                 target: route.key,
//                 canPreventDefault: true,
//               });

//               if (!isFocused && !event.defaultPrevented) {
//                 navigation.navigate(route.name);
//               }
//             };

//             // Tab icons configuration
//             const getTabIcon = () => {
//               switch (route.name) {
//                 case 'index':
//                   return (
//                     isFocused ? (<HomeFillIcon size={32}/> ) : 
//                     (<HomeOutlineIcon size={32} />

//                     )
//                   );
//                 case 'discovery':
//                   return (
//                     <FontAwesome5
//                       name="search"
//                       color={isFocused ? '#fff' : "rgba(106, 0, 205, 1)"}
//                       size={isFocused ? 32 : 32}

//                     />
//                   );
//                 case 'takePhoto':
//                   return <CenterButton focused={isFocused} onPress={onPress} />;
//                 case 'wardrobe':
//                   return (
//                     <MaterialCommunityIcons
//                       name="wardrobe"
//                       color={isFocused ? '#fff' : "rgba(106, 0, 205, 1)"}
//                       size={isFocused ? 32 : 32}
//                     />
//                   );
//                 case 'account':
//                   return (
//                     <MaterialCommunityIcons
//                       name="account"
//                       color={isFocused ? '#fff' : "rgba(106, 0, 205, 1)"}
//                       size={isFocused ? 40 : 40}
//                     />
//                   );
//                 default:
//                   return <AntDesign name='question' size={isFocused ? 26 : 22} />;
//               }
//             };

//             // Skip hidden tabs
//             if (options.tabBarButton === null || options.tabBarItemStyle?.display === 'none') {
//               return null;
//             }

//             // Handle center button differently
//             if (route.name === 'takePhoto') {
//               return (
//                 <View key={route.name} style={styles.centerTabContainer}>
//                   {getTabIcon()}
//                 </View>
//               );
//             }

//             return (
//               <Pressable
//                 key={route.name}
//                 onPress={onPress}
//                 style={styles.tabButton}
//               >
//                 <AnimatedTabIcon
//                   focused={isFocused}
//                   icon={getTabIcon()}
//                   badge={route.name === 'account' ? unreadCount : 0} />
//               </Pressable>
//             );
//           })}
//         </View>
//       </BlurView>
//     </View>
//   );
// };

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { usePathname } = require('expo-router');
  const pathname = usePathname();
  const showHeader = pathname === '/' || pathname === '/weeklyTheme' || pathname === '/snatchCircle';
  const showTabBar = pathname !== '/takePhoto';
  const { session } = useAuth();
  const { unreadCount } = useNotificationCount();
  const hideTabBar = pathname === '/takePhoto';
  return (
    <>
      {showHeader && <UniversalHeader />}
      <NativeTabs>
        <NativeTabs.Trigger name='(home)'>
          <Label>Home</Label>
          <Icon sf={{default:'house', selected: 'house.fill'}} selectedColor={Colors.light.tint} />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name='discovery' hidden={hideTabBar}>
          <Label>Discover</Label>
          <Icon sf={"magnifyingglass"} selectedColor={Colors.light.tint} />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name='takePhoto' role='search'>
          <Label>Post</Label>
          <Icon sf={"camera"} selectedColor={Colors.light.tint} />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name='wardrobe' hidden={hideTabBar}>
          <Label>Wardrobe</Label>
          <Icon sf={{default: "book", selected: "book.fill"}} selectedColor={Colors.light.tint} />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name='account' hidden={hideTabBar}>
          <Label>Profile</Label>

          {unreadCount > 0 && 
            (
              <Badge>{unreadCount > 99 ? '99+' : unreadCount.toString()}</Badge>
            )
          }
          
          <Icon sf={{default: "person", selected: 'person.fill'}} selectedColor={Colors.light.tint} />
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
  // return (
  //   <>
  //     {showHeader && <UniversalHeader />}
  //     <Tabs
  //       tabBar={(props) => showTabBar ? <CustomTabBar {...props} /> : null}
  //       screenOptions={{
  //         headerShown: false,
  //       }}
  //     >
  //       <Tabs.Screen name="index" />
  //       <Tabs.Screen name="discovery" />
  //       <Tabs.Screen
  //         name="takePhoto"
  //         options={{
  //           tabBarStyle: { display: 'none' },
  //         }}
  //       />
  //       <Tabs.Screen name="wardrobe" />
  //       <Tabs.Screen name="account" />
  //       <Tabs.Screen
  //         name="weeklyTheme"
  //         options={{
  //           tabBarButton: () => null,
  //           tabBarItemStyle: { display: 'none' },
  //         }}
  //       />
  //       <Tabs.Screen
  //         name="theVault"
  //         options={{
  //           tabBarButton: () => null,
  //           tabBarItemStyle: { display: 'none' },
  //         }}
  //       />
  //       <Tabs.Screen
  //         name="[id]"
  //         options={{
  //           tabBarButton: () => null,
  //           tabBarItemStyle: { display: 'none' },
  //         }}
  //       />
  //       <Tabs.Screen
  //         name="snatchCircle"
  //         options={{
  //           tabBarButton: () => null,
  //           tabBarItemStyle: { display: 'none' },
  //         }}
  //       />
  //       <Tabs.Screen
  //         name="compatibility/[userId1]/[userId2]"
  //         options={{
  //           tabBarButton: () => null,
  //           tabBarItemStyle: { display: 'none' },
  //           headerShown: true,
  //         }}
  //       />
  //       <Tabs.Screen
  //         name="u/[username]"
  //         options={{
  //           tabBarButton: () => null,
  //           tabBarItemStyle: { display: 'none' },
  //           headerShown: false,
  //         }}
  //       />
  //     </Tabs>
  //   </>
  // );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    height: 60,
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
    justifyContent: 'center',
    paddingHorizontal: 15,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  iconContainer: {
    width: 45,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glowEffect: {
    position: 'absolute',
    bottom: 5,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(201, 59, 252, 0.2)',
    shadowColor: "rgba(106, 0, 205, 1)",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 8,
  },
  centerTabContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 9,
  },
  centerButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerButton:{

  },
  modernBadge: {
    position: 'absolute',
    top: 6,
    right: 5,
    backgroundColor: '#FF3B30',
    borderRadius: 12,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
});