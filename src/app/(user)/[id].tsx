import { View, Text, TouchableOpacity, Image, TextInput, Alert, ScrollView } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import * as FileSystem from "expo-file-system/legacy";
import React, { useEffect, useState } from "react";

export default function AddPostScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();

    const [image, setImage] = useState<string | null>(null);
    type LinkItem = { link: string; title?: string; image?: string };
    const [links, setLinks] = useState<string>("");
    const { starNameNow } = useLocalSearchParams();
    const [isUploading, setIsUploading] = useState(false);

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            quality: 0.8,
        });

        if (result.canceled) return;
        const uri = result.assets[0].uri;
        const uniqueName = `star_post_${Date.now()}.jpg`;

        try {
            const base64 = await FileSystem.readAsStringAsync(uri, { encoding: "base64" });
            const buffer = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

            const { error } = await supabase.storage
                .from("star_posts")
                .upload(uniqueName, buffer, { contentType: "image/jpeg" });

            if (error) throw new Error(error.message);

            const { data } = supabase.storage.from("star_posts").getPublicUrl(uniqueName);
            setImage(data.publicUrl);
        } catch (err: any) {
            Alert.alert("Error", err.message);
        }
    };

    const handlePost = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                Alert.alert("Error", "You must be logged in to post.");
                return;
            }

            if (!image || !links) {
                Alert.alert("Missing data", "Please select an image and add at least one link.");
                return;
            }

            let publicUrl = image;
            const isLocal = image.startsWith("file:");

            if (isLocal) {
                const base64 = await FileSystem.readAsStringAsync(image, { encoding: "base64" });
                const fileName = `post_${Date.now()}.jpg`;
                const fileBuffer = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

                const { error: uploadError } = await supabase.storage
                    .from("images")
                    .upload(`posts/${fileName}`, fileBuffer, { contentType: "image/jpeg" });

                if (uploadError) throw uploadError;

                const { data: publicUrlData } = supabase.storage
                    .from("images")
                    .getPublicUrl(`posts/${fileName}`);

                publicUrl = publicUrlData.publicUrl;
            }

            const linksArray = links
                .split(",")
                .map((l) => l.trim())
                .filter((l) => l);

            const { error: postError } = await supabase
                .from("posts")
                .insert({
                    star_id: id,     
                    photo_url: publicUrl,
                    links: linksArray,
                    created_at: new Date().toISOString(),
                    isStar: true,
                } as any);

            if (postError) throw postError;

            Alert.alert("Success!", "Star post uploaded successfully!");
            router.back();

        } catch (err: any) {
            console.error("Error uploading star post:", err);
            Alert.alert("Upload failed", err.message || "Unexpected error");
        }
    };

    return (
        <ScrollView style={{ flex: 1, backgroundColor: "#000", padding: 20, }}>
            <View style={{ marginTop: 40, }}>
                <Text style={{ color: "#fff", fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
                    Add Post for {starNameNow}
                </Text>

                <TouchableOpacity
                    onPress={pickImage}
                    style={{
                        backgroundColor: "#222",
                        padding: 16,
                        borderRadius: 10,
                        alignItems: "center",
                        marginBottom: 16,
                    }}
                >
                    <Text style={{ color: "#fff" }}>{image ? "Change Image" : "Pick Image"}</Text>
                </TouchableOpacity>

                {image && (
                    <Image
                        source={{ uri: image }}
                        style={{ width: "100%", height: 300, borderRadius: 12, marginBottom: 16 }}
                        resizeMode="cover"
                    />
                )}

                <TextInput
                    value={links}
                    onChangeText={setLinks} // receives a string, no TS error
                    placeholder="Add outfit links (comma separated)"
                    placeholderTextColor="#888"
                    style={{
                        backgroundColor: "#1f1f1f",
                        color: "#fff",
                        padding: 12,
                        borderRadius: 8,
                        marginBottom: 16,
                    }}
                    multiline
                />


                <TouchableOpacity
                    onPress={handlePost}
                    style={{
                        backgroundColor: "#9333EA",
                        paddingVertical: 14,
                        borderRadius: 8,
                        alignItems: "center",
                    }}
                >
                    <Text style={{ color: "#fff", fontWeight: "600", fontSize: 16 }}>Add Post</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

