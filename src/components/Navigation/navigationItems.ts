import { Home, BookOpen, LayoutGrid, BookMarked, Clock, CalendarDays, Mail, Library, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavigationItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

export const navigationItems: NavigationItem[] = [
  { name: 'Anasayfa', href: '/', icon: Home },
  { name: 'Hadisler', href: '/hadisler', icon: BookOpen },
  { name: 'Kategoriler', href: '/kategoriler', icon: LayoutGrid },
  { name: 'Kaynaklar', href: '/kaynaklar', icon: Library },
  { name: 'Nakledenler', href: '/nakledenler', icon: Users },
  { name: "Kur'an-ı Kerim", href: '/kuran', icon: BookMarked },
  { name: 'Namaz Vakitleri', href: '/namaz-vakitleri', icon: Clock },
  { name: 'Dini Günler', href: '/dini-gunler', icon: CalendarDays },
  { name: 'İletişim', href: '/iletisim', icon: Mail },
];
