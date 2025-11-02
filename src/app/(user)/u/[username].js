import { View, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

export const options = {
  tabBarButton: () => null,
};

export default function UserProfile() {
  const { username } = useLocalSearchParams();
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ color: 'white' }}>Profile of @{username}</Text>
    </View>
  );
}