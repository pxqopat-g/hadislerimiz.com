import React, { useEffect, useState } from 'react';
import {
  LogOut,
  User,
  Heart,
  History,
  Settings,
  Mail,
  Image,
  Clock,
  Bell,
  SlidersHorizontal,
  BookMarked,
  BookOpen,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EmailNotificationForm } from './EmailNotificationForm';
import { DeleteAccountForm } from './DeleteAccountForm';
import { useAuth } from '../../hooks/useAuth';
import { UserAvatar } from '../Navigation/UserAvatar';
import { ProfileEditForm } from './ProfileEditForm';
import { ChangePasswordForm } from './ChangePasswordForm';
import { EmailChangeForm } from './EmailChangeForm';
import { AvatarSelector } from './AvatarSelector';
import { ReadingStatsPanel } from './ReadingStatsPanel';
import { QuranProgressPanel } from './QuranProgressPanel';
import { ReadingNudgeBanner } from './ReadingNudgeBanner';
import { FavoriteVersesPanel } from './FavoriteVersesPanel';
import { FavoritesPanel } from './FavoritesPanel';
import { ReadingHistoryPanel } from './ReadingHistoryPanel';
import { PrayerPreferencePanel } from './PrayerPreferencePanel';
import { ReadingPreferencesForm } from './ReadingPreferencesForm';

export type AccountSection = 'settings' | 'favorites' | 'history' | 'quran-favorites' | 'prayer';
type ProfileTab = 'overview' | 'profile' | 'avatar' | 'email' | 'notifications' | 'reading' | 'password';

const SECTION_LABELS: Record<AccountSection, string> = {
  settings: 'Profil Ayarları',
  favorites: 'Favori Hadislerim',
  history: 'Okuma Geçmişim',
  'quran-favorites': 'Favori Ayetlerim',
  prayer: 'Namaz Vakitleri',
};

function parseSection(value: string | null): AccountSection {
  if (
    value === 'favorites' ||
    value === 'history' ||
    value === 'quran-favorites' ||
    value === 'prayer'
  ) {
    return value;
  }
  return 'settings';
}

interface UserProfileProps {
  initialSection?: AccountSection;
}

export function UserProfile({ initialSection }: UserProfileProps) {
  const { user, signOut } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [section, setSection] = useState<AccountSection>(
    initialSection ?? parseSection(searchParams.get('section'))
  );
  const [tab, setTab] = useState<ProfileTab>('overview');

  useEffect(() => {
    setSection(parseSection(searchParams.get('section')));
  }, [searchParams]);

  if (!user) return null;

  const selectSection = (next: AccountSection) => {
    setSection(next);
    if (next === 'settings') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ section: next }, { replace: true });
    }
  };

  const settingsTabs: { id: ProfileTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Genel', icon: User },
    { id: 'profile', label: 'Profil', icon: Settings },
    { id: 'avatar', label: 'Avatar', icon: Image },
    { id: 'email', label: 'E-posta', icon: Mail },
    { id: 'notifications', label: 'Bildirimler', icon: Bell },
    { id: 'reading', label: 'Okuma', icon: BookOpen },
    { id: 'password', label: 'Şifre', icon: Settings },
  ];

  const sidebarItems: { id: AccountSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'settings', label: 'Profil Ayarları', icon: SlidersHorizontal },
    { id: 'favorites', label: 'Favori Hadislerim', icon: Heart },
    { id: 'quran-favorites', label: 'Favori Ayetlerim', icon: BookMarked },
    { id: 'history', label: 'Okuma Geçmişim', icon: History },
    { id: 'prayer', label: 'Namaz Vakitleri', icon: Clock },
  ];

  return (
    <div className="grid lg:grid-cols-[280px_1fr] gap-8">
      <aside className="theme-profile-card p-6 h-fit">
        <div className="flex flex-col items-center text-center mb-6">
          <UserAvatar user={user} size="md" />
          <h2 className="text-xl font-islamic font-semibold text-gray-900 mt-4">
            {user.display_name || user.first_name || 'Profilim'}
          </h2>
          <p className="text-gray-600 text-sm mt-1 break-all">{user.email}</p>
          {!user.email_verified_at && (
            <p className="text-amber-600 text-xs mt-2">
              E-posta doğrulanmadı — favori ve yorum özellikleri kısıtlıdır
            </p>
          )}
        </div>

        <nav className="space-y-2">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectSection(item.id)}
                className={`w-full flex items-center gap-2 p-3 rounded-lg text-sm text-left transition-colors ${
                  isActive
                    ? 'theme-profile-nav-btn-active'
                    : 'theme-profile-nav-btn'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          onClick={signOut}
          className="w-full flex items-center justify-center gap-2 theme-logout-btn px-4 py-2.5 rounded-lg text-sm font-medium transition-colors mt-6"
        >
          <LogOut className="w-4 h-4" />
          Çıkış Yap
        </button>
      </aside>

      <div className="theme-profile-card p-6 md:p-8">
        <h2 className="text-lg font-islamic font-semibold text-gray-900 mb-6">
          {SECTION_LABELS[section]}
        </h2>

        {section === 'settings' && (
          <>
            <div className="grid grid-cols-3 gap-2 mb-6">
              {settingsTabs.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`px-3 py-2 rounded-lg text-sm flex items-center justify-center gap-1.5 ${
                      tab === t.id
                        ? 'theme-profile-tab-btn-active'
                        : 'theme-profile-tab-btn'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>

            {tab === 'overview' && (
              <div className="space-y-6 text-gray-600 text-sm">
                <ReadingNudgeBanner variant="profile" />
                <div>
                  <h3 className="text-sm font-semibold text-gray-800 mb-3">Hadis okuma</h3>
                  <ReadingStatsPanel />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-800 mb-3">Kur'an ilerlemem</h3>
                  <QuranProgressPanel />
                </div>
                <p>Hesabınızı yönetmek için yukarıdaki sekmeleri kullanın.</p>
              </div>
            )}

            {tab === 'profile' && (
              <div className="space-y-10">
                <ProfileEditForm />
                <DeleteAccountForm />
              </div>
            )}
            {tab === 'avatar' && <AvatarSelector />}
            {tab === 'email' && <EmailChangeForm />}
            {tab === 'notifications' && <EmailNotificationForm />}
            {tab === 'reading' && <ReadingPreferencesForm />}
            {tab === 'password' && <ChangePasswordForm />}
          </>
        )}

        {section === 'favorites' && <FavoritesPanel />}
        {section === 'quran-favorites' && <FavoriteVersesPanel />}
        {section === 'history' && <ReadingHistoryPanel />}
        {section === 'prayer' && <PrayerPreferencePanel />}
      </div>
    </div>
  );
}
