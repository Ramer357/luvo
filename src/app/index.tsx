import { View, Text, ActivityIndicator, Image, ImageBackground, TouchableOpacity } from 'react-native';
import React from 'react';
import { Link, Redirect, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import 'react-native-url-polyfill/auto';
import { useAuth } from '@/providers/AuthProvider';

const index = () => {
    const router = useRouter();
    const {profile, loading, isAdmin, session} = useAuth();
    if(loading){
        return <ActivityIndicator />
    }
    if(session){
        return <Redirect href={'/(user)'} />
    }
    const getStarted = () => {
        router.push('/(auth)/sign-in');
    }
    return (
        <ImageBackground
            source={require('assets/images/GetStartedWP.png')}
            style={{ flex: 1, width: '100%', height: '100%', justifyContent: 'center' }}
            resizeMode="cover"
        >
            <View style={{ flex: 1 }}>
                <View style={{ justifyContent: 'space-around', padding: 10, flexDirection: 'row', bottom: -700 }}>
                    <TouchableOpacity style={{ backgroundColor: "black", alignItems: "center", justifyContent: "center", height: 60, width: 350, borderRadius: 30,shadowColor: "black",shadowOffset: { width: 0, height: 7 },shadowOpacity: 0.55,elevation: 2 }} onPress={getStarted}>
                        <Text style={{ fontWeight: '500', fontSize: 20, color: 'white' }}>Get Started</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </ImageBackground>
    );
};

export default index;