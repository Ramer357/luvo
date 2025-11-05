import React, { useEffect, useState } from "react";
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
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Stack, useRouter } from "expo-router";
import UniversalHeader from "../universalHeader";
import { supabase } from "@/lib/supabase";
import * as FileSystem from "expo-file-system/legacy";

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

  const router = useRouter();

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
        .from("star_avatars")
        .upload(uniqueName, buffer, { contentType: "image/jpeg" });

      if (error) throw new Error(error.message);

      const { data: publicData } = supabase.storage
        .from("star_avatars")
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
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "600", textAlign: "center" }}>
                {showForm ? "Cancel" : "Create New Star"}
              </Text>
            </TouchableOpacity>

            {showForm && (
              <View style={{ backgroundColor: "#1f1f1f", padding: 16, borderRadius: 8 }}>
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

        {/* Profiles */}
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
      </View>
    </>
  );
};

export default TheVault;
