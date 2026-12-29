import { Platform } from 'react-native';
import {
  Asset,
  AssetField,
  MediaSubtype,
  MediaType,
  Query,
  type AssetMetadata,
} from 'expo-media-library';
import type { FilterMode, MediaItem } from '@/types/media';
import { normalizeTimestampMs } from '@/utils/format';

const RAW_SCAN_BATCH_SIZE = 40;
const MAX_SCAN_ITERATIONS = 10;

function mapMetadataToMediaItem(meta: AssetMetadata): MediaItem {
  return {
    id: meta.id,
    filename: meta.filename,
    mediaType: meta.mediaType,
    width: meta.width,
    height: meta.height,
    duration: meta.duration,
    creationTimeMs: normalizeTimestampMs(meta.creationTime),
    isFavorite: meta.isFavorite,
    mediaSubtypes: meta.mediaSubtypes ?? [],
  };
}

function buildFilteredQuery(filter: FilterMode, offset: number, limit: number): Query {
  const query = new Query()
    .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
    .offset(offset)
    .limit(limit);

  switch (filter) {
    case 'photos':
      return query.eq(AssetField.MEDIA_TYPE, MediaType.IMAGE);
    case 'videos':
      return query.eq(AssetField.MEDIA_TYPE, MediaType.VIDEO);
    case 'screenshots':
      if (Platform.OS === 'ios') {
        return query
          .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
          .contains(AssetField.MEDIA_SUBTYPES, MediaSubtype.SCREENSHOT);
      }
      return query.eq(AssetField.MEDIA_TYPE, MediaType.IMAGE);
    case 'all':
    default:
      return query.within(AssetField.MEDIA_TYPE, [MediaType.IMAGE, MediaType.VIDEO]);
  }
}

export interface FetchMediaPageResult {
  items: MediaItem[];
  nextOffset: number;
  hasMore: boolean;
}

/**
 * Fetches unreviewed photos/videos while skipping already kept or queued-for-trash IDs.
 */
export async function fetchMediaPage(params: {
  filter: FilterMode;
  offset: number;
  targetCount: number;
  excludeIds: Set<string>;
}): Promise<FetchMediaPageResult> {
  const { filter, targetCount, excludeIds } = params;
  let currentOffset = params.offset;
  let hasMore = true;
  const collected: MediaItem[] = [];

  for (let iteration = 0; iteration < MAX_SCAN_ITERATIONS; iteration++) {
    const rawBatch = await buildFilteredQuery(
      filter,
      currentOffset,
      RAW_SCAN_BATCH_SIZE
    ).exeForMetadata();

    currentOffset += rawBatch.length;

    for (const meta of rawBatch) {
      if (excludeIds.has(meta.id)) {
        continue;
      }
      if (filter === 'screenshots' && Platform.OS !== 'ios') {
        const lowerName = (meta.filename ?? '').toLowerCase();
        if (!lowerName.includes('screenshot')) {
          continue;
        }
      }
      collected.push(mapMetadataToMediaItem(meta));
    }

    if (rawBatch.length < RAW_SCAN_BATCH_SIZE) {
      hasMore = false;
      break;
    }

    if (collected.length >= targetCount) {
      break;
    }
  }

  return {
    items: collected,
    nextOffset: currentOffset,
    hasMore,
  };
}

/**
 * Deletes staged assets in one native batch (single iOS confirmation dialog).
 * On iOS, deleted items go to Apple Photos' "Recently Deleted" album for 30 days.
 */
export async function deleteMediaItems(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const assets = ids.map((id) => new Asset(id));
  await Asset.delete(assets);
}

export async function toggleAssetFavorite(id: string, nextValue: boolean): Promise<void> {
  const asset = new Asset(id);
  await asset.setFavorite(nextValue);
}

export async function resolveAssetUri(id: string): Promise<string> {
  const asset = new Asset(id);
  return asset.getUri();
}
