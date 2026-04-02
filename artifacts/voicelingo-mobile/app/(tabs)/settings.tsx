import { Feather } from "@expo/vector-icons";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDesignVoice } from "@workspace/api-client-react";

import { useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";

const PREVIEW_TEXT =
  "Hello! I'm your language tutor. Let's practice together!";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const { selectedVoiceDescription, selectedVoiceId, setSelectedVoice } =
    useApp();

  const [voiceDesc, setVoiceDesc] = useState("");
  const [previewResult, setPreviewResult] = useState<{
    voiceId: string;
    name: string;
    audioBase64: string;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const soundRef = useRef<Audio.Sound | null>(null);

  // NOTE: generated hooks need callbacks nested under `mutation` key
  const designVoice = useDesignVoice({
    mutation: {
      onSuccess: (data) => {
        if (data.previewAudioBase64) {
          setPreviewResult({
            voiceId: data.voiceId,
            name: data.name,
            audioBase64: data.previewAudioBase64,
          });
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      },
      onError: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      },
    },
  });

  const handleDesign = () => {
    if (!voiceDesc.trim()) return;
    setPreviewResult(null);
    // NOTE: generated mutations need { data: <body> } wrapper
    designVoice.mutate({
      data: {
        description: voiceDesc.trim(),
        previewText: PREVIEW_TEXT,
      },
    });
  };

  const handlePreview = async () => {
    if (!previewResult || isPlaying) return;
    try {
      setIsPlaying(true);
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });
      const tempUri =
        (FileSystem.cacheDirectory ?? "") + "voice_preview.mp3";
      await FileSystem.writeAsStringAsync(
        tempUri,
        previewResult.audioBase64,
        { encoding: FileSystem.EncodingType.Base64 }
      );
      const { sound } = await Audio.Sound.createAsync({ uri: tempUri });
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded || status.didJustFinish) {
          setIsPlaying(false);
          sound.unloadAsync();
          soundRef.current = null;
        }
      });
      await sound.playAsync();
    } catch {
      setIsPlaying(false);
    }
  };

  const handleSaveVoice = () => {
    if (!previewResult) return;
    setSelectedVoice(previewResult.voiceId, voiceDesc.trim());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setPreviewResult(null);
    setVoiceDesc("");
  };

  const handleClearVoice = () => {
    setSelectedVoice("", "Default");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: isWeb ? 67 : 16,
          paddingBottom: insets.bottom + 32 + (isWeb ? 34 : 0),
        },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      {/* Current voice */}
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
        Current Tutor Voice
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.voiceRow}>
          <View
            style={[
              styles.voiceIcon,
              { backgroundColor: colors.primary + "22" },
            ]}
          >
            <Feather name="mic" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.voiceName, { color: colors.foreground }]}>
              {selectedVoiceId ? selectedVoiceDescription : "Default Voice"}
            </Text>
            <Text
              style={[
                styles.voiceSubtitle,
                { color: colors.mutedForeground },
              ]}
            >
              {selectedVoiceId
                ? "Custom ElevenLabs voice"
                : "ElevenLabs Rachel"}
            </Text>
          </View>
          {!!selectedVoiceId && (
            <TouchableOpacity
              testID="clear-voice"
              onPress={handleClearVoice}
              activeOpacity={0.7}
            >
              <Feather name="x" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Design section */}
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.foreground, marginTop: 28 },
        ]}
      >
        Design Your Tutor Voice
      </Text>
      <Text
        style={[styles.sectionSubtitle, { color: colors.mutedForeground }]}
      >
        Describe your ideal tutor and ElevenLabs will generate a unique voice.
      </Text>

      <TextInput
        testID="voice-description-input"
        style={[
          styles.input,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            color: colors.foreground,
          },
        ]}
        placeholder="e.g. A warm, encouraging female tutor with a slight French accent"
        placeholderTextColor={colors.mutedForeground}
        value={voiceDesc}
        onChangeText={setVoiceDesc}
        multiline
        numberOfLines={3}
        maxLength={400}
      />

      <TouchableOpacity
        testID="design-voice-btn"
        onPress={handleDesign}
        disabled={designVoice.isPending || !voiceDesc.trim()}
        style={[
          styles.primaryBtn,
          {
            backgroundColor:
              !voiceDesc.trim() || designVoice.isPending
                ? colors.muted
                : colors.primary,
          },
        ]}
        activeOpacity={0.85}
      >
        {designVoice.isPending ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <>
            <Feather name="zap" size={16} color="#fff" />
            <Text style={styles.primaryBtnText}>Generate Voice</Text>
          </>
        )}
      </TouchableOpacity>

      {designVoice.isError && (
        <Text style={[styles.errorText, { color: colors.destructive }]}>
          Failed to design voice. Please try again.
        </Text>
      )}

      {/* Preview result */}
      {previewResult && (
        <View
          style={[
            styles.card,
            styles.resultCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.voiceRow}>
            <View
              style={[
                styles.voiceIcon,
                { backgroundColor: "#22c55e22" },
              ]}
            >
              <Feather name="check" size={18} color="#22c55e" />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.voiceName, { color: colors.foreground }]}
              >
                "{previewResult.name}"
              </Text>
              <Text
                style={[
                  styles.voiceSubtitle,
                  { color: colors.mutedForeground },
                ]}
              >
                Voice generated — preview before saving
              </Text>
            </View>
          </View>

          <View style={styles.resultBtns}>
            <TouchableOpacity
              testID="preview-voice-btn"
              onPress={handlePreview}
              disabled={isPlaying}
              style={[styles.outlineBtn, { borderColor: colors.border }]}
              activeOpacity={0.7}
            >
              {isPlaying ? (
                <ActivityIndicator color={colors.primary} size="small" />
              ) : (
                <>
                  <Feather name="play" size={14} color={colors.primary} />
                  <Text
                    style={[
                      styles.outlineBtnText,
                      { color: colors.primary },
                    ]}
                  >
                    Preview
                  </Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              testID="save-voice-btn"
              onPress={handleSaveVoice}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: colors.primary,
                  flex: 1,
                  marginTop: 0,
                },
              ]}
              activeOpacity={0.85}
            >
              <Feather name="check" size={14} color="#fff" />
              <Text style={styles.primaryBtnText}>Use This Voice</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* About */}
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.foreground, marginTop: 32 },
        ]}
      >
        About
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text
          style={[styles.aboutText, { color: colors.mutedForeground }]}
        >
          VoiceLingo uses OpenAI Whisper for transcription, GPT-4o for
          natural translation, and ElevenLabs for lifelike speech.
        </Text>
        <Text
          style={[
            styles.aboutText,
            { color: colors.mutedForeground, marginTop: 8 },
          ]}
        >
          Built for the ElevenHacks Replit Challenge.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 12 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 4,
    marginTop: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  resultCard: { gap: 12 },
  voiceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  voiceIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  voiceName: { fontSize: 16, fontWeight: "600" },
  voiceSubtitle: { fontSize: 13, marginTop: 2 },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    fontSize: 15,
    lineHeight: 22,
    minHeight: 90,
    textAlignVertical: "top",
  },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  primaryBtnText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  outlineBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  outlineBtnText: { fontSize: 14, fontWeight: "500" },
  resultBtns: { flexDirection: "row", gap: 10 },
  errorText: { fontSize: 13, textAlign: "center" },
  aboutText: { fontSize: 14, lineHeight: 21 },
});
