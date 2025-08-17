import { Alert, StyleSheet, Text, View, Image, Button, TouchableOpacity, Modal, Pressable } from 'react-native';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import * as ImagePicker from 'expo-image-picker'
import { MediaType } from 'expo-media-library';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
type Props = {
    size: number,
    url: string | null,
    onUpload?: (filePath : string) => void,
    showButton: boolean,
    onLoadEnd?: () => void,
}


const Avatar = ({url, size = 50, onUpload = () => {}, showButton, onLoadEnd = () => {}} : Props) => {
  const [uploading, setUploading] = useState<boolean>(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const {colors} = useTheme();
  const avatarSize = {width: size, height: size}

  useEffect(()=>{
    if(url) downloadImage(url);
  },[url])
  async function takePhotoWithCamera() {
    try{
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });
      if (result.canceled || !result.assets || result.assets.length === 0) return;
      setModalVisible(false);
      const image = result.assets[0];
        console.log('Got image ' + image);

        if(!image.uri) throw new Error("No image uri!");

        const arraybuffer = await fetch(image.uri).then((res) => res.arrayBuffer())
        const fileExt = image.uri?.split('.').pop()?.toLowerCase() ?? 'jpeg'
        const path = `${Date.now()}.${fileExt}`
        const { data, error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(path, arraybuffer, {
            contentType: image.mimeType ?? 'image/jpeg',
          })
        if (uploadError) {
          throw uploadError
        }
        onUpload(data.path)
    } catch (error) {
      if (error instanceof Error) {
        Alert.alert(error.message)
      } else {
        throw error
      }
    } finally {
      setUploading(false)
    }
  }

  async function downloadImage(path : string){
    try{
        const {data, error} = await supabase.storage.from('avatars').download(path);
        if(error) throw error;
        
        const fr = new FileReader();
        fr.readAsDataURL(data);
        fr.onload = () => {
            setAvatarUrl(fr.result as string);
            onLoadEnd();
        }
    }catch(error){
        if(error instanceof Error){
            Alert.alert("Error downloading image: " + error.message);
        }
    }
  }

  async function uploadAvatar() {
    try{
        setUploading(true);
        
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: false, 
          allowsEditing: true, 
          quality: 1,
          exif: false,
          aspect: [1,1],
        })

      if (result.canceled || !result.assets || result.assets.length === 0) {
        console.log('User cancelled image picker.')
        return
      }
      setModalVisible(false);
      const image = result.assets[0];
      console.log('Got image ' + image);

      if(!image.uri) throw new Error("No image uri!");

      const arraybuffer = await fetch(image.uri).then((res) => res.arrayBuffer())
      const fileExt = image.uri?.split('.').pop()?.toLowerCase() ?? 'jpeg'
      const path = `${Date.now()}.${fileExt}`
      const { data, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, arraybuffer, {
          contentType: image.mimeType ?? 'image/jpeg',
        })
      if (uploadError) {
        throw uploadError
      }
      onUpload(data.path)
    } catch (error) {
      if (error instanceof Error) {
        Alert.alert(error.message)
      } else {
        throw error
      }
    } finally {
      setUploading(false)
    }
  }

    return (
    <View>
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          accessibilityLabel="Avatar"
          style={[avatarSize, styles.avatar, styles.image, {borderRadius: size/2}]}
          resizeMode='contain'
        />
      ) : (
        <Image
          source={require('@assets/images/defaultavatar2.png')}
          accessibilityLabel="Avatar"
          style={[avatarSize, styles.avatar, styles.image,{borderRadius: size/2}]}
        />
        // <View style={[avatarSize, styles.avatar, styles.noImage]} />
      )}
    {showButton && (
      <TouchableOpacity
        style={{...styles.cameraIconContainer, borderRadius: size/10}}
        onPress={()=> setModalVisible(true)}
        disabled={uploading}
        accessibilityLabel="Change avatar"
      >
        <Feather name="camera" size={size/5} color='#fff' />
      </TouchableOpacity>
    )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <View style={{
            backgroundColor: colors.card,
            borderRadius: 15,
            padding: 24,
            width: 350,
            alignItems: 'center',
          }}>
            <Text style={{fontSize: 18, marginBottom: 16, color: colors.text}}>Change Avatar</Text>
            <View style={{flexDirection: 'row'}}>
              <TouchableOpacity
                style={{padding: 12, width: 170, height: 150}}
                onPress={takePhotoWithCamera}
              >
                <View style={{backgroundColor: colors.cardElement, flex: 1, borderRadius: 20,justifyContent: 'flex-end', alignItems: 'center'}}>
                  <Feather name="camera" size={50} color={colors.text} style={{position: 'absolute', top: 30}} />
                  <Text style={{fontSize: 16, color: colors.text, bottom: 10}}>Take Photo</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={{padding: 12, width: 170, height: 150}}
                onPress={uploadAvatar}
              >
                <View style={{backgroundColor: colors.cardElement, flex: 1, borderRadius: 20,justifyContent: 'flex-end', alignItems: 'center'}}>
                  <MaterialIcons name="photo-library" size={50} color={colors.text} style={{position: 'absolute', top: 30}} />
                  <Text style={{fontSize: 15, color: colors.text, bottom: 10, textAlign: 'center'}}>Choose From Library</Text>
                </View>
              </TouchableOpacity>
            </View>
              <TouchableOpacity
                style={{padding: 12, width: '50%'}}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{fontSize: 16, color: 'red', textAlign: 'center'}}>Cancel</Text>
              </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  avatar: {
    overflow: 'hidden',
    maxWidth: '100%',
    maxHeight: '100%',
  },
  image: {
    // objectFit: 'cover',
    paddingTop: 0,
  },
  noImage: {
    backgroundColor: '#333',
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: 'rgb(200, 200, 200)',
    borderRadius: 5,
  },
  cameraIconContainer: {
    position: 'absolute',
    bottom: 0,
    right: 5,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 4,
    zIndex: 2,
  },
})
export default Avatar;