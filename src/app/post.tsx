import { StyleSheet, Image, TextInput, TouchableOpacity } from 'react-native';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { Button } from 'react-native-elements';
import { useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import ContentLoader, { Rect } from 'react-content-loader/native';
import { AntDesign } from '@expo/vector-icons';

export default function Post() {
  const router = useRouter();
  const { session, profile, isAdmin } = useAuth();
  const [latestUrl, setLatestUrl] = useState<string | null>(null);
  const [bio, setBio] = useState<string>("");
  const [imageLoading, setImageLoading] = useState(true);

  useEffect(() => {
    const fetchLatestPhoto = async () => {
      if (!session?.user?.id) return;
      const { data, error } = await supabase.storage
        .from('images')
        .list(session.user.id, { sortBy: { column: 'created_at', order: 'desc' } });

      if (error) {
        console.error('Error fetching images:', error);
        return;
      }
      if (data && data.length > 0) {
        const { data: signedUrlData, error: signedUrlError } = await supabase.storage
          .from('images')
          .createSignedUrl(`${session.user.id}/${data[0].name}`, 60 * 60);
        if (signedUrlError) {
          console.error('Error creating signed URL:', signedUrlError);
          return;
        }
        setLatestUrl(signedUrlData.signedUrl);
      }
    };
    fetchLatestPhoto();
  }, [session]);

  return (
    <View style={styles.image}>
      <TouchableOpacity
        style={[styles.cancelButton, { marginRight: 345, zIndex: 20, }]}
        onPress={() => router.replace("/(user)/takePhoto")}
      >
        <AntDesign name="close" size={25} color={"white"} />
      </TouchableOpacity>
      {latestUrl ? (
        <>
          {imageLoading && (
            <ContentLoader
              speed={5}
              width={220}
              height={300}
              viewBox="0 0 220 300"
              backgroundColor="#f3f3f3"
              foregroundColor="#ecebeb"
              style={{ position: 'absolute', top: 0 }}
            >
              <Rect x="0" y="0" rx="16" ry="16" width="220" height="300" />
            </ContentLoader>
          )}
          <Image
            source={{ uri: latestUrl }}
            style={{ width: 220, height: 300, borderRadius: 20 }}
            onLoadEnd={() => setImageLoading(false)}
          />
          <TextInput
            style={styles.input}
            placeholder="What's on your mind?"
            value={bio}
            onChangeText={setBio}
            maxLength={200}
            placeholderTextColor="#888"
          />
        </>
      ) : (
        <Text>No photo found</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    flex: 1,
    alignItems: 'center',
    marginTop: 80,
  },
  input: {
    marginTop: 60,
    width: '80%',
    minHeight: 48,
    padding: 12,
    fontSize: 16,
    color: 'white',
    textAlign: "center"
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  separator: {
    marginVertical: 30,
    height: 1,
    width: '80%',
  },
  cancelButton: {
    padding: 10, borderRadius: 100, opacity: 30,marginTop:-30,marginBottom:30,
  },
});
