import { View, Text, TouchableOpacity } from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter, usePathname } from 'expo-router';

export default function UniversalHeader() {
    const router = useRouter();
    const pathname = usePathname();

    const isActive = pathname === '/';

    return (
        <BlurView
            intensity={45}
            tint="dark"
            style={{
                width: '100%',
                height: 100,
                paddingTop: 40,
                paddingHorizontal: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'absolute',
                top: 0,
                left: 0,
                zIndex: 10,
            }}
        >
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => router.push('/')}>
                    <Text style={{
                        color: isActive ? 'white' : '#aaa',
                        fontSize: 18,
                        fontWeight: 'bold',
                        marginHorizontal: 12, // optional: adds space between buttons
                    }}>
                        For You
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => router.push('/(user)/weeklyTheme')}>
                    <Text style={{
                        color: isActive ? '#aaa' : 'white',
                        fontSize: 18,
                        fontWeight: 'bold',
                        marginHorizontal: 12, // optional: adds space between buttons
                    }}>
                        Weekly Theme
                    </Text>
                </TouchableOpacity>
            </View>
        </BlurView>
    );
}
