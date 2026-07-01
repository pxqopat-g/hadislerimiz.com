/**
 * Schema.org JSON-LD uretimi icin paylasilan yardimcilar.
 */

import { hadithListItemName, type HadithSeoFields } from './hadithSeo';

const BASE_URL = 'https://www.hadislerimiz.com';

export interface Breadcrumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(crumbs: Breadcrumb[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: `${BASE_URL}${crumb.path}`,
    })),
  };
}

export function relatedHadithItemListJsonLd(
  items: HadithSeoFields[],
  getUrl: (item: HadithSeoFields) => string,
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'İlgili Hadisler',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Article',
        name: hadithListItemName(item),
        url: getUrl(item),
      },
    })),
  };
}
