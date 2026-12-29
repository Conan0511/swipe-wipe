import type { MediaSubtype, MediaType } from 'expo-media-library';

export type FilterMode = 'all' | 'photos' | 'screenshots' | 'videos';

export type SwipeDecision = 'keep' | 'trash';

export interface MediaItem {
  id: string;
  filename: string | null;
  mediaType: MediaType;
  width: number | null;
  height: number | null;
  duration: number | null;
  creationTimeMs: number | null;
  isFavorite: boolean;
  mediaSubtypes: MediaSubtype[];
}

export interface HistoryEntry {
  item: MediaItem;
  decision: SwipeDecision;
}

export interface CleanupStats {
  totalDeleted: number;
  totalKept: number;
}
