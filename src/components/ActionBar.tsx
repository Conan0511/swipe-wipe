import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';

interface ActionBarProps {
  canUndo: boolean;
  hasActiveCard: boolean;
  trashCount: number;
  onUndo: () => void;
  onTrashPress: () => void;
  onKeepPress: () => void;
  onOpenTrashQueue: () => void;
}

export function ActionBar({
  canUndo,
  hasActiveCard,
  trashCount,
  onUndo,
  onTrashPress,
  onKeepPress,
  onOpenTrashQueue,
}: ActionBarProps) {
  return (
    <View style={styles.container}>
      <Pressable
        onPress={onUndo}
        disabled={!canUndo}
        accessibilityLabel="Undo last swipe"
        style={({ pressed }) => [
          styles.smallButton,
          !canUndo && styles.disabled,
          pressed && canUndo && styles.pressed,
        ]}
      >
        <Ionicons name="arrow-undo" size={22} color={Colors.undo} />
      </Pressable>

      <Pressable
        onPress={onTrashPress}
        disabled={!hasActiveCard}
        accessibilityLabel="Swipe left to trash"
        style={({ pressed }) => [
          styles.primaryButton,
          styles.trashButton,
          !hasActiveCard && styles.disabled,
          pressed && hasActiveCard && styles.pressed,
        ]}
      >
        <Ionicons name="trash-outline" size={28} color={Colors.trash} />
      </Pressable>

      <Pressable
        onPress={onKeepPress}
        disabled={!hasActiveCard}
        accessibilityLabel="Swipe right to keep"
        style={({ pressed }) => [
          styles.primaryButton,
          styles.keepButton,
          !hasActiveCard && styles.disabled,
          pressed && hasActiveCard && styles.pressed,
        ]}
      >
        <Ionicons name="checkmark" size={32} color={Colors.keep} />
      </Pressable>

      <Pressable
        onPress={onOpenTrashQueue}
        accessibilityLabel="Review trash queue"
        style={({ pressed }) => [
          styles.smallButton,
          trashCount > 0 && styles.trashQueueReady,
          pressed && styles.pressed,
        ]}
      >
        <Ionicons
          name="albums-outline"
          size={22}
          color={trashCount > 0 ? Colors.trash : Colors.textSecondary}
        />
        {trashCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {trashCount > 99 ? '99+' : trashCount}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
  },
  smallButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trashQueueReady: {
    borderColor: 'rgba(244, 63, 94, 0.45)',
    backgroundColor: Colors.trashBg,
  },
  primaryButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  trashButton: {
    backgroundColor: Colors.trashBg,
    borderColor: 'rgba(244, 63, 94, 0.45)',
  },
  keepButton: {
    backgroundColor: Colors.keepBg,
    borderColor: 'rgba(34, 197, 94, 0.45)',
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    transform: [{ scale: 0.93 }],
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 5,
    backgroundColor: Colors.trash,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.bg,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});
