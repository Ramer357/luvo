import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { useTheme } from "@react-navigation/native";
import { supabase } from "@/lib/supabase";
import { Image } from "expo-image";

type Props = {
  size: number;
  url: string | null; // filename like "1762352610020.jpg"
  onUpload?: (filePath: string) => void;
  showButton: boolean;
  onLoadEnd?: () => void;
};

const Avatar = ({
  url,
  size = 50,
  onUpload = () => { },
  showButton,
  onLoadEnd = () => { },
}: Props) => {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const { colors } = useTheme();

  const avatarSizeStyle = { width: size, height: size, borderRadius: size / 2 };

  useEffect(() => {
    if (url) {
      const publicUrl = `https://dnypqbxkdjvxgnxykhia.supabase.co/storage/v1/object/public/avatars/${url}`;
      setAvatarUrl(publicUrl);
      onLoadEnd();
    } else {
      setAvatarUrl(null);
    }
  }, [url]);


  const pickImage = async () => {
    try {
      setUploading(true);

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
      });

      if (result.canceled || !result.assets?.length) return;

      const image = result.assets[0];
      if (!image.uri) throw new Error("No image URI!");

      // Convert image to ArrayBuffer
      const arrayBuffer = await fetch(image.uri).then((res) => res.arrayBuffer());
      const fileExt = image.uri.split(".").pop()?.toLowerCase() ?? "jpg";
      const fileName = `${Date.now()}.${fileExt}`;

      // Upload to Supabase storage
      const { data, error } = await supabase.storage
        .from("avatars")
        .upload(fileName, arrayBuffer, { contentType: image.type ?? "image/jpeg" });

      if (error) throw error;

      onUpload(data.path); // Returns filename
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setUploading(false);
      setModalVisible(false);
    }
  };

  return (
    <View>
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={[avatarSizeStyle, styles.image]}
          contentFit="cover"
        />
      ) : (
        <View style={[avatarSizeStyle, styles.image, { backgroundColor: colors.background, justifyContent: "center", alignItems: "center" }]}>
          <Feather name="user" size={size / 2} color={colors.text} />
        </View>
      )}

      {showButton && (
        <TouchableOpacity
          style={[styles.cameraIcon, { borderRadius: size / 10 }]}
          onPress={() => setModalVisible(true)}
          disabled={uploading}
        >
          <Feather name="camera" size={size / 5} color="#fff" />
        </TouchableOpacity>
      )}

      {/* Modal for uploading */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Change Avatar</Text>

            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <TouchableOpacity
                style={styles.modalOption}
                onPress={pickImage}
              >
                <View style={[styles.modalOptionBox, { backgroundColor: colors.card }]}>
                  <MaterialIcons name="photo-library" size={50} color={colors.text} />
                  <Text style={{ color: colors.text, marginTop: 10 }}>Choose From Library</Text>
                </View>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={{ marginTop: 20 }}
              onPress={() => setModalVisible(false)}
            >
              <Text style={{ color: "red", textAlign: "center", fontSize: 16 }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    overflow: "hidden",
  },
  cameraIcon: {
    position: "absolute",
    bottom: 0,
    right: 5,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 4,
    zIndex: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: 350,
    borderRadius: 15,
    padding: 24,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 18,
    marginBottom: 16,
    fontWeight: "600",
  },
  modalOption: {
    padding: 12,
    width: 170,
    height: 150,
  },
  modalOptionBox: {
    flex: 1,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
});

export default Avatar;
