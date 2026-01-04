import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { Stack } from 'expo-router';

const { width, height } = Dimensions.get('window');

const TermsScreen = () => {
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const checkboxScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
    ]).start();
  }, []);

  const handleCheckboxPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAgreed(!agreed);

    Animated.sequence([
      Animated.timing(checkboxScale, {
        toValue: 1.2,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(checkboxScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleAccept = async () => {
    if (!agreed) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Toast.show({
        type: 'info',
        text1: 'Agreement Required',
        text2: 'Please read and accept the Terms of Service to continue',
        visibilityTime: 3000,
      });
      return;
    }

    try {
      setLoading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        const { error } = await supabase
          .from('profiles')
          .update({
            terms_accepted_at: new Date().toISOString(),
            terms_version: '1.0',
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id);

        if (error) {
          console.error('Error saving terms acceptance:', error);
          throw error;
        }
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Toast.show({
        type: 'success',
        text1: 'Welcome! 🎉',
        text2: 'Terms accepted',
        visibilityTime: 2000,
      });

      setTimeout(() => {
        router.push('/(home)/');
      }, 500);

    } catch (error: any) {
      console.error('Error accepting terms:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to save your acceptance. Please try again.',
        visibilityTime: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <Animated.View
        style={[
          styles.contentContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* Header */}
        <BlurView intensity={25} tint="dark" style={styles.headerContainer}>
          <LinearGradient
            colors={['rgba(137, 0, 185, 0.4)', 'rgba(179, 71, 209, 0.2)', 'transparent']}
            style={styles.headerGradient}
          >
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={['rgb(106, 0, 205)', 'rgb(106, 0, 205)']}
                style={styles.iconGradient}
              >
                <MaterialIcons name="gavel" size={40} color="white" />
              </LinearGradient>
            </View>

            <Text style={styles.title}>Terms of Service</Text>
            <Text style={styles.subtitle}>Please read and accept our terms to continue</Text>
          </LinearGradient>
        </BlurView>

        {/* Terms Content */}
        <BlurView intensity={15} tint="light" style={styles.termsContainer}>
          <ScrollView
            showsVerticalScrollIndicator={true}
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.termsContent}>
            <Text style={styles.sectionTitle}>End User License Agreement (EULA)</Text>

            <Text style={styles.paragraph}>
              Welcome to Luvo! By creating an account or using the Luvo application
              ("Luvo", "the App", "we", "us"), you agree to be bound by these Terms of
              Service. If you do not agree, you may not use the App.
            </Text>

            <Text style={styles.sectionTitle}>License Grant</Text>
            <Text style={styles.paragraph}>
              Luvo grants you a limited, non-exclusive, non-transferable, revocable
              license to access and use the App for personal, non-commercial purposes,
              subject to these Terms.
            </Text>

            <Text style={styles.sectionTitle}>Eligibility</Text>
            <Text style={styles.paragraph}>
              You must be at least 13 years old to use Luvo. By using the App, you confirm
              that you meet this requirement.
            </Text>

            <Text style={styles.sectionTitle}>1. User-Generated Content</Text>
            <Text style={styles.paragraph}>
              Luvo is a platform for sharing fashion, style, and outfit content. As a
              user, you may post photos, comments, and interact with other users. You are
              solely responsible for all content posted from your account.
            </Text>

            <Text style={styles.sectionTitle}>2. Zero Tolerance Policy</Text>
            <Text style={styles.paragraphBold}>
              Luvo has ZERO TOLERANCE for objectionable content or abusive behavior.
            </Text>

            <Text style={styles.paragraph}>
              The following are strictly prohibited:
            </Text>
            <Text style={styles.bulletPoint}>• Harassment, bullying, or threats of any kind</Text>
            <Text style={styles.bulletPoint}>• Hate speech, discrimination, or content promoting violence</Text>
            <Text style={styles.bulletPoint}>• Sexually explicit, pornographic, or inappropriate content</Text>
            <Text style={styles.bulletPoint}>• Spam, fraudulent activity, or impersonation</Text>
            <Text style={styles.bulletPoint}>• Content that violates intellectual property rights</Text>
            <Text style={styles.bulletPoint}>• Illegal activities or content that violates local laws</Text>

            <Text style={styles.sectionTitle}>3. Content Moderation</Text>
            <Text style={styles.paragraph}>
              We actively and automatically moderate content and user behavior. Users who violate these
              Terms may face immediate action, including:
            </Text>
            <Text style={styles.bulletPoint}>• Content removal</Text>
            <Text style={styles.bulletPoint}>• Account suspension or permanent ban</Text>
            <Text style={styles.bulletPoint}>• Reporting to appropriate authorities if necessary</Text>

            <Text style={styles.sectionTitle}>4. Blocking and Reporting Abuse</Text>
            <Text style={styles.paragraph}>
              Users may block other users at any time. Blocking will immediately remove
              the blocked user's content from the blocker’s feed and prevent further
              interaction.
            </Text>
            <Text style={styles.paragraph}>
              If you encounter objectionable content or abusive users, you may report
              them using the in-app reporting features. Reports are reviewed by the Luvo
              team and may result in moderation actions.
            </Text>

            <Text style={styles.sectionTitle}>5. User Responsibilities</Text>
            <Text style={styles.paragraph}>
              You are responsible for:
            </Text>
            <Text style={styles.bulletPoint}>• Maintaining the security of your account</Text>
            <Text style={styles.bulletPoint}>• All activity and content posted from your account</Text>
            <Text style={styles.bulletPoint}>• Respecting other users and the Luvo community</Text>
            <Text style={styles.bulletPoint}>• Complying with all applicable laws and regulations</Text>

            <Text style={styles.sectionTitle}>6. Intellectual Property</Text>
            <Text style={styles.paragraph}>
              All rights, title, and interest in the App, including its software,
              functionality, design, and branding, are owned by Luvo. Users retain
              ownership of their User-Generated Content but grant Luvo a non-exclusive,
              worldwide, royalty-free license to host, display, and distribute such
              content within the App.
            </Text>

            <Text style={styles.sectionTitle}>7. Privacy</Text>
            <Text style={styles.paragraph}>
              Your privacy is important to us. We collect and use personal data in
              accordance with our Privacy Policy. By accepting these Terms, you also
              acknowledge and agree to our Privacy Policy.
            </Text>

            <Text style={styles.sectionTitle}>8. Disclaimer and Limitation of Liability</Text>
            <Text style={styles.paragraph}>
              Luvo is provided "as is" and "as available" without warranties of any kind.
              We do not guarantee uninterrupted, secure, or error-free operation of the
              App. To the maximum extent permitted by law, Luvo shall not be liable for
              any indirect, incidental, or consequential damages arising from your use
              of the App.
            </Text>

            <Text style={styles.sectionTitle}>9. Termination</Text>
            <Text style={styles.paragraph}>
              We reserve the right to suspend or terminate your account or access to the
              App at any time if you violate these Terms or engage in harmful behavior,
              without prior notice.
            </Text>

            <Text style={styles.sectionTitle}>10. Changes to Terms</Text>
            <Text style={styles.paragraph}>
              We may update these Terms from time to time. Continued use of Luvo after
              changes are made constitutes acceptance of the updated Terms.
            </Text>

            <Text style={styles.sectionTitle}>11. Contact</Text>
            <Text style={styles.paragraph}>
              If you have questions or concerns about these Terms, please contact us at
              support@luvo.app
            </Text>

            <Text style={styles.lastUpdated}>
              Last Updated: January 2026
            </Text>
          </View>
          </ScrollView>
        </BlurView>

        {/* Checkbox Agreement */}
        <TouchableOpacity
          onPress={handleCheckboxPress}
          style={styles.checkboxContainer}
          activeOpacity={0.8}
        >
          <Animated.View
            style={[
              styles.checkbox,
              agreed && styles.checkboxChecked,
              { transform: [{ scale: checkboxScale }] }
            ]}
          >
            {agreed && (
              <Ionicons name="checkmark" size={20} color="white" />
            )}
          </Animated.View>
          <Text style={styles.checkboxText}>
            I have read and agree to the Terms of Service and acknowledge the zero tolerance policy for objectionable content
          </Text>
        </TouchableOpacity>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            onPress={handleAccept}
            style={[styles.acceptButton, !agreed && styles.acceptButtonDisabled]}
            disabled={loading || !agreed}
          >
            <LinearGradient
              colors={!agreed ? ['#999', '#777'] : ["rgba(106, 0, 205, 1)", 'rgb(106, 0, 205)']}
              style={styles.buttonGradient}
            >
              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="white" />
                  <Text style={styles.buttonText}>Processing...</Text>
                </View>
              ) : (
                <Text style={styles.buttonText}>Accept & Continue</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* <TouchableOpacity
            onPress={handleDecline}
            style={styles.declineButton}
            disabled={loading}
          >
            <BlurView intensity={15} tint="dark" style={styles.declineBlur}>
              <Text style={styles.declineText}>Decline</Text>
            </BlurView>
          </TouchableOpacity> */}
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

export default TermsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  headerContainer: {
    borderRadius: 25,
    marginBottom: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerGradient: {
    padding: 25,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 15,
    borderRadius: 30,
    overflow: 'hidden',
    shadowColor: 'rgb(106, 0, 205)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 10,
  },
  iconGradient: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
    textAlign: 'center',
    textShadowColor: 'rgb(106, 0, 205)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    fontWeight: '500',
  },
  termsContainer: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 5,
  },
  termsContent: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 20,
    marginBottom: 10,
  },
  paragraph: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 22,
    marginBottom: 10,
  },
  paragraphBold: {
    fontSize: 15,
    color: 'white',
    lineHeight: 22,
    marginBottom: 10,
    fontWeight: 'bold',
  },
  bulletPoint: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
    marginBottom: 6,
    marginLeft: 10,
  },
  lastUpdated: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 25,
    marginBottom: 10,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 5,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: 'rgb(106, 0, 205)',
    borderColor: 'rgb(106, 0, 205)',
  },
  checkboxText: {
    flex: 1,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
    fontWeight: '500',
  },
  buttonContainer: {
    gap: 12,
    marginBottom: 10,
  },
  acceptButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: "rgba(106, 0, 205, 1)",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  acceptButtonDisabled: {
    shadowOpacity: 0.1,
    elevation: 2,
  },
  buttonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 30,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
  },
  buttonText: {
    fontSize: 17,
    color: 'white',
    fontWeight: 'bold',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  declineButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  declineBlur: {
    paddingVertical: 16,
    paddingHorizontal: 30,
    alignItems: 'center',
  },
  declineText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
  },
});
