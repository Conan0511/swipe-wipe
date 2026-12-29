import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { resolveAssetUri } from '@/services/mediaLibrary';
import { Colors } from '@/theme/colors';

interface VideoPreviewProps {
  assetId: string;
  onClose: () => void;
}

export function VideoPreview({ assetId, onClose }: VideoPreviewProps) {
  const [uri, setUri] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    let active = true;
    resolveAssetUri(assetId)
      .then((resolved) => {
        if (active) setUri(resolved);
      })
      .catch(() => {
        if (active) onClose();
      });
    return () => {
      active = false;
    };
  }, [assetId, onClose]);

  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = true;
    instance.muted = false;
    if (uri) {
      instance.play();
    }
  });

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    Object.assign(player, { muted: nextMuted });
  };

  return (
    <View style={styles.container}>
      {uri ? (
        <VideoView
          style={styles.video}
          player={player}
          contentFit="contain"
          nativeControls={false}
        />
      ) : (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={Colors.text} />
        </View>
      )}

      <View style={styles.controls}>
        <Pressable
          onPress={handleToggleMute}
          style={styles.iconButton}
          accessibilityLabel={muted ? 'Unmute video' : 'Mute video'}
        >
          <Ionicons
            name={muted ? 'volume-mute' : 'volume-high'}
            size={18}
            color={Colors.text}
          />
        </Pressable>
        <Pressable
          onPress={onClose}
          style={styles.iconButton}
          accessibilityLabel="Stop video preview"
        >
          <Ionicons name="close" size={18} color={Colors.text} />
        </Pressable>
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
    backgroundColor: '#000000',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(11, 13, 18, 0.72)',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
