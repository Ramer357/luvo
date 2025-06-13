import { Alert, ImageBackground, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import React, { useState } from 'react'
import { Stack, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Entypo, FontAwesome } from '@expo/vector-icons'
import { Button } from 'react-native-elements'
import Colors from '@/constants/Colors'
import { supabase } from '@/lib/supabase'
import Toast from 'react-native-toast-message'

const SignIn = () => {

    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [loading, setLoading] = useState<boolean>();
    const [passShown, setPassShown] = useState<boolean>(false);

    const router = useRouter();

    const handleLogIn = async () => {
        setLoading(true);
        const { error } = await supabase.auth.signInWithPassword({
            email,
            password
        })
        if (error) {
            Alert.alert(error.message);
            setLoading(false);
        }
        else {
            Toast.show({
                type: 'success',
                text1: "Welcome back!👋",
                text2: "You successfully logged in!📲"
            });
            router.replace('/(user)');
        }
    }
    const createNewAcc = () => {
        router.push('/sign-up');
    }
    return (
        <SafeAreaView style={styles.container}>
            <Stack.Screen options={{ headerShown: false }} />
            <ImageBackground source={require('@assets/images/gradient5.png')} style={{ flex: 1 }} imageStyle={{ opacity: 0.8 }}>

                <View style={styles.emailContainer}>
                    <FontAwesome name='envelope' size={25} style={{ marginHorizontal: 10, }} color={'black'} />
                    <View style={styles.separator} />
                    <TextInput placeholder='E-mail' value={email} onChangeText={setEmail} style={styles.emailInput} placeholderTextColor={'gray'} />
                </View>
                <View style={styles.passContainer}>
                    <FontAwesome name='lock' size={28} style={{ marginHorizontal: 13 }} color={'black'} />
                    <View style={styles.separator} />
                    <TextInput placeholder='Password' value={password} secureTextEntry={!passShown} onChangeText={setPassword} style={styles.emailInput} placeholderTextColor={'gray'} />
                    <Entypo name={passShown ? 'eye' : 'eye-with-line'} size={28} color={'gray'} style={{ marginRight: 10 }} onPress={() => setPassShown((prev) => !prev)} />
                </View>

                <TouchableOpacity onPress={handleLogIn} style={styles.buttonContainer}>
                    <Text style={styles.buttonText}>Log In</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={createNewAcc} style={styles.newButtonContainer}>
                    <Text style={styles.newButtonText}>Create new account</Text>
                </TouchableOpacity>
            </ImageBackground>
        </SafeAreaView>
    )
}

export default SignIn

const styles = StyleSheet.create({
    container: {
        flex: 1,
        height: 100,
    },

    emailContainer: {
        top: '40%',
        left: '5%',
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        borderWidth: 0,
        backgroundColor: 'white',
        width: '90%',
        padding: 5,
        height: 60,
        elevation: 10,
        shadowColor: 'purple'
    },
    emailInput: {
        flex: 1,
    },
    separator: {
        width: 1,
        height: 30,
        backgroundColor: '#ccc',
        marginHorizontal: 8,
    },
    passContainer: {
        top: '42%',
        left: '5%',
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        borderWidth: 0,
        backgroundColor: 'white',
        width: '90%',
        padding: 5,
        height: 60,
        elevation: 10,
        shadowColor: 'purple'

    },

    buttonContainer: {
        position: 'absolute',
        bottom: 230,
        backgroundColor: Colors.light.tint,
        padding: 10,
        borderRadius: 10,
        alignContent: 'center',
        alignItems: 'center',
        elevation: 10,
        shadowColor: 'blue',

        left: '5%',
        right: '5%',
    },
    buttonText: {
        fontSize: 20,
        color: 'white',
        fontWeight: '600'
    },
    newButtonContainer: {
        position: 'absolute',
        bottom: 100,
        // backgroundColor: Colors.light.tint,
        padding: 10,
        borderRadius: 10,
        alignContent: 'center',
        alignItems: 'center',


        left: '5%',
        right: '5%',
    },
    newButtonText: {
        fontSize: 20,
        color: Colors.light.tint,
        fontWeight: '700'
    },
})