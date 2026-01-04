import { View, Text, Pressable, StyleSheet, TextInput, Alert } from 'react-native'
import React, { useCallback, useState } from 'react'
import { useTheme } from '@react-navigation/native'
import { Ionicons, MaterialIcons } from '@expo/vector-icons'
import Toast from 'react-native-toast-message'
import useReportPost from '@/api/reports'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'

type ReportReasonProps = {
  text: string,
  onPress: () => void
}

function ReportReason({ text, onPress }: ReportReasonProps) {

    const {colors} = useTheme();

  const containerStyle = React.useMemo(() => ({
    borderTopWidth: 0.4,
    borderColor: colors.cardElement,
    padding: 16,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const
  }), [colors.cardElement]);

//   const textStyle = React.useMemo(() => ({ fontSize: 16 }), []);

  return (
    <Pressable onPress={onPress} style={containerStyle}>
      <Text style={{fontSize: 16, color: 'white'}}>{text}</Text>
      <Ionicons name='chevron-forward' size={20} color={colors.cardElement} />
    </Pressable>
  )
}


const CHARACTER_LIMIT = 50;

const REPORT_REASONS = [
    { text: "I don't like it", value: "I don't like it" },
    { text: 'Inappropriate content ( NSFW )', value: 'Inappropriate content(NSFW)' },
    { text: 'Spam or scam', value: 'Spam or scam' },
    { text: 'Impersonation or identity theft', value: 'Impersonation or identity theft' },
    { text: 'Offensive language, bullying or threats', value: 'Offensive language, bullying or threats' },
    { text: 'Violence or hate', value: 'Violence or hate' },
    ] as const;

const ReportSheet = ({selectedPost} : {selectedPost : string}) => {
    const {colors} = useTheme();
    const [reportStep, setReportStep] = useState<"select" | "details">("select");
    const [additionalReason, setAdditionalReason] = useState<string>('');
    const [reportReason, setReportReason] = useState<string>('');
    const {mutate: reportPost} = useReportPost();
    const router = useRouter();

    const handleSendReport = useCallback(() => {
        if (additionalReason.length > CHARACTER_LIMIT) {
        return Alert.alert(`Please do not use more than ${CHARACTER_LIMIT} characters on the additional reason!`);
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        reportPost({
            reason: reportReason,
            post_id: selectedPost,
            additional: additionalReason
        }, {
        onSuccess: () => {
            setAdditionalReason('');
            setReportReason('');
            router.back();
            Toast.show({
            type: 'success',
            text1: 'Successfully reported post!',
            text2: 'Admins will review your report and will act accordingly'
            });
        },
        onError: (error) => {
            Toast.show({
            type: 'error',
            text1: 'Failed to report post',
            text2: error instanceof Error ? error.message : 'Please try again'
            });
        }
        });
    }, [additionalReason, reportReason, selectedPost, reportPost]);

    return (
        <>
            {reportStep === 'select' && (
                <>
                    <Text style={styles.reportQuestion}>
                    Why do you want to report this post?
                    </Text>
                    <Text style={styles.reportSubtext}>
                    Your report is anonymous and the user won't be notified about your identity. It will be sent to the moderation team which will review the post.
                    </Text>
                    {REPORT_REASONS.map((reason) => (
                    <ReportReason
                        key={reason.value}
                        text={reason.text}
                        onPress={() => {
                        setReportStep('details');
                        setReportReason(reason.value);
                        }}
                    />
                    ))}
                </>
            )}

            {reportStep === 'details' && (
                <>
                <Pressable 
                    style={styles.backButton} 
                    onPress={() => setReportStep('select')}
                >
                </Pressable>
                <Text style={styles.reportQuestion}>
                    Would you like to add any additional details?
                </Text>
                <View style={[styles.textInputContainer, { backgroundColor: colors.card }]}>
                    <TextInput 
                    value={additionalReason} 
                    onChangeText={setAdditionalReason} 
                    placeholder='Optional details' 
                    textAlignVertical='top'
                    placeholderTextColor={colors.cardElement} 
                    style={{ height: 32, color: colors.text }} 
                    />
                    <Text style={[
                    styles.characterCount,
                    { color: additionalReason.length <= CHARACTER_LIMIT ? colors.cardElement : 'red' }
                    ]}>
                    {additionalReason.length}/{CHARACTER_LIMIT}
                    </Text>
                </View>
                <Pressable 
                    style={styles.sendReportButton} 
                    onPress={handleSendReport}
                >
                    <Text style={styles.sendReportText}>Send Report</Text>
                </Pressable>
                </>
            )}
        </>
  )
}

const styles = StyleSheet.create({
  modalContent: {
    paddingVertical: 5,
  },
  reportTitle: {
    fontSize: 16,
    marginBottom: 50,
    textAlign: 'center',
    fontWeight: '700'
  },
  reportQuestion: {
    fontSize: 20,
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 10,
    color: 'white',
  },
  reportSubtext: {
    fontSize: 16,
    textAlign: 'center',
    fontWeight: '500',
    marginBottom: 20,
    padding: 10,
    color: '#888'
  },
  backButton: {
    position: 'absolute',
    top: 8,
    left: 8
  },
  textInputContainer: {
    width: '92%',
    alignSelf: 'center',
    borderRadius: 16,
    height: '64%',
    padding: 10,
    paddingBottom: 0
  },
  characterCount: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    marginRight: 8
  },
  sendReportButton: {
    alignSelf: "flex-end",
    marginRight: 20,
    top: 32
  },
  sendReportText: {
    color: 'red',
    fontWeight: '600',
    fontSize: 16
  }
})

export default ReportSheet