import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CleanupStats } from '@/types/media';

const KEPT_IDS_KEY = '@swipe_wipe/kept_ids_v1';
const STATS_KEY = '@swipe_wipe/stats_v1';

const DEFAULT_STATS: CleanupStats = {
  totalDeleted: 0,
  totalKept: 0,
};

export async function loadKeptIds(): Promise<Set<string>> {
  try {
    const raw = await AsyncStorage.getItem(KEPT_IDS_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

export async function saveKeptIds(ids: Set<string>): Promise<void> {
  try {
    await AsyncStorage.setItem(KEPT_IDS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Non-fatal persistence failure; keep working in memory.
  }
}

export async function clearKeptIds(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEPT_IDS_KEY);
  } catch {
    // Ignore storage clear errors.
  }
}

export async function loadStats(): Promise<CleanupStats> {
  try {
    const raw = await AsyncStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      'totalDeleted' in parsed &&
      'totalKept' in parsed
    ) {
      const candidate = parsed as Partial<CleanupStats>;
      return {
        totalDeleted:
          typeof candidate.totalDeleted === 'number' && Number.isFinite(candidate.totalDeleted)
            ? candidate.totalDeleted
            : 0,
        totalKept:
          typeof candidate.totalKept === 'number' && Number.isFinite(candidate.totalKept)
            ? candidate.totalKept
            : 0,
      };
    }
    return DEFAULT_STATS;
  } catch {
    return DEFAULT_STATS;
  }
}

export async function saveStats(stats: CleanupStats): Promise<void> {
  try {
    await AsyncStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Non-fatal persistence failure.
  }
}
