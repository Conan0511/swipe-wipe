import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Linking, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  addListener,
  presentPermissionsPicker,
  usePermissions,
} from 'expo-media-library';
import type { CleanupStats, FilterMode, HistoryEntry, MediaItem } from '@/types/media';
import {
  deleteMediaItems,
  fetchMediaPage,
  toggleAssetFavorite,
} from '@/services/mediaLibrary';
import {
  clearKeptIds,
  loadKeptIds,
  loadStats,
  saveKeptIds,
  saveStats,
} from '@/services/storage';

const INITIAL_BATCH_TARGET = 24;
const PREFETCH_THRESHOLD = 8;

interface EmptyTrashResult {
  deletedCount: number;
  cancelled: boolean;
  errorMessage?: string;
}

interface SwipeWipeContextValue {
  permissionStatus: 'loading' | 'granted' | 'limited' | 'denied' | 'undetermined';
  canAskAgain: boolean;
  requestPhotoPermission: () => Promise<void>;
  openDeviceSettings: () => Promise<void>;
  manageLimitedPhotos: () => Promise<void>;

  filter: FilterMode;
  setFilter: (next: FilterMode) => void;

  deck: MediaItem[];
  trashQueue: MediaItem[];
  history: HistoryEntry[];
  stats: CleanupStats;
  reviewedCount: number;

  isLoadingDeck: boolean;
  isLoadingMore: boolean;
  isDeletingTrash: boolean;
  hasMore: boolean;

  swipeLeft: (item: MediaItem) => void;
  swipeRight: (item: MediaItem) => void;
  undoLast: () => void;
  restoreFromTrash: (id: string) => void;
  restoreAllTrash: () => void;
  confirmEmptyTrash: () => Promise<EmptyTrashResult>;
  toggleFavorite: (item: MediaItem) => Promise<void>;
  resetReviewed: () => Promise<void>;
  refreshLibrary: () => Promise<void>;
}

const SwipeWipeContext = createContext<SwipeWipeContextValue | null>(null);

