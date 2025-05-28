import { ImageBackground, StyleSheet, Text, TextInput, View } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { FontAwesome } from '@expo/vector-icons'

const SignIn = () => {
  return (
    <SafeAreaView style={styles.container}>
        <Stack.Screen options={{headerShown: false}} />
        <ImageBackground source={require('@assets/images/signingradient.png')} style={{flex: 1}}>
        <View style={styles.emailContainer}>
            <FontAwesome name='envelope' size={25} style={{marginHorizontal: 10,}} color={'gray'} />
            <TextInput placeholder='E-mail' style={styles.emailInput} placeholderTextColor={'gray'}/>
        </View>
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
        top: '50%',
        left: '5%',
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 30,
        borderWidth: 1,
        backgroundColor: 'white',
        width: '80%',
        padding: 10,
        height: 60,
    },
    emailInput: {
        flex: 1,
    }

})