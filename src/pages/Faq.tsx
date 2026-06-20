import React, { useEffect, useState } from 'react';
import { ChevronDown, Heart, History, BarChart3, MessageSquare, MapPin, BookOpen, UserPlus } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useSEO } from '../hooks/useSEO';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { FaqImagePreview, ImageLightbox, type LightboxImage } from '../components/ImageLightbox';

interface FaqItem {
  id: string;
  question: string;
  answer: React.ReactNode;
  /** FAQPage schema'si icin duz metin cevap (JSX answer'in metin karsiligi). */
  plainAnswer: string;
  icon: React.ComponentType<{ className?: string }>;
  image?: string;
  imageAlt?: string;
}

const faqItems: FaqItem[] = [
  {
    id: 'membership',
    question: 'Üyelik ücretsiz mi? Nasıl kayıt olurum?',
    icon: UserPlus,
    plainAnswer:
      'Evet, Hadislerimiz.com üyeliği tamamen ücretsizdir. Üyelik sayfasından e-posta adresinizle kayıt olabilirsiniz. Kayıt sonrası e-posta doğrulaması önerilir; doğrulanmamış hesaplarda favori ve yorum özellikleri kısıtlıdır. Üye olmadan da tüm hadisleri okuyabilir, arama yapabilir ve namaz vakitlerini görüntüleyebilirsiniz.',
    answer: (
      <>
        <p className="mb-3">
          Evet, Hadislerimiz.com üyeliği tamamen ücretsizdir.{' '}
          <Link to="/giris?tab=register" className="text-amber-700 hover:underline font-medium">
            Üyelik sayfasından
          </Link>{' '}
          e-posta adresinizle kayıt olabilirsiniz. Kayıt sonrası e-posta doğrulaması yapmanız önerilir;
          doğrulanmamış hesaplarda favori ve yorum özellikleri kısıtlıdır.
        </p>
        <p>
          Üye olmadan da tüm hadisleri okuyabilir, arama yapabilir ve namaz vakitlerini görüntüleyebilirsiniz.
        </p>
      </>
    ),
  },
  {
    id: 'favorites',
    question: 'Favori hadisler nasıl çalışır?',
    icon: Heart,
    image: '/assets/faq/favoriler.webp',
    imageAlt: 'Favori hadisler ekranı',
    plainAnswer:
      'Beğendiğiniz hadislerin sağ üst köşesindeki kalp simgesine tıklayarak favorilerinize ekleyebilirsiniz. Favori hadisleriniz profilinizdeki "Favori Hadislerim" bölümünde listelenir ve listede sol kenarda pembe bir çizgi ile vurgulanır.',
    answer: (
      <>
        <p className="mb-3">
          Beğendiğiniz hadislerin sağ üst köşesindeki kalp simgesine tıklayarak favorilerinize ekleyebilirsiniz.
          Favori hadisleriniz profilinizdeki &ldquo;Favori Hadislerim&rdquo; bölümünde listelenir.
        </p>
        <p>
          Favori olarak işaretlediğiniz hadisler listede sol kenarda pembe bir çizgi ile vurgulanır.
        </p>
      </>
    ),
  },
  {
    id: 'history',
    question: 'Okuma geçmişi nasıl takip edilir?',
    icon: History,
    image: '/assets/faq/gecmis.webp',
    imageAlt: 'Okuma geçmişi ekranı',
    plainAnswer:
      'Hadis detay sayfasını açtığınızda hadis otomatik olarak okundu işaretlenir. Kart üzerindeki onay simgesiyle manuel olarak da işaretleyebilir veya kaldırabilirsiniz. Okuduğunuz hadisler profilinizdeki "Okuma Geçmişim" bölümünde görünür; okundu işaretli hadisler yeşil kenarlık ile ayırt edilir.',
    answer: (
      <>
        <p className="mb-3">
          Hadis detay sayfasını açtığınızda hadis otomatik olarak okundu işaretlenir. İsterseniz kart
          üzerindeki onay simgesiyle manuel olarak da işaretleyebilir veya kaldırabilirsiniz.
        </p>
        <p>
          Okuduğunuz hadisler profilinizdeki &ldquo;Okuma Geçmişim&rdquo; bölümünde görünür; okundu
          işaretli hadisler yeşil kenarlık ile ayırt edilir.
        </p>
      </>
    ),
  },
  {
    id: 'stats',
    question: 'İstatistikler ne gösterir?',
    icon: BarChart3,
    image: '/assets/faq/istatistikler.webp',
    imageAlt: 'Okuma istatistikleri ekranı',
    plainAnswer:
      'Profilinizdeki Genel sekmesinde hadis okuma ilerlemenizi görebilirsiniz: toplam okunan hadis sayısı, bugün okunanlar, favori sayısı ve kategori bazında ilerleme çubukları. Kur\'an okuma, ezber ve hatim ilerlemeniz de aynı sayfada yer alır.',
    answer: (
      <p>
        Profilinizdeki Genel sekmesinde hadis okuma ilerlemenizi görebilirsiniz: toplam okunan hadis
        sayısı, bugün okunanlar, favori sayısı ve kategori bazında ilerleme çubukları. Kur&apos;an
        okuma, ezber ve hatim ilerlemeniz de aynı sayfada yer alır.
      </p>
    ),
  },
  {
    id: 'prayer',
    question: 'Namaz vakitleri konumu nerede ayarlanır?',
    icon: MapPin,
    image: '/assets/faq/namaz.webp',
    imageAlt: 'Namaz vakitleri ekranı',
    plainAnswer:
      'Namaz vakitleri konumunuzu Namaz Vakitleri sayfasından seçebilirsiniz. Giriş yapmışsanız tercihiniz hesabınıza kaydedilir. Konum yönetimi yalnızca namaz vakitleri sayfasında yapılır.',
    answer: (
      <>
        <p className="mb-3">
          Namaz vakitleri konumunuzu{' '}
          <Link to="/namaz-vakitleri" className="text-amber-700 hover:underline font-medium">
            Namaz Vakitleri
          </Link>{' '}
          sayfasından seçebilirsiniz. Giriş yapmışsanız tercihiniz hesabınıza kaydedilir.
        </p>
        <p>
          Profil ayarlarından bağımsız olarak yalnızca namaz vakitleri sayfasında konum yönetimi yapılır.
        </p>
      </>
    ),
  },
  {
    id: 'quran',
    question: 'Kur\'an okuma özellikleri nelerdir?',
    icon: BookOpen,
    plainAnswer:
      'Üyeler Kur\'an-ı Kerim sayfasında ayetleri okundu, favori veya ezber olarak işaretleyebilir; hatim başlatabilir ve ilerlemelerini profillerinden takip edebilir. Çeviri tercihiniz tarayıcınızda saklanır. Favori ayetleriniz Hesabım > Favori Ayetlerim bölümünde listelenir.',
    answer: (
      <>
        <p className="mb-3">
          Üyeler Kur&apos;an-ı Kerim sayfasında ayetleri okundu, favori veya ezber olarak işaretleyebilir;
          hatim başlatabilir ve ilerlemelerini profillerinden takip edebilir. Çeviri tercihiniz tarayıcınızda
          saklanır.
        </p>
        <p>
          Favori ayetleriniz{' '}
          <Link to="/giris?section=quran-favorites" className="text-amber-700 hover:underline font-medium">
            Hesabım &gt; Favori Ayetlerim
          </Link>{' '}
          bölümünde listelenir.
        </p>
      </>
    ),
  },
  {
    id: 'comments',
    question: 'Hadis yorumları nasıl yapılır?',
    icon: MessageSquare,
    plainAnswer:
      'Hadis detay sayfasının altından yorum bırakabilirsiniz. Yorum yapabilmek için giriş yapmış ve e-posta adresinizi doğrulamış olmanız gerekir. Yorumlar moderasyon sonrası yayınlanır.',
    answer: (
      <p>
        Hadis detay sayfasının altından yorum bırakabilirsiniz. Yorum yapabilmek için giriş yapmış ve
        e-posta adresinizi doğrulamış olmanız gerekir. Yorumlar moderasyon sonrası yayınlanır.
      </p>
    ),
  },
];

