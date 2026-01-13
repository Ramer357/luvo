import { StyleSheet, Text, View, Pressable, Image, ScrollView, Dimensions, ActivityIndicator } from 'react-native'
import React, { useState } from 'react'
import { Stack } from 'expo-router'
import { useTheme } from '@react-navigation/native'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { MaterialCommunityIcons, Ionicons, AntDesign } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { launchImageLibraryAsync } from 'expo-image-picker'
const { width } = Dimensions.get('window');
import { supabase } from '@/lib/supabase'; // assuming you have this configured
import * as FileSystem from 'expo-file-system/legacy';
import * as mime from 'react-native-mime-types';
import DressIcon from '@/constants/dress-icon'


const TryOnPage = () => {
  const { colors } = useTheme();
  const [activeStep, setActiveStep] = useState(1);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [selectedTop, setSelectedTop] = useState<string | null>(null);
  const [selectedBottom, setSelectedBottom] = useState<string | null>(null);
  const [selectedDress, setSelectedDress] = useState<string | null>(null);
  const [selectedOuter, setSelectedOuter] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedOutfit, setGeneratedOutfit] = useState<string | null>(null);

const uploadImage = async (uri: string) => {
  try {
    // Get the file extension and generate filename
    const fileExt = uri.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const fileType = mime.lookup(uri) || 'image/jpeg';

    // Read the file as base64
    const base64Data = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Convert base64 to Uint8Array
    const byteCharacters = atob(base64Data);
    const byteArray = new Uint8Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteArray[i] = byteCharacters.charCodeAt(i);
    }

    // Upload to Supabase
    const { data, error } = await supabase.storage
      .from('tryon_uploads')
      .upload(fileName, byteArray, {
        contentType: fileType,
        upsert: true,
      });

    if (error) throw error;

    // Get the public URL
    const { data: publicUrl } = supabase.storage
      .from('tryon_uploads')
      .getPublicUrl(fileName);

    return publicUrl.publicUrl;
  } catch (error) {
    console.error('Upload error:', error);
    throw error;
  }
};

    const pickImage = async () => {
    try {
      const result = await launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [3, 4],
        quality: 1,
      });

      if (!result.canceled) {
        setSelectedModel(result.assets[0].uri);
        setActiveStep(2); // Move to next step
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch (error) {
      console.log('Error picking image:', error);
    }
  };

  const pickParts = async (type : string) => {
    try{
        const result = await launchImageLibraryAsync({
            mediaTypes: "images",
            allowsEditing: true,
            aspect: [3,4],
            quality: 1
        });
        if(!result.canceled){
            if(type === 'top') setSelectedTop(result.assets[0].uri);
            if(type === 'bottom') setSelectedBottom(result.assets[0].uri);
            if(type === 'dress') setSelectedDress(result.assets[0].uri);
            if(type === 'outerwear') setSelectedOuter(result.assets[0].uri);
            setSelectedType(type);
            setActiveStep(3);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
    }
    catch(error){
        console.log("Error picking image: ", error);
    }
  }
  
const generateOutfit = async () => {
    try {
      setIsGenerating(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const uploadedModel = selectedModel ? await uploadImage(selectedModel) : null;
      const uploadedTop = selectedTop ? await uploadImage(selectedTop) : null;
      const uploadedBottom= selectedBottom ? await uploadImage(selectedBottom) : null;
      const uploadedDress = selectedDress ? await uploadImage(selectedDress) : null;
      const uploadedOuter = selectedOuter ? await uploadImage(selectedOuter) : null;


      const result = await fetch('https://luvo-ai-backend.vercel.app/virtual-tryon', {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model_image: uploadedModel,  // Changed from uploadedImage
          top_image: uploadedTop,
          bottom_image: uploadedBottom,
          dress_image: uploadedDress,
          outer_image: uploadedOuter,
        })
      });

      const data = await result.json();
      setGeneratedOutfit(data.output_url);
      console.log('Generated outfit URL:', data.output_url);
    } catch (error) {
      console.error('Generate outfit error:', error);
    }
    finally{
      setIsGenerating(false);
    }
};

  return (
    <View style={{ flex: 1 , paddingBottom: 80}}>
      <Stack.Screen options={{
        headerStyle: { backgroundColor: colors.background },
        headerTitle: 'AI Fitting Room',
        headerTitleStyle: { color: colors.text }
      }} />

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Progress Steps */}
        <View style={styles.stepsContainer}>
          {[1, 2, 3].map((step) => (
            <View key={step} style={styles.stepRow}>
              <View style={[
                styles.stepCircle,
                activeStep >= step && styles.activeStep
              ]}>
                <Text style={styles.stepNumber}>{step}</Text>
              </View>
              <Text style={[
                styles.stepText,
                activeStep == step && styles.activeStepText
              ]}>
                {step === 1 ? 'Upload your photo' : 
                 step === 2 ? 'Choose outfit parts' : 'See the magic'}
              </Text>
            </View>
          ))}
        </View>

        {/* Upload Section */}
        <Pressable style={styles.uploadSection} onPress={pickImage}>
          <BlurView intensity={30} tint="dark" style={styles.uploadBlur}>
            
              {selectedModel ? (
                <>
                  <Pressable onPress={() => setSelectedModel(null)} style={styles.closeButton}>
                    <AntDesign name='close' size={16} color={'white'} />
                  </Pressable>
                  <Image 
                    source={{ uri: selectedModel }} 
                    style={styles.uploadedImage}
                    resizeMode="cover"
                  />
                </>
              ) : (
                <>
                <LinearGradient
                    colors={['rgba(137, 0, 185, 0.2)', 'rgba(255, 255, 255, 0.1)']}
                    style={styles.uploadGradient}
                    >
                  <MaterialCommunityIcons 
                    name="image-plus" 
                    size={40} 
                    color="rgba(255,255,255,0.8)" 
                  />
                  <Text style={styles.uploadText}>Upload a full body photo</Text>
                  <Text style={styles.uploadSubtext}>
                    For best results, use a photo with:
                  </Text>
                  <View style={styles.tipsList}>
                    <Text style={styles.tipText}>• Neutral background</Text>
                    <Text style={styles.tipText}>• Good lighting</Text>
                    <Text style={styles.tipText}>• Standing pose</Text>
                  </View></LinearGradient>
                </>
              )}
            
          </BlurView>
        </Pressable>

        {/* Outfit Parts Section */}
        <View style={styles.outfitSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Choose One Outfit Part
          </Text>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {['Top', 'Bottom', 'Dress', 'Outerwear'].map((item) => {
              const getItemType = () => {
                switch(item.toLowerCase()){
                  case 'top': return selectedTop;
                  case 'bottom': return selectedBottom;
                  case 'dress' : return selectedDress;
                  case 'outerwear': return selectedOuter;
                  default: return null;
                }
              }
              const setItemType = (value : string | null) => {
                switch(item.toLowerCase()){
                  case 'top': return setSelectedTop(value);
                  case 'bottom': return setSelectedBottom(value);
                  case 'dress' : return setSelectedDress(value);
                  case 'outerwear': return setSelectedOuter(value);
                  default: return null;
                }
              }
              const selectedPartImage = getItemType();

              return (
              <React.Fragment key={item}>
              {(!selectedType || selectedType === item.toLowerCase()) && (
              <Pressable
                style={styles.outfitPartCard}
                onPress={() => {
                    pickParts(item.toLowerCase());
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

                }}
              >
                {!selectedPartImage ? (
                  <BlurView intensity={20} tint="dark" style={styles.partBlur}>
                    <LinearGradient
                      colors={['rgba(137, 0, 185, 0.3)', 'rgba(255, 255, 255, 0.1)']}
                      style={styles.partGradient}
                    >
                      <MaterialCommunityIcons 
                        name={"tshirt-crew"}
                        size={32} 
                        color="white" 
                      />

                      <Text style={styles.partText}>{item}</Text>
                      <Ionicons name="add-circle" size={24} color="rgba(255,255,255,0.8)" />
                    </LinearGradient>
                  </BlurView>
                ) : (
                <>
                  <Pressable onPress={() => {setItemType(null); setSelectedType(null);}} style={styles.closeButton}>
                    <AntDesign name='close' size={16} color={'white'} />
                  </Pressable>
                  <Image
                    source={{uri: selectedPartImage}}
                    style = {styles.partImage}
                    resizeMode='cover'
                  />
                  <Text style={{position: 'absolute', bottom: 16, fontSize: 16, alignSelf: 'center', color: 'white', shadowOpacity: 1, shadowOffset: {width: 2, height: -2}, shadowRadius: 3 }}>{item}</Text>
                </>

                )}
                
              </Pressable>

              )}
              </React.Fragment>
            )})}
          </ScrollView>
        </View>

        {/* Preview Section */}
        <View style={styles.previewSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Preview
          </Text>
          <View style={styles.previewContainer}>
            {generatedOutfit ? (
                <>
                  <Pressable onPress={() => setGeneratedOutfit(null)} style={styles.closeButton}>
                    <AntDesign name='close' size={16} color={'white'} />
                  </Pressable>
                  <Image 
                    source={{uri: generatedOutfit}}
                    style={styles.generatedStyle}
                    resizeMode='cover'
                  />
                </>

            ) : (
              <BlurView intensity={20} tint="dark" style={styles.previewBlur}>
                <MaterialCommunityIcons name="tshirt-crew" size={60} color="rgba(255,255,255,0.3)" />
                <Text style={styles.previewText}>Your outfit preview will appear here</Text>
              </BlurView>
            )}

          </View>
        </View>

        {/* Generate Button */}
        {!generatedOutfit && (
        <Pressable 
          style={styles.generateButton}
          onPress={generateOutfit}
          disabled={(isGenerating || !!generatedOutfit)}
        >
          <LinearGradient
            colors={isGenerating ? ['#6a006d', '#8900b9'] : ['#8900b9', '#c93bfc']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.generateGradient}
          >
            {isGenerating ? (
              <>
                <ActivityIndicator size="small" color="white" />
                <Text style={styles.generateText}>Generating...</Text>
              </>
            ) : (
              <>
                <Text style={styles.generateText}>Generate Try-On</Text>
                <Ionicons name="sparkles" size={20} color="white" />
              </>
            )}

          </LinearGradient>
        </Pressable>
        )}

      </ScrollView>
    </View>
  )
}

