/* Hareket kütüphanesi. id|ad|ana kas|yardımcı kaslar|ekipman|tür|figür|ipucu
   tür: w=kg ve tekrar, r=tekrar, s=saniye, m=km ve dakika. id'ler kayıtlı antrenmanlarda durur, değiştirme. */
const MU={g:'Göğüs',s:'Sırt',o:'Omuz',b:'Ön kol',t:'Arka kol',k:'Karın',q:'Ön bacak',h:'Arka bacak',l:'Kalça',c:'Baldır',x:'Kardiyo'};
const EQ={v:'Vücut ağırlığı',h:'Halter',d:'Dambıl',c:'Kablo',m:'Makine',k:'Kettlebell',a:'Alet yok'};
const EX=`bp|Bench press|g|to|h|w|bench|Kürekleri sık, barı göğsünün ortasına indir.
ibp|Eğimli bench press|g|ot|h|w|bench|Sehpa 30 derece, bar köprücük altına insin.
dbp2|Ters eğimli bench press|g|t|h|w|bench|Barı alt göğse indir, ayaklarını sabitle.
dbp|Dambıl press|g|to|d|w|bench|Dirsekler gövdeye 45 derece dursun.
idb|Eğimli dambıl press|g|ot|d|w|bench|Üstte dambılları çarpma, göğsü sık.
flr|Yerde dambıl press|g|t|d|w|bench|Dirsek yere değince bir an bekle.
fly|Dambıl fly|g|o|d|w|bench|Dirsek hafif bükük, kocaman sarılır gibi.
cfl|Kablo crossover|g|o|c|w|raise|Eller önde buluşunca bir saniye sık.
pec|Pec deck|g||m|w|raise|Sırtın pedden ayrılmasın.
cpm|Göğüs press makinesi|g|to|m|w|bench|Kolları tam kilitleme.
pu|Şınav|g|to|v|r|push|Baştan topuğa tek çizgi ol.
kpu|Diz üstü şınav|g|t|v|r|push|Kalçanı düşürme, göğsün yere yaklaşsın.
ipu|Eller yüksekte şınav|g|t|v|r|push|Sağlam bir masa ya da sehpa kullan.
dpu|Ayaklar yüksekte şınav|g|o|v|r|push|Belini çukurlaştırma.
wpu|Geniş şınav|g|o|v|r|push|Eller omuzdan bir karış dışarıda.
dp|Dips|g|to|v|r|dip|Öne eğil, omzun dirsek hizasını geçmesin.
pov|Dambıl pullover|g|s|d|w|bench|Kollar az bükük, kaburgalar kapalı.
pul|Barfiks|s|b|v|r|pull|Önce kürekleri indir, sonra çek.
chn|Ters tutuş barfiks|s|b|v|r|pull|Çeneni uzatma, göğsünü bara götür.
apl|Destekli barfiks|s|b|m|w|pull|Yazdığın kg destek ağırlığıdır.
neg|Negatif barfiks|s|b|v|r|pull|Üstten başla, 3 saniyede in.
lat|Lat pulldown|s|b|c|w|down|Barı üst göğse çek, geriye sallanma.
cgp|Dar tutuş pulldown|s|b|c|w|down|Dirsekleri kaburgalarına doğru indir.
row|Barbell row|s|bl|h|w|row|Sırt düz, barı göbeğe çek.
dbr|Tek kol dambıl row|s|b|d|w|row|Dirseği kalçana doğru sür.
scr|Oturarak kablo row|s|b|c|w|row|Göğüs dik, sonda kürekleri birleştir.
tbr|T-bar row|s|b|h|w|row|Gövdeyi sallama.
mrw|Row makinesi|s|b|m|w|row|Göğsün pede yaslı kalsın.
inv|Ters row|s|b|v|r|row|Barın altında gövdeni tahta gibi tut.
sap|Düz kol pulldown|s||c|w|tri|Dirsek açısı değişmesin.
dl|Deadlift|s|hl|h|w|hinge|Bar bacağına yakın, sırt düz, yeri it.
rkp|Rack pull|s|l|h|w|hinge|Bar diz hizasından başlasın.
sup|Superman|s|l|v|r|super|Boynunu kaldırma, yere bak.
shr|Shrug|s||d|w|calf|Omuzları kulağa çek, döndürme.
hyp|Hiperekstansiyon|s|lh|v|r|hinge|Düz çizgide dur, geriye kırılma.
ohp|Overhead press|o|t|h|w|press|Karnı sık, bar yüzüne yakın çıksın.
dsp|Dambıl omuz press|o|t|d|w|press|Dirsekler hafif önde.
arn|Arnold press|o|t|d|w|press|Avuç içi sana dönük başla, çevirerek it.
smp|Omuz press makinesi|o|t|m|w|press|Sırtın pedde kalsın.
lr|Yan açış|o||d|w|raise|Omuz hizasında dur, sallanma.
clr|Kablo yan açış|o||c|w|raise|Yavaş indir, gerilimi bırakma.
fr|Ön açış|o||d|w|raise|Göz hizasını geçme.
rfl|Arka omuz açış|o|s|d|w|row|Dirsekleri yana aç, kürekleri sıkıştırma.
fp|Face pull|o|s|c|w|down|İpi alnına çek, elleri dışa döndür.
upr|Upright row|o|s|d|w|curl|Dirsek omuz hizasını geçmesin.
pik|Pike şınav|o|t|v|r|push|Kalça yukarıda, başın ellerin arasına.
hsh|Duvarda amut duruşu|o|k|v|s|press|Karnını sık, belini boşluğa bırakma.
bbc|Barbell curl|b||h|w|curl|Dirsekler gövdede sabit.
dbc|Dambıl curl|b||d|w|curl|Çıkarken bileği dışa çevir.
ham|Hammer curl|b||d|w|curl|Avuçlar birbirine baksın.
ezp|Preacher curl|b||h|w|curl|Altta kolunu birden açma.
inc|Eğimli dambıl curl|b||d|w|curl|Dirsek geride kalsın.
con|Konsantrasyon curl|b||d|w|curl|Dirseği iç bacağa daya.
cbc|Kablo curl|b||c|w|curl|Kablo hep gergin kalsın.
pd|Triceps pushdown|t||c|w|tri|Sadece dirsekten aç.
rpd|İp pushdown|t||c|w|tri|Altta ipi iki yana ayır.
skl|Skull crusher|t||h|w|bench|Dirsekler tavana baksın, yavaş in.
oht|Baş üstü triceps|t||d|w|press|Dirsekleri dışa açma.
kck|Triceps kickback|t||d|w|row|Üst kol yere paralel kalsın.
cgb|Dar bench press|t|g|h|w|bench|Eller omuz genişliğinde.
bdp|Sandalye dips|t|g|v|r|dip|Kalçan sandalyeye yakın insin.
dia|Elmas şınav|t|g|v|r|push|Eller göğsün altında birleşsin.
pl|Plank|k||v|s|plank|Kalça ne yukarı ne aşağı.
spl|Yan plank|k|l|v|s|plank|Dirsek omzun tam altında.
cr|Mekik|k||v|r|crunch|Boynundan çekme, kaburgayı kapat.
bcr|Bisiklet mekik|k||v|r|crunch|Yavaş çevir, dirsek değil omuz dönsün.
lrs|Bacak kaldırma|k||v|r|legs|Belini yere yapıştır.
hlr|Asılı bacak kaldırma|k||v|r|hang|Sallanmadan, kalçayı kıvırarak.
rt|Russian twist|k||v|r|twist|Gövden dönsün, sadece kolların değil.
mc|Dağ tırmanışı|k|x|v|r|push|Kalça sabit, dizler hızlı.
hol|Hollow hold|k||v|s|legs|Bel yerden kalkarsa bacağı yükselt.
dbg|Dead bug|k||v|r|legs|Çapraz kol ve bacağı uzat.
ccr|Kablo mekik|k||c|w|crunch|Kalça sabit, gövdeyi kıvır.
abw|Ab wheel|k|s|v|r|plank|Belin çökmeden gidebildiğin kadar.
sq|Squat|q|lh|h|w|squat|Diz ayak ucu yönünde, topuk yerde.
fsq|Front squat|q|lk|h|w|squat|Dirsekler yukarıda, gövde dik.
gob|Goblet squat|q|l|d|w|squat|Dambılı göğsüne yapıştır.
bsq|Vücut ağırlığıyla squat|q|l|v|r|squat|Göğüs dik, kalçayı geriye otur.
jsq|Sıçrayarak squat|q|cx|v|r|jump|Yumuşak in, hemen tekrar çök.
lp|Leg press|q|l|m|w|lpress|Dizleri kilitleme, bel pedde kalsın.
hck|Hack squat|q|l|m|w|squat|Sırtın pedden kopmasın.
lex|Leg extension|q||m|w|ext|Üstte bir saniye sık.
lun|Lunge|q|lh|v|r|lunge|Arka diz yere yaklaşsın.
dlu|Dambıl lunge|q|lh|d|w|lunge|Adımı uzun at, gövde dik.
blg|Bulgar split squat|q|l|v|r|lunge|Ağırlık ön ayakta.
dbu|Dambıl Bulgar split squat|q|l|d|w|lunge|Ön topuk yerden kalkmasın.
stp|Step up|q|l|v|r|lunge|Alttaki ayakla itme.
wal|Duvarda oturma|q||v|s|squat|Dizler 90 derece.
rdl|Romanian deadlift|h|ls|h|w|hinge|Kalçayı geri it, diz az bükük.
drd|Dambıl Romanian deadlift|h|l|d|w|hinge|Dambıl bacağına sürtünsün.
lc|Leg curl|h||m|w|lcurl|Kalça pedden kalkmasın.
slc|Oturarak leg curl|h||m|w|ext|Yavaş bırak.
nor|Nordic curl|h||v|r|lcurl|Ayaklar sabit, yavaşça öne in.
gm|Good morning|h|s|h|w|hinge|Hafif başla, sırt düz.
ht|Hip thrust|l|h|h|w|thrust|Üstte kalçayı sık, çene göğse.
gb|Glute bridge|l|h|v|r|thrust|Topuktan it, bel değil kalça çalışsın.
sgb|Tek bacak glute bridge|l|h|v|r|thrust|Leğen kemiği düz kalsın.
kbs|Kettlebell swing|l|hx|k|w|hinge|Güç koldan değil kalçadan gelsin.
abd|Kalça açma makinesi|l||m|w|ext|Kontrollü aç, çarpma.
ckb|Kablo kickback|l||c|w|hinge|Belini kırmadan bacağı geriye it.
sml|Sumo deadlift|l|qh|h|w|hinge|Ayaklar geniş, dizler dışa.
ca|Ayakta calf raise|c||v|r|calf|Altta esne, üstte bekle.
cam|Calf raise makinesi|c||m|w|calf|Zıplama, tam açıyla çalış.
sca|Oturarak calf raise|c||m|w|ext|Yavaş tempoda yap.
rop|İp atlama|x|c|a|m|jump|Bilekten çevir, alçak sıçra.
run|Koşu|x|qc|a|m|run|Konuşabileceğin tempoda başla.
wlk|Yürüyüş|x||a|m|run|Tempolu, kollar serbest.
bik|Bisiklet|x|q|m|m|bike|Sele kalça hizasında.
swm|Yüzme|x|so|a|m|swim|Nefesi suyun içinde ver.
vol|Voleybol|x|oq|a|m|jump|Smaçtan önce omzunu ısıt.
rwm|Kürek makinesi|x|sq|m|m|row|Önce bacak, sonra sırt, en son kol.
ell|Eliptik|x|q|m|m|run|Dik dur, tutamağa yüklenme.
brp|Burpee|x|gq|v|r|jump|Yere inerken belini koru.
jj|Jumping jack|x|c|v|r|jump|Dizler yumuşak kalsın.`.split('\n').map(l=>{const[i,n,m,s,q,t,p,c]=l.split('|');return{i,n,m,s,q,t,p,c}});
/* Programlar: hareket:set×tekrar */
const PR={
ev:['Evde, ekipmansız',[['Fırtına A','pu:3x10 bsq:3x15 sup:3x12 lun:3x10 mc:3x20 pl:3x30'],['Fırtına B','pik:3x8 gb:3x15 bdp:3x10 blg:3x8 lrs:3x12 spl:2x25'],['Fırtına C','wpu:3x10 jsq:3x10 dbg:3x10 sgb:3x10 brp:3x8 hol:3x20']]],
evd:['Evde, dambılla',[['Dambıl A','gob:3x12 flr:3x10 dbr:3x10 dsp:3x10 dbc:2x12 pl:3x30'],['Dambıl B','drd:3x10 pu:3x12 dlu:3x10 lr:3x15 kck:2x12 rt:3x20']]],
fb:['Tüm vücut',[['Tüm vücut A','sq:3x8 bp:3x8 row:3x10 lr:3x15 pl:3x40'],['Tüm vücut B','rdl:3x8 ohp:3x8 lat:3x10 lp:3x12 lrs:3x12']]],
ul:['Üst / alt',[['Üst gün 1','bp:4x6 row:4x8 dsp:3x10 lat:3x10 dbc:3x12 pd:3x12'],['Alt gün 1','sq:4x6 rdl:3x8 lp:3x12 lc:3x12 ca:4x15'],['Üst gün 2','ohp:4x6 pul:4x6 idb:3x10 scr:3x10 lr:3x15 ham:3x12'],['Alt gün 2','dl:3x5 fsq:3x8 dlu:3x10 ht:3x10 hlr:3x12']]],
ppl:['İtiş, çekiş, bacak',[['İtiş günü','bp:4x8 ohp:3x8 idb:3x10 lr:4x15 pd:3x12 oht:3x12'],['Çekiş günü','dl:3x5 lat:3x10 scr:3x10 fp:3x15 bbc:3x10 ham:3x12'],['Bacak günü','sq:4x8 rdl:3x10 lp:3x12 lc:3x12 cam:4x15 pl:3x45']]]};
