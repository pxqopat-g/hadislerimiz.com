/** Menü öğesinin geçerli rotada aktif olup olmadığını kontrol eder. */
export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
