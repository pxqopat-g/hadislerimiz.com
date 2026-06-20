import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { getHadithStatusBatch } from '../services/userService';

export interface HadithUserStatus {
  favorite: boolean;
  read: boolean;
}

interface HadithStatusContextValue {
  getStatus: (hadithId: number) => HadithUserStatus;
  patchStatus: (hadithId: number, patch: Partial<HadithUserStatus>) => void;
}

const HadithStatusContext = createContext<HadithStatusContextValue | null>(null);

export function HadithStatusProvider({
  hadithIds,
  children,
}: {
  hadithIds: number[];
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const [statusMap, setStatusMap] = useState<Map<number, HadithUserStatus>>(new Map());

  const idsKey = useMemo(
    () => [...new Set(hadithIds.filter((id) => id > 0))].sort((a, b) => a - b).join(','),
    [hadithIds]
  );

  useEffect(() => {
    if (!user || !idsKey) {
      setStatusMap(new Map());
      return;
    }

    const ids = idsKey.split(',').map(Number);
    getHadithStatusBatch(ids)
      .then(({ favorites, history }) => {
        const favSet = new Set(favorites);
        const histSet = new Set(history);
        const next = new Map<number, HadithUserStatus>();
        for (const id of ids) {
          next.set(id, { favorite: favSet.has(id), read: histSet.has(id) });
        }
        setStatusMap(next);
      })
      .catch(() => setStatusMap(new Map()));
  }, [user, idsKey]);

  const getStatus = useCallback(
    (hadithId: number): HadithUserStatus =>
      statusMap.get(hadithId) ?? { favorite: false, read: false },
    [statusMap]
  );

  const patchStatus = useCallback((hadithId: number, patch: Partial<HadithUserStatus>) => {
    setStatusMap((prev) => {
      const next = new Map(prev);
      const current = next.get(hadithId) ?? { favorite: false, read: false };
      next.set(hadithId, { ...current, ...patch });
      return next;
    });
  }, []);

  const value = useMemo(() => ({ getStatus, patchStatus }), [getStatus, patchStatus]);

  return <HadithStatusContext.Provider value={value}>{children}</HadithStatusContext.Provider>;
}

export function useHadithStatusContext(): HadithStatusContextValue | null {
  return useContext(HadithStatusContext);
}

export function hadithCardStatusClasses(status: HadithUserStatus): string {
  if (status.favorite && status.read) {
    return 'hadith-card-status-both';
  }
  if (status.favorite) {
    return 'hadith-card-status-favorite';
  }
  if (status.read) {
    return 'hadith-card-status-read';
  }
  return '';
}
