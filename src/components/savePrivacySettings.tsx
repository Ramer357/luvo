import { supabase } from "@/lib/supabase";

export async function savePrivacySettings(settings: {
  isPrivateProfile: boolean;
  aiRecognitionConsent: boolean;
}) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("profiles")
    .update(settings)
    .eq("id", user?.id);

  if (error) throw error;
  return data;
}
