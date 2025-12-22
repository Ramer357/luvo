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
    const resetSession = () => {
        setSession(null);
    }
    const loadUserProfile = async (userId: string) => {
        setLoading(true);
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();
        setProfile(data || null);
        setLoading(false);
    }

    useEffect(() => {
        const initializeAuth = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                setSession(session);
                if (session?.user.id) {
                    loadUserProfile(session.user.id);
                }
                // Don't navigate here - let index.tsx handle initial navigation

            } catch (error) {
                console.error('Error initializing auth:', error);
            } finally {
                setLoading(false);
            }
        };

        initializeAuth();

        // Listen for auth state changes (sign in, sign out, token refresh)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('Auth state changed:', event);

            setSession(session);

            if (session?.user.id) {
                // Load the new user's profile
                await loadUserProfile(session.user.id);
            } else {
                // Clear profile when signed out
                setProfile(null);
            }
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