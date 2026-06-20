import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { isAdminUser } from '../../services/authService';
import { AdminShell } from '../../components/Admin/AdminShell';
import type { AdminTab } from '../../components/Admin/AdminLayout';
import { HadithManager } from '../../components/Admin/HadithManager';
import { NarratorManager } from '../../components/Admin/NarratorManager';
import { HeroHadithManager } from '../../components/Admin/HeroHadithManager';
import { CategoryManager } from '../../components/Admin/CategoryManager';
import { TagManager } from '../../components/Admin/TagManager';
import { FeedbackManager } from '../../components/Admin/FeedbackManager';
import { LogManager } from '../../components/Admin/LogManager';
import { UserManager } from '../../components/Admin/UserManager';
import { CommentManager } from '../../components/Admin/CommentManager';
import { FooterSettingsManager } from '../../components/Admin/FooterSettingsManager';
import { SocialLinksManager } from '../../components/Admin/SocialLinksManager';
import { EmailNotificationSettingsManager } from '../../components/Admin/EmailNotificationSettingsManager';
import { QuranImportManager } from '../../components/Admin/QuranImportManager';
import { ReligiousDateManager } from '../../components/Admin/ReligiousDateManager';
import { BlogPostManager } from '../../components/Admin/BlogPostManager';
import { MaintenanceManager } from '../../components/Admin/MaintenanceManager';
import { MigrationManager } from '../../components/Admin/MigrationManager';
import { useSEO } from '../../hooks/useSEO';

export function AdminDashboard() {
  useSEO({ title: 'Yönetim', noindex: true });
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('hadiths');

  if (authLoading) {
    return (
      <div className="min-h-screen bg-amber-50 flex items-center justify-center text-gray-600">
        Yükleniyor...
      </div>
    );
  }

  if (!user || !isAdminUser(user)) {
    return <Navigate to="/giris" replace />;
  }

  const tabTitles: Record<AdminTab, string> = {
    hadiths: 'Hadis Yönetimi',
    narrators: 'Nakleden Profilleri',
    categories: 'Kategori Yönetimi',
    tags: 'Etiket Yönetimi',
    feedback: 'İletişim Mesajları',
    comments: 'Hadis Yorumları',
    logs: 'Sistem Logları',
    users: 'Kullanıcı Yönetimi',
    quran: "Kur'an Veri Importu",
    'religious-dates': 'Dini Günler Yönetimi',
    blog: 'Blog Yönetimi',
    maintenance: 'Bakım İşlemleri',
    migrations: 'Veritabanı Migration\'ları',
    site: 'Site Ayarları',
  };

  return (
    <AdminShell activeTab={activeTab} onTabChange={setActiveTab}>
      <h1 className="text-2xl font-islamic font-bold text-gray-900 mb-6">{tabTitles[activeTab]}</h1>
      {activeTab === 'hadiths' && <HadithManager />}
      {activeTab === 'narrators' && <NarratorManager />}
      {activeTab === 'categories' && <CategoryManager />}
      {activeTab === 'tags' && <TagManager />}
      {activeTab === 'feedback' && <FeedbackManager />}
      {activeTab === 'comments' && <CommentManager />}
      {activeTab === 'logs' && <LogManager />}
      {activeTab === 'users' && <UserManager />}
      {activeTab === 'quran' && <QuranImportManager />}
      {activeTab === 'religious-dates' && <ReligiousDateManager />}
      {activeTab === 'blog' && <BlogPostManager />}
      {activeTab === 'maintenance' && <MaintenanceManager />}
      {activeTab === 'migrations' && <MigrationManager />}
      {activeTab === 'site' && (
        <div className="space-y-8">
          <HeroHadithManager />
          <SocialLinksManager />
          <EmailNotificationSettingsManager />
          <FooterSettingsManager />
        </div>
      )}
    </AdminShell>
  );
}
