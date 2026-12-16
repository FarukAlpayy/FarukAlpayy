// "Bugün ne yapalım?" destesi. yan = yan yanayken, uzak = uzaktan (görüntülü / mesajla), ikisi = her ikisinde de olur.
const raw = {
  yan: {
    'Evde': `
Battaniye kalesi kurun, içinde film izleyin
Evdeki tüm ışıkları kapatıp sadece mumla akşam yemeği yiyin
Birlikte 1000 parçalık bir yapboza başlayın
Pijama günü: bütün gün pijamayla dizi maratonu
Evde mini sinema: bilet yazın, patlamış mısır yapın, telefonlar kapalı
Eski fotoğraflarınıza bakıp en komik 10 tanesini seçin
Birbirinize yüz maskesi yapın, spa akşamı ilan edin
Odayı yeniden düzenleyin, mobilyaların yerini değiştirin
Kendi bitki köşenizi kurun, bir saksı çiçek alıp adını koyun
Masa oyunu turnuvası yapın, kaybeden bulaşık yıkar
Birlikte karaoke yapın, en kötü şarkıyı söyleyen kazanır
Evin içinde fotoğraf çekimi yapın, temalı kostümlerle
Kartondan bir “anı kutusu” süsleyin
Birbirinize saç örgüsü / saç modeli yapmayı deneyin
Bütün akşam sadece fısıldayarak konuşun
Evde kamp: çadır ya da yer yatağı, fener ve hikâyeler
Bir belgesel seçip izleyin, sonra birbirinize öğrendiklerinizi anlatın
Eski bir oyun konsolu oyununu baştan sona oynayın
Birbirinizin telefonundaki en eski fotoğrafı bulun ve hikâyesini anlatın
Lego ya da maket birleştirin
Tüm gün boyunca birbirinize sadece iltifat edin
Odayı ışıklarla süsleyin, yerde piknik yapın
Ortak bir çalma listesi oluşturun, sırayla şarkı ekleyin
Evde dans dersi: YouTube'dan bir koreografi öğrenin
Birlikte bir bulmaca kitabını bitirin`,
    'Dışarıda': `
Hiç gitmediğiniz bir semtte kaybolun, haritaya bakmadan gezin
Gün batımını izleyebileceğiniz bir tepe bulun
Bir sahafta birbirinize kitap seçin
Bisiklet kiralayıp sahil boyunca sürün
Vapura binip sadece manzara için gidip gelin
Bir müzeye gidin, en saçma eseri seçin
Parkta piknik: herkes bir sürpriz yiyecek getirsin
Fotoğraf yürüyüşü: sadece bir renkteki şeyleri fotoğraflayın
Bowling ya da bilardo oynayın
Bir konsere ya da açık mikrofon gecesine gidin
Hayvan barınağında bir gün gönüllü olun
Plansız bir otobüse binip son durağa kadar gidin
Pazara gidip hiç denemediğiniz bir meyve alın
Kaçış odası (escape room) deneyin
Buz pateni ya da paten kaymayı deneyin
Bir kafede birbirinizi çizin, sonra çizimleri değiştirin
Gece yürüyüşü yapın, yıldızlara bakın
Bir sergi açılışına ya da festivale gidin
Tekne turu ya da kano deneyin
Lunaparka gidin, en korkunç oyuncağa binin
Atari salonunda jeton bitene kadar oynayın
Botanik bahçesinde dolaşın
Şehirde gizli bir kafe/yer keşfetmeye çıkın
Sinemada rastgele bir filme bilet alın
Bir doğa yürüyüşü parkuru yürüyün`,
    'Mutfakta': `
Evde pizza hamuru yoğurup kendi pizzanızı yapın
Hiç yapmadığınız bir ülkenin yemeğini pişirin
Kör tadım: gözü kapalı birbirinize yiyecek tattırın
Birlikte kurabiye pişirin ve süsleyin
Kahvaltı yarışması: herkes birer tabak hazırlasın
Evde sushi yapmayı deneyin
Buzdolabında ne varsa onunla “Chopped” yarışması yapın
Kendi dondurmanızı yapın
Ev yapımı limonata ya da soğuk çay hazırlayın
Anneannenizin/babaannenizin bir tarifini yeniden yapın
Fondü akşamı: çikolata ve meyve
Birlikte el yapımı makarna yapın
Gözleme ya da krep partisi
Birbirinizin en sevdiği yemeği gizlice pişirin
Yeni bir kahve demleme yöntemi deneyin
Mutfakta “ilk kez” günü: hiç kullanmadığınız bir baharatla yemek yapın
Mangalda/ızgarada sebze ve mantar şişleri
Hamburgeri sıfırdan, köftesine kadar yapın
Brownie yapın, tepsinin yarısını sabaha bırakmayın
Smoothie bowl hazırlayıp süsleyin`,
    'Romantik': `
Birbirinize el yazısıyla mektup yazıp aynı anda okuyun
İlk buluşmanızı yeniden canlandırın
Yavaş bir şarkıda salonda dans edin
Birbirinize 10 dakika boyunca gözlerinizin içine bakın
Gün doğumunu birlikte izleyin
Birbirinize “seni neden seviyorum” listesi yazın
Yıldızların altında battaniyede uzanın
Birbirinize masaj yapın
Mum ışığında akşam yemeği, telefonlar başka odada
Birbirinizin sevdiği şarkılardan bir mixtape hazırlayın
Ortak bir hayal panosu (vision board) hazırlayın
Gelecek 5 yıl için hayallerinizi konuşun
Birbirinize sürpriz bir randevu planlayın
Polaroid ya da telefonla 10 ortak fotoğraf çekin, en iyisini panoya asın
Yağmurda yürüyün`,
    'Yaratıcı': `
Birbirinizin portresini 5 dakikada çizin
Birlikte bir kısa hikâye yazın: her biriniz sırayla bir cümle
Bir şarkının sözlerini kendinize göre değiştirin
Seramik/çömlek atölyesine katılın
Birlikte bir tişört ya da bez çanta boyayın
Telefonla 1 dakikalık bir kısa film çekin
Ortak bir Instagram/Pinterest panosu açın
Kendi masa oyununuzu tasarlayın
Origami öğrenin, birbirinize kağıttan hayvan yapın
Evdeki eşyalarla bir “sanat eseri” yapın ve adını koyun
Kolaj yapın: eski dergilerden ikinizi anlatan bir pano
Birlikte bir şiir yazın
Mini bir bahçe/teraryum yapın
Bir resim boyama (paint by numbers) seti bitirin`,
    'Oyun': `
Kâğıt-kalem oyunları gecesi: isim-şehir, adam asmaca
Rastgele bir co-op oyuna başlayın
Kart oyunu öğrenin (pişti, batak, uno)
Twister oynayın
Satranç turnuvası: 5 maç, kaybeden kahve ısmarlar
Tabu oynayın, sadece ikiniz
Evde saklambaç ya da hazine avı
Birbirinize bilmece sorun
Kim daha iyi tanıyor: 20 soruluk test hazırlayıp birbirinize sorun
Tek kumandayla sırayla oynanan eski bir oyun bulun
Jenga ile soru-cevap: her çekilen taşta bir soru
Mario Kart tarzı bir yarış oyununda turnuva
“Asla yapmadım” oyunu`,
  },
  uzak: {
    'Görüntülü': `
Aynı anda aynı filmi başlatıp görüntülüde izleyin
Görüntülü aramada birlikte yemek yapın, aynı tarifle
Görüntülüde akşam yemeği: aynı yemeği sipariş edin
Uyuyana kadar görüntülüde kalın
Birlikte bir belgesel izleyip sonra yorumlayın
Görüntülüde birbirinize odanızı tur attırın
Aynı anda kahve hazırlayıp “uzaktan kahve” içirin
Görüntülüde birlikte çizim yapın, aynı nesneyi çizin
Birbirinize sevdiğiniz bir YouTube videosunu izletin
Görüntülüde yoga ya da esneme yapın
Uzaktan dans partisi: aynı çalma listesi, kamera açık
Görüntülü aramada birbirinize kitap okuyun
Aynı anda gün batımını izleyip fotoğrafını atın
Kamera açık, sadece sessizce birlikte ders çalışın/çalışın`,
    'Online oyun': `
Birlikte online bir co-op oyun oynayın
Tarayıcıdan birlikte satranç oynayın
Gartic Phone gibi bir çizim-tahmin oyunu oynayın
GeoGuessr tarzı bir oyunda kim daha iyi tahmin ediyor
Online kelime oyunu düellosu yapın
Minecraft'ta birlikte bir ev inşa edin
Birlikte bir bulmaca uygulamasında yarışın
Online bir quiz/trivia gecesi yapın
Stardew Valley gibi bir oyunda ortak çiftlik kurun
Birbirinize online bir kaçış odası oyunu açın
Among Us / parti oyunu gecesi`,
    'Sürpriz': `
Birbirinize sürpriz bir yemek siparişi gönderin
Kapısına küçük bir hediye kargolayın
Sesli bir “günaydın” mesajı kaydedin, uyandığında dinlesin
Birbirinize el yazısı mektup postalayın
Bu sitedeki zaman kapsülüne bir mesaj bırakın
Bu sitede birbirinize bir not bırakın
Sevdiği bir şarkıyı kendi sesinle söyleyip gönder
Gün boyunca saat başı küçük bir anı mesajı gönderin
Bir sonraki buluşma için sürpriz bir plan hazırlayın
Birbirinize hayalinizdeki tatilin rotasını çizin
Birlikte çekildiğiniz bir fotoğraftan duvar kâğıdı yapıp gönderin`,
    'Sohbet': `
Birbirinize çocukluğunuzdan hiç anlatmadığınız bir anıyı anlatın
36 soru (aşık olma soruları) listesini sırayla cevaplayın
Sadece emojiyle bir hikâye anlatın, diğeri tahmin etsin
“Bu mu, şu mu?” soruları sorun
Birbirinize gelecek hafta için 3 küçük hedef koyun
İkinizin de hiç gitmediği bir şehri araştırıp sanal gezin
Birbirinizin en sevdiği filmini izleyip yorumlayın
“İlk izlenim” itiraflarınızı anlatın
5 yıl sonra bir gününüzü hayal edip anlatın
Bizim sözlüğümüze yeni bir kelime ekleyin`,
  },
  ikisi: {
    'Kendimiz için': `
Birlikte 30 günlük bir alışkanlık başlatın
Aynı kitabı okumaya başlayın, her akşam bir bölüm konuşun
Birlikte yeni bir dil öğrenmeye başlayın
Ortak bir bütçe/birikim hedefi koyun
Aynı gün içinde 10.000 adım atmaya çalışın
Birlikte bir online kursa kaydolun
Haftalık “nasılız” sohbeti yapın
2027 hedeflerinizi yazıp yapılacaklara ekleyin
Telefonsuz bir akşam geçirin
Birbirinize yeni bir müzik türü tanıtın
Birlikte meditasyon deneyin
Bir hafta boyunca her gün birbirinize teşekkür ettiğiniz bir şeyi yazın`,
  },
};

const MODE_LABEL = { yan: '💑 Yan yana', uzak: '📱 Uzaktan', ikisi: '✨ Her yerde' };

export const ACTIVITIES = Object.entries(raw).flatMap(([mode, cats]) =>
  Object.entries(cats).flatMap(([cat, text]) =>
    text.trim().split('\n').map((t) => t.trim()).filter(Boolean).map((t) => ({ t, mode, cat, modeLabel: MODE_LABEL[mode] }))));
export const MODES = MODE_LABEL;