export default TryOnPage

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  closeButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Add slight background
    position: 'absolute',
    zIndex: 2,
    right: 12,
    top: 8,
    borderRadius: 24,
    padding: 8, // Increased padding for better touch target
  },
  generatedStyle:{
    width: "100%",
    height: "100%",
  },
  partImage:{
    width: '100%',
    height: '100%',
  },
  uploadSection: {
    width: '100%',
    height: 300, // Increased height for better image display
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 24,
  },
  uploadedImage: {
    position: 'relative',
    borderRadius: 24,
    width: '100%',
    height: '100%',
  },
  stepsContainer: {
    marginBottom: 24,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activeStep: {
    backgroundColor: '#8900b9',
  },
  stepNumber: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  stepText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
  },
  activeStepText: {
    color: 'white',
    fontWeight: '500',
  },
//   uploadSection: {
//     width: '100%',
//     height: 200,
//     borderRadius: 20,
//     overflow: 'hidden',
//     marginBottom: 24,
//   },
  uploadBlur: {
    flex: 1,
  },
  uploadGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  uploadText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 8,
  },
  uploadSubtext: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    marginBottom: 8,
  },
  tipsList: {
    alignItems: 'flex-start',
  },
  tipText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    marginBottom: 4,
  },
  outfitSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  outfitPartCard: {
    width: 120,
    height: 160,
    marginRight: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
  partBlur: {
    flex: 1,
  },
  partGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  partText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  previewSection: {
    marginBottom: 24,
  },
  previewContainer: {
    width: '100%',
    height: 400,
    borderRadius: 20,
    overflow: 'hidden',
  },
  previewBlur: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    marginTop: 12,
  },
  generateButton: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    marginBottom: 62,
  },
  generateGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  generateText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
})