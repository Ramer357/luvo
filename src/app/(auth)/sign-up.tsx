import { Alert, ImageBackground, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import React, { useState } from 'react'
import { Stack, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AntDesign, Entypo, FontAwesome } from '@expo/vector-icons'
import { Button } from 'react-native-elements'
import Colors from '@/constants/Colors'
import { supabase } from '@/lib/supabase'

const SignUp = () => {
    const [username, setUsername] = useState<string>('');
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [loading, setLoading] = useState<boolean>();
    const [passShown, setPassShown] = useState<boolean>(false);
    const [displayName, setDisplayName] = useState<string>('');

    const router = useRouter();

    const handleSignUp = async() => {
        setLoading(true);
        if(!username) return Alert.alert("Please enter a username!");
        if(username.toLowerCase() !== username) return Alert.alert("Please do not use capital letters in your username!");
        if(!displayName) return Alert.alert("Please enter a display name!");
        if(username.includes(' ')) return Alert.alert("Please do not use spaces in your username!");
        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    username,
                    display_name: displayName,
                    email
                },
            },
        })
        if(error) {
            Alert.alert(error.message);
            setLoading(false);
        }
        else{
            router.push('/sign-in');
        }
    }
    const navToSignUp = () => {
        router.push('/sign-in');
    }
  return (
    <SafeAreaView style={styles.container}>
        <Stack.Screen options={{headerShown: false}} />
        <ImageBackground source={require('@assets/images/gradient5.png')} style={{flex: 1}} imageStyle={{opacity: 0.8}}>
            <View style={styles.userContainer}>
                <FontAwesome name='user' size={25} style={{marginHorizontal: 10,}} color={'black'} />
                <View style={styles.separator} />
                <TextInput placeholder='Username' value={username} onChangeText={setUsername} style={styles.emailInput} placeholderTextColor={'gray'} />
            </View>
            <View style={styles.displayNameContainer}>
                <AntDesign name='profile' size={25} style={{marginHorizontal: 10,}} color={'black'} />
                <View style={styles.separator} />
                <TextInput placeholder='Display name' value={displayName} onChangeText={setDisplayName} style={styles.emailInput} placeholderTextColor={'gray'} />
            </View>
            <View style={styles.emailContainer}>
                <FontAwesome name='envelope' size={25} style={{marginHorizontal: 10,}} color={'black'} />
                <View style={styles.separator} />
                <TextInput placeholder='E-mail' value={email} onChangeText={setEmail} style={styles.emailInput} placeholderTextColor={'gray'} />
            </View>
            <View style={styles.passContainer}>
                <FontAwesome name='lock' size={28} style={{marginHorizontal: 13}} color={'black'} />
                <View style={styles.separator} />
                <TextInput placeholder='Password'  value={password} secureTextEntry={!passShown} onChangeText={setPassword} style={styles.emailInput} placeholderTextColor={'gray'}/>
                <Entypo name= {passShown ? 'eye' : 'eye-with-line'} size={28} color={'gray'} style={{marginRight: 10}} onPress={() => setPassShown((prev) => !prev)} />
            </View>

            <TouchableOpacity onPress={handleSignUp} style={styles.buttonContainer}>
                <Text style={styles.buttonText}>Create account</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={navToSignUp} style={styles.newButtonContainer}>
                <Text style={styles.newButtonText}>Already have an account? Log in</Text>
            </TouchableOpacity>
      </ImageBackground>
    </SafeAreaView>
  )
}

export default SignUp

const styles = StyleSheet.create({
    container:{
        flex: 1,
        height: 100,
    },
    displayNameContainer: {
        top: '28%',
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
    userContainer: {
        top: '26%',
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
    emailContainer: {
        top: '30%',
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
        top: '32%',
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

    buttonContainer:{
        position: 'absolute',
        bottom: 200,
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
    buttonText:{
        fontSize: 20,
        color: 'white',
        fontWeight: '600'
    },
    newButtonContainer:{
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
    newButtonText:{
        fontSize: 20,
        color: Colors.light.tint,
        fontWeight: '700'
    },
})