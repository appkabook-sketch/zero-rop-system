# Loca Cafe Otomasyon

Next.js App Router, TypeScript, TailwindCSS, PostgreSQL ve Prisma ile hazirlanmis cafe adisyon / ROP / stok takip demo sistemi.

## Ozellikler

- Demo kullanici girisi ve rol bazli erisim: Admin, Kasa, Garson
- Dashboard: gunluk ciro, acik adisyon, aktif masa, kritik stok, grafikler ve son siparisler
- Masa/adisyon ekrani: taslak adisyon, onayli kaydetme, urun ekleme/silme, adet/not/indirim/servis ucreti, masa tasima, masa birlestirme
- Odeme/kasa: nakit, kart, karma/parcali odeme, urun bazli odeme, kasa hareketi ve browser yazdirma ile adisyon fisi
- Stok transaction akisi: adisyon kaydinda stok dusme, yetersiz stok uyarisi, stok hareketleri
- Mutfak ekrani: hazirlaniyor, hazir, servis edildi durumlari
- Urun, kategori, stok, rapor, QR masa ve ayarlar modulleri
- Urun gorselini lokal bilgisayardan secerek guncelleme
- Public `/menu` QR menu sayfasi
- Vercel uyumlu PostgreSQL baglantisi

## Demo hesaplar

- Admin: `admin@demo.com` / `Demo123!`
- Kasa: `kasa@demo.com` / `Demo123!`
- Garson: `garson@demo.com` / `Demo123!`

## Kurulum

`.env` dosyasi olusturun:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/loca_cafe?schema=public"
JWT_SECRET="demo-secret-change-me"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Local komutlar:

```bash
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Production:

```bash
npm run build
npm start
```

## Vercel Deploy

1. Vercel Postgres, Neon, Supabase veya Railway uzerinde PostgreSQL veritabani olusturun.
2. Vercel Project Settings > Environment Variables alanina sunlari ekleyin:

```bash
DATABASE_URL="postgresql://..."
JWT_SECRET="guclu-bir-secret"
NEXT_PUBLIC_APP_URL="https://proje-adiniz.vercel.app"
```

3. Ilk deploydan once veritabani semasini ve demo verileri calistirin:

```bash
npm run db:deploy:seed
```

4. Vercel build komutu `npm run build` olarak kalabilir. Build script'i Prisma Client'i otomatik uretir.

## Demo Verisi

Seed komutu veritabanina su demo verileri ekler:

- 3 kullanici
- 20 masa
- 7 kategori
- 40 urun
- Local urun gorselleri
- Acik ve odenmis adisyonlar
- Stok hareketleri
- Kasa hareketleri
- Ayarlar

## Notlar

- Para alanlari PostgreSQL `Decimal` alanlariyla tutulur.
- Adisyon kaydetme, siparis kalemleri ve stok dusme ayni transaction icinde islenir.
- Urun bazli/parcali odemede her satirin odenen adedi takip edilir.
- Termal yazici entegrasyonu yerine web demo icin yazdirilabilir HTML fis kullanilir.
- Urun gorselleri varsayilan olarak `public/products` altinda local SVG placeholder olarak bulunur; panelden lokal bilgisayardan gorsel secilebilir.
