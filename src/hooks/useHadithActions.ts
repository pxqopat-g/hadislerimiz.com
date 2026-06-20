import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useHadithStatusContext } from '../contexts/HadithStatusContext';
import { siteConfig } from '../constants/siteConfig';
import {
  addFavorite,
  addToHistory,
  isFavorite,
  isInHistory,
  removeFavorite,
  removeFromHistory,
} from '../services/userService';

export function useHadithActions(hadithId: number, autoMarkRead = false) {
  const { user } = useAuth();
  const statusCtx = useHadithStatusContext();
  const navigate = useNavigate();
  const [favorite, setFavorite] = useState(false);
  const [read, setRead] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const ctxStatus = statusCtx?.getStatus(hadithId);

  useEffect(() => {
    if (statusCtx && ctxStatus) {
      setFavorite(ctxStatus.favorite);
      setRead(ctxStatus.read);
      return;
    }

    if (!user) {
      setFavorite(false);
      setRead(false);
      return;
    }
    isFavorite(hadithId).then(setFavorite).catch(() => {});
    isInHistory(hadithId).then(setRead).catch(() => {});
  }, [user, hadithId, statusCtx, ctxStatus?.favorite, ctxStatus?.read]);

  useEffect(() => {
    if (!user || !autoMarkRead || read) return;
    addToHistory(hadithId)
      .then(() => {
        setRead(true);
        statusCtx?.patchStatus(hadithId, { read: true });
      })
      .catch(() => {});
  }, [user, hadithId, autoMarkRead, read, statusCtx]);

  const requireAuth = useCallback(() => {
    if (!user) {
      navigate('/giris');
      return false;
    }
    return true;
  }, [user, navigate]);

  const copyLink = useCallback(async () => {
    const url = `${siteConfig.siteUrl}/hadisler/${hadithId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* noop */
    }
  }, [hadithId]);

  const toggleRead = useCallback(async () => {
    if (!requireAuth()) return;
    setReadLoading(true);
    try {
      if (read) {
        await removeFromHistory(hadithId);
        setRead(false);
        statusCtx?.patchStatus(hadithId, { read: false });
      } else {
        await addToHistory(hadithId);
        setRead(true);
        statusCtx?.patchStatus(hadithId, { read: true });
      }
    } catch {
      /* noop */
    } finally {
      setReadLoading(false);
    }
  }, [requireAuth, read, hadithId, statusCtx]);

  const toggleFavorite = useCallback(async () => {
    if (!requireAuth()) return;
    setFavLoading(true);
    try {
      if (favorite) {
        await removeFavorite(hadithId);
        setFavorite(false);
        statusCtx?.patchStatus(hadithId, { favorite: false });
      } else {
        await addFavorite(hadithId);
        setFavorite(true);
        statusCtx?.patchStatus(hadithId, { favorite: true });
      }
    } catch {
      /* noop */
    } finally {
      setFavLoading(false);
    }
  }, [requireAuth, favorite, hadithId, statusCtx]);

  return {
    user,
    favorite,
    read,
    favLoading,
    readLoading,
    copied,
    copyLink,
    toggleRead,
    toggleFavorite,
  };
}
