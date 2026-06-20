import React from 'react';
import { ExternalLink, Database, BookOpen, Clock, CalendarDays, Scale } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { siteConfig } from '../constants/siteConfig';

const MUHADDIS_KS_URL = 'https://muhaddis.org/cgi-bin/dbman/db.cgi?db=ks&uid=default';

interface SourceSection {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}

function SourceCard({ icon, title, children }: SourceSection) {
  return (
    <section className="bg-white rounded-xl shadow-lg p-8">
      <div className="flex items-start gap-4 mb-4">
        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700">
          {icon}
        </div>
        <h2 className="text-xl font-islamic font-semibold text-gray-900 pt-1">{title}</h2>
      </div>
      <div className="text-gray-600 leading-relaxed space-y-3 pl-14">{children}</div>
    </section>
  );
}

export function DataSources() {
  useSEO({
    title: 'Veri Kaynakları ve Şeffaflık',
    description:
      'Hadislerimiz.com içeriklerinin kaynakları, veri tabanı atıfları ve kullanılan üçüncü taraf hizmetler hakkında şeffaf bilgi.',
    canonical: '/veri-kaynaklari',
  });

  return (
    <PageShell>
      <PageHeader
        title="Veri Kaynakları"
        subtitle="Hadislerimiz.com, ziyaretçilerimize güvenilir ve şeffaf bir hizmet sunmayı hedefler. Bu sayfada
          sitede yer alan içeriklerin kaynaklarını ve veri işleme süreçlerimizi özetliyoruz."
      />

      <div className="space-y-6 max-w-4xl mx-auto">

        <SourceCard icon={<Database className="w-5 h-5" />} title="Hadis Metinleri ve Kaynak Atıfları">
          <p>
            Hadis metinlerimiz ve kaynak atıflarımız,{' '}
            <a
              href={MUHADDIS_KS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-700 hover:text-amber-800 font-medium inline-flex items-center gap-1"
            >
              muhaddis.org KS veritabanı
              <ExternalLink className="w-3.5 h-3.5" />
            </a>{' '}
            temel alınarak yapılandırılmıştır. Bu veritabanı, Kütüb-i Sitte ve diğer hadis kaynaklarına
            ilişkin kapsamlı bir kaynak dizini sunmaktadır.
          </p>
        </SourceCard>

        <SourceCard icon={<BookOpen className="w-5 h-5" />} title="Kur'an-ı Kerim Metni ve Meal">
          <p>
            Kur'an-ı Kerim Arapça metni ve Türkçe meal çevirileri Diyanet İşleri Başkanlığı kaynaklarından
            alınmaktadır. Meal metinleri veritabanımızda saklanır ve site üzerinden sunulur.
          </p>
        </SourceCard>

        <SourceCard icon={<Clock className="w-5 h-5" />} title="Namaz Vakitleri">
          <p>
            Namaz vakitleri, Diyanet İşleri Başkanlığı&apos;nın resmi namaz vakitleri API&apos;sinden
            alınmaktadır. Seçtiğiniz il ve ilçeye göre günlük ve haftalık vakitler gösterilir; veriler
            önbelleğe alınarak performans sağlanır.
          </p>
        </SourceCard>

        <SourceCard icon={<CalendarDays className="w-5 h-5" />} title="Dini Günler ve Kandiller">
          <p>
            Dini günler takvimimizdeki kandil, bayram ve özel gün tarihleri,{' '}
            <a
              href="https://vakithesaplama.diyanet.gov.tr/dinigunler.php?yil=2026"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-700 hover:text-amber-800 font-medium inline-flex items-center gap-1"
            >
              Diyanet Vakit Hesaplama
              <ExternalLink className="w-3.5 h-3.5" />
            </a>{' '}
            resmi takvimine dayalı olarak manuel olarak girilmektedir. Otomatik hicri-miladi dönüşüm
            hesaplaması yapılmamaktadır.
          </p>
        </SourceCard>

        <SourceCard icon={<Scale className="w-5 h-5" />} title="Lisans ve Kullanım">
          <p>{siteConfig.copyright}</p>
          <p>
            Lisans metninin tamamı için{' '}
            <a
              href="https://creativecommons.org/licenses/by-nc/4.0/deed.tr"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-700 hover:text-amber-800 font-medium inline-flex items-center gap-1"
            >
              Creative Commons BY-NC 4.0
              <ExternalLink className="w-3.5 h-3.5" />
            </a>{' '}
            sayfasını ziyaret edebilirsiniz.
          </p>
        </SourceCard>

        <p className="text-sm text-gray-500 text-center pt-4">
          Sorularınız için{' '}
          <a href="/iletisim" className="text-amber-700 hover:text-amber-800">
            iletişim sayfamızı
          </a>{' '}
          kullanabilirsiniz.
        </p>
      </div>
    </PageShell>
  );
}
