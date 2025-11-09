import { StyleSheet, Text, View, Pressable, Image, ScrollView, Dimensions } from 'react-native'
import React, { useState } from 'react'
import { Stack } from 'expo-router'
import { useTheme } from '@react-navigation/native'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { launchImageLibraryAsync } from 'expo-image-picker'
const { width } = Dimensions.get('window');

const TryOnPage = () => {
  const { colors } = useTheme();
  const [activeStep, setActiveStep] = useState(1);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedTop, setSelectedTop] = useState<string | null>(null);
  const [selectedBottom, setSelectedBottom] = useState<string | null>(null);
  const [selectedDress, setSelectedDress] = useState<string | null>(null);
  const [selectedJacket, setSelectedJacket] = useState<string | null>(null);


    const pickImage = async () => {
    try {
      const result = await launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [3, 4],
        quality: 1,
      });

      if (!result.canceled) {
        setSelectedImage(result.assets[0].uri);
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
            if(type === 'bottom') setSelectedTop(result.assets[0].uri);
            if(type === 'dress') setSelectedTop(result.assets[0].uri);
            if(type === 'jacket') setSelectedTop(result.assets[0].uri);
            setActiveStep(3);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
    }
    catch(error){
        console.log("Error picking image: ", error);
    }
  }

  return (
    <View style={{ flex: 1 }}>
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
                activeStep >= step && styles.activeStepText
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
            
              {selectedImage ? (
                <Image 
                  source={{ uri: selectedImage }} 
                  style={styles.uploadedImage}
                  resizeMode="cover"
                />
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
            Choose Outfit Parts (select one or more)
          </Text>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {['Top', 'Bottom', 'Dress', 'Outerwear'].map((item) => (
              <Pressable 
                key={item}
                style={styles.outfitPartCard}
                onPress={() => {
                    pickParts(item.toLowerCase())    
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                }}
              >
                <BlurView intensity={20} tint="dark" style={styles.partBlur}>
                  <LinearGradient
                    colors={['rgba(137, 0, 185, 0.3)', 'rgba(255, 255, 255, 0.1)']}
                    style={styles.partGradient}
                  >
                    <MaterialCommunityIcons 
                      name={"tshirt-crew"}
                      size={30} 
                      color="white" 
                    />
                    <Text style={styles.partText}>{item}</Text>
                    <Ionicons name="add-circle" size={24} color="rgba(255,255,255,0.8)" />
                  </LinearGradient>
                </BlurView>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Preview Section */}
        <View style={styles.previewSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Preview
          </Text>
          <View style={styles.previewContainer}>
            <BlurView intensity={20} tint="dark" style={styles.previewBlur}>
              <MaterialCommunityIcons name="tshirt-crew" size={60} color="rgba(255,255,255,0.3)" />
              <Text style={styles.previewText}>Your outfit preview will appear here</Text>
            </BlurView>
          </View>
        </View>

        {/* Generate Button */}
        <Pressable 
          style={styles.generateButton}
          onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)}
        >
          <LinearGradient
            colors={['#8900b9', '#c93bfc']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.generateGradient}
          >
            <Text style={styles.generateText}>Generate Try-On</Text>
            <Ionicons name="sparkles" size={20} color="white" />
          </LinearGradient>
        </Pressable>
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