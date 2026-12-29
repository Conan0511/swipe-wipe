import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSharedValue } from 'react-native-reanimated';
import { useSwipeWipe } from '@/context/SwipeWipeContext';
import { Colors } from '@/theme/colors';
import { FilterPills } from '@/components/FilterPills';
import { PermissionGate } from '@/components/PermissionGate';
import { SwipeCard, type SwipeCardHandle } from '@/components/SwipeCard';
import { ActionBar } from '@/components/ActionBar';

export default function HomeScreen() {
  const {
    permissionStatus,
    canAskAgain,
    requestPhotoPermission,
    openDeviceSettings,
    manageLimitedPhotos,
    filter,
    setFilter,
    deck,
    trashQueue,
    history,
    stats,
    reviewedCount,
    isLoadingDeck,
    swipeLeft,
    swipeRight,
    undoLast,
    toggleFavorite,
    resetReviewed,
    refreshLibrary,
  } = useSwipeWipe();

  const topCardRef = useRef<SwipeCardHandle>(null);
  const dragProgress = useSharedValue(0);

  const handleOpenOptions = () => {
    Alert.alert('Library Options', 'Manage your swipe review progress.', [
      {
        text: 'Refresh Photo Library',
        onPress: () => {
          refreshLibrary();
        },
      },
      {
        text: `Reset Kept History (${reviewedCount})`,
        style: 'destructive',
        onPress: () => {
          Alert.alert(
            'Reset Reviewed Photos?',
            'Previously kept photos will appear in your swipe deck again. Nothing will be deleted.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Reset',
                style: 'destructive',
                onPress: () => {
                  resetReviewed();
                },
              },
            ]
          );
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  if (permissionStatus === 'loading') {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.accent} />
          <Text style={styles.helperText}>Checking photo permissions…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (permissionStatus === 'denied' || permissionStatus === 'undetermined') {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <PermissionGate
          status={permissionStatus}
          canAskAgain={canAskAgain}
          onRequestPermission={requestPhotoPermission}
          onOpenSettings={openDeviceSettings}
        />
      </SafeAreaView>
    );
  }

  const topItem = deck[0];
  const nextItem = deck[1];

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Swipe Wipe</Text>
          <Text style={styles.subtitle}>
            {stats.totalDeleted} wiped · {stats.totalKept} kept
          </Text>
        </View>

        <View style={styles.headerActions}>
          {trashQueue.length > 0 ? (
            <Pressable
              onPress={() => router.push('/trash')}
              style={({ pressed }) => [
                styles.trashChip,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="trash-outline" size={14} color={Colors.trash} />
              <Text style={styles.trashChipText}>Review ({trashQueue.length})</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={handleOpenOptions}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            accessibilityLabel="Library options"
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={Colors.text} />
          </Pressable>
        </View>
      </View>

      {permissionStatus === 'limited' ? (
        <Pressable onPress={manageLimitedPhotos} style={styles.limitedBanner}>
          <Ionicons name="lock-closed-outline" size={14} color={Colors.undo} />
          <Text style={styles.limitedBannerText}>
            Limited photo access active · Tap to select more photos
          </Text>
        </Pressable>
      ) : null}

      <FilterPills selected={filter} onSelect={setFilter} />

      {/* Swipe Deck */}
      <View style={styles.deckArea}>
        {isLoadingDeck ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={Colors.accent} />
            <Text style={styles.helperText}>Loading your photos…</Text>
          </View>
        ) : topItem ? (
          <View style={styles.cardStack}>
            {nextItem ? (
              <SwipeCard
                key={nextItem.id}
                item={nextItem}
                isTop={false}
                dragProgress={dragProgress}
                onSwipeLeft={swipeLeft}
                onSwipeRight={swipeRight}
                onToggleFavorite={toggleFavorite}
              />
            ) : null}

            <SwipeCard
              ref={topCardRef}
              key={topItem.id}
              item={topItem}
              isTop
              dragProgress={dragProgress}
              onSwipeLeft={swipeLeft}
              onSwipeRight={swipeRight}
              onToggleFavorite={toggleFavorite}
            />
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="sparkles" size={32} color={Colors.keep} />
            </View>
            <Text style={styles.emptyTitle}>All caught up!</Text>
            <Text style={styles.emptyBody}>
              You’ve reviewed every item in this filter.
              {trashQueue.length > 0
                ? ` You have ${trashQueue.length} item${trashQueue.length === 1 ? '' : 's'} waiting in your trash queue.`
                : ''}
            </Text>

            <View style={styles.emptyActions}>
              {trashQueue.length > 0 ? (
                <Pressable
                  onPress={() => router.push('/trash')}
                  style={({ pressed }) => [
                    styles.emptyPrimaryBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.emptyPrimaryBtnText}>
                    Review Trash ({trashQueue.length})
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={refreshLibrary}
                style={({ pressed }) => [
                  styles.emptySecondaryBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="refresh" size={17} color={Colors.text} />
                <Text style={styles.emptySecondaryBtnText}>Refresh Library</Text>
              </Pressable>

              {reviewedCount > 0 ? (
                <Pressable
                  onPress={handleOpenOptions}
                  style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.linkBtnText}>
                    Reset kept history ({reviewedCount})
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        )}
      </View>

      {/* Directional Hint */}
      <View style={styles.hintRow}>
        <Text style={styles.hintLeft}>← Swipe left to delete</Text>
        <Text style={styles.hintDot}>•</Text>
        <Text style={styles.hintRight}>Swipe right to keep →</Text>
      </View>

      {/* Bottom Action Bar */}
      <ActionBar
        canUndo={history.length > 0}
        hasActiveCard={Boolean(topItem)}
        trashCount={trashQueue.length}
        onUndo={undoLast}
        onTrashPress={() => topCardRef.current?.swipeLeft()}
        onKeepPress={() => topCardRef.current?.swipeRight()}
        onOpenTrashQueue={() => router.push('/trash')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12.5,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trashChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.trashBg,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.45)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  trashChipText: {
    color: Colors.trash,
    fontSize: 12.5,
    fontWeight: '700',
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
  limitedBanner: {
    marginHorizontal: 18,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: Colors.undoBg,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  limitedBannerText: {
    color: Colors.undo,
    fontSize: 12.5,
    fontWeight: '600',
  },
  deckArea: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  cardStack: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  helperText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  emptyCard: {
    flex: 1,
    borderRadius: 26,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.keepBg,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 8,
  },
  emptyBody: {
    fontSize: 14.5,
    lineHeight: 21,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyActions: {
    width: '100%',
    gap: 10,
    alignItems: 'center',
  },
  emptyPrimaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.trash,
    paddingVertical: 14,
    borderRadius: 14,
  },
  emptyPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  emptySecondaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingVertical: 13,
    borderRadius: 14,
  },
  emptySecondaryBtnText: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  linkBtn: {
    paddingVertical: 8,
  },
  linkBtnText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingTop: 4,
  },
  hintLeft: {
    fontSize: 12,
    color: Colors.trash,
    fontWeight: '600',
    opacity: 0.85,
  },
  hintDot: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  hintRight: {
    fontSize: 12,
    color: Colors.keep,
    fontWeight: '600',
    opacity: 0.85,
  },
});
