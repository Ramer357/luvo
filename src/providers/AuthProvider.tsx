import { View, Text } from 'react-native'
import React, { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react'
import { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { Tables } from '@/types/database.types'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'
type AuthData = {
    session: Session | null,
    isAdmin: boolean,
    loading: boolean,
    profile: Profile | null,
}

const AuthContext = createContext<AuthData>({
    session: null,
    isAdmin: false,
    loading: false,
    profile: null,
})

type Profile = Tables<'profiles'>;

export default function AuthProvider({ children }: PropsWithChildren) {
    const [session, setSession] = useState<Session | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const loadingProfileRef = React.useRef(false);

    const resetSession = () => {
        setSession(null);
    }

    const loadUserProfile = async (userId: string) => {
        // Prevent concurrent profile loads
        if (loadingProfileRef.current) {
            console.log('⏭️ Profile already loading, skipping...');
            return;
        }

        console.log('📥 Loading profile for user:', userId);
        loadingProfileRef.current = true;
        setLoading(true);
        try {
            // Add timeout to prevent infinite hanging
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Profile load timeout')), 10000)
            );

            const fetchPromise = supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            console.log('⏳ Fetching profile from database...');
            const { data, error } = await Promise.race([fetchPromise, timeoutPromise]) as any;
            console.log('📦 Database response received');

            if (error) {
                console.error('❌ Error loading profile:', error);
                setProfile(null);
            } else {
                console.log('✅ Profile loaded:', data?.username);
                setProfile(data || null);
            }
        } catch (error) {
            console.error('❌ Exception loading profile:', error);
            setProfile(null);
        } finally {
            loadingProfileRef.current = false;
            setLoading(false);
            console.log('✅ Loading complete');
        }
    }

    useEffect(() => {
        let isInitializing = true;

        const initializeAuth = async () => {
            console.log('🔄 Starting auth initialization...');
            setLoading(true);
            try {
                const { data: { session } } = await supabase.auth.getSession();
                console.log('📱 Got session:', !!session, 'User ID:', session?.user?.id);
                setSession(session);
                if (session?.user.id) {
                    console.log('👤 Loading user profile...');
                    await loadUserProfile(session.user.id);
                    console.log('✅ Profile loaded successfully');
                } else {
                    // No session, so stop loading
                    console.log('❌ No session found');
                    setLoading(false);
                }
                // Don't navigate here - let index.tsx handle initial navigation

            } catch (error) {
                console.error('❌ Error initializing auth:', error);
                setLoading(false);
            } finally {
                // Mark initialization as complete
                isInitializing = false;
            }
        };

        initializeAuth();

        // Listen for auth state changes (sign in, sign out, token refresh)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('🔔 Auth state changed:', event, 'Session:', !!session, 'User ID:', session?.user?.id);

            // Skip profile loading during initial app load - let initializeAuth handle it
            if (isInitializing) {
                console.log('⏭️ Skipping auth state change during initialization');
                setSession(session);
                return;
            }

            setSession(session);

            // Handle different auth events ONLY after initialization
            if (event === 'SIGNED_IN' && session?.user.id) {
                // New sign in - load the user's profile
                console.log('👤 Loading profile for signed in user');
                await loadUserProfile(session.user.id);
            } else if (event === 'SIGNED_OUT') {
                // Clear profile when signed out
                console.log('🚪 User signed out, clearing profile');
                setProfile(null);
                setLoading(false);
            }
            // TOKEN_REFRESHED events are ignored - we keep existing profile data
        });

        // Cleanup subscription on unmount
        return () => {
            subscription.unsubscribe();
        };
    }, []);

    return (
        <AuthContext.Provider value={{ session, profile, isAdmin: profile?.group === 'ADMIN' ? true : false, loading }}>{children}</AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)