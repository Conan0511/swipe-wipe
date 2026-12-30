import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { useEvent } from 'expo';
import { usePathname } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import { formatDuration } from '@/utils/format';

interface VideoPreviewProps {
  assetId: string;
  durationHint: number | null;
  contentFit: 'cover' | 'contain';
  onToggleContentFit: () => void;
}

export function VideoPreview({
  assetId,
  durationHint,
  contentFit,
  onToggleContentFit,
}: VideoPreviewProps) {
  const videoViewRef = useRef<VideoView>(null);
  const pathname = usePathname();
  const [barWidth, setBarWidth] = useState(0);

  // Pass the ph:// (iOS) or content:// (Android) asset ID directly so AVPlayer
  // has native PhotoKit read permissions (including iCloud-backed videos).
  const player = useVideoPlayer(assetId, (instance) => {
    instance.loop = true;
    instance.muted = false;
    instance.timeUpdateEventInterval = 0.25;
    instance.play();
  });

  const { isPlaying } = useEvent(player, 'playingChange', {
    isPlaying: player.playing,
  });
  const { status, error } = useEvent(player, 'statusChange', {
    status: player.status,
  });
  const { muted } = useEvent(player, 'mutedChange', {
    muted: player.muted,
  });
  const { currentTime } = useEvent(player, 'timeUpdate', {
    currentTime: player.currentTime,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });

  useEffect(() => {
    if (pathname !== '/') {
      player.pause();
    }
  }, [pathname, player]);

  const totalDuration =
    player.duration && Number.isFinite(player.duration) && player.duration > 0
      ? player.duration
      : (durationHint ?? 0);

  const progressRatio =
    totalDuration > 0 ? Math.min(Math.max(currentTime / totalDuration, 0), 1) : 0;

  const handleTogglePlay = () => {
    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  };

  const handleToggleMute = () => {
    Object.assign(player, { muted: !muted });
  };

  const handleSeekBarLayout = (event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width);
  };

  const handleSeekBarPress = (event: GestureResponderEvent) => {
    if (barWidth <= 0 || totalDuration <= 0) return;
    const ratio = Math.min(Math.max(event.nativeEvent.locationX / barWidth, 0), 1);
    const targetSec = ratio * totalDuration;
    Object.assign(player, { currentTime: targetSec });
  };

  const handleEnterFullscreen = () => {
    videoViewRef.current?.enterFullscreen().catch(() => {});
  };

  const isLoading = status === 'loading' || status === 'idle';
  const hasError = status === 'error';

  return (
    <View style={styles.container} pointerEvents="box-none">
      <VideoView
        ref={videoViewRef}
        style={[styles.video, isLoading && styles.videoLoading]}
        player={player}
        contentFit={contentFit}
        nativeControls={false}
        fullscreenOptions={{ enable: true }}
        allowsPictureInPicture={false}
      />

      {/* Top-right video controls: Sound, Fit/Fill, Fullscreen */}
      <View style={styles.topRightControls}>
        <Pressable
          onPress={handleToggleMute}
          style={({ pressed }) => [styles.circleButton, pressed && styles.pressed]}
          accessibilityLabel={muted ? 'Unmute video' : 'Mute video'}
        >
          <Ionicons
            name={muted ? 'volume-mute' : 'volume-high'}
            size={17}
            color={Colors.text}
          />
        </Pressable>

        <Pressable
          onPress={onToggleContentFit}
          style={({ pressed }) => [styles.circleButton, pressed && styles.pressed]}
          accessibilityLabel="Toggle video fit or fill"
        >
          <Ionicons
            name={contentFit === 'cover' ? 'contract-outline' : 'expand-outline'}
            size={17}
            color={Colors.text}
          />
        </Pressable>

        <Pressable
          onPress={handleEnterFullscreen}
          style={({ pressed }) => [styles.fullscreenPill, pressed && styles.pressed]}
          accessibilityLabel="Watch video fullscreen"
        >
          <Ionicons name="scan-outline" size={14} color={Colors.text} />
          <Text style={styles.fullscreenText}>Full</Text>
        </Pressable>
      </View>

      {/* Center buffering / error badge */}
      {isLoading ? (
        <View style={styles.statusPill} pointerEvents="none">
          <ActivityIndicator size="small" color={Colors.text} />
          <Text style={styles.statusText}>Loading video…</Text>
        </View>
      ) : null}

      {hasError ? (
        <View style={styles.errorPill} pointerEvents="none">
          <Ionicons name="alert-circle-outline" size={16} color={Colors.undo} />
          <Text style={styles.errorText}>
            {error?.message || 'Unable to load video preview'}
          </Text>
        </View>
      ) : null}

      {/* Inline playback + seek bar right above the metadata footer */}
      <View style={styles.playbackBar}>
        <Pressable
          onPress={handleTogglePlay}
          style={({ pressed }) => [styles.playToggle, pressed && styles.pressed]}
          accessibilityLabel={isPlaying ? 'Pause video' : 'Play video'}
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={16}
            color={Colors.text}
            style={!isPlaying ? { marginLeft: 2 } : undefined}
          />
        </Pressable>

        <Pressable
          onPress={() => player.seekBy(-5)}
          style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
          accessibilityLabel="Rewind 5 seconds"
        >
          <Ionicons name="play-back" size={14} color={Colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={handleSeekBarPress}
          onLayout={handleSeekBarLayout}
          style={styles.seekTrackHitArea}
          accessibilityLabel="Seek video timeline"
        >
          <View style={styles.seekTrack}>
            <View
              style={[styles.seekFill, { width: `${progressRatio * 100}%` }]}
            />
          </View>
        </Pressable>

        <Pressable
          onPress={() => player.seekBy(5)}
          style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
          accessibilityLabel="Forward 5 seconds"
        >
          <Ionicons name="play-forward" size={14} color={Colors.textSecondary} />
        </Pressable>

        <Text style={styles.timeText}>
          {formatDuration(currentTime)} / {formatDuration(totalDuration)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  videoLoading: {
    opacity: 0,
  },
  topRightControls: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(11, 13, 18, 0.76)',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenPill: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 18,
    backgroundColor: 'rgba(11, 13, 18, 0.76)',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  fullscreenText: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  statusPill: {
    position: 'absolute',
    alignSelf: 'center',
    top: '44%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  statusText: {
    color: Colors.text,
    fontSize: 12.5,
    fontWeight: '600',
  },
  errorPill: {
    position: 'absolute',
    alignSelf: 'center',
    top: '44%',
    maxWidth: '82%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: 'rgba(11, 13, 18, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  errorText: {
    color: Colors.undo,
    fontSize: 12.5,
    fontWeight: '600',
  },
  playbackBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(11, 13, 18, 0.8)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  playToggle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seekTrackHitArea: {
    flex: 1,
    height: 26,
    justifyContent: 'center',
  },
  seekTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    overflow: 'hidden',
  },
  seekFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: Colors.accent,
  },
  timeText: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.72,
  },
});
