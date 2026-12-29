import { MediaSubtype, MediaType } from 'expo-media-library';
import type { MediaItem } from '@/types/media';

/**
 * Normalizes MediaLibrary timestamps that may arrive in seconds or milliseconds.
 */
export function normalizeTimestampMs(timestamp: number | null): number | null {
  if (timestamp == null || !Number.isFinite(timestamp) || timestamp <= 0) {
    return null;
  }
  return timestamp > 1e12 ? timestamp : timestamp * 1000;
}

export function formatDateLabel(creationTimeMs: number | null): string {
  if (!creationTimeMs) {
    return 'Unknown date';
  }
  const date = new Date(creationTimeMs);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown date';
  }
  const datePart = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

export function formatDuration(seconds: number | null): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) {
    return '0:00';
  }
  const rounded = Math.round(seconds);
  const hours = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  const paddedSecs = secs < 10 ? `0${secs}` : `${secs}`;
  if (hours > 0) {
    const paddedMins = mins < 10 ? `0${mins}` : `${mins}`;
    return `${hours}:${paddedMins}:${paddedSecs}`;
  }
  return `${mins}:${paddedSecs}`;
}

export function formatResolution(width: number | null, height: number | null): string | null {
  if (!width || !height) {
    return null;
  }
  const megapixels = (width * height) / 1_000_000;
  if (megapixels >= 1) {
    return `${megapixels.toFixed(1)} MP · ${width}×${height}`;
  }
  return `${width}×${height}`;
}

export function getMediaBadge(item: MediaItem): string | null {
  if (item.mediaSubtypes.includes(MediaSubtype.SCREEN_RECORDING)) {
    return `SCREEN REC · ${formatDuration(item.duration)}`;
  }
  if (item.mediaType === MediaType.VIDEO) {
    return `VIDEO · ${formatDuration(item.duration)}`;
  }
  if (item.mediaSubtypes.includes(MediaSubtype.SCREENSHOT)) {
    return 'SCREENSHOT';
  }
  if (item.mediaSubtypes.includes(MediaSubtype.LIVE_PHOTO)) {
    return 'LIVE';
  }
  if (item.mediaSubtypes.includes(MediaSubtype.PANORAMA)) {
    return 'PANO';
  }
  if (item.mediaSubtypes.includes(MediaSubtype.HDR)) {
    return 'HDR';
  }
  return null;
}
