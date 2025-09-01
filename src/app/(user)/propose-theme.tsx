import React, { useState } from 'react';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useCreateThemeProposal } from '@/api/theme_proposals';
import Toast from 'react-native-toast-message';

export default function ProposeThemeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { mutate: createProposal, isPending } = useCreateThemeProposal();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [emoji, setEmoji] = useState('');

  const handleSubmit = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a theme name');
      return;
    }

    if (name.length < 3) {
      Alert.alert('Error', 'Theme name must be at least 3 characters long');
      return;
    }

    if (name.length > 50) {
      Alert.alert('Error', 'Theme name must be less than 50 characters');
      return;
    }

    createProposal(
      {
        name: name.trim(),
        description: description.trim() || undefined,
        emoji: emoji.trim() || undefined,
      },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          Toast.show({
            type: 'success',
            text1: 'Theme Proposed!',
            text2: 'Your theme has been submitted for review',
          });
          router.back();
        },
        onError: (error) => {
          Alert.alert('Error', error.message);
        },
      }
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: 'black' }]}>
      <LinearGradient
        colors={['rgba(136, 0, 185, 0.3)', 'transparent']}
        style={styles.backgroundGradient}
      />

      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="chevron-back" size={28} color="#8900b9" />
            </Pressable>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Propose Theme
            </Text>
            <View style={styles.headerSpacer} />
          </View>

          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Info Card */}
            <View style={styles.infoCard}>
              <FontAwesome5 name="lightbulb" size={24} color="#8900b9" />
              <View style={styles.infoText}>
                <Text style={[styles.infoTitle, { color: colors.text }]}>
                  Suggest a Weekly Theme
                </Text>
                <Text style={[styles.infoSubtitle, { color: colors.text }]}>
                  Help the community by proposing new weekly outfit themes.
                  Admins will review and may add them to future voting rounds.
                </Text>
              </View>
            </View>

            {/* Form */}
            <View style={styles.form}>
              {/* Theme Name */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Theme Name *
                </Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g., Cottagecore, Y2K, Gothic"
                  placeholderTextColor={colors.text + '60'}
                  maxLength={50}
                />
                <Text style={[styles.charCount, { color: colors.text }]}>
                  {name.length}/50
                </Text>
              </View>

              {/* Emoji */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Emoji (Optional)
                </Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  value={emoji}
                  onChangeText={setEmoji}
                  placeholder="🌸 🔥 ✨"
                  placeholderTextColor={colors.text + '60'}
                  maxLength={2}
                />
              </View>

              {/* Description */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Description (Optional)
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    { color: colors.text, borderColor: colors.border }
                  ]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Describe the theme, styling ideas, or inspiration..."
                  placeholderTextColor={colors.text + '60'}
                  multiline
                  numberOfLines={4}
                  maxLength={200}
                  textAlignVertical="top"
                />
                <Text style={[styles.charCount, { color: colors.text }]}>
                  {description.length}/200
                </Text>
              </View>
            </View>

          {/* Submit Button */}
          <View style={styles.footer}>
            <Pressable
              style={[
                styles.submitButton,
                (!name.trim() || isPending) && styles.submitButtonDisabled
              ]}
              onPress={handleSubmit}
              disabled={!name.trim() || isPending}
            >
              <LinearGradient
                colors={['#8900b9', '#ec4899']}
                style={styles.submitGradient}
              >
                {isPending ? (
                  <Text style={styles.submitButtonText}>Submitting...</Text>
                ) : (
                  <Text style={styles.submitButtonText}>Propose Theme</Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 300,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'transparent',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(137, 0, 185, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginLeft: 15,
    flex: 1,
  },
  headerSpacer: {
    width: 44,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    backgroundColor: 'transparent',
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(137, 0, 185, 0.1)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(137, 0, 185, 0.3)',
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    backgroundColor: 'transparent',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  infoSubtitle: {
    fontSize: 14,
    opacity: 0.8,
    lineHeight: 20,
  },
  form: {
    backgroundColor: 'transparent',
  },
  inputGroup: {
    marginBottom: 24,
    backgroundColor: 'transparent',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  textArea: {
    height: 100,
  },
  charCount: {
    fontSize: 12,
    textAlign: 'right',
    marginTop: 4,
    opacity: 0.6,
  },
  footer: {
    padding: 20,
    backgroundColor: 'transparent',
    bottom: 32,
  },
  submitButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
});