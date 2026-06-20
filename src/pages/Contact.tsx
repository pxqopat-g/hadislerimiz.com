import React from 'react';
import { Mail } from 'lucide-react';
import { ContactForm } from '../components/ContactForm/ContactForm';
import { SocialLinks } from '../components/SocialLinks';
import { useSEO } from '../hooks/useSEO';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { siteConfig } from '../constants/siteConfig';
import { PageShell } from '../components/PageShell/PageShell';
import { PageDecor } from '../components/PageDecor/PageDecor';

export function Contact() {
  useSEO({
    title: 'İletişim',
    description: 'Hadislerimiz.com ekibiyle iletişime geçin. Öneri, şikayet veya katkılarınız için bize ulaşın.',
    canonical: '/iletisim',
  });
  return (
    <PageShell>
        <PageHeader
          title="İletişim"
          subtitle="Öneri, şikayet veya katkılarınız için bize ulaşın."
          decorated
        />

        <PageDecor>
        <div className="grid md:grid-cols-2 gap-12">
          {/* Contact Information */}
          <div className="space-y-8">
            <div className="bg-white rounded-xl shadow-lg p-8">
              <h2 className="text-xl font-islamic font-semibold text-gray-900 mb-6">
                İletişim Bilgileri
              </h2>
              
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <Mail className="w-6 h-6 text-amber-600 mt-1" />
                  <div>
                    <p className="font-medium text-gray-900">E-posta</p>
                    <p className="text-gray-600">{siteConfig.contactEmail}</p>
                  </div>
                </div>
                <div>
                  <p className="font-medium text-gray-900 mb-3">Sosyal Medya</p>
                  <SocialLinks variant="labeled" />
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="bg-white rounded-xl shadow-lg p-8">
            <h2 className="text-xl font-islamic font-semibold text-gray-900 mb-6">
              Bize Ulaşın
            </h2>
            <ContactForm />
          </div>
        </div>
        </PageDecor>
    </PageShell>
  );
}