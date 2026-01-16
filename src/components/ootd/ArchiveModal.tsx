import React, { useState, useMemo } from 'react';
import {
  Modal,
  StyleSheet,
  Dimensions,
  Pressable,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { Calendar, DateData } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useGetOOTDArchiveDates, useGetOOTDByDate } from '@/api/ootd';
import * as Haptics from 'expo-haptics';

const { width, height } = Dimensions.get('window');

type ArchiveModalProps = {
  visible: boolean;
  onClose: () => void;
};

export default function ArchiveModal({ visible, onClose }: ArchiveModalProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Calculate date range (last 90 days)
  const dateRange = useMemo(() => {
    const today = new Date();
    const endDate = today.toISOString().split('T')[0];
    const startDate = new Date(today.setDate(today.getDate() - 90))
      .toISOString()
      .split('T')[0];
    return { startDate, endDate };
  }, []);

  // Fetch dates with OOTD activity
  const { data: archiveDates, isLoading: loadingDates } = useGetOOTDArchiveDates(
    dateRange.startDate,
    dateRange.endDate
  );

  // Fetch posts for selected date
  const { data: postsForDate, isLoading: loadingPosts } = useGetOOTDByDate(
    selectedDate
  );

  // Mark dates on calendar
  const markedDates = useMemo(() => {
    const marked: any = {};

    // Mark dates with OOTD posts
    archiveDates?.forEach((date) => {
      marked[date] = {
        marked: true,
        dotColor: '#6A00CD',
      };
    });

    // Highlight selected date
    if (selectedDate) {
      marked[selectedDate] = {
        ...marked[selectedDate],
        selected: true,
        selectedColor: '#6A00CD',
      };
    }

    return marked;
  }, [archiveDates, selectedDate]);

  const handleDayPress = (day: DateData) => {
    setSelectedDate(day.dateString);
  };

  const handleClose = () => {
    setSelectedDate(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFillObject} />

        <View style={styles.modalContent}>
          <ScrollView 
            contentContainerStyle={styles.modalContentContainer}
            showsVerticalScrollIndicator={false}
          >
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>📅 OOTD Archive</Text>
            <Pressable onPress={handleClose}>
              <Ionicons name="close-circle" size={32} color="#6A00CD" />
            </Pressable>
          </View>

          {/* Calendar */}
          {loadingDates ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#6A00CD" />
              <Text style={styles.loadingText}>Loading calendar...</Text>
            </View>
          ) : (
            <Calendar
              onDayPress={handleDayPress}
              markedDates={markedDates}
              theme={{
                backgroundColor: '#1a1a1a',
                calendarBackground: '#1a1a1a',
                textSectionTitleColor: '#888',
                selectedDayBackgroundColor: '#6A00CD',
                selectedDayTextColor: '#ffffff',
                todayTextColor: '#6A00CD',
                dayTextColor: '#ffffff',
                textDisabledColor: '#444',
                dotColor: '#6A00CD',
                selectedDotColor: '#ffffff',
                arrowColor: '#6A00CD',
                monthTextColor: '#ffffff',
                textDayFontWeight: '500',
                textMonthFontWeight: 'bold',
                textDayHeaderFontWeight: '600',
              }}
              maxDate={new Date().toISOString().split('T')[0]}
              minDate={dateRange.startDate}
              enableSwipeMonths={true}
            />
          )}

          {/* Selected Date Posts */}
          {selectedDate && (
            <View style={styles.postsSection}>
              <Text style={styles.dateTitle}>
                {new Date(selectedDate).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>

              {loadingPosts ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#6A00CD" />
                  <Text style={styles.loadingText}>Loading OOTDs...</Text>
                </View>
              ) : postsForDate && postsForDate.length > 0 ? (
                <View style={styles.imagesGrid}>
                  {postsForDate.map((post, index) => (
                    <View key={post.id} style={styles.imageContainer}>
                      <TouchableOpacity
                        style={styles.imageTouchable}
                        onPress={() => {
                          // Could add full-screen image view here later
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        }}
                      >
                        <Image
                          source={{ uri: post.photo_url || '' }}
                          style={styles.postImage}
                          resizeMode="cover"
                        />
                        <View style={styles.imageOverlay}>
                          <View style={styles.imageInfo}>
                            <Ionicons name="heart" size={14} color="white" />
                            <Text style={styles.likeCount}>{post.likes_count || 0}</Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Ionicons name="shirt-outline" size={60} color="#888" />
                  <Text style={styles.emptyText}>
                    No OOTDs posted on this day
                  </Text>
                </View>
              )}
            </View>
          )}

          {!selectedDate && (
            <View style={styles.instructionBox}>
              <Ionicons name="hand-left" size={24} color="#6A00CD" />
              <Text style={styles.instructionText}>
                Tap a marked date to view OOTDs
              </Text>
            </View>
          )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.95,
    maxHeight: height * 0.85,
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalContentContainer: {
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  dateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    marginBottom: 12,
    marginTop: 20,
  },
  postsSection: {
    marginTop: 20,
    backgroundColor: 'transparent',
  },
  postsList: {
    flex: 1,
  },
  postItem: {
    marginBottom: 16,
    position: 'relative',
  },
  winnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  winnerText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#888',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
  },
  instructionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(106, 0, 205, 0.1)',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
  },
  instructionText: {
    color: '#6A00CD',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
  imagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingVertical: 10,
    backgroundColor:'transparent',
  },
  imageContainer: {
    width: (width * 0.95 - 60) / 3, // 3 images per row with some padding
    marginBottom: 15,
    position: 'relative',
    backgroundColor:'transparent',
  },
  imageTouchable: {
    position: 'relative',
    borderRadius: 8,
    overflow: 'hidden',
  },
  postImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor:'transparent',
  },
  imageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor:'transparent',
  },
  likeCount: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
    backgroundColor:'transparent',
  },
});
