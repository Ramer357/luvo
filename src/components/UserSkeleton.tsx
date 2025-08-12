import SkeletonPlaceholder from "react-native-skeleton-placeholder";
import { View, StyleSheet } from "react-native";

export const UserSkeleton = ({ avatarSize }: { avatarSize: number }) => {
  return (
    <SkeletonPlaceholder>
      <View style={styles.container}>
        <View style={{ width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }} />
        <View style={{ marginLeft: 8, width: 120, height: 16, borderRadius: 4 }} />
      </View>
    </SkeletonPlaceholder>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 8
  }
});
