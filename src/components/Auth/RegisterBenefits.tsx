import React from 'react';
import { Heart, History, BarChart3, MessageSquare, MapPin, Bookmark } from 'lucide-react';

const benefits = [
  { icon: Heart, title: 'Favori hadisler', desc: 'Beğendiğiniz hadisleri kaydedin.' },
  { icon: History, title: 'Okuma geçmişi', desc: 'Okuduklarınızı otomatik takip edin.' },
  { icon: BarChart3, title: 'İstatistikler', desc: 'Kategori bazında ilerlemenizi görün.' },
  { icon: MessageSquare, title: 'Yorumlar', desc: 'Hadisler hakkında düşüncelerinizi paylaşın.' },
  { icon: MapPin, title: 'Namaz konumu', desc: 'Namaz vakitleri tercihinizi profilde saklayın.' },
  { icon: Bookmark, title: 'Kişisel deneyim', desc: 'Okundu işaretleme ve hızlı paylaşım.' },
];

interface RegisterBenefitsProps {
  className?: string;
}

export function RegisterBenefits({ className = '' }: RegisterBenefitsProps) {
  return (
    <div className={`bg-amber-50 border border-amber-100 rounded-xl p-6 ${className}`}>
      <h2 className="text-lg font-islamic font-semibold text-gray-900 mb-4 text-center">
        Üye olunca neler kazanırsınız?
      </h2>
      <ul className="grid sm:grid-cols-2 gap-4">
        {benefits.map(({ icon: Icon, title, desc }) => (
          <li key={title} className="flex gap-3 text-sm">
            <div className="w-9 h-9 rounded-lg bg-white border border-amber-100 flex items-center justify-center flex-shrink-0">
              <Icon className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{title}</p>
              <p className="text-gray-600 text-xs mt-0.5">{desc}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
