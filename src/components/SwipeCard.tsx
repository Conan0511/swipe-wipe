import React, { forwardRef, useCallback, useImperativeHandle, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { MediaType } from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { MediaItem } from '@/types/media';
import { Colors } from '@/theme/colors';
import { formatDateLabel, formatResolution, getMediaBadge } from '@/utils/format';
import { VideoPreview } from '@/components/VideoPreview';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.27;
const OFFSCREEN_X = SCREEN_WIDTH * 1.45;
const VELOCITY_THRESHOLD = 720;

export interface SwipeCardHandle {
  swipeLeft: () => void;
  swipeRight: () => void;
}

interface SwipeCardProps {
  item: MediaItem;
  isTop: boolean;
  dragProgress: SharedValue<number>;
  onSwipeLeft: (item: MediaItem) => void;
  onSwipeRight: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
}

export const SwipeCard = forwardRef<SwipeCardHandle, SwipeCardProps>(function SwipeCard(
  { item, isTop, dragProgress, onSwipeLeft, onSwipeRight, onToggleFavorite },
  ref
) {
  const [contentFit, setContentFit] = useState<'cover' | 'contain'>('cover');
  const [playingVideo, setPlayingVideo] = useState(false);

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const crossedThreshold = useSharedValue(false);
  const isDismissing = useSharedValue(false);

  const triggerThresholdHaptic = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const commitSwipe = useCallback(
    (direction: 'left' | 'right') => {
      if (direction === 'left') {
        onSwipeLeft(item);
      } else {
        onSwipeRight(item);
      }
    },
    [item, onSwipeLeft, onSwipeRight]
  );

  const animateDismiss = useCallback(
    (direction: 'left' | 'right') => {
      if (isDismissing.value) return;
      isDismissing.value = true;
      setPlayingVideo(false);
      const targetX = direction === 'left' ? -OFFSCREEN_X : OFFSCREEN_X;
      dragProgress.value = withTiming(1, { duration: 220 });
      translateX.value = withTiming(targetX, { duration: 220 }, (finished) => {
        if (finished) {
          dragProgress.value = 0;
          scheduleOnRN(commitSwipe, direction);
        }
      });
    },
    [commitSwipe, dragProgress, isDismissing, translateX]
  );

  useImperativeHandle(
    ref,
    () => ({
      swipeLeft: () => animateDismiss('left'),
      swipeRight: () => animateDismiss('right'),
    }),
    [animateDismiss]
  );

  const panGesture = Gesture.Pan()
    .enabled(isTop)
    .activeOffsetX([-10, 10])
    .onUpdate((event) => {
      if (isDismissing.value) return;
      translateX.value = event.translationX;
      translateY.value = event.translationY * 0.25;

      const progress = Math.min(Math.abs(event.translationX) / SWIPE_THRESHOLD, 1);
      dragProgress.value = progress;

      const nowCrossed = Math.abs(event.translationX) >= SWIPE_THRESHOLD;
      if (nowCrossed && !crossedThreshold.value) {
        crossedThreshold.value = true;
        scheduleOnRN(triggerThresholdHaptic);
      } else if (!nowCrossed && crossedThreshold.value) {
        crossedThreshold.value = false;
      }
    })
    .onEnd((event) => {
      if (isDismissing.value) return;
      const shouldSwipeRight =
        event.translationX > SWIPE_THRESHOLD ||
        (event.velocityX > VELOCITY_THRESHOLD && event.translationX > 36);
      const shouldSwipeLeft =
        event.translationX < -SWIPE_THRESHOLD ||
        (event.velocityX < -VELOCITY_THRESHOLD && event.translationX < -36);

      if (shouldSwipeLeft || shouldSwipeRight) {
        const direction = shouldSwipeLeft ? 'left' : 'right';
        isDismissing.value = true;
        const targetX = direction === 'left' ? -OFFSCREEN_X : OFFSCREEN_X;
        dragProgress.value = withTiming(1, { duration: 200 });
        translateX.value = withTiming(targetX, { duration: 200 }, (finished) => {
          if (finished) {
            dragProgress.value = 0;
            scheduleOnRN(commitSwipe, direction);
          }
        });
      } else {
        crossedThreshold.value = false;
        translateX.value = withSpring(0, { damping: 18, stiffness: 230 });
        translateY.value = withSpring(0, { damping: 18, stiffness: 230 });
        dragProgress.value = withSpring(0, { damping: 18, stiffness: 230 });
      }
    });

  const topCardStyle = useAnimatedStyle(() => {
    const rotateDeg = interpolate(
      translateX.value,
      [-SCREEN_WIDTH * 0.6, 0, SCREEN_WIDTH * 0.6],
      [-14, 0, 14],
      Extrapolation.CLAMP
    );
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotateDeg}deg` },
      ],
    };
  });

  const underCardStyle = useAnimatedStyle(() => {
    const scale = interpolate(dragProgress.value, [0, 1], [0.94, 1], Extrapolation.CLAMP);
    const opacity = interpolate(dragProgress.value, [0, 1], [0.65, 1], Extrapolation.CLAMP);
    const shiftY = interpolate(dragProgress.value, [0, 1], [12, 0], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [{ translateY: shiftY }, { scale }],
    };
  });

  const deleteStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, -24, 0],
      [1, 0.2, 0],
      Extrapolation.CLAMP
    ),
  }));

  const keepStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [0, 24, SWIPE_THRESHOLD],
      [0, 0.2, 1],
      Extrapolation.CLAMP
    ),
  }));

  const tintOverlayStyle = useAnimatedStyle(() => {
    const deleteAlpha = interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD * 1.2, 0],
      [0.24, 0],
      Extrapolation.CLAMP
    );
    const keepAlpha = interpolate(
      translateX.value,
      [0, SWIPE_THRESHOLD * 1.2],
      [0, 0.22],
      Extrapolation.CLAMP
    );
    if (deleteAlpha > 0.01) {
      return { backgroundColor: `rgba(244, 63, 94, ${deleteAlpha})` };
    }
    if (keepAlpha > 0.01) {
      return { backgroundColor: `rgba(34, 197, 94, ${keepAlpha})` };
    }
    return { backgroundColor: 'transparent' };
  });

  const badge = getMediaBadge(item);
  const resolution = formatResolution(item.width, item.height);
  const isVideo = item.mediaType === MediaType.VIDEO;

  const cardBody = (
    <Animated.View
      style={[styles.card, isTop ? topCardStyle : underCardStyle]}
      pointerEvents={isTop ? 'auto' : 'none'}
    >
      <Image
        source={{ uri: item.id }}
        style={styles.media}
        contentFit={contentFit}
        transition={120}
        cachePolicy="memory-disk"
      />

      {isTop && playingVideo && isVideo ? (
        <VideoPreview assetId={item.id} onClose={() => setPlayingVideo(false)} />
      ) : null}

      {isTop ? (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, tintOverlayStyle]}
        />
      ) : null}

      {/* Top row: Media badge + Fit toggle */}
      {!playingVideo ? (
        <View style={styles.topOverlay}>
          {badge ? (
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          ) : (
            <View />
          )}

          {isTop ? (
            <Pressable
              onPress={() =>
                setContentFit((prev) => (prev === 'cover' ? 'contain' : 'cover'))
              }
              style={styles.circleAction}
              accessibilityLabel="Toggle photo fit or fill"
            >
              <Ionicons
                name={contentFit === 'cover' ? 'contract-outline' : 'expand-outline'}
                size={17}
                color={Colors.text}
              />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Video play button */}
      {isTop && isVideo && !playingVideo ? (
        <Pressable
          onPress={() => setPlayingVideo(true)}
          style={styles.playOverlayButton}
          accessibilityLabel="Play video preview"
        >
          <Ionicons name="play" size={30} color="#FFFFFF" style={{ marginLeft: 3 }} />
        </Pressable>
      ) : null}

      {/* Swipe stamps */}
      {isTop ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[styles.stamp, styles.keepStamp, keepStampStyle]}
          >
            <Text style={[styles.stampText, { color: Colors.keep }]}>KEEP</Text>
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            style={[styles.stamp, styles.deleteStamp, deleteStampStyle]}
          >
            <Text style={[styles.stampText, { color: Colors.trash }]}>DELETE</Text>
          </Animated.View>
        </>
      ) : null}

      {/* Bottom metadata footer */}
      <View style={styles.footer}>
        <View style={styles.metaColumn}>
          <Text style={styles.dateText} numberOfLines={1}>
            {formatDateLabel(item.creationTimeMs)}
          </Text>
          <Text style={styles.subMetaText} numberOfLines={1}>
            {[item.filename, resolution].filter(Boolean).join(' · ') || 'Photo Library'}
          </Text>
        </View>

        {isTop ? (
          <Pressable
            onPress={() => onToggleFavorite(item)}
            style={styles.favoriteButton}
            accessibilityLabel={
              item.isFavorite ? 'Remove from favorites' : 'Mark as favorite'
            }
          >
            <Ionicons
              name={item.isFavorite ? 'heart' : 'heart-outline'}
              size={22}
              color={item.isFavorite ? Colors.favorite : Colors.text}
            />
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );

  if (!isTop) {
    return cardBody;
  }

  return <GestureDetector gesture={panGesture}>{cardBody}</GestureDetector>;
});

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  media: {
    width: '100%',
    height: '100%',
    backgroundColor: '#0E111A',
  },
  topOverlay: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgePill: {
    backgroundColor: 'rgba(11, 13, 18, 0.72)',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  circleAction: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(11, 13, 18, 0.72)',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playOverlayButton: {
    position: 'absolute',
    alignSelf: 'center',
    top: '44%',
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: 'rgba(11, 13, 18, 0.72)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stamp: {
    position: 'absolute',
    top: 64,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 3,
    backgroundColor: 'rgba(11, 13, 18, 0.68)',
  },
  keepStamp: {
    left: 20,
    borderColor: Colors.keep,
    transform: [{ rotate: '-12deg' }],
  },
  deleteStamp: {
    right: 20,
    borderColor: Colors.trash,
    transform: [{ rotate: '12deg' }],
  },
  stampText: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 2,
  },
  footer: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  metaColumn: {
    flex: 1,
    gap: 2,
  },
  dateText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  subMetaText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  favoriteButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
