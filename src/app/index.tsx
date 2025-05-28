import { View, Text, ActivityIndicator, Image, ImageBackground, TouchableOpacity } from 'react-native';
import React from 'react';
import { Link, Redirect, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const index = () => {
    const router = useRouter();

    return (
        <ImageBackground
            source={require('assets/images/GetStartedWP.png')}
            style={{ flex: 1, width: '100%', height: '100%', justifyContent: 'center' }}
            resizeMode="cover"
        >
            <View style={{ flex: 1 }}>
                <View style={{ justifyContent: 'space-around', padding: 10, flexDirection: 'row', bottom: -700 }}>
                    <TouchableOpacity style={{ backgroundColor: "black", alignItems: "center", justifyContent: "center", height: 60, width: 350, borderRadius: 30,shadowColor: "black",shadowOffset: { width: 0, height: 7 },shadowOpacity: 0.55,elevation: 2 }} onPress={() => router.push('/(user)')}>
                        <Text style={{ fontWeight: '500', fontSize: 20, color: 'white' }}>Get Started</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </ImageBackground>
    );
};

export default index;