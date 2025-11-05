import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
  ScrollView,
  RefreshControl,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Stack, useRouter } from "expo-router";
import UniversalHeader from "../universalHeader";
import { supabase } from "@/lib/supabase";
import * as FileSystem from "expo-file-system/legacy";
import { StyleSheet } from "react-native";
import { Dimensions } from "react-native";
import { useGetAllPosts } from "@/api/posts";
import { useNavigation } from "expo-router";
import Post from "@/components/Post";
import Colors from "@/constants/Colors";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { Tables } from "@/types/database.types";

type FitItem = {
  id: string;
  name: string;
  image: string;
  outfit: string;
  brand?: string;
};

export const TheVault = () => {
  const [fits, setFits] = useState<FitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [newStarName, setNewStarName] = useState("");
  const [newStarAvatar, setNewStarAvatar] = useState("");
  const [creatingStar, setCreatingStar] = useState(false);
  const starNameNow = ('');
  const scrollRef = useRef<ScrollView>(null);
  const navigation = useNavigation() as BottomTabNavigationProp<any>;

  const router = useRouter();

  type PostType = Tables<'posts'>;
  type ShortProfile = {
    id: string,
    username: string,
    avatar_url: string | null,
  }

  type PostWithProfile = PostType & { profiles: ShortProfile };

  useEffect(() => {
    const fetchStars = async () => {
      setLoading(true);
      const { data: stars, error } = await supabase.from("star_accounts").select("*");

      if (error) {
        console.error("Error fetching stars:", error.message);
        setLoading(false);
        return;
      }

      const fits: FitItem[] = (stars || []).map((star: any) => ({
        id: star.id,
        name: star.name,
        image: star.avatar,
        outfit: star.outfit || "",
        brand: star.brand || undefined,
      }));

      setFits(fits);
      setLoading(false);
    };

    const checkAdmin = async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (userData?.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("group")
          .eq("id", userData.user.id)
          .single();
        if (profile?.group === "ADMIN") setIsAdmin(true);
      }
    };

    fetchStars();
    checkAdmin();
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]?.uri) return null;

    const uri = result.assets[0].uri;
    const uniqueName = `${Date.now()}.jpg`;

    try {
      const fileBase64 = await FileSystem.readAsStringAsync(uri, { encoding: "base64" });
      const buffer = Uint8Array.from(atob(fileBase64), (c) => c.charCodeAt(0));

      const { error } = await supabase.storage
        .from("avatars")
        .upload(uniqueName, buffer, { contentType: "image/jpeg" });

      if (error) throw new Error(error.message);

      const { data: publicData } = supabase.storage
        .from("avatars")
        .getPublicUrl(uniqueName);

      return publicData.publicUrl;
    } catch (err: any) {
      Alert.alert("Error", err.message);
      return null;
    }
  };

  const createStar = async () => {
    if (!newStarName || !newStarAvatar) {
      Alert.alert("Error", "Please enter a name and select an avatar.");
      return;
    }

    setCreatingStar(true);

    const { error } = await supabase
      .from("star_accounts")
      .insert({ name: newStarName, avatar: newStarAvatar });

    setCreatingStar(false);

    if (error) {
      Alert.alert("Error", error.message);
    } else {
      Alert.alert("Success", `${newStarName} added!`);
      setFits((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          name: newStarName,
          image: newStarAvatar,
          outfit: "",
          brand: "",
        },
      ]);
      setNewStarName("");
      setNewStarAvatar("");
      setShowForm(false);
    }
  };

  const {
    data: posts = [],
    error,
    refetch,
    isRefetching: refetching
  } = useGetAllPosts();

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', (e) => {
      onRefresh();
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: -5, animated: false });
      }, 300); // after animation duration
    });
    return unsubscribe;
  }, [navigation, onRefresh]);

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#000",
          }}
        >
          <ActivityIndicator size="large" color="#fff" />
          <Text style={{ color: "#fff", marginTop: 16 }}>Loading fits...</Text>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <UniversalHeader />

      <View style={{ flex: 1, backgroundColor: "#000", paddingHorizontal: 16, paddingTop: 120 }}>
        {isAdmin && (
          <View style={{ marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setShowForm((prev) => !prev)}
              style={{
                backgroundColor: "#2563EB",
                paddingVertical: 10,
                borderRadius: 8,
                marginBottom: 8,
                zIndex: 1000
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "600", textAlign: "center" }}>
                {showForm ? "Cancel" : "Create New Star"}
              </Text>
            </TouchableOpacity>

            {showForm && (
              <View style={{ backgroundColor: "#1f1f1f", padding: 16, borderRadius: 8, zIndex: 9999 }}>
                <TextInput
                  placeholder="Star Name"
                  value={newStarName}
                  onChangeText={setNewStarName}
                  placeholderTextColor="#888"
                  style={{
                    backgroundColor: "#2c2c2c",
                    color: "#fff",
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 6,
                    marginBottom: 8,
                  }}
                />

                <TouchableOpacity
                  onPress={async () => {
                    const url = await pickImage();
                    if (url) setNewStarAvatar(url);
                  }}
                  style={{
                    backgroundColor: "#16A34A",
                    paddingVertical: 10,
                    borderRadius: 6,
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ color: "#fff", textAlign: "center" }}>
                    {newStarAvatar ? "Change Avatar" : "Pick Avatar"}
                  </Text>
                </TouchableOpacity>

                {newStarAvatar && (
                  <Image
                    source={{ uri: newStarAvatar }}
                    style={{
                      width: 100,
                      height: 100,
                      borderRadius: 50,
                      alignSelf: "center",
                      marginBottom: 8,
                    }}
                  />
                )}

                <TouchableOpacity
                  onPress={createStar}
                  style={{ backgroundColor: "#1D4ED8", paddingVertical: 10, borderRadius: 6 }}
                  disabled={creatingStar}
                >
                  <Text style={{ color: "#fff", fontWeight: "600", textAlign: "center" }}>
                    {creatingStar ? "Creating..." : "Create Star"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </View>
      <View style={styles.container}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ paddingTop: 6, paddingBottom: 120, alignItems: 'center' }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refetching}
              onRefresh={onRefresh}
              tintColor={Colors.light.tint}
              progressViewOffset={110}
            />
          }
        >
          {/* Profiles */}
          {isAdmin && (
            <FlatList
              data={fits}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: 12,
              }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    router.push({
                      pathname: "/(user)/[id]",
                      params: { id: item.id, starNameNow: item.name },
                    });
                  }}

                  style={{
                    alignItems: "center",
                    marginRight: 16,
                    marginTop: 100
                  }}
                >
                  <Image
                    source={{ uri: item.image }}
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 65,
                      borderWidth: 3,
                      borderColor: "#f20089",
                    }}
                    resizeMode="cover"
                  />
                  <Text
                    style={{
                      color: "#fff",
                      fontSize: 12,
                      marginTop: 6,
                      textAlign: "center",
                      width: 70,
                    }}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                </TouchableOpacity>
              )}
            />
          )}
          {posts
            .filter((post: PostWithProfile) => Boolean((post as any).is_star || (post as any).isStar))
            .map((post: PostWithProfile) => (
              <Post
                key={post.id}
                post={post}
                avatarSize={32}
                usernameFontSize={22}
              />
            ))}
        </ScrollView>
      </View>
    </>
  );
};

export default TheVault;

const { width } = Dimensions.get('window');
const styles = StyleSheet.create({

  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end'
  },
  modalContent: {
    // position: 'absolute',
    // bottom: 0,
    paddingVertical: 5,
  },
  container: {
    marginTop: -800,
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
    marginBottom: 30,
    backgroundColor: '#222',
    borderRadius: 16,
    alignItems: 'center',
    padding: 20,
    width: width * 1,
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
  caption: {
    color: 'white',
    fontSize: 18,
    marginTop: 25,
    alignSelf: "flex-start"
  },
  timeText: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '500',
    fontStyle: 'italic',
    bottom: 80,
  },
  badgeWrapper: {
    alignSelf: 'flex-start',
    backgroundColor: '#222',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.5,
    shadowRadius: 2,
    elevation: 3,
    marginLeft: 55,
    marginRight: 20,
  },
});