function FaqAccordionItem({
  item,
  isOpen,
  onToggle,
  onImageOpen,
}: {
  item: FaqItem;
  isOpen: boolean;
  onToggle: () => void;
  onImageOpen: (image: LightboxImage) => void;
}) {
  const Icon = item.icon;

  return (
    <div id={item.id} className="border border-amber-100 rounded-xl overflow-hidden bg-white scroll-mt-24">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center gap-3 p-5 text-left hover:bg-amber-50/50 transition-colors"
        aria-expanded={isOpen}
      >
        <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-amber-600" />
        </div>
        <span className="flex-1 font-islamic font-medium text-gray-900">{item.question}</span>
        <ChevronDown
          className={`w-5 h-5 text-amber-600 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      {isOpen && (
        <div className="px-5 pb-5 pt-0 border-t border-amber-50">
          <div className={`mt-4 text-gray-600 text-sm leading-relaxed ${item.image ? 'md:grid md:grid-cols-2 md:gap-6' : ''}`}>
            <div>{item.answer}</div>
            {item.image && (
              <FaqImagePreview
                src={item.image}
                alt={item.imageAlt ?? ''}
                onOpen={() => onImageOpen({ src: item.image!, alt: item.imageAlt ?? '' })}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function Faq() {
  const { hash } = useLocation();
  const [openId, setOpenId] = useState<string | null>('membership');
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);

  useEffect(() => {
    const id = hash.replace('#', '');
    if (!id || !faqItems.some((item) => item.id === id)) {
      return;
    }

    setOpenId(id);
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [hash]);

  useSEO({
    title: 'Sık Sorulan Sorular',
    description:
      'Hadislerimiz.com üyelik sistemi, favori hadisler, okuma geçmişi, namaz vakitleri ve diğer özellikler hakkında sık sorulan sorular.',
    canonical: '/sss',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.plainAnswer,
        },
      })),
    },
  });

  return (
    <PageShell>
      <PageHeader
        title="Sık Sorulan Sorular"
        subtitle="Üyelik sistemi ve site özellikleri hakkında merak ettikleriniz."
      />

      <div className="max-w-3xl mx-auto space-y-4">
        {faqItems.map((item) => (
          <FaqAccordionItem
            key={item.id}
            item={item}
            isOpen={openId === item.id}
            onToggle={() => setOpenId(openId === item.id ? null : item.id)}
            onImageOpen={setLightbox}
          />
        ))}
      </div>

      <p className="text-center text-sm text-gray-500 mt-10">
        Sorunuzun cevabını bulamadınız mı?{' '}
        <Link to="/iletisim" className="text-amber-700 hover:underline font-medium">
          Bize ulaşın
        </Link>
      </p>

      <ImageLightbox image={lightbox} onClose={() => setLightbox(null)} />
    </PageShell>
  );
}
