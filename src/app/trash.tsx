import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { MediaType } from 'expo-media-library';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSwipeWipe } from '@/context/SwipeWipeContext';
import type { MediaItem } from '@/types/media';
import { Colors } from '@/theme/colors';
import { formatDuration } from '@/utils/format';

const COLUMNS = 3;
const GRID_GAP = 6;
const HORIZONTAL_PADDING = 16;
const TILE_SIZE = Math.floor(
  (Dimensions.get('window').width - HORIZONTAL_PADDING * 2 - GRID_GAP * (COLUMNS - 1)) /
    COLUMNS
);

export default function TrashReviewScreen() {
  const {
    trashQueue,
    isDeletingTrash,
    restoreFromTrash,
    restoreAllTrash,
    confirmEmptyTrash,
  } = useSwipeWipe();

  const handleEmptyTrash = async () => {
    const result = await confirmEmptyTrash();
    if (!result.cancelled && result.deletedCount > 0) {
      Alert.alert(
        'Moved to Recently Deleted',
        `${result.deletedCount} item${result.deletedCount === 1 ? '' : 's'} removed from your library. You can still recover them from Apple Photos' Recently Deleted album for 30 days.`,
        [
          {
            text: 'Done',
            onPress: () => router.back(),
          },
        ]
      );
    }
  };

  const handleRestoreAll = () => {
    Alert.alert(
      'Keep all queued items?',
      `All ${trashQueue.length} items will be removed from the trash queue and marked as kept.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Keep All',
          onPress: () => {
            restoreAllTrash();
            router.back();
          },
        },
      ]
    );
  };

  const renderTile = ({ item }: { item: MediaItem }) => {
    const isVideo = item.mediaType === MediaType.VIDEO;
    return (
      <Pressable
        onPress={() => restoreFromTrash(item.id)}
        style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}
        accessibilityLabel="Tap to restore item from trash queue"
      >
        <Image
          source={{ uri: item.id }}
          style={styles.tileImage}
          contentFit="cover"
          cachePolicy="memory-disk"
        />

        <View style={styles.restoreBadge}>
          <Ionicons name="arrow-undo" size={12} color="#FFFFFF" />
        </View>

        {isVideo ? (
          <View style={styles.videoTag}>
            <Ionicons name="play" size={10} color="#FFFFFF" />
            <Text style={styles.videoTagText}>{formatDuration(item.duration)}</Text>
          </View>
        ) : null}
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.handleBar} />

      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Trash Queue ({trashQueue.length})</Text>
          <Text style={styles.subtitle}>Tap any photo to keep it instead</Text>
        </View>

        <View style={styles.headerButtons}>
          {trashQueue.length > 0 ? (
            <Pressable
              onPress={handleRestoreAll}
              style={({ pressed }) => [styles.keepAllBtn, pressed && styles.pressed]}
            >
              <Text style={styles.keepAllText}>Keep All</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            accessibilityLabel="Close trash queue"
          >
            <Ionicons name="close" size={20} color={Colors.text} />
          </Pressable>
        </View>
      </View>

      <View style={styles.safetyStrip}>
        <Ionicons name="shield-checkmark-outline" size={16} color={Colors.keep} />
        <Text style={styles.safetyText}>
          Deleting asks iOS once and moves items to Recently Deleted for 30 days.
        </Text>
      </View>

      {trashQueue.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="trash-bin-outline" size={44} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Trash queue is empty</Text>
          <Text style={styles.emptySubtitle}>
            Swipe left on photos you don’t need and review them here before deleting.
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Text style={styles.backBtnText}>Back to Swiping</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <FlatList
            data={trashQueue}
            keyExtractor={(item) => item.id}
            numColumns={COLUMNS}
            renderItem={renderTile}
            contentContainerStyle={styles.gridContent}
            columnWrapperStyle={styles.gridRow}
            showsVerticalScrollIndicator={false}
          />

          <View style={styles.footer}>
            <Pressable
              onPress={handleEmptyTrash}
              disabled={isDeletingTrash}
              style={({ pressed }) => [
                styles.deleteCta,
                isDeletingTrash && styles.disabled,
                pressed && !isDeletingTrash && styles.pressed,
              ]}
            >
              {isDeletingTrash ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="trash" size={19} color="#FFFFFF" />
                  <Text style={styles.deleteCtaText}>
                    Delete {trashQueue.length} Item{trashQueue.length === 1 ? '' : 's'}{' '}
                    from iPhone
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  handleBar: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderStrong,
    marginTop: 8,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  keepAllBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Colors.keepBg,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.35)',
  },
  keepAllText: {
    color: Colors.keep,
    fontSize: 12.5,
    fontWeight: '700',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safetyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: HORIZONTAL_PADDING,
    marginBottom: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  safetyText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.textSecondary,
  },
  gridContent: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingBottom: 20,
    gap: GRID_GAP,
  },
  gridRow: {
    gap: GRID_GAP,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tilePressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  restoreBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(11, 13, 18, 0.76)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoTag: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
  },
  videoTagText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
  },
  footer: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.bg,
  },
  deleteCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: Colors.trash,
    paddingVertical: 16,
    borderRadius: 16,
  },
  deleteCtaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 12,
  },
  backBtn: {
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  backBtnText: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.6,
  },
});
