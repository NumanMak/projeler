// Oyunun bütün metinleri ve kadrosu. Olaylar 1996 kasımında geçer.
export const YIL = 1996;

// neden: selam ile tutarlı cevap. celiski: selam ya da "yalnız mısın" cevabıyla çelişen cevap.
export const KADRO = {
  hikmet: {
    ad: 'Hikmet', soyad: 'Kaya', yas: 52, cins: 'E', memleket: 'Ordu', is: 'Kamyon şoförü', ses: 85,
    selam: 'Hemşerim, kamyon köprünün orada kaldı. Yağmurda iki saat yürüdüm. Aç da bir ısınayım.',
    neden: 'Dedim ya, kamyon bozuldu. Mazot dondu herhalde. Telsiz de çekmiyor.',
    celiski: 'Otobüsten indim. Şoför beni yanlış yerde bıraktı, öyle kaldım.',
    yalniz: 'Yalnızım. Muavin yok bu sefer, tek çıktım yola.',
    gir: 'Allah razı olsun. Ayakkabılarımı burada çıkarayım.',
    yalvar: 'Yapma be hemşerim. Dışarıda ne olduğunu sen de biliyorsun.',
    ev: ['Yük portakaldı. Şimdi hepsi yolda donmuştur.', 'Evin ışığını tepeden gördüm. Tek yanan sendin.', 'Uyuyamıyorum. Direksiyon başında alışmışım.'],
  },
  nermin: {
    ad: 'Nermin', soyad: 'Aksoy', yas: 45, cins: 'K', memleket: 'Bursa', is: 'Hemşire', yetenek: 'saglik', ses: 190,
    selam: 'Sağlık ocağından geliyorum. Orası artık güvenli değil. Hemşireyim, işinize yararım.',
    neden: 'Ocakta nöbetteydim. Gece yarısı sedyedeki hasta ayağa kalktı. Oysa ben ölüm saatini yazmıştım.',
    celiski: 'Evdeydim, uyuyordum. Kapım kırılınca pijamayla kaçtım.',
    yalniz: 'Doktor Bey de benimleydi. Yolda arkama baktım, yoktu.',
    gir: 'Teşekkür ederim. Ateşi olan varsa hemen söyleyin.',
    yalvar: 'Ben insanlara baktım ömrüm boyunca. Beni böyle mi göndereceksin?',
    ev: ['Nabzı dinlerken aceleci olma. Bizimki düzenlidir, onlarınki değil.', 'Çantamda ateş ölçer de var, steteskop da.', 'Hastanın gözlerini unutamıyorum. Işık tuttum, hiç küçülmedi.'],
  },
  cemal: {
    ad: 'Cemal', soyad: 'Öztürk', yas: 71, cins: 'E', memleket: 'Konya', is: 'Emekli öğretmen', ses: 100,
    selam: 'İyi akşamlar evladım. Rahatsız ediyorum. Köyde kimse kalmadı da, ben de yola düştüm.',
    neden: 'Köy boşaldı. Kapıları açık bırakıp gitmişler. Bir ben kalmışım, bir de köpekler.',
    celiski: 'Köy kalabalık, herkes meydanda bekliyor. Beni önden yolladılar.',
    yalniz: 'Hanım geçen sene vefat etti. Yalnızım evladım.',
    gir: 'Sağ ol evladım. Bir köşede otururum, ayak altında dolaşmam.',
    yalvar: 'Bu yaşta nereye gideyim ben? Peki. Peki evladım. Kapıyı iyi kilitle.',
    ev: ['Kırk yıl çocuk okuttum. Yalan söyleyeni sesinden tanırım.', 'Dün gece koridorda biri yürüdü. Adımları sayılıydı, hep aynı.', 'Köpekler havlamayı kestiğinde anladım.'],
  },
  elif: {
    ad: 'Elif', soyad: 'Demir', yas: 24, cins: 'K', memleket: 'Eskişehir', is: 'Öğrenci', ses: 215,
    selam: 'Lütfen açın. Otobüs devrildi, herkes ormana dağıldı. Çok üşüyorum.',
    neden: 'Otobüsle eve dönüyordum. Yolda biri duruyordu, şoför kırdı direksiyonu.',
    celiski: 'Kampa gelmiştik arkadaşlarla. Çadırı kurduk, sonra ben ayrıldım.',
    yalniz: 'Otobüsten benimle çıkan bir çocuk vardı. Ormanda elini bıraktım. Bıraktım.',
    gir: 'Teşekkür ederim. Gerçekten. Kapıyı kilitleyin ne olur.',
    yalvar: 'Hayır, hayır, lütfen. Orada bekliyorlar. Lütfen!',
    ev: ['Annem merak etmiştir. Telefonlar çalışıyor mu?', 'Yolda duran adamın yüzü yoktu gibi geldi bana. Belki de ışıktandır.', 'Aynaya bakamıyorum. Arkamda biri olacakmış gibi.'],
  },
  riza: {
    ad: 'Rıza', soyad: 'Çelik', yas: 38, cins: 'E', memleket: 'Sivas', is: 'Tamirci', yetenek: 'usta', ses: 92,
    selam: 'Selamünaleyküm. Benzinlikteki tamirciyim ben. Dükkânı bastılar. Elektrikten, motordan anlarım, boş oturmam.',
    neden: 'Dükkânda arabanın altındaydım. Yanımda ayaklar durdu. Çıplak ayaklar. Yarım saat kıpırdamadım.',
    celiski: 'Dükkân kapalıydı bugün, balıktaydım. Gölden geliyorum.',
    yalniz: 'Çırağım vardı. Sesini duydum sonra, beni çağırıyordu. Ama o ses onun değildi.',
    gir: 'Eyvallah. Sigorta kutusu nerede, bir bakayım.',
    yalvar: 'Usta dedik, iş bilir dedik, yine kapı dışarı. Yazık.',
    ev: ['Tesisat eski ama tutar. Ben buradayken ışık gitmez.', 'Çırağın sesi hâlâ kulağımda.', 'Pencereleri de tahtalamak lazım.'],
  },
  fadime: {
    ad: 'Fadime', soyad: 'Şahin', yas: 66, cins: 'K', memleket: 'Rize', is: 'Çiftçi', yetenek: 'asci', ses: 170,
    selam: 'Yavrum, aç hele. Aşağı evdenim. Ahırdan ses geldi, bir daha içeri giremedim.',
    neden: 'İneğe bakmaya çıktım. İnek duvara dönmüş, titriyordu. Köşede biri çömelmişti.',
    celiski: 'Ben hayvan beslemem yavrum. Şehirden yeni geldim, kızıma gidiyordum.',
    yalniz: 'Bizim adam ahıra girdi. Çıkmadı yavrum.',
    gir: 'Eksik olma yavrum. Ocağın yanıyorsa bir çorba koyayım.',
    yalvar: 'Ananı da böyle mi kovardın? Allah seni ıslah etsin.',
    ev: ['Aç karnına nöbet tutulmaz. Ye şunu.', 'Bizim adam geceleri pencereye geliyor. Bakmıyorum.', 'Tencerede çorba var, sıcak sıcak iç.'],
  },
  baran: {
    ad: 'Baran', soyad: 'Yıldız', yas: 29, cins: 'E', memleket: 'Van', is: 'Terhis asker', yetenek: 'bekci', ses: 96,
    selam: 'Terhis oldum, memlekete dönüyorum. Yol kesik. Kapıda nöbet tutarım, uyumam.',
    neden: 'Yolda kontrol noktası vardı, boştu. Çaylar masada, sıcaktı daha. Kimse yoktu.',
    celiski: 'İzinliyim, yarın birliğe döneceğim. Arkadaşlar kontrol noktasında bekliyor.',
    yalniz: 'Tekim. Üç kişiydik. Sormayın gerisini.',
    gir: 'Sağ olun. Kapının yanında dururum ben.',
    yalvar: 'Anladım. Sizin yerinizde olsam ben de açmazdım.',
    ev: ['Gece iki gibi pencereyi yokladılar. Güçleri artıyor.', 'Ne kadar kalabalık olursak o kadar çekiniyorlar.', 'Uyursam uyandırın.'],
  },
  selin: {
    ad: 'Selin', soyad: 'Arslan', yas: 33, cins: 'K', memleket: 'İzmir', is: 'Avukat', ses: 200,
    selam: 'Merhaba. Arabam aşağıda, lastik patladı. Telefonunuzu kullanabilir miyim? Beş dakika sürmez.',
    neden: 'Duruşmaya yetişecektim. Lastik patladı, ararken farların önünden biri geçti. Dört ayak üstünde.',
    celiski: 'Ben araba kullanmam. Beni taksi getirdi, parasını bile verdim.',
    yalniz: 'Evet, yalnızım. Neden soruyorsunuz?',
    gir: 'Sağ olun. Telefon çalışmıyor, değil mi? Tahmin etmiştim.',
    yalvar: 'Bu yaptığınızın bir adı var. Birini bile bile ölüme göndermek.',
    ev: ['Herkesin hikâyesini not alıyorum. İkisi tutmuyor.', 'İçerideki birine güvenmiyorum. Kim olduğunu söylersem siz de bana bakarsınız.', 'Sabah olunca ilk işim buradan gitmek.'],
  },
  yusuf: {
    ad: 'Yusuf', soyad: 'Balcı', yas: 44, cins: 'E', memleket: 'Sinop', is: 'Balıkçı', ses: 80,
    selam: 'Sal beni içeri kardeş. Tekneyi bıraktım, göl kenarından yürüdüm. Suyun içinde insanlar duruyor.',
    neden: 'Ağları topluyordum. Ağ ağır geldi. Çektim. Keşke çekmeseydim.',
    celiski: 'Göle hiç inmedim bu sene. Yukarı yaylada odun kesiyordum.',
    yalniz: 'Kardeşim teknede kaldı. Suya atladı, onları kurtaracakmış.',
    gir: 'Allah razı olsun. Üstüm balık kokar, kusura bakma.',
    yalvar: 'Suya dönmem ben. Vur daha iyi.',
    ev: ['Musluktan akan suya bak. Göl kokuyor.', 'Kardeşimi gördüm dün gece camda. Saçları ıslaktı.', 'Suda duranların hepsi eve doğru bakıyordu.'],
  },
  gulten: {
    ad: 'Gülten', soyad: 'Koç', yas: 57, cins: 'K', memleket: 'Edirne', is: 'Terzi', ses: 175,
    selam: 'İyi geceler. Cenazeden dönüyordum. Yol kapandı. Bir sandalye verseniz yeter bana.',
    neden: 'Ablamı gömdük bugün. Mezarlıktan çıkarken biri adımı seslendi. Ablamın sesiydi.',
    celiski: 'Düğündeydim. Ablamın kızı evlendi, çok güzeldi, ablam da çok oynadı.',
    yalniz: 'Ablamdan başka kimsem yoktu.',
    gir: 'Çok naziksiniz. Sökük olan varsa dikerim.',
    yalvar: 'Demek öyle. Bir gün siz de bir kapıda kalırsınız.',
    ev: ['Ceketin düğmesi kopmuş, ver dikeyim.', 'İçimizden birinin ceketi hep kuru. Yağmurda gelmişti oysa.', 'Ablam geceleri adımı söylüyor. Cevap vermiyorum.'],
  },
  kenan: {
    ad: 'Kenan', soyad: 'Polat', yas: 35, cins: 'E', memleket: 'Tokat', is: 'Gece bekçisi', ses: 105,
    selam: 'Fabrikanın gece bekçisiyim. Bütün ışıklar bir anda söndü. Sizinki hariç.',
    neden: 'Devriyedeydim. Kameralarda kendimi gördüm. Ama ben o koridorda değildim.',
    celiski: 'Gündüz çalışırım ben, akşam altıda çıktım. Fabrikada hiçbir şey yoktu.',
    yalniz: 'Vardiyada tek kişiyiz. Hep tek kişiyiz.',
    gir: 'Teşekkürler. Kapının kilidi tek mi? Bir de sandalye dayayalım.',
    yalvar: 'Fener verin bari. Bir fener.',
    ev: ['Gece sesleri ben sayarım. Dün on dört adım vardı, on üçü bizimdi.', 'Kamerada kendime el salladım. O da salladı, ama geç.', 'Uyumuyorum. İşim bu.'],
  },
  deniz: {
    ad: 'Deniz', soyad: 'Aydın', yas: 22, cins: 'E', memleket: 'Mersin', is: 'Kurye', ses: 125,
    selam: 'Abi motor virajda kaydı, bacağım kötü. İki dakika oturayım, sonra giderim.',
    neden: 'Paket götürüyordum. Adres burasıydı galiba. Paketin içinden ses geliyordu, attım.',
    celiski: 'Motorum yok benim. Otostopla geldim, kamyoncu bıraktı aşağıda.',
    yalniz: 'Tekim abi. Kim çıkar bu havada?',
    gir: 'Abi çok sağ ol ya. Vallahi donuyordum.',
    yalvar: 'Abi yapma ya. Abi. Bari kapının önünde dursam?',
    ev: ['Paketin üstünde senin adın yazıyordu abi. Söylemek istemedim.', 'Bacağım daha iyi. Garip, hiç ağrımıyor.', 'Televizyondaki adam hep aynı adam, fark ettin mi? Hiç kalkmıyor.'],
  },
};

