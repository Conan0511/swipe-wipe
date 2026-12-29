import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';

interface PermissionGateProps {
  status: 'denied' | 'undetermined';
  canAskAgain: boolean;
  onRequestPermission: () => void;
  onOpenSettings: () => void;
}

export function PermissionGate({
  status,
  canAskAgain,
  onRequestPermission,
  onOpenSettings,
}: PermissionGateProps) {
  const mustOpenSettings = status === 'denied' && !canAskAgain;

  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Ionicons name="images" size={38} color={Colors.accent} />
      </View>

      <Text style={styles.title}>Clean your iPhone photos in minutes</Text>
      <Text style={styles.subtitle}>
        Swipe left to queue photos for trash, swipe right to keep them. Nothing is
        erased until you confirm at the end.
      </Text>

      <View style={styles.featureList}>
        <FeatureRow
          icon="shield-checkmark-outline"
          color={Colors.keep}
          text="100% private & on-device — your photos never leave your iPhone"
        />
        <FeatureRow
          icon="layers-outline"
          color={Colors.accent}
          text="Batch delete queue — only one iOS confirmation popup per session"
        />
        <FeatureRow
          icon="time-outline"
          color={Colors.undo}
          text="Deleted items stay in Apple Photos' Recently Deleted for 30 days"
        />
      </View>

      <Pressable
        onPress={mustOpenSettings ? onOpenSettings : onRequestPermission}
        style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
      >
        <Ionicons
          name={mustOpenSettings ? 'settings-outline' : 'lock-open-outline'}
          size={19}
          color={Colors.bg}
        />
        <Text style={styles.ctaText}>
          {mustOpenSettings ? 'Open iPhone Settings' : 'Allow Photo Library Access'}
        </Text>
      </Pressable>
    </View>
  );
}

function FeatureRow({
  icon,
  color,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  text: string;
}) {
  return (
    <View style={styles.featureRow}>
      <View style={styles.featureIcon}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  iconCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: Colors.accentBg,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 26,
  },
  featureList: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    gap: 14,
    marginBottom: 28,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.text,
  },
  cta: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: Colors.text,
    paddingVertical: 16,
    borderRadius: 16,
  },
  ctaPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.bg,
  },
});
