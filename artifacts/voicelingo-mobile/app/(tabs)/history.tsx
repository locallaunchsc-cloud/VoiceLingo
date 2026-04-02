import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PhraseRecord, useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function HistoryItem({
  item,
  onCopy,
}: {
  item: PhraseRecord;
  onCopy: (text: string) => void;
}) {
  const colors = useColors();

  return (
    <View
      style={[
        styles.item,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.itemHeader}>
        <View
          style={[
            styles.langBadge,
            { backgroundColor: colors.primary + "22" },
          ]}
        >
          <Text style={[styles.langText, { color: colors.primary }]}>
            {item.targetLanguageName}
          </Text>
        </View>
        <Text style={[styles.timestamp, { color: colors.mutedForeground }]}>
          {timeAgo(item.timestamp)}
        </Text>
      </View>
      <Text
        style={[styles.sourceText, { color: colors.mutedForeground }]}
        numberOfLines={1}
      >
        {item.sourceText}
      </Text>
      <Text style={[styles.translationText, { color: colors.foreground }]}>
        {item.translation}
      </Text>
      {!!item.romanization && (
        <Text style={[styles.romanization, { color: colors.primary }]}>
          {item.romanization}
        </Text>
      )}
      <TouchableOpacity
        testID={`copy-history-${item.id}`}
        onPress={() => onCopy(item.translation)}
        style={styles.copyBtn}
        activeOpacity={0.7}
      >
        <Feather name="copy" size={14} color={colors.mutedForeground} />
      </TouchableOpacity>
    </View>
  );
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { history, clearHistory } = useApp();
  const isWeb = Platform.OS === "web";

  const handleCopy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleClear = () => {
    Alert.alert("Clear History", "Delete all saved translations?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: () => {
          clearHistory();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        },
      },
    ]);
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: isWeb ? 67 : 0,
        },
      ]}
    >
      {history.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="clock" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No history yet
          </Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Your translated phrases will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <HistoryItem item={item} onCopy={handleCopy} />
          )}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 20 + (isWeb ? 34 : 0) },
          ]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <TouchableOpacity
              testID="clear-history"
              onPress={handleClear}
              style={styles.clearBtn}
            >
              <Text style={[styles.clearText, { color: colors.destructive }]}>
                Clear all
              </Text>
            </TouchableOpacity>
          }
          scrollEnabled={history.length > 0}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginTop: 8,
  },
  emptyText: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  clearBtn: {
    alignSelf: "flex-end",
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  clearText: {
    fontSize: 14,
    fontWeight: "500",
  },
  item: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 6,
    position: "relative",
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  langBadge: {
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  langText: {
    fontSize: 12,
    fontWeight: "600",
  },
  timestamp: {
    fontSize: 12,
  },
  sourceText: {
    fontSize: 13,
  },
  translationText: {
    fontSize: 17,
    fontWeight: "600",
    lineHeight: 24,
  },
  romanization: {
    fontSize: 13,
    fontStyle: "italic",
  },
  copyBtn: {
    position: "absolute",
    bottom: 14,
    right: 14,
    padding: 4,
  },
});
