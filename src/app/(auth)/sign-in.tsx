import { ImageBackground, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { FontAwesome } from '@expo/vector-icons'
import { Button } from 'react-native-elements'
import Colors from '@/constants/Colors'

const SignIn = () => {
    const handleLogIn = () => {
        console.warn("Log in");
    }
  return (
    <SafeAreaView style={styles.container}>
        <Stack.Screen options={{headerShown: false}} />
        <ImageBackground source={require('@assets/images/gradient5.png')} style={{flex: 1}} imageStyle={{opacity: 0.8}}>
            <View style={styles.emailContainer}>
                <FontAwesome name='envelope' size={25} style={{marginHorizontal: 10,}} color={'black'} />
                <View style={styles.separator} />
                <TextInput placeholder='E-mail' style={styles.emailInput} placeholderTextColor={'black'} />
            </View>
            <View style={styles.passContainer}>
                <FontAwesome name='lock' size={28} style={{marginHorizontal: 13}} color={'black'} />
                <View style={styles.separator} />
                <TextInput placeholder='Password' style={styles.emailInput} placeholderTextColor={'black'}/>
            </View>

            <TouchableOpacity onPress={handleLogIn} style={styles.buttonContainer}>
                <Text style={styles.buttonText}>Log In</Text>
            </TouchableOpacity>
      </ImageBackground>
    </SafeAreaView>
  )
}

export default SignIn

const styles = StyleSheet.create({
    container:{
        flex: 1,
        height: 100,
    },
    emailContainer: {
        top: '45%',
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
        top: '48%',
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
        borderRadius: 40,
        alignContent: 'center',
        alignItems: 'center',


        left: '5%',
        right: '5%',
    },
    buttonText:{
        fontSize: 20,
        color: 'white',
        fontWeight: '600'
    },
})