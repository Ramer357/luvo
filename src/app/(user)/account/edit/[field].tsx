import { ActivityIndicator, Alert, Pressable, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useTheme } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import { useGetUserById, useUpdateProfile } from '@/api/profiles';
import { useAuth } from '@/providers/AuthProvider';

const EditProfileField = () => {
    const {field} = useLocalSearchParams();
    const {colors} = useTheme();
    const router = useRouter();
    const {session} = useAuth();
    if (!session) {
        return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" />
        </View>
        );
    }
    const {data:profile} = useGetUserById(session?.user.id);
    const {mutate: updateUser} = useUpdateProfile();
    const [focused, setFocused] = useState<boolean>(false);
    const [inputText, setInputText] = useState<string>('');
    const place = field.toString().charAt(0).toUpperCase() + field.toString().slice(1);
    useEffect(()=>{
        if(profile?.display_name && field === 'displayname'){
            setInputText(profile.display_name);
        }
        if(profile?.display_name && field === 'username'){
            setInputText(profile.username);
        }
        if(profile?.bio && field === 'bio'){
            setInputText(profile.bio);
        }
    },[]);

    const handleDone = () => {
        if(!profile) return <Text>No profile found!</Text>;
        if(field === 'displayname') updateUser({username: profile?.username, avatar_url: profile?.avatar_url || '', display_name: inputText.trim(), bio: profile?.bio || ""});
        if(field === 'username') {
            if(inputText.trim().includes(' ')) return Alert.alert('Please do not use spaces in your username!', 'Only use letters, numbers or underscores');
            else updateUser({username: inputText, avatar_url: profile?.avatar_url || '', display_name: profile.display_name, bio: profile?.bio || ""});}
        if(field === 'bio') {
            if(inputText.length > 50)
                return Alert.alert("Please keep the bio under 50 characters!", "You currently have " + inputText.length);
            updateUser({username: profile?.username, avatar_url: profile?.avatar_url || '', display_name: profile.display_name, bio: inputText})
        };
        router.back();
    }

  return (
    <SafeAreaView style={styles.container}>
        <Stack.Screen options={{headerShown: true, headerTitle: field === 'displayname' ? "Edit name" : `Edit ${field}`, headerBackButtonDisplayMode: 'minimal', headerStyle: {backgroundColor: colors.background}, headerRight: () => (
            <TouchableOpacity onPress={handleDone}>
                <Text style={{color: Colors.light.tint, fontSize: 16}}>Done</Text>
            </TouchableOpacity>
   ),
    // headerTitleStyle: {fontSize: 20},
   }} />
      {/* <View style={styles.header}>

        <Pressable onPress={()=>router.back()} style={({pressed}) => [
        pressed ? {opacity : 0.17} : {opacity: 1},
        // {marginRight: 60,}
        ]}>
            <Ionicons name='chevron-back' size={32} color={colors.text}/>
        </Pressable>
        {field === "displayname" ? ( 
            <Text style={{fontSize: 24, fontWeight: '500', color: colors.text, marginLeft: 50}}>Edit display name</Text>
        ):(
            <Text style={{fontSize: 24, fontWeight: '500', color: colors.text}}>Edit {field}</Text>
        )
        }
      </View> */}
      
      <View style={[styles.input, {backgroundColor: colors.card, borderColor: focused ? Colors.light.tint : 'transparent'}]}>
        <TextInput multiline={true} returnKeyType='next' onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} placeholder={field === 'displayname' ? 'Name' : `${place}`} style={{fontSize: 20, color: colors.text}} placeholderTextColor={colors.cardElement}  value={inputText} onChangeText={setInputText} />
        {field === 'bio' && (
            <Text style={{color: colors.cardElement, alignSelf: 'flex-end'}}>{inputText.length}/50</Text>
        )}
      </View>
      {field === 'displayname' && (
        <View style={[styles.longText]}>
            <Text style={{fontWeight: "400", fontSize:16, textAlign: 'left', color: colors.text}}>
                Your <Text style={{color: Colors.light.tint, fontWeight: '500'}}>display name</Text>  is how others will see you.
            </Text>
            <Text style={{fontWeight: "400", fontSize:16, textAlign: 'left', color: colors.text, top: 4}}>
                It doesn't have to be unique, and you can change it anytime.
                Feel free to use your real name, nickname, or something creative!
            </Text>
        </View>
      )}
      {field === 'username' && (
        <View style={[styles.longText]}>
            <Text style={{fontWeight: "400", fontSize:16, textAlign: 'left', color: colors.text}}>
                <Text style={{color: Colors.light.tint, fontWeight: '500'}}>Usernames</Text> are unique and can only be changed once per week.
            </Text>
            <Text style={{fontWeight: "400", fontSize:16, textAlign: 'left', color: colors.text, top: 4}}>
                Choose a short, memorable name that others can use to mention you. Only letters, numbers, and underscores allowed.
            </Text>
            <Text style={{fontWeight: "400", fontSize:16, textAlign: 'left', color: colors.text, top: 16}}>
                Example: <Text style={{color: Colors.light.tint}}>johndoe_235</Text>
            </Text>
        </View>
      )}
      {field === 'bio' && (
        <View style={[styles.longText]}>
            <Text style={{fontWeight: "400", fontSize:16, textAlign: 'left', color: colors.text}}>
                Share something about yourself!
            </Text>
            <Text style={{fontWeight: "400", fontSize:16, textAlign: 'left', color: colors.text, top: 4}}>
                You can describe your work, hobbies, favorite quote, or anything you'd like others to know.
            </Text>
            <Text style={{fontWeight: "400", fontSize:16, textAlign: 'left', color: colors.text, top: 16}}>
                Please keep it under <Text style={{color: Colors.light.tint}}>50 characters</Text>.
            </Text>
        </View>
      )}

    </SafeAreaView>
  )
}

export default EditProfileField

const styles = StyleSheet.create({
    container:{
        flex: 1,
    },
    header:{
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 0.4,
        borderColor: 'gray',
        height: 42,
    },
    input:{
        padding: 12,
        borderRadius: 15,
        width: '90%',
        justifyContent: 'center',
        alignSelf: 'center',
        top: 32,
        borderWidth: 1,

    },
    longText:{
        top: 56,
        padding: 16,
    },
})