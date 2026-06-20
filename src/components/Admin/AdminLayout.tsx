import React from 'react';
import {
  BookOpen,
  BookText,
  CalendarDays,
  FolderTree,
  Tags,
  Mail,
  ScrollText,
  Users,
  MessageSquare,
  Newspaper,
  Settings,
  Wrench,
  Database,
  User,
} from 'lucide-react';

export type AdminTab =
  | 'hadiths'
  | 'narrators'
  | 'categories'
  | 'tags'
  | 'feedback'
  | 'comments'
  | 'logs'
  | 'users'
  | 'quran'
  | 'religious-dates'
  | 'blog'
  | 'maintenance'
  | 'migrations'
  | 'site';

interface AdminLayoutProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
}

const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'hadiths', label: 'Hadisler', icon: BookOpen },
  { id: 'narrators', label: 'Nakledenler', icon: User },
  { id: 'categories', label: 'Kategoriler', icon: FolderTree },
  { id: 'tags', label: 'Etiketler', icon: Tags },
  { id: 'feedback', label: 'Mesajlar', icon: Mail },
  { id: 'comments', label: 'Yorumlar', icon: MessageSquare },
  { id: 'logs', label: 'Sistem Logları', icon: ScrollText },
  { id: 'users', label: 'Kullanıcılar', icon: Users },
  { id: 'quran', label: "Kur'an Import", icon: BookText },
  { id: 'religious-dates', label: 'Dini Günler', icon: CalendarDays },
  { id: 'blog', label: 'Blog', icon: Newspaper },
  { id: 'maintenance', label: 'Bakım İşlemleri', icon: Wrench },
  { id: 'migrations', label: 'Migration\'lar', icon: Database },
  { id: 'site', label: 'Site Ayarları', icon: Settings },
];

export function AdminLayout({ activeTab, onTabChange }: AdminLayoutProps) {
  return (
    <nav className="p-3 space-y-1">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isActive
                ? 'admin-tab-active pl-[10px]'
                : 'admin-tab'
            }`}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
