import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter, usePathname } from 'expo-router';

export default function UniversalHeader() {
    const router = useRouter();
    const pathname = usePathname();

    const isForYou = pathname === '/';
    const isWeeklyTheme = pathname === '/weeklyTheme'
    const isCircle = pathname === '/snatchCircle';

    return (
        <View
            style={{
                width: '100%',
                height: 130,
                paddingTop: 40, 
                paddingHorizontal: 16,
                position: 'absolute',
                top: 0,
                left: 0,
                zIndex: 10,
                backgroundColor: 'transparent' 
            }}
        >
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                    alignItems: 'center',
                    paddingHorizontal: 20,
                    justifyContent: 'center',
                    flexGrow: 1,
                }}
                style={{ flex: 1 }}
            >
                <TouchableOpacity onPress={() => router.push('/')} style={{ marginHorizontal: 12 }}>
                    <Text style={{
                        color: isForYou ? 'white' : '#aaa',
                        fontSize: 25,
                        fontWeight: 'bold',
                        textAlign: 'center',
                    }}>
                        For You
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => router.push('/(user)/weeklyTheme')} style={{ marginHorizontal: 12 }}>
                    <Text style={{
                        color: !isWeeklyTheme ? '#aaa' : 'white',
                        fontSize: 25,
                        fontWeight: 'bold',
                        textAlign: 'center',
                    }}>
                        Weekly Theme
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => router.push('/(user)/snatchCircle')} style={{ marginHorizontal: 12 }}>
                    <Text style={{
                        color: isCircle ? 'white' : '#aaa',
                        fontSize: 25,
                        fontWeight: 'bold',
                        textAlign: 'center',
                    }}>
                        Snatch Circle
                    </Text>
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
}
