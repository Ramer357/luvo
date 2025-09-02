import { Redirect, router, Stack } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { ActivityIndicator } from 'react-native';
import { View } from '@/components/Themed';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function AdminLayout() {
  const { session, loading, isAdmin } = useAuth();
//   const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  if (loading || isAdmin === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#8900b9" />
      </View>
    );
  }

  if (!isAdmin) {
    return <Redirect href="/(user)" />;
  }

  return (
    <Stack>
      <Stack.Screen 
        name="index" 
        options={{ 
          title: 'Admin Dashboard',
          headerShown: false,
        }} 
      />
      <Stack.Screen 
        name="theme-votes" 
        options={{ 
          title: 'Theme Votes',
          headerShown: false,
        }} 
      />
      <Stack.Screen 
        name="theme-proposals" 
        options={{ 
          title: 'Theme Proposals',
          headerShown: false,
        }} 
      />
      <Stack.Screen 
        name="user-management" 
        options={{ 
          title: 'User Management',
          headerShown: false,
        }} 
      />
      <Stack.Screen 
        name="propose-theme" 
        options={{ 
          title: 'Propose Theme',
          headerShown: false,
        }} 
      />
    </Stack>
  );
}