export function SwipeWipeProvider({ children }: { children: React.ReactNode }) {
  const [permissionResponse, requestPermission] = usePermissions({
    writeOnly: false,
    granularPermissions: ['photo', 'video'],
  });

  const [storageReady, setStorageReady] = useState(false);
  const [filter, setFilterState] = useState<FilterMode>('all');
  const [deck, setDeck] = useState<MediaItem[]>([]);
  const [trashQueue, setTrashQueue] = useState<MediaItem[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [stats, setStats] = useState<CleanupStats>({ totalDeleted: 0, totalKept: 0 });
  const [reviewedCount, setReviewedCount] = useState(0);

  const [isLoadingDeck, setIsLoadingDeck] = useState(true);
  const [isLoadingMore] = useState(false);
  const [isDeletingTrash, setIsDeletingTrash] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const keptIdsRef = useRef<Set<string>>(new Set());
  const trashIdsRef = useRef<Set<string>>(new Set());
  const deckIdsRef = useRef<Set<string>>(new Set());
  const offsetRef = useRef(0);
  const loadingLockRef = useRef(false);
  const activeFilterRef = useRef<FilterMode>('all');
  const queryGenerationRef = useRef(0);

  useEffect(() => {
    trashIdsRef.current = new Set(trashQueue.map((item) => item.id));
  }, [trashQueue]);

  useEffect(() => {
    deckIdsRef.current = new Set(deck.map((item) => item.id));
  }, [deck]);

  useEffect(() => {
    let mounted = true;
    Promise.all([loadKeptIds(), loadStats()]).then(([kept, loadedStats]) => {
      if (!mounted) return;
      keptIdsRef.current = kept;
      setReviewedCount(kept.size);
      setStats(loadedStats);
      setStorageReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const permissionStatus = useMemo(() => {
    if (!permissionResponse) return 'loading' as const;
    if (permissionResponse.granted) {
      return permissionResponse.accessPrivileges === 'limited'
        ? ('limited' as const)
        : ('granted' as const);
    }
    if (permissionResponse.status === 'denied') return 'denied' as const;
    return 'undetermined' as const;
  }, [permissionResponse]);

  const hasLibraryAccess = permissionStatus === 'granted' || permissionStatus === 'limited';

  const buildExcludeSet = useCallback(() => {
    const excluded = new Set<string>();
    keptIdsRef.current.forEach((id) => excluded.add(id));
    trashIdsRef.current.forEach((id) => excluded.add(id));
    deckIdsRef.current.forEach((id) => excluded.add(id));
    return excluded;
  }, []);

  const loadInitialDeck = useCallback(
    async (targetFilter: FilterMode, showSpinner = true) => {
      if (!hasLibraryAccess || !storageReady) return;

      const generation = ++queryGenerationRef.current;
      loadingLockRef.current = true;
      activeFilterRef.current = targetFilter;
      offsetRef.current = 0;

      if (showSpinner) {
        setIsLoadingDeck(true);
        setHasMore(true);
      }

      try {
        const excluded = new Set<string>();
        keptIdsRef.current.forEach((id) => excluded.add(id));
        trashIdsRef.current.forEach((id) => excluded.add(id));

        const result = await fetchMediaPage({
          filter: targetFilter,
          offset: 0,
          targetCount: INITIAL_BATCH_TARGET,
          excludeIds: excluded,
        });

        if (generation !== queryGenerationRef.current) return;

        offsetRef.current = result.nextOffset;
        setDeck(result.items);
        setHasMore(result.hasMore);
      } catch {
        if (generation !== queryGenerationRef.current) return;
        setDeck([]);
        setHasMore(false);
      } finally {
        if (generation === queryGenerationRef.current) {
          loadingLockRef.current = false;
          setIsLoadingDeck(false);
        }
      }
    },
    [hasLibraryAccess, storageReady]
  );

  useEffect(() => {
    if (!hasLibraryAccess || !storageReady) return;
    let cancelled = false;
    const generation = ++queryGenerationRef.current;
    loadingLockRef.current = true;
    activeFilterRef.current = filter;
    offsetRef.current = 0;

    const excluded = new Set<string>();
    keptIdsRef.current.forEach((id) => excluded.add(id));
    trashIdsRef.current.forEach((id) => excluded.add(id));

    fetchMediaPage({
      filter,
      offset: 0,
      targetCount: INITIAL_BATCH_TARGET,
      excludeIds: excluded,
    })
      .then((result) => {
        if (cancelled || generation !== queryGenerationRef.current) return;
        offsetRef.current = result.nextOffset;
        setDeck(result.items);
        setHasMore(result.hasMore);
      })
      .catch(() => {
        if (cancelled || generation !== queryGenerationRef.current) return;
        setDeck([]);
        setHasMore(false);
      })
      .finally(() => {
        if (!cancelled && generation === queryGenerationRef.current) {
          loadingLockRef.current = false;
          setIsLoadingDeck(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [filter, hasLibraryAccess, storageReady]);

  useEffect(() => {
    if (
      !hasLibraryAccess ||
      !storageReady ||
      isLoadingDeck ||
      !hasMore ||
      deck.length >= PREFETCH_THRESHOLD ||
      loadingLockRef.current
    ) {
      return;
    }

    let cancelled = false;
    const generation = queryGenerationRef.current;
    loadingLockRef.current = true;

    fetchMediaPage({
      filter: activeFilterRef.current,
      offset: offsetRef.current,
      targetCount: INITIAL_BATCH_TARGET,
      excludeIds: buildExcludeSet(),
    })
      .then((result) => {
        if (cancelled || generation !== queryGenerationRef.current) return;
        offsetRef.current = result.nextOffset;
        setHasMore(result.hasMore);
        if (result.items.length > 0) {
          setDeck((prev) => {
            const existing = new Set(prev.map((p) => p.id));
            const uniqueNext = result.items.filter((item) => !existing.has(item.id));
            return [...prev, ...uniqueNext];
          });
        }
      })
      .catch(() => {
        // Ignore transient prefetch errors.
      })
      .finally(() => {
        if (!cancelled && generation === queryGenerationRef.current) {
          loadingLockRef.current = false;
        }
      });

    return () => {
      cancelled = true;
    };
  }, [buildExcludeSet, deck.length, hasLibraryAccess, hasMore, isLoadingDeck, storageReady]);

  useEffect(() => {
    if (!hasLibraryAccess) return;
    const subscription = addListener((event) => {
      if (!event.hasIncrementalChanges) {
        loadInitialDeck(activeFilterRef.current);
      }
    });
    return () => {
      subscription.remove();
    };
  }, [hasLibraryAccess, loadInitialDeck]);

  const requestPhotoPermission = useCallback(async () => {
    await requestPermission();
  }, [requestPermission]);

  const openDeviceSettings = useCallback(async () => {
    await Linking.openSettings();
  }, []);

  const manageLimitedPhotos = useCallback(async () => {
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      try {
        await presentPermissionsPicker(['photo', 'video']);
        await loadInitialDeck(activeFilterRef.current);
      } catch {
        await Linking.openSettings();
      }
    }
  }, [loadInitialDeck]);

  const setFilter = useCallback((next: FilterMode) => {
    Haptics.selectionAsync().catch(() => {});
    setIsLoadingDeck(true);
    setHasMore(true);
    setFilterState(next);
  }, []);

  const swipeLeft = useCallback((item: MediaItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setDeck((prev) => prev.filter((candidate) => candidate.id !== item.id));
    setTrashQueue((prev) => {
      if (prev.some((candidate) => candidate.id === item.id)) return prev;
      return [item, ...prev];
    });
    setHistory((prev) => [...prev.slice(-49), { item, decision: 'trash' }]);
  }, []);

  const swipeRight = useCallback((item: MediaItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setDeck((prev) => prev.filter((candidate) => candidate.id !== item.id));

    keptIdsRef.current.add(item.id);
    setReviewedCount(keptIdsRef.current.size);
    saveKeptIds(keptIdsRef.current);

    setStats((prev) => {
      const updated = { ...prev, totalKept: prev.totalKept + 1 };
      saveStats(updated);
      return updated;
    });

    setHistory((prev) => [...prev.slice(-49), { item, decision: 'keep' }]);
  }, []);

  const undoLast = useCallback(() => {
    setHistory((prevHistory) => {
      if (prevHistory.length === 0) return prevHistory;
      const last = prevHistory[prevHistory.length - 1];
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

      if (last.decision === 'trash') {
        setTrashQueue((prevTrash) =>
          prevTrash.filter((candidate) => candidate.id !== last.item.id)
        );
      } else {
        keptIdsRef.current.delete(last.item.id);
        setReviewedCount(keptIdsRef.current.size);
        saveKeptIds(keptIdsRef.current);
        setStats((prevStats) => {
          const updated = {
            ...prevStats,
            totalKept: Math.max(0, prevStats.totalKept - 1),
          };
          saveStats(updated);
          return updated;
        });
      }

      setDeck((prevDeck) => [
        last.item,
        ...prevDeck.filter((candidate) => candidate.id !== last.item.id),
      ]);

      return prevHistory.slice(0, -1);
    });
  }, []);

  const restoreFromTrash = useCallback((id: string) => {
    Haptics.selectionAsync().catch(() => {});
    setTrashQueue((prev) => prev.filter((candidate) => candidate.id !== id));
    keptIdsRef.current.add(id);
    setReviewedCount(keptIdsRef.current.size);
    saveKeptIds(keptIdsRef.current);
    setHistory((prev) => prev.filter((entry) => entry.item.id !== id));
  }, []);

  const restoreAllTrash = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setTrashQueue((prev) => {
      prev.forEach((item) => keptIdsRef.current.add(item.id));
      setReviewedCount(keptIdsRef.current.size);
      saveKeptIds(keptIdsRef.current);
      return [];
    });
    setHistory((prev) => prev.filter((entry) => entry.decision !== 'trash'));
  }, []);

  const confirmEmptyTrash = useCallback(async (): Promise<EmptyTrashResult> => {
    if (trashQueue.length === 0 || isDeletingTrash) {
      return { deletedCount: 0, cancelled: true };
    }
    setIsDeletingTrash(true);
    const idsToDelete = trashQueue.map((item) => item.id);

    try {
      await deleteMediaItems(idsToDelete);
      const deletedSet = new Set(idsToDelete);

      setTrashQueue([]);
      setHistory((prev) => prev.filter((entry) => !deletedSet.has(entry.item.id)));
      setStats((prev) => {
        const updated = {
          ...prev,
          totalDeleted: prev.totalDeleted + idsToDelete.length,
        };
        saveStats(updated);
        return updated;
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      return { deletedCount: idsToDelete.length, cancelled: false };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Deletion was cancelled or denied.';
      return { deletedCount: 0, cancelled: true, errorMessage: message };
    } finally {
      setIsDeletingTrash(false);
    }
  }, [isDeletingTrash, trashQueue]);

  const toggleFavorite = useCallback(async (item: MediaItem) => {
    const nextValue = !item.isFavorite;
    Haptics.selectionAsync().catch(() => {});

    setDeck((prev) =>
      prev.map((candidate) =>
        candidate.id === item.id ? { ...candidate, isFavorite: nextValue } : candidate
      )
    );

    try {
      await toggleAssetFavorite(item.id, nextValue);
    } catch {
      // Revert optimistic toggle if OS rejects the update.
      setDeck((prev) =>
        prev.map((candidate) =>
          candidate.id === item.id ? { ...candidate, isFavorite: !nextValue } : candidate
        )
      );
    }
  }, []);

  const resetReviewed = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    keptIdsRef.current = new Set();
    setReviewedCount(0);
    setHistory([]);
    await clearKeptIds();
    await loadInitialDeck(activeFilterRef.current);
  }, [loadInitialDeck]);

  const refreshLibrary = useCallback(async () => {
    await loadInitialDeck(activeFilterRef.current);
  }, [loadInitialDeck]);

  const value: SwipeWipeContextValue = {
    permissionStatus,
    canAskAgain: permissionResponse?.canAskAgain ?? true,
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
    isLoadingMore,
    isDeletingTrash,
    hasMore,
    swipeLeft,
    swipeRight,
    undoLast,
    restoreFromTrash,
    restoreAllTrash,
    confirmEmptyTrash,
    toggleFavorite,
    resetReviewed,
    refreshLibrary,
  };

  return <SwipeWipeContext.Provider value={value}>{children}</SwipeWipeContext.Provider>;
}

export function useSwipeWipe(): SwipeWipeContextValue {
  const ctx = useContext(SwipeWipeContext);
  if (!ctx) {
    throw new Error('useSwipeWipe must be used inside SwipeWipeProvider');
  }
  return ctx;
}
