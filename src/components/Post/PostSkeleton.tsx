import { StyleSheet, Text, View, Animated as RNAnimated } from 'react-native'
import React from 'react'
import { LinearGradient } from 'expo-linear-gradient';

// Skeleton Loader Component
const PostSkeleton = () => {
  const shimmerAnimation = React.useRef(new RNAnimated.Value(0)).current;

  React.useEffect(() => {
    const shimmer = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(shimmerAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        RNAnimated.timing(shimmerAnimation, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    );
    shimmer.start();
    return () => shimmer.stop();
  }, []);

  const shimmerStyle = {
    opacity: shimmerAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 0.7],
    }),
  };

  return (
    <View style={styles.container}>
      <View style={styles.imageWrapper}>
        <RNAnimated.View style={[styles.skeletonImage, shimmerStyle]}>
          <LinearGradient
            colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </RNAnimated.View>

        {/* Skeleton Header */}
        <RNAnimated.View style={[styles.skeletonHeader, shimmerStyle]}>
          <LinearGradient
            colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </RNAnimated.View>

        {/* Skeleton Buttons */}
        <View style={styles.skeletonButtons}>
          <RNAnimated.View style={[styles.skeletonButton, shimmerStyle]}>
            <LinearGradient
              colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </RNAnimated.View>
          <RNAnimated.View style={[styles.skeletonButton, shimmerStyle]}>
            <LinearGradient
              colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </RNAnimated.View>
        </View>

        {/* Skeleton Caption */}
        <RNAnimated.View style={[styles.skeletonCaption, shimmerStyle]}>
          <LinearGradient
            colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </RNAnimated.View>
      </View>
    </View>
  );
};

export { PostSkeleton };

const styles = StyleSheet.create({
  container: {
    width: 380,
    marginBottom: 0,
    shadowColor: "rgba(106, 0, 205, 1)",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  // Skeleton loader styles
  skeletonImage: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  skeletonHeader: {
    position: 'absolute',
    top: 14,
    left: 20,
    right: 20,
    height: 75,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  skeletonButtons: {
    position: 'absolute',
    bottom: 14,
    right: 8,
    alignItems: 'center',
    gap: 16,
  },
  skeletonButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  skeletonCaption: {
    position: 'absolute',
    bottom: 12,
    left: 10,
    width: 150,
    height: 60,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  imageWrapper: {
    position: 'relative',
    width: 380,
    height: 600,
    marginTop: 40,
    borderRadius: 30,
    overflow: 'hidden',
    alignSelf: 'center',
  },
})