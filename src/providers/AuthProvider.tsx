import { View, Text } from 'react-native'
import React, { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react'
import { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

type AuthData= {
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

type Profile = {
    group: string,
    username: string,
    avatar_url: string,
    display_name: string,
}

export default function AuthProvider({children} : PropsWithChildren){
    const [session, setSession] = useState<Session | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState<boolean>(false);

    const loadUserProfile = async (userId : string) => {
        setLoading(true);
        const {data, error} = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();
        setProfile(data || null);
        setLoading(false);
    }

    useEffect(() => {
        const fetchSession = async() => {
            setLoading(true);
            const {data:{session}, error} = await supabase.auth.getSession();
            setSession(session);
            if(session){
                loadUserProfile(session.user.id);
            }
            setLoading(false);
        }
        fetchSession();

        const {data:subscription} = supabase.auth.onAuthStateChange(async(_event, session) => {
            setSession(session);
            if(session?.user.id){
                await loadUserProfile(session.user.id);
            }
            else setProfile(null);
        })

        return () => {
            subscription.subscription.unsubscribe();
        }

    },[])

    return (
        <AuthContext.Provider value={{session, profile, isAdmin: profile?.group === 'ADMIN' ? true : false, loading}}>{children}</AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)