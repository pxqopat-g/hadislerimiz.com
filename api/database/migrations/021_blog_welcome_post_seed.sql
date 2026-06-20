-- İlk blog yazısı: Site Rehberi kategorisi ve hoş geldiniz yazısı
INSERT INTO blog_categories (name, slug)
SELECT 'Site Rehberi', 'site-rehberi'
WHERE NOT EXISTS (SELECT 1 FROM blog_categories WHERE slug = 'site-rehberi');

INSERT INTO blog_posts (slug, title, excerpt, content, cover_image, status, published_at, category_id)
SELECT
  'hadislerimiz-coma-hos-geldiniz',
  'Hadislerimiz.com''a Hoş Geldiniz: Siteyi Keşfetmeye Başlayın',
  'Hz. Peygamber''in (s.a.v.) hadis-i şeriflerini, Kur''an-ı Kerim''i ve günlük ibadet araçlarını tek bir yerde keşfedin. Üyelik gerekmeden neler yapabileceğinizi ve ücretsiz hesabın size neler kazandırdığını adım adım anlatıyoruz.',
  '2012 yılından bu yana hadis-i şerifleri okuyucularla buluşturmayı amaçlayan **Hadislerimiz.com**, yenilenen arayüzüyle Hz. Peygamber''in (s.a.v.) sözlerini, Kur''an-ı Kerim''i ve günlük ibadetinize yardımcı araçları tek bir çatı altında sunuyor.

Bu yazıda siteyi ilk kez ziyaret edenler için kısa bir tur atıyoruz. Daha ayrıntılı sorularınız için [Sık Sorulan Sorular](/sss) sayfamıza göz atabilirsiniz.

---

## Üye olmadan neler yapabilirsiniz?

Hadislerimiz.com''u kullanmak için hesap açmanız zorunlu değildir. Üye olmadan şunları yapabilirsiniz:

- Binlerce hadis-i şerifi okumak ve aramak
- Konulara göre [kategorilere](/kategoriler) göz atmak
- [Kaynak kitaplara](/kaynaklar) ve [nakledenlere](/nakledenler) göre hadis bulmak
- [Namaz vakitlerini](/namaz-vakitleri) şehrinize göre görüntülemek
- [Dini günler takvimini](/dini-gunler) incelemek
- [Kur''an-ı Kerim](/kuran) sayfasında ayetleri okumak

Ana sayfada her ziyaretinizde farklı hadislerle karşılaşırsınız; üst bölümde günün öne çıkan hadisi yer alır.

![Hadislerimiz.com ana sayfa görünümü](/assets/blog/rehber-ana-sayfa.webp)

---

## Hadisleri nasıl bulursunuz?

Hadis aramanın üç pratik yolu vardır:

### 1. Kategoriler

[Hadis Kategorileri](/kategoriler) sayfasından ahlak, ibadet, aile hayatı gibi konu başlıklarına göre ilerleyebilirsiniz. Bir kategoriye tıkladığınızda o konudaki hadisler listelenir.

### 2. Arama

Üst menüdeki arama çubuğunu veya [Arama](/arama) sayfasını kullanarak hadis metninde, kaynakta veya nakledende arama yapabilirsiniz.

![Hadis arama ekranı](/assets/blog/rehber-arama.webp)

### 3. Kaynak ve nakleden

Belirli bir hadis kitabındaki rivayetleri [Kaynaklar](/kaynaklar) bölümünden, sahabeler ve tabiîn gibi nakledenleri ise [Nakledenler](/nakledenler) sayfasından inceleyebilirsiniz.

---

## Hadis detay sayfasında neler var?

Bir hadise tıkladığınızda açılan detay sayfasında şunları bulursunuz:

- Hadis metni ve varsa Arapça aslı
- Kaynak ve rivayet bilgisi
- **Paylaş** düğmesiyle bağlantıyı sosyal medyada veya mesajla gönderme
- **PDF olarak indir** seçeneği
- İlgili etiketler ve benzer hadisler

Yorum bırakmak için ücretsiz üye olmanız ve e-posta adresinizi doğrulamanız gerekir. Yorumlar moderasyon sonrası yayınlanır.

![Hadis detay sayfası](/assets/blog/rehber-hadis-detay.webp)

---

## Ücretsiz üyelikle neler kazanırsınız?

[Üyelik](/giris) tamamen ücretsizdir. Kayıt olduktan sonra e-posta doğrulamanızı tamamlamanızı öneririz; doğrulanmamış hesaplarda bazı özellikler kısıtlıdır.

Üyelikle birlikte şunlar açılır:

| Özellik | Ne işe yarar? |
| --- | --- |
| **Favori hadisler** | Beğendiğiniz hadisleri kalp simgesiyle kaydedin |
| **Okuma geçmişi** | Okuduğunuz hadisleri otomatik veya manuel işaretleyin |
| **İstatistikler** | Kategori bazında okuma ilerlemenizi görün |
| **Kur''an takibi** | Ayetleri okundu, favori veya ezber olarak işaretleyin; hatim başlatın |
| **Namaz konumu** | Seçtiğiniz şehir hesabınıza kaydedilir |

![Favori hadisler ve okuma geçmişi](/assets/faq/favoriler.webp)

Profilinize sağ üst köşedeki kullanıcı menüsünden ulaşabilirsiniz.

---

## Günlük hayatta işinize yarayan araçlar

### Namaz vakitleri

[Namaz Vakitleri](/namaz-vakitleri) sayfasından il veya ilçenizi seçin. Giriş yaptıysanız tercihiniz bir sonraki ziyaretinizde hatırlanır.

![Namaz vakitleri ekranı](/assets/faq/namaz.webp)

### Dini günler takvimi

[Dini Günler](/dini-gunler) sayfasında kandil, bayram ve önemli günleri yıllık takvim üzerinde görebilir; takvimi PDF olarak indirebilir veya takvim uygulamanıza ekleyebilirsiniz.

### Erişilebilirlik

Sayfanın köşesindeki erişilebilirlik araç çubuğundan yazı boyutunu büyütebilir, yüksek kontrast modunu veya karanlık temayı açabilirsiniz.

---

## Veriler nereden geliyor?

Hadis metinleri ve kaynak bilgileri güvenilir kitaplardan derlenmiştir. Ayrıntılı bilgi için [Veri Kaynakları](/veri-kaynaklari) sayfamıza bakabilirsiniz.

---

## Sorularınız mı var?

Bu yazıda özetlediğimiz konuların her biri [Sık Sorulan Sorular](/sss) sayfasında daha ayrıntılı anlatılmaktadır. Aradığınız cevabı bulamazsanız [İletişim](/iletisim) formundan bize yazabilirsiniz.

> *"En hayırlınız, ahlakı en güzel olanınızdır."*
> — Hadis-i Şerif (Sahih-i Buhari)

Hadislerimiz.com ailesine hoş geldiniz. Hayırlı okumalar dileriz.
',
  NULL,
  'published',
  NOW(),
  bc.id
FROM blog_categories bc
WHERE bc.slug = 'site-rehberi'
  AND NOT EXISTS (SELECT 1 FROM blog_posts WHERE slug = 'hadislerimiz-coma-hos-geldiniz');
