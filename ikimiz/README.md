# İkimiz ♥

Birlikte oynadığımız oyunlar, izlediğimiz filmler, anı fotoğraflarımız ve oyunlardan ekran görüntülerimiz için küçük bir site.

## Sayfalar

| Sayfa | Ne var? |
|---|---|
| **Ana Sayfa** | Birlikte geçen gün sayacı, yıldönümü geri sayımı, istatistikler, "1 yıl önce bugün" anısı, "Bu akşam ne yapsak?" |
| **Oyunlar** | Oynayacağız → Oynuyoruz → Bitirdik panosu (sürükle-bırak), ikimizin ayrı puanı, oyun sayfasında o oyunun ekran görüntüleri |
| **Filmler** | İzleyeceklerimiz / İzlediklerimiz, film-dizi ve tür filtresi, "Bu akşam ne izlesek?" çarkı |
| **Anılar** | Albümler, aya göre gruplanmış polaroid galeri, büyük görüntüleme |
| **Oyun Anları** | Oyuna ve etikete (#komik, #epik…) göre filtrelenen ekran görüntüleri |
| **Zaman Tüneli** | Hepsinin tarih sırasıyla aktığı sayfa, "ilkler" gibi özel anlar |

Açık/koyu tema, mobil uyum ve yedek alma/yükleme (⚙️ Ayarlar) de var.

## Bilgisayarda çalıştırma

Derleme adımı yok, düz HTML/CSS/JavaScript. Bir yerel sunucu yeterli:

```bash
cd ikimiz
python3 -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` adresini aç.

## Veriler nerede?

Şimdilik **tarayıcının kendi veritabanında** (IndexedDB) duruyor. Yani:
- Başka bir cihazdan girince veriler görünmez (yedek dosyasıyla taşınabilir).
- Fotoğraflar yüklenirken otomatik küçültülür, yer kaplamaz.

Tüm veri işlemleri `js/db.js` dosyasında toplandı. Cloudflare'e geçerken (D1 veritabanı + R2 depolama + Access ile giriş) sadece bu dosya değişecek; ayarlardan alınan yedek dosyası da oraya aktarılabilecek.

## Dosya yapısı

```
ikimiz/
├── index.html
├── css/style.css
└── js/
    ├── app.js        # sayfa yönlendirme, tema
    ├── db.js         # veri katmanı (ileride Cloudflare'e bağlanacak)
    ├── ui.js         # ortak parçalar: modal, galeri, form alanları
    ├── settings.js   # isimler, tarih, yedek
    └── views/        # her sayfanın kodu
```