export const YETENEK = {
  saglik: 'Ateş ve nabız ölçmek enerji harcamaz.',
  usta: 'Bu kişi evdeyken elektrik kesilmez.',
  asci: 'Her gece ve gündüz 1 fazla enerji.',
  bekci: 'Gece savunmasında iki kişi sayılır.',
};

// Sekiz belirti. tur: goz ile bakılır / olculur / dinlenir.
export const BELIRTI = {
  dis: { ad: 'Dişler', haber: 'Dişlerine bakın. Onlarda dişler ince ve çok sayıda. Bir sıranın arkasında bir sıra daha var.' },
  goz: { ad: 'Gözler', haber: 'Gözlerine ışık tutun. İnsan gözbebeği yuvarlaktır. Onlarınki değil.' },
  el: { ad: 'Eller', haber: 'Ellerini uzatmalarını isteyin. Parmakları fazla uzun, tırnakları koyu.' },
  isi: { ad: 'Ateş', haber: 'Ateşlerini ölçün. Otuz beşin altı bir insan için tehlikelidir. Onlar için normaldir.' },
  kalp: { ad: 'Nabız', haber: 'Kalbini dinleyin. Bizimki düzenli atar. Onlarınki ya çok yavaştır ya da ritmi bozuktur.' },
  nefes: { ad: 'Nefes', haber: 'Bu soğukta ağzınızdan buhar çıkar. Konuşurken buhar çıkmıyorsa kapıyı kapatın.' },
  kimlik: { ad: 'Kimlik', haber: 'Kimlikleri çalıyorlar. Fotoğrafa, doğum yılına, memlekete bakın. Söyledikleriyle karşılaştırın.' },
  hikaye: { ad: 'Anlattıkları', haber: 'Onlara soru sorun. Hikâyeyi ezberliyorlar ama karıştırıyorlar. Kendileriyle çelişirler.' },
};

