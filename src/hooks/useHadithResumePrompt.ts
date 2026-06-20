import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { updateReadingPreferences } from '../services/userService';
import {
  dismissHadithResumeForSession,
  loadHadithResume,
  loadReadingPreferences,
  markResumeTargetFulfilled,
  saveHadithResume,
  saveReadingPreferences,
  setSkipScrollTop,
  shouldPromptHadithResume,
  type HadithResume,
} from '../services/readingResumeService';

interface HadithResumeContext {
  kind: 'detail' | 'list';
  path: string;
  hadithId?: number;
  page?: number;
}

export function useHadithResumePrompt(current: HadithResumeContext) {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [pendingResume, setPendingResume] = useState<HadithResume | null>(null);

  const evaluateResumePrompt = useCallback(() => {
    const saved = loadHadithResume();
    if (!shouldPromptHadithResume(saved, current)) return;
    setPendingResume(saved);
  }, [current.kind, current.path, current.hadithId, current.page]);

  const restoreSilentlyIfMatching = useCallback((): boolean => {
    const saved = loadHadithResume();
    if (!saved || saved.kind !== current.kind) return false;
    if (
      saved.kind === 'list' &&
      saved.path === current.path &&
      (saved.page ?? 1) === (current.page ?? 1)
    ) {
      if (saved.scrollY > 0) {
        requestAnimationFrame(() => {
          window.scrollTo(0, saved.scrollY);
        });
      }
      return true;
    }
    if (saved.kind === 'detail' && saved.hadithId === current.hadithId) {
      return true;
    }
    return false;
  }, [current.kind, current.path, current.hadithId, current.page]);

  const handleContinue = useCallback(() => {
    if (!pendingResume) return;
    dismissHadithResumeForSession(pendingResume.updatedAt);
    markResumeTargetFulfilled(pendingResume);
    setPendingResume(null);
    setSkipScrollTop();

    if (pendingResume.kind === 'detail' && pendingResume.hadithId) {
      saveHadithResume({
        kind: 'detail',
        path: `/hadisler/${pendingResume.hadithId}`,
        hadithId: pendingResume.hadithId,
        hadithLabel: pendingResume.hadithLabel,
        scrollY: 0,
      });
      navigate(`/hadisler/${pendingResume.hadithId}`);
      return;
    }

    const page = pendingResume.page ?? 1;
    saveHadithResume({
      kind: 'list',
      path: pendingResume.path,
      page,
      scrollY: pendingResume.scrollY,
      listTitle: pendingResume.listTitle,
    });
    const search = page > 1 ? `?sayfa=${page}` : '';
    navigate(`${pendingResume.path}${search}`);
  }, [navigate, pendingResume]);

  const handleDismiss = useCallback(
    async (permanentlyDisable: boolean) => {
      if (pendingResume) {
        dismissHadithResumeForSession(pendingResume.updatedAt);
      }
      setPendingResume(null);

      if (permanentlyDisable) {
        const prefs = loadReadingPreferences();
        const next = { ...prefs, hadithResumePromptEnabled: false };
        saveReadingPreferences(next);
        if (user) {
          try {
            const updated = await updateReadingPreferences({
              hadith_resume_prompt_enabled: false,
              quran_auto_resume_enabled: next.quranAutoResumeEnabled,
            });
            setUser(updated);
          } catch {
            /* local preference still applied */
          }
        }
      }
    },
    [pendingResume, setUser, user]
  );

  return {
    pendingResume,
    evaluateResumePrompt,
    restoreSilentlyIfMatching,
    handleContinue,
    handleDismiss,
  };
}
