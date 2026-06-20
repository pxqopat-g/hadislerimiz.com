import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LoginForm } from '../components/Auth/LoginForm';
import { RegisterForm } from '../components/Auth/RegisterForm';
import { UserProfile } from '../components/Auth/UserProfile';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { RegisterBenefits } from '../components/Auth/RegisterBenefits';
import { WelcomeBack } from '../components/Auth/WelcomeBack';
import { useSEO } from '../hooks/useSEO';

function tabFromParams(params: URLSearchParams): 'login' | 'register' {
  return params.get('tab') === 'register' || params.has('kayit') ? 'register' : 'login';
}

function sectionFromParams(params: URLSearchParams) {
  const section = params.get('section');
  if (
    section === 'favorites' ||
    section === 'history' ||
    section === 'quran-favorites' ||
    section === 'prayer'
  ) {
    return section;
  }
  return 'settings' as const;
}

export function Membership() {
  const { user, loading } = useAuth();
  useSEO({ title: 'Üyelik', noindex: true });
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(() => tabFromParams(searchParams));

  useEffect(() => {
    setActiveTab(tabFromParams(searchParams));
  }, [searchParams]);

  const selectTab = (tab: 'login' | 'register') => {
    setActiveTab(tab);
    if (tab === 'register') {
      setSearchParams({ tab: 'register' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  if (loading) {
    return (
      <PageShell>
        <p className="text-center text-gray-600">Yükleniyor...</p>
      </PageShell>
    );
  }

  if (user) {
    return (
      <PageShell>
        <WelcomeBack />
        <PageHeader title="Hesabım" subtitle="Profil bilgilerinizi ve tercihlerinizi yönetin." />
        <UserProfile initialSection={sectionFromParams(searchParams)} />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader title="Üyelik" />

      <div className="grid lg:grid-cols-2 gap-8 items-start max-w-4xl mx-auto">
        <RegisterBenefits className="order-2 lg:order-1" />

        <div className="order-1 lg:order-2 bg-white rounded-xl shadow-lg p-8">
          <div className="flex space-x-4 mb-8">
            <button
              onClick={() => selectTab('login')}
              className={`flex-1 py-2 text-center rounded-lg font-medium transition-colors ${
                activeTab === 'login'
                  ? 'bg-amber-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Giriş Yap
            </button>
            <button
              onClick={() => selectTab('register')}
              className={`flex-1 py-2 text-center rounded-lg font-medium transition-colors ${
                activeTab === 'register'
                  ? 'bg-amber-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Kayıt Ol
            </button>
          </div>

          {activeTab === 'login' ? <LoginForm /> : <RegisterForm />}
        </div>
      </div>
    </PageShell>
  );
}