export const GUN_BASI = [
  'Üç gündür yağıyor. Televizyon, geceleri kapı çalanların hepsinin insan olmadığını söylüyor. Yol yedi gün sonra açılacakmış.',
  'Sabah kapının önünde çıplak ayak izleri vardı. Eve kadar geliyor, geri dönmüyordu.',
  'Posta kutusunda senin el yazınla bir kâğıt: “Açma.” Bunu yazdığını hatırlamıyorsun.',
  'Geri çevirdiklerin hâlâ yakında olabilir. Bazıları tekrar deneyecek.',
  'Radyo yalnızca bir çocuğun saydığını yayınlıyor. Sayı her gün bir azalıyor.',
  'Yarın gece son. Jandarma sabah altıda burada olacakmış. Evde kim varsa onu götürecek.',
  'Son gece. Yağmur durdu. Bu daha kötü.',
];

export const SON = {
  iyi: ['Altıya on var', 'Farlar tepeyi aştığında evde uyanık olan herkes insandı. Jandarma isimleri tek tek yazdı. Listenin sonuna gelince sana baktı ve seni de saydı.'],
  buruk: ['Yarım liste', 'Jandarma geldi. İçeride insanlar vardı ama az. Onbaşı kapının önündeki izlere baktı, bir şey sormadı.'],
  yalniz: ['Tek sandalye', 'Hayattasın. Ev sessiz. Kapıyı kimseye açmadığın için mi, yoksa açtığın için mi böyle oldu, bunu artık yalnızca sen biliyorsun.'],
  sizdi: ['Biri fazla', 'Jandarma evdekileri battaniyelere sarıp araca bindirdi. Yolda biri camdan sana baktı ve gülümsedi. Şehre kadar kırk dakika vardı.'],
  ele: ['Ev sahipleri', 'Sabah uyandığında masa kurulmuştu. Hepsi oturmuş, seni bekliyordu. Hiçbirinin çayından buhar çıkmıyordu.'],
  olum: ['Kapı açıktı', 'Seni üçüncü gün buldular. Sonra sen başka bir kapıyı çaldın. Hikâyeni iyi ezberlemiştin.'],
};

// Yüzüne tuz atılan insanın tepkisi
export const TUZ_LAF = ['Ne yapıyorsun be! Gözüme girdi!', 'Tuz mu bu? Aklını mı kaçırdın sen?', 'Ah! Tamam, tamam. İnsanım işte, gördün mü?', 'Yandı gözüm. Bunu herkese yapıyor musun?'];
