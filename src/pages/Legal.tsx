import React from 'react';
import { Link } from 'react-router-dom';
import { useSEO } from '../hooks/useSEO';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { siteConfig } from '../constants/siteConfig';

const currentYear = new Date().getFullYear();

export function Legal() {
  useSEO({
    title: 'Yasal Bilgiler',
    description:
      'Hadislerimiz.com sorumluluk reddi, telif hakkı, Creative Commons lisansı ve kişisel veriler hakkında bilgi.',
    canonical: '/yasal',
  });

  return (
    <PageShell>
      <PageHeader
        title="Yasal Bilgiler"
        subtitle="Sorumluluk reddi, telif hakkı ve kullanım koşulları."
      />

      <div className="max-w-3xl mx-auto space-y-8 text-gray-600 text-sm leading-relaxed">
        <section className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          <h2 className="text-lg font-islamic font-semibold text-gray-900 mb-4">Sorumluluk Reddi</h2>
          <p className="mb-3">
            Hadislerimiz.com&apos;daki içerikler yalnızca bilgilendirme ve manevi gelişim amacıyla
            sunulmaktadır. Sitede yer alan hadisler, ayetler ve açıklamalar dini fetva veya hukuki
            danışmanlık yerine geçmez.
          </p>
          <p>
            İçeriklerin doğruluğu için titizlikle çalışılmakla birlikte, kullanıcıların dini
            meselelerde yetkili alimlere danışmaları tavsiye edilir. Site yönetimi, içeriklerin
            kullanımından doğabilecek sonuçlardan sorumlu tutulamaz.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          <h2 className="text-lg font-islamic font-semibold text-gray-900 mb-4">Telif Hakkı</h2>
          <p className="mb-3 whitespace-pre-line">{siteConfig.copyright}</p>
          <p>
            &copy; 2012–{currentYear} {siteConfig.name}. Tüm hakları saklıdır (ticari olmayan
            kullanım lisans kapsamında serbesttir).
          </p>
        </section>

        <section className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          <h2 className="text-lg font-islamic font-semibold text-gray-900 mb-4">
            Creative Commons BY-NC 4.0
          </h2>
          <p className="mb-3">
            Bu site içeriği{' '}
            <a
              href="https://creativecommons.org/licenses/by-nc/4.0/deed.tr"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-700 hover:underline font-medium"
            >
              Creative Commons Alıntı-Gayriticari 4.0 Uluslararası Lisansı
            </a>{' '}
            ile lisanslanmıştır. Ticari olmayan amaçlarla kaynak göstererek paylaşabilir ve
            uyarlayabilirsiniz.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          <h2 className="text-lg font-islamic font-semibold text-gray-900 mb-4">Veri Doğruluğu</h2>
          <p>
            Hadis metinleri, kaynak atıfları ve veri tabanı bilgileri hakkında ayrıntılı bilgi için{' '}
            <Link to="/veri-kaynaklari" className="text-amber-700 hover:underline font-medium">
              Veri Kaynakları ve Şeffaflık
            </Link>{' '}
            sayfamıza bakabilirsiniz.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          <h2 className="text-lg font-islamic font-semibold text-gray-900 mb-4">Kişisel Veriler</h2>
          <p className="mb-3">
            Üyelik için e-posta adresi ve profil bilgileriniz saklanır. Namaz vakitleri tercihiniz
            (ülke, il, ilçe) giriş yapmış kullanıcılar için hesabınıza kaydedilir. Okuma devam
            tercihleriniz (hadis uyarısı, Kur&apos;an otomatik devam) üyeler için hesabınıza,
            misafirler için tarayıcıda kaydedilir. Tarayıcınızda erişilebilirlik ayarları, namaz
            konumu (giriş yapılmamışsa), Kur&apos;an/hadis okuma konumu ve oturum bilgileri gibi
            veriler localStorage ile tutulabilir.
          </p>
          <p>
            Hesabınızı ve verilerinizi profil ayarlarından silebilirsiniz. Sorularınız için{' '}
            <Link to="/iletisim" className="text-amber-700 hover:underline font-medium">
              iletişim
            </Link>{' '}
            sayfamızı kullanabilirsiniz.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
