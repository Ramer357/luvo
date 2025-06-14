import { Dimensions, FlatList, SafeAreaView, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Image } from 'react-native';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { useGetSaved } from '@/api/saved';
import { MaterialIcons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { useEffect, useState } from 'react';

export default function Wardrobe() {
  // const {data: posts} = useGetSaved();
const [posts, setPosts] = useState<any>(null);
  useEffect(()=>{
    const fetchPosts = async() => {
      const { data, error } = await supabase
        .from('saved')
        .select('*, profiles(username, avatar_url)')
        .order('created_at', { ascending: false });
      if(error) throw new Error(error.message);
      setPosts(data);
        
    }
    fetchPosts();
  },[]);

 const getAvatarUrl = (avatarPath: string) => {
    if (!avatarPath) return 'https://ui-avatars.com/api/?name=User';
    if (avatarPath.startsWith('http')) return avatarPath;
      const supabaseUrl = 'https://dnypqbxkdjvxgnxykhia.supabase.co';
    return `${supabaseUrl}/storage/v1/object/public/avatars/${avatarPath}`;
  };
  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={posts}
        renderItem={(post) =>{
          // console.log(post.item);
          return(
          <View key={post.item.id?.toString() ?? Math.random().toString()} style={styles.card}>
            <View style={styles.cardHeader}>
              <Image
                source={{ uri: getAvatarUrl(post.item.profiles?.avatar_url) }}  
                style={styles.avatar}
              />
              <Text style={styles.profileName}>{post.item.profiles?.username || 'Unknown'}</Text>
            </View>
            <View>
              <Image
                source={{ uri: post.item.photo_url }}
                style={styles.image}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.bio}>{post.item.bio}</Text>
            <View style={{ flexDirection: 'row', backgroundColor: "transparent", top: -45, marginRight: 230 }}>
              <Text style={{ color: '#fff', fontSize: 20, right: 16, top: 1 }}>
                {post.item.likes || 0}
              </Text>
            </View>
          </View>
          )
        }
        }
        
      />
    </SafeAreaView>
  );
}
const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  center: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    marginTop: 20,
    marginBottom: 30,
    backgroundColor: '#222',
    borderRadius: 16,
    alignItems: 'center',
    padding: 20,
    width: width * 0.9,
    height: width * 1.7,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  image: {
    width: '105%',
    height: '90%',
    borderRadius: 12,
    marginBottom: 16,
  },
  bio: {
    color: 'white',
    fontSize: 18,
    marginTop: 20,
    textAlign: 'center',
  },
  link: {
    color: '#8900b9',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
    marginTop: 30,
    left: 25,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 10,
    backgroundColor: '#ccc',
  },
  profileName: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 26,
  },
});
