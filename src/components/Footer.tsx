import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ExternalLink, Heart, Mail } from 'lucide-react';
import { Logo } from './Logo';
import { siteConfig } from '../constants/siteConfig';
import { getFooterLinks, type FooterLink } from '../services/siteService';
import { SocialLinks } from './SocialLinks';

const quickLinks = [
  { name: 'Hadisler', href: '/hadisler' },
  { name: 'Kategoriler', href: '/kategoriler' },
  { name: "Kur'an-ı Kerim", href: '/kuran' },
  { name: 'Namaz Vakitleri', href: '/namaz-vakitleri' },
  { name: 'Dini Günler', href: '/dini-gunler' },
  { name: 'Veri Kaynakları', href: '/veri-kaynaklari' },
  { name: 'SSS', href: '/sss' },
  { name: 'Yasal', href: '/yasal' },
  { name: 'Blog', href: '/blog' },
  { name: 'Arama', href: '/arama' },
];

function FooterLinkItem({
  to,
  children,
  dotClass = 'theme-footer-dot',
}: {
  to: string;
  children: React.ReactNode;
  dotClass?: string;
}) {
  return (
    <li>
      <Link
        to={to}
        className="group flex items-center gap-2 text-sm text-stone-600 hover:text-amber-700 transition-colors py-0.5"
      >
        <span
          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 transition-colors ${dotClass}`}
        />
        <span className="flex-1 min-w-0">{children}</span>
        <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-amber-600 opacity-0 -translate-x-1 group-hover:opacity-70 group-hover:translate-x-0 transition-all" />
      </Link>
    </li>
  );
}

export function Footer() {
  const currentYear = new Date().getFullYear();
  const [categories, setCategories] = useState<FooterLink[]>([]);
  const [sources, setSources] = useState<FooterLink[]>([]);

  useEffect(() => {
    getFooterLinks()
      .then((data) => {
        setCategories(data.categories);
        setSources(data.sources);
      })
      .catch(() => {
        setCategories([]);
        setSources([]);
      });
  }, []);

  return (
    <footer className="bg-gradient-to-br from-[#fdf6e8] to-[#f0dcb4] text-stone-700">
      <div className="h-px bg-gradient-to-r from-transparent via-amber-500/70 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">

          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center gap-3 mb-5 group">
              <div className="w-10 h-10 flex items-center justify-center">
                <Logo className="w-7 h-7" />
              </div>
              <span className="text-2xl font-islamic text-stone-900 tracking-tight">
                {siteConfig.name}
              </span>
            </Link>
            <p className="text-sm text-stone-600 leading-relaxed mb-4">
              {siteConfig.description}. Hz. Peygamber'in (s.a.v.) sözleriyle manevi hayatınızı
              zenginleştirin.
            </p>
            <p className="text-sm text-stone-600 leading-relaxed mb-5 italic">
              Allah (c.c.) hepimizden râzı olsun, cennetine kabul eylesin.
            </p>
            <Link
              to="/iletisim"
              className="inline-flex items-center gap-2 text-sm text-amber-800 hover:text-amber-900 transition-colors font-medium mb-4"
            >
              <Mail className="w-4 h-4" />
              Bize Ulaşın
            </Link>
            <SocialLinks className="mb-5" />
            <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-500/15 rounded-lg px-3 py-2 w-fit">
              <Heart className="w-3.5 h-3.5 fill-amber-600 text-amber-600" />
              <span>Sevgiyle hazırlanmıştır</span>
            </div>
          </div>

          <div>
            <h3 className="text-stone-900 font-semibold text-sm uppercase tracking-wider mb-5 pb-2 border-b border-stone-900/10">
              Hızlı Bağlantılar
            </h3>
            <ul className="space-y-0.5">
              {quickLinks.map((link) => (
                <FooterLinkItem key={link.href} to={link.href}>
                  {link.name}
                </FooterLinkItem>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-stone-900 font-semibold text-sm uppercase tracking-wider mb-5 pb-2 border-b border-stone-900/10">
              Kategoriler
            </h3>
            <ul className="space-y-0.5">
              {categories.map((cat) => (
                <FooterLinkItem key={cat.href + cat.name} to={cat.href}>
                  {cat.name}
                </FooterLinkItem>
              ))}
              <li>
                <Link
                  to="/kategoriler"
                  className="flex items-center gap-2 text-sm text-amber-700 hover:text-amber-800 font-medium transition-colors pt-2"
                >
                  Tüm kategoriler
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-stone-900 font-semibold text-sm uppercase tracking-wider mb-5 pb-2 border-b border-stone-900/10">
              Hadis Kaynakları
            </h3>
            <ul className="space-y-0.5 mb-5">
              {sources.map((source) => (
                <FooterLinkItem
                  key={source.href + source.name}
                  to={source.href}
                  dotClass="bg-amber-600/70 group-hover:bg-amber-700"
                >
                  {source.name}
                </FooterLinkItem>
              ))}
              <li>
                <Link
                  to="/kaynaklar"
                  className="flex items-center gap-2 text-sm text-amber-700 hover:text-amber-800 font-medium transition-colors pt-2"
                >
                  Tüm kaynaklar
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-stone-900/10" />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-3 text-center">
        <p className="text-xs text-stone-600 leading-relaxed">
          Bu sitedeki dini içerikler bilgilendirme amaçlıdır; fetva veya hukuki danışmanlık yerine geçmez.
          Detaylı bilgi için{' '}
          <Link to="/yasal" className="text-amber-800 hover:underline font-medium">
            yasal bilgiler
          </Link>{' '}
          sayfamıza bakınız.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-stone-600">
          <span>
            <span className="text-stone-800 font-medium">Creative Commons BY-NC 4.0</span>
            {' '}— Ticari olmayan amaçlarla serbestçe kullanılabilir.{' '}
            <Link to="/yasal" className="text-amber-800 hover:underline">
              Telif hakkı
            </Link>
          </span>
          <span className="hidden sm:inline text-stone-400" aria-hidden="true">
            ·
          </span>
          <span className="text-stone-500 whitespace-nowrap">
            &copy; 2012–{currentYear} Hadislerimiz.com
          </span>
        </div>
        <div className="pt-1">
          <a
            href={siteConfig.designCredit.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-stone-600 transition-all duration-200 hover:bg-stone-900/[0.06] hover:text-stone-800 hover:shadow-sm active:scale-[0.98]"
          >
            <span className="text-xs transition-colors group-hover:text-stone-700">
              Tasarım ve Kodlama
            </span>
            <img
              src={siteConfig.designCredit.logoUrl}
              alt=""
              width={20}
              height={20}
              className="w-5 h-5 rounded-full flex-shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:ring-2 group-hover:ring-amber-400/40"
              loading="lazy"
            />
            <span className="text-sm font-baskerville tracking-tight transition-colors group-hover:text-amber-900">
              {siteConfig.designCredit.name}
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
