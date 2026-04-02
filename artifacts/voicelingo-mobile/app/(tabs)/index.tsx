import { Feather } from "@expo/vector-icons";
import { Audio } from "expo-av";
import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  useSpeakText,
  useTranscribeAudio,
  useTranslatePhrase,
} from "@workspace/api-client-react";

import { LANGUAGES, SCENARIOS, useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";

type Mode = "idle" | "recording" | "transcribing" | "translating" | "done" | "playing";

interface TranslationResult {
  sourceText: string;
  translation: string;
  romanization?: string;
  explanation?: string;
}

const STATUS_MESSAGES: Record<Mode, string> = {
  idle: "Tap to speak",
  recording: "Listening...",
  transcribing: "Transcribing...",
  translating: "Translating...",
  done: "Translation ready",
  playing: "Playing...",
};

export default function PracticeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const {
    targetLanguage,
    setTargetLanguage,
    scenario,
    setScenario,
    selectedVoiceId,
    addToHistory,
  } = useApp();

  const [mode, setMode] = useState<Mode>("idle");
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  const transcribeMutation = useTranscribeAudio();
  const translateMutation = useTranslatePhrase();
  const speakMutation = useSpeakText();

  const startPulse = useCallback(() => {
    pulseLoopRef.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.18,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoopRef.current.start();
  }, [pulseAnim]);

  const stopPulse = useCallback(() => {
    pulseLoopRef.current?.stop();
    Animated.timing(pulseAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [pulseAnim]);

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== "granted") {
        setError("Microphone permission is required.");
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      await rec.startAsync();
      recordingRef.current = rec;
      setMode("recording");
      startPulse();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      setError("Could not start recording.");
    }
  }, [startPulse]);

  const stopAndProcess = useCallback(async () => {
    const rec = recordingRef.current;
    if (!rec) return;
    try {
      stopPulse();
      await rec.stopAndUnloadAsync();
      recordingRef.current = null;
      const uri = rec.getURI();
      if (!uri) {
        setError("Recording failed.");
        setMode("idle");
        return;
      }
      setMode("transcribing");
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // NOTE: all generated mutations require { data: <body> } wrapper
      const transcribeResult = await transcribeMutation.mutateAsync({
        data: {
          audioBase64: base64,
          mimeType: "audio/m4a",
          sourceLanguage: "en",
        },
      });

      const transcript = transcribeResult.transcript;
      if (!transcript) {
        setError("Could not hear anything. Please try again.");
        setMode("idle");
        return;
      }

      setMode("translating");
      const translateResult = await translateMutation.mutateAsync({
        data: {
          text: transcript,
          sourceLanguage: "en",
          targetLanguage: targetLanguage.code,
          scenario: scenario ?? undefined,
        },
      });

      const translated: TranslationResult = {
        sourceText: transcript,
        translation: translateResult.translation,
        romanization: translateResult.romanization,
        explanation: translateResult.explanation,
      };
      setResult(translated);
      setMode("done");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      addToHistory({
        sourceText: transcript,
        translation: translateResult.translation,
        romanization: translateResult.romanization,
        explanation: translateResult.explanation,
        targetLanguage: targetLanguage.code,
        targetLanguageName: targetLanguage.name,
        voiceId: selectedVoiceId ?? undefined,
      });
    } catch {
      setError("Something went wrong. Check your connection and try again.");
      setMode("idle");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [
    stopPulse,
    transcribeMutation,
    translateMutation,
    targetLanguage,
    scenario,
    addToHistory,
    selectedVoiceId,
  ]);

  const handleMicPress = useCallback(() => {
    if (mode === "idle" || mode === "done") {
      if (mode === "done") setResult(null);
      startRecording();
    } else if (mode === "recording") {
      stopAndProcess();
    }
  }, [mode, startRecording, stopAndProcess]);

  const handlePlay = useCallback(async () => {
    if (!result || mode === "playing") return;
    try {
      setMode("playing");
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
      // NOTE: generated mutation requires { data: <body> }
      const speakResult = await speakMutation.mutateAsync({
        data: {
          text: result.translation,
          voiceId: selectedVoiceId ?? undefined,
          language: targetLanguage.code,
        },
      });
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });
      const tempUri = (FileSystem.cacheDirectory ?? "") + "voicelingo_tts.mp3";
      await FileSystem.writeAsStringAsync(tempUri, speakResult.audioBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const { sound } = await Audio.Sound.createAsync({ uri: tempUri });
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded || status.didJustFinish) {
          setMode("done");
          sound.unloadAsync();
          soundRef.current = null;
        }
      });
      await sound.playAsync();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      setMode("done");
    }
  }, [result, mode, speakMutation, selectedVoiceId, targetLanguage]);

  const handleCopy = useCallback(async () => {
    if (!result) return;
    await Clipboard.setStringAsync(result.translation);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [result]);

  const handleReset = useCallback(() => {
    setResult(null);
    setError(null);
    setMode("idle");
  }, []);

  const isProcessing =
    mode === "transcribing" || mode === "translating" || mode === "playing";
  const micColor =
    mode === "recording"
      ? "#EF4444"
      : isProcessing
      ? colors.mutedForeground
      : colors.primary;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: isWeb ? 67 : insets.top,
        },
      ]}
    >
      {/* Top bar: language picker */}
      <View style={styles.topBar}>
        <TouchableOpacity
          testID="lang-picker-btn"
          onPress={() => setShowLangPicker((v) => !v)}
          style={[
            styles.langPill,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
          activeOpacity={0.8}
        >
          <Text style={styles.langFlag}>{targetLanguage.flag}</Text>
          <Text style={[styles.langName, { color: colors.foreground }]}>
            {targetLanguage.name}
          </Text>
          <Feather
            name={showLangPicker ? "chevron-up" : "chevron-down"}
            size={14}
            color={colors.mutedForeground}
          />
        </TouchableOpacity>
        <Text style={[styles.appName, { color: colors.foreground }]}>
          VoiceLingo
        </Text>
      </View>

      {/* Language picker dropdown */}
      {showLangPicker && (
        <View
          style={[
            styles.langDropdown,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.langGrid}>
              {LANGUAGES.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  testID={`lang-option-${lang.code}`}
                  onPress={() => {
                    setTargetLanguage(lang);
                    setShowLangPicker(false);
                    setResult(null);
                    setMode("idle");
                  }}
                  style={[
                    styles.langOption,
                    {
                      backgroundColor:
                        lang.code === targetLanguage.code
                          ? colors.primary + "22"
                          : "transparent",
                      borderColor:
                        lang.code === targetLanguage.code
                          ? colors.primary + "44"
                          : colors.border,
                    },
                  ]}
                >
                  <Text style={styles.langOptionFlag}>{lang.flag}</Text>
                  <Text
                    style={[
                      styles.langOptionName,
                      {
                        color:
                          lang.code === targetLanguage.code
                            ? colors.primary
                            : colors.foreground,
                      },
                    ]}
                  >
                    {lang.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      )}

      {/* Scenario chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scenarioScroll}
        style={styles.scenarioRow}
      >
        <TouchableOpacity
          key="none"
          testID="scenario-none"
          onPress={() => setScenario(null)}
          style={[
            styles.chip,
            {
              backgroundColor:
                scenario === null ? colors.primary : colors.card,
              borderColor:
                scenario === null ? colors.primary : colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.chipText,
              {
                color: scenario === null ? "#fff" : colors.mutedForeground,
              },
            ]}
          >
            Any
          </Text>
        </TouchableOpacity>
        {SCENARIOS.map((s) => (
          <TouchableOpacity
            key={s}
            testID={`scenario-${s.toLowerCase().replace(" ", "-")}`}
            onPress={() => setScenario(scenario === s ? null : s)}
            style={[
              styles.chip,
              {
                backgroundColor:
                  scenario === s ? colors.primary : colors.card,
                borderColor: scenario === s ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color: scenario === s ? "#fff" : colors.mutedForeground,
                },
              ]}
            >
              {s}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Center: Mic button */}
      <View style={styles.centerArea}>
        {error ? (
          <View style={styles.errorBox}>
            <Feather name="alert-circle" size={20} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>
              {error}
            </Text>
            <TouchableOpacity testID="retry-btn" onPress={handleReset}>
              <Text style={[styles.retryText, { color: colors.primary }]}>
                Try again
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  backgroundColor: micColor + "22",
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            />
            <TouchableOpacity
              testID="mic-button"
              onPress={handleMicPress}
              disabled={isProcessing}
              style={[
                styles.micButton,
                { backgroundColor: micColor },
              ]}
              activeOpacity={0.85}
            >
              {isProcessing ? (
                <ActivityIndicator color="#fff" size="large" />
              ) : (
                <Feather
                  name={mode === "recording" ? "square" : "mic"}
                  size={36}
                  color="#fff"
                />
              )}
            </TouchableOpacity>
            <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
              {STATUS_MESSAGES[mode]}
            </Text>
          </>
        )}
      </View>

      {/* Translation card */}
      {result && (mode === "done" || mode === "playing") && (
        <View
          style={[
            styles.translationCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.sourceText, { color: colors.mutedForeground }]}>
            "{result.sourceText}"
          </Text>
          <Text style={[styles.translationText, { color: colors.foreground }]}>
            {result.translation}
          </Text>
          {!!result.romanization && (
            <Text style={[styles.romanization, { color: colors.primary }]}>
              {result.romanization}
            </Text>
          )}
          {!!result.explanation && (
            <Text
              style={[styles.explanation, { color: colors.mutedForeground }]}
            >
              {result.explanation}
            </Text>
          )}
          <View style={styles.cardActions}>
            <TouchableOpacity
              testID="play-btn"
              onPress={handlePlay}
              disabled={mode === "playing" || speakMutation.isPending}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: colors.primary + "18",
                  borderColor: colors.primary + "44",
                },
              ]}
              activeOpacity={0.7}
            >
              {mode === "playing" || speakMutation.isPending ? (
                <ActivityIndicator color={colors.primary} size="small" />
              ) : (
                <Feather name="volume-2" size={18} color={colors.primary} />
              )}
              <Text style={[styles.actionBtnText, { color: colors.primary }]}>
                {mode === "playing" ? "Playing" : "Hear it"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="copy-btn"
              onPress={handleCopy}
              style={[
                styles.actionBtn,
                { backgroundColor: colors.muted, borderColor: colors.border },
              ]}
              activeOpacity={0.7}
            >
              <Feather name="copy" size={18} color={colors.mutedForeground} />
              <Text
                style={[
                  styles.actionBtnText,
                  { color: colors.mutedForeground },
                ]}
              >
                Copy
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="new-phrase-btn"
              onPress={handleReset}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: colors.muted,
                  borderColor: colors.border,
                  flex: 0,
                  paddingHorizontal: 14,
                },
              ]}
              activeOpacity={0.7}
            >
              <Feather name="refresh-cw" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={{ height: isWeb ? 34 : 0 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  langPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 100,
    borderWidth: 1,
  },
  langFlag: { fontSize: 18 },
  langName: { fontSize: 15, fontWeight: "600" },
  appName: { fontSize: 17, fontWeight: "700", letterSpacing: -0.3 },
  langDropdown: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    marginBottom: 4,
  },
  langGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  langOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 100,
    borderWidth: 1,
  },
  langOptionFlag: { fontSize: 16 },
  langOptionName: { fontSize: 13, fontWeight: "500" },
  scenarioRow: { maxHeight: 48 },
  scenarioScroll: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: "center",
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 100,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: "500" },
  centerArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },
  pulseRing: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  micButton: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#EE5230",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 12,
  },
  statusText: { fontSize: 15, fontWeight: "500", letterSpacing: 0.2 },
  errorBox: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 32,
  },
  errorText: { fontSize: 15, textAlign: "center", lineHeight: 22 },
  retryText: { fontSize: 15, fontWeight: "600" },
  translationCard: {
    margin: 16,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 8,
    marginBottom: 8,
  },
  sourceText: { fontSize: 13, fontStyle: "italic" },
  translationText: { fontSize: 22, fontWeight: "700", lineHeight: 30 },
  romanization: { fontSize: 14, fontStyle: "italic", fontWeight: "500" },
  explanation: { fontSize: 13, lineHeight: 19 },
  cardActions: { flexDirection: "row", gap: 8, marginTop: 4 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionBtnText: { fontSize: 14, fontWeight: "600" },
});
