{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ST={guc:'Güç',zeka:'Zekâ',disiplin:'Disiplin',enerji:'Enerji'};
const GN=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
const RK=['#9fb8ba','#6fc6b5','#7cc0f0','#c79bf0','#ff9a5c','#ffe28a'],MR=[0,100,300,700,1400,2500];
const PRE=[['8 bardak su','enerji',10],['Aynı saatte yat','enerji',20],['10 dk esneme','enerji',10],['Yatağını topla','disiplin',10],['1 saat ekransız','disiplin',20],['45 dk ders','zeka',35],['10 sayfa kitap','zeka',20]];

/* ---------- tarih ---------- */
const pad=n=>String(n).padStart(2,'0'),key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),dt=k=>{const[a,b,c]=k.split('-');return new Date(+a,b-1,+c,12)},add=(k,n)=>{const d=dt(k);d.setDate(d.getDate()+n);return key(d)},wd=k=>(dt(k).getDay()+6)%7,today=()=>key(new Date()),mon=k=>add(k,-wd(k));
const nice=k=>dt(k).toLocaleDateString('tr-TR',{day:'numeric',month:'long'}),clock=s=>(s>=3600?Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60):Math.floor(s/60))+':'+pad(Math.floor(s%60));
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return n>0?Math.min(n,9999):0},fmt=n=>String(Math.round(n*10)/10).replace('.',',');

/* ---------- oyun kuralları ---------- */
let S=null;
const inR=(l,k)=>(l||[]).some(r=>k>=r.a&&(!r.b||k<=r.b)),due=(s,k)=>s.quests.filter(q=>q.days.includes(wd(k))&&q.from<=k);
const plan=(s,k)=>!!s.plan&&s.plan.days.includes(wd(k))&&s.plan.from<=k;
const tier=(x,t)=>t.reduce((a,v,i)=>x>=v?i:a,0),rankOf=x=>tier(x,R.map(r=>r[2]));
const ex=i=>EX.find(e=>e.i===i)||(S?.cx||[]).find(e=>e.i===i)||{i,n:'Silinmiş hareket',m:'g',s:'',q:'v',t:'r',p:'press',c:''};
function calc(s){const T=today(),stat={guc:0,zeka:0,disiplin:0,enerji:0},by={};let xp=0,lit=0,streak=0,best=0,boss,kills=0,lost=0;
 for(const h of s.hist||[])(by[h.d]=by[h.d]||[]).push(h);
 const isLit=k=>!!s.log[k]?.lit||!!by[k];
 for(let k=s.start;k<=T;k=add(k,1)){
  if(!boss||wd(k)===0)boss={i:Math.floor(dt(k)/6048e5)%3,hp:400+50*rankOf(xp),hit:0,dead:false};
  let g=0;for(const e of Object.values(s.log[k]?.done||{})){g+=e.x;stat[e.s]=(stat[e.s]||0)+e.x}
  for(const h of by[k]||[]){g+=h.x;stat[h.c?'enerji':'guc']+=h.x}
  xp+=g;boss.hit+=g;if(!boss.dead&&boss.hit>=boss.hp){boss.dead=true;xp+=150;kills++}
  if(isLit(k)){lit++;streak++;best=Math.max(best,streak)}
  else if(k<T&&!inR(s.pause,k)&&(due(s,k).length||plan(s,k))){streak=0;if(inR(s.hard,k)){const c=Math.min(30,xp);xp-=c;lost+=c}}}
 return{xp,lit,streak,best,boss,kills,stat,r:rankOf(xp),lost,by,isLit}}
const score=(t,s)=>t==='w'?(s.k||0)*(1+Math.min(s.r,30)/30):t==='m'?(s.k||0)*1000+(s.r||0)/1000:s.r||0;
const setTxt=(t,s)=>t==='w'?`${fmt(s.k||0)} kg × ${s.r}`:t==='s'?`${s.r} sn`:t==='m'?`${s.k?fmt(s.k)+' km, ':''}${fmt(s.r)} dk`:`${s.r} tekrar`;
function bestOf(i,before){const t=ex(i).t;let b=null,v=0;for(const h of S.hist||[]){if(h===before)break;for(const e of h.e)if(e.i===i)for(const s of e.s){const q=score(t,s);if(q>v){v=q;b=s}}}return b&&{s:b,v}}
const lastOf=i=>{for(let n=(S.hist||[]).length-1;n>=0;n--){const e=S.hist[n].e.find(e=>e.i===i);if(e)return{...e,d:S.hist[n].d}}};
function muscles(from='0'){const p={},n={};for(const m in MU)p[m]=n[m]=0;for(const h of S.hist||[])if(h.d>=from)for(const e of h.e){const x=ex(e.i);for(const s of e.s){const v=x.t==='m'?Math.min(60,s.r):10;p[x.m]+=v;n[x.m]++;for(const q of x.s||'')if(q in p)p[q]+=Math.round(v*.4)}}return{p,n}}
const rk=i=>`<span class="rk" style="--k:${RK[i]}">${R[i][0]}</span>`;

/* ---------- programlar ---------- */
const parse=(pk,n)=>{const[nm,l]=PR[pk][1][n];const extra=S.plan?.lv||0;return{n:nm,e:l.split(' ').map(a=>{const[i,b]=a.split(':'),[c,r]=b.split('x');return{i,c:Math.max(2,+c+extra),r:+r}})}};
const pick=(pl,n)=>pl==='salon'?(n<=3?'fb':n===4?'ul':'ppl'):pl;
const next=()=>S.plan?parse(S.plan.p,S.plan.i%PR[S.plan.p][1].length):null;
const total=r=>r.e.reduce((a,e)=>a+e.c,0),mins=r=>Math.round(total(r)*2.4/5)*5;

/* ---------- kayıt ---------- */
const LS='fener66';let docRef=null,ok=false,busy=false,dirty=false,cloud='Kayıt aranıyor…';
const up2=s=>{if(s){s.hist=s.hist||[];s.rt=s.rt||[];s.cx=s.cx||[];s.rest=s.rest||90}return s};
try{S=up2(JSON.parse(localStorage.getItem(LS)))}catch{}
const hadLocal=!!S;let settled=hadLocal;
const keep=()=>{try{S?localStorage.setItem(LS,JSON.stringify(S)):localStorage.removeItem(LS)}catch{}};
async function push(){if(!ok||busy||!S)return;busy=true;dirty=false;try{await docRef.set(JSON.parse(JSON.stringify(S)));cloud='Hesabına kaydediliyor, telefonda ve bilgisayarda aynı.'}catch{cloud='Son değişiklik hesabına yazılamadı, bu cihazda duruyor.'}busy=false;if(dirty)push()}
let qt;const quiet=()=>{S.u=Date.now();keep();dirty=true;clearTimeout(qt);qt=setTimeout(push,1500)};
function save(){S.u=Date.now();keep();dirty=true;clearTimeout(qt);push();draw(1)}
async function connect(){const t=setTimeout(()=>{if(!ok){cloud='Yalnızca bu cihazda kayıtlı.';settled=true;draw()}},10000);
 try{const [db,us]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!us)throw 0;const id=await us.id();if(!id)throw 0;docRef=db.doc('data/users/'+id+'/oyun');let first=true;
  docRef.onSnapshot(n=>{const c=n.metadata?.fromCache;let ch=!settled;if(n.exists){const d=n.data();if(!S||d.u>S.u||(first&&!hadLocal)){S=up2(JSON.parse(JSON.stringify(d)));keep();ch=true}}
   if(c){if(n.exists){settled=true;if(ch)draw()}return}
   clearTimeout(t);ok=true;settled=true;cloud='Hesabına kaydediliyor, telefonda ve bilgisayarda aynı.';if(first&&S&&(!n.exists||n.data().u<S.u))push();first=false;if(ch)draw()},()=>{ok=false;settled=true;cloud='Yalnızca bu cihazda kayıtlı.';draw()})
 }catch{clearTimeout(t);cloud='Yalnızca bu cihazda kayıtlı.';settled=true;draw()}}

/* ---------- ekran ---------- */
let D={name:'',pick:[0,2],hard:false,pl:'salon',lv:0,days:[0,2,4]},F={m:'',q:'',s:''},qtab=0,seen=null,shown='',setup=false,last='';
const say=(t,undo)=>{const e=$('toast');e.textContent=t;if(undo){const b=document.createElement('button');b.textContent='Geri al';b.onclick=()=>{undo();e.hidden=true};e.append(b)}e.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>e.hidden=true,5000)};
const undoable=(m,f)=>{const old=JSON.stringify(S);f();save();say(m,()=>{S=JSON.parse(old);seen=null;save()})};
const bar=p=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div>`;
const win=(t,r,h,c='')=>`<div class="win ${c}"><div class="in"><div class="wh"><span>${t}</span>${r?`<span>${r}</span>`:''}</div>${h}</div></div>`;
const chips=(a,l,f)=>a.map(([k,v])=>`<button type="button" data-${l}="${k}" aria-pressed="${f(k)}">${v}</button>`).join('');
const lv=x=>`<span><span class="lv">${[10,20,35].map(v=>`<i class="${x>=v?'f':''}"></i>`).join('')}</span>${x<20?'Kolay':x<35?'Orta':'Zor'}</span>`;
const TK='<svg class="tk" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 7"/></svg>';
const FLAME='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2c1 5 7 7 7 12a8 8 0 01-16 0c0-3 1.5-5 3-6 0 2 1 3 2 3 0-4 1-7 4-9z"/></svg>';
function drawHero(c){const r=c?c.r:0,nx=R[r+1];if(shown!==String(r)||!$('hud')){$('hero').innerHTML=hero(r)+'<div class="top"></div><div id="hud"></div>';shown=String(r)}
 $('hero').querySelector('.top').innerHTML=c?`<div class="rank" aria-label="Rütbe ${R[r][0]}">${R[r][0]}</div><div class="streak">${FLAME}${c.streak} gün seri</div>`:'';
 $('hud').innerHTML=c?`<div class="nm">${esc(S.name||'Poyraz')}</div><div class="row"><span>${R[r][1]}, seviye ${Math.floor(c.xp/100)+1}</span><b>${c.xp} XP</b></div>${bar(nx?(c.xp-R[r][2])/(nx[2]-R[r][2])*100:100)}<p class="dim" style="margin-top:6px">${nx?`${nx[0]} rütbesine ${nx[2]-c.xp} XP kaldı`:'En yüksek rütbedesin'}</p>`:`<h1>Nöbet 66</h1><p>Poyraz'ın feneri sönük. Her antrenman onu biraz daha yakacak.</p>`}
const qStreak=(q,T)=>{let n=S.log[T]?.done?.[q.id]?1:0;for(let k=add(T,-1),i=0;i<400&&k>=q.from;k=add(k,-1),i++){if(!q.days.includes(wd(k))||inR(S.pause,k))continue;if(!S.log[k]?.done?.[q.id])break;n++}return n};
const left=()=>{const n=new Date(),e=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1);return clock((e-n)/1e3)};
const goals=r=>`<ul class="goal">${r.e.map(e=>{const x=ex(e.i);return `<li><span>${esc(x.n)}</span><b>${e.c} × ${e.r}${x.t==='s'?' sn':x.t==='m'?' dk':''}</b></li>`}).join('')}</ul>`;
const exRow=(x,a,extra='')=>`<button class="li" data-${a}="${esc(x.i)}">${fig(x.p,x.q,0,'',x.m)}<span><b>${esc(x.n)}</b><span class="dim">${MU[x.m]}, ${EQ[x.q].toLocaleLowerCase('tr')}</span></span>${extra}</button>`;
const exRank=i=>{let n=0;for(const h of S.hist)for(const e of h.e)if(e.i===i)n+=e.s.length;return n?rk(tier(n,[0,15,40,90,180,320])):''};
const lights=c=>`<div class="lights" role="img" aria-label="66 geceden ${Math.min(66,c.lit)} tanesi yanıyor">${Array.from({length:66},(_,i)=>`<i${i<c.lit?' class="on"':i===c.lit&&!c.isLit(today())?' class="nx"':''}></i>`).join('')}</div>`;
const setupForm=()=>`<label>Nerede çalışacaksın?</label><div class="place">${[['ev','Evde, ekipmansız'],['evd','Evde, dambılla'],['salon','Salonda']].map(([k,v])=>`<button type="button" data-pl="${k}" aria-pressed="${D.pl===k}">${pic('prog-'+k,'')}<span>${v}</span></button>`).join('')}</div>
<label>Seviyen</label><div class="chips">${chips([[-1,'Yeni başlıyorum'],[0,'Ara sıra yapıyorum'],[1,'Düzenli yapıyorum']],'lv',k=>D.lv===k)}</div>
<label>Hangi günler?</label><div class="chips days">${chips(GN.map((g,i)=>[i,g]),'dy',k=>D.days.includes(k))}</div>
<p class="dim" style="margin-top:10px">Programın: ${D.days.length?`${PR[pick(D.pl,D.days.length)][0]}, haftada ${D.days.length} gün`:'en az bir gün seç'}. Sakatlığın ya da kronik bir rahatsızlığın varsa önce doktoruna danış.</p>`;
const V={
bugun(c){const T=today(),q=due(S,T),dn=S.log[T]?.done||{},pz=inR(S.pause,T),n=q.filter(x=>dn[x.id]).length,b=c.boss,hp=Math.max(0,b.hp-b.hit),did=c.by[T],nx=next(),pl=plan(S,T),W=mon(T);
 const quest=S.cur?win('Antrenman sürüyor',`<span data-clk></span>`,`<h2>${esc(S.cur.n)}</h2><button class="btn wide" data-tab="antrenman">Devam et</button>`):did?win('Görev tamamlandı','',`<h2>${esc(did[did.length-1].n)}</h2><p style="margin-top:8px">${did.reduce((a,h)=>a+h.e.reduce((z,e)=>z+e.s.length,0),0)} set, +${did.reduce((a,h)=>a+h.x,0)} XP. Kulede bugünün penceresi yandı.</p>`)
 :!S.plan?win('Yeni sistem mesajı','',`<h2>Antrenman planın yok</h2><p style="margin-top:8px">Nerede ve hangi günler çalışacağını seç, Poyraz görevlerini hazırlasın.</p><button class="btn wide" data-setup>Planımı kur</button>`)
 :win(pl?'Günün görevi':'Dinlenme günü',pl?`<span data-left>${left()}</span>`:'',pl?`<h2>${nx.n}</h2><p class="dim" style="margin-top:4px">${nx.e.length} hareket, ${total(nx)} set, yaklaşık ${mins(nx)} dk</p>${goals(nx)}<p>Ödül: en az +${Math.min(200,total(nx)*6+30)} XP ve kulede bir pencere</p>${inR(S.hard,T)&&!pz?'<p class="warn">Uyarı: Gün boş geçerse 30 XP kaybedersin.</p>':''}<button class="btn wide" data-start>Antrenmana başla</button>`:`<h2>Kasların bugün büyüyor</h2><p style="margin-top:8px">Sıradaki antrenman: ${nx.n}. Dinlenmek serini bozmaz.</p><button class="btn alt wide" data-start>Yine de çalış</button>`);
 const list=q.filter(x=>qtab?dn[x.id]:!dn[x.id]);
 return `<div class="day"><div class="row"><h1>${Math.max(c.lit+(c.isLit(T)?0:1),1)}. gece<span> / 66</span></h1>${pz?'<b class="warn">Mola modu açık</b>':''}</div>${lights(c)}</div>${quest}
<div class="wk7">${GN.map((g,i)=>{const k=add(W,i);return `<div>${g}<b class="${c.isLit(k)?'lit':''}${plan(S,k)?' pl':''}${k===T?' now':''}">${dt(k).getDate()}</b></div>`}).join('')}</div>
<div class="sec"><div class="row"><h2>Alışkanlıklar</h2><button class="btn alt" data-new>Ekle</button></div><div class="tabs">${chips([[0,`Yapılacak ${q.length-n}`],[1,`Biten ${n}`]],'qt',k=>qtab===k)}</div>
${list.length?`<ul class="hb">${list.map(x=>{const s=qStreak(x,T);return `<li class="qc${dn[x.id]?' on':''}"><button class="do" data-do="${esc(x.id)}" aria-pressed="${!!dn[x.id]}"><span class="ck">${dn[x.id]?TK:''}</span><span class="tx"><h3>${esc(x.t)}</h3><span class="meta"><b>+${x.x} XP</b><span>${x.days.length===7?'Her gün':x.days.length+' gün/hafta'}</span>${s?`<span class="st1">${s} gün seri</span>`:''}</span></span></button><button class="ed" data-ed="${esc(x.id)}" aria-label="${esc(x.t)} alışkanlığını düzenle">⋮</button></li>`}).join('')}</ul>`:`<p class="dim" style="margin-top:14px">${qtab?'Henüz biten yok.':q.length?'Hepsi tamam.':'Bugün için alışkanlık yok. Ekle düğmesiyle bir tane oluştur.'}</p>`}</div>
<div class="sec">${win('Haftanın canavarı',b.dead?'Yenildi':`${hp} / ${b.hp} can`,`<div class="boss">${beast(b.i)}<div><h3>${BO[b.i][0]}</h3><p style="margin-top:4px">${b.dead?'+150 XP kazandın. Pazartesi yenisi geliyor.':BO[b.i][1]+' Kazandığın her XP ona hasar verir.'}</p>${bar(hp/b.hp*100)}</div></div>`,'red')}</div>`},
antrenman(){if(S.cur)return work();const nx=next(),n=S.plan?PR[S.plan.p][1].length:0;
 const card=(r,at,nxt,x='')=>`<div class="rt${nxt?' nx':''}"><div><h3>${esc(r.n)}</h3><p class="dim">${nxt?'Sıradaki. ':''}${total(r)} set, yaklaşık ${mins(r)} dk</p></div><p class="list">${r.e.map(e=>esc(ex(e.i).n)).join(', ')}</p><button class="btn${nxt?'':' alt'}" ${at}>Başla</button>${x}</div>`;
 return `<div class="shot">${pic('prog-'+(['ev','evd'].includes(S.plan?.p)?S.plan.p:'salon'),'')}<div><h1>Antrenman</h1>${S.plan?`<div class="row"><p>${PR[S.plan.p][0]}, ${S.plan.days.map(d=>GN[d]).join(', ')}</p><button class="link" data-setup>Planı değiştir</button></div>`:''}</div></div>${S.plan?`<div class="rts">${PR[S.plan.p][1].map((_,i)=>card(parse(S.plan.p,i),`data-pr="${S.plan.p}:${i}"`,i===S.plan.i%n)).join('')}</div>`:`<div style="margin-top:14px">${win('Yeni sistem mesajı','','<h3>Planını kurarak başla</h3><button class="btn wide" data-setup>Planımı kur</button>')}</div>`}
<button class="btn alt wide" data-empty>Boş antrenman başlat</button>
<div class="sec"><h2>Benim rutinlerim</h2>${S.rt.length?`<div class="rts">${S.rt.map(r=>card(r,`data-my="${esc(r.id)}"`,0,`<button data-rdel="${esc(r.id)}" class="dim">Rutini sil</button>`)).join('')}</div>`:'<p class="dim" style="margin-top:6px">Boş antrenman yapıp bitirirken rutin olarak kaydedebilirsin.</p>'}</div>
<div class="sec"><h2>Hazır programlar</h2>${Object.entries(PR).filter(([k])=>k!==S.plan?.p).map(([k,p])=>`<h3 style="margin-top:18px">${p[0]}</h3><div class="rts">${p[1].map((_,i)=>card(parse(k,i),`data-pr="${k}:${i}"`)).join('')}</div>`).join('')}</div>`},
hareketler(){return `<div class="row"><h1>Hareketler</h1><button class="btn alt" data-cx>Kendin ekle</button></div>${filt()}<div id="xl">${xlist('info')}</div>`},
kule(c){return `${tower(c.lit,`<h1>${c.lit>65?'Fener yandı!':c.lit?`${c.lit} gece yandı`:'Fener henüz sönük'}</h1>`)}<p>${c.lit>65?'66 gecenin hepsi tamam. Rütbe ve XP işlemeye devam ediyor.':`Antrenman yaptığın ya da alışkanlıklarının yarısını bitirdiğin gece bir pencere yanar, fener biraz daha aydınlanır. Kaçırdığın gece yananı söndürmez. ${66-c.lit} pencere kaldı.`}</p>${lights(c)}<div class="nums">${[[c.streak,'şu anki seri'],[c.best,'en uzun seri'],[c.kills,'yenilen canavar']].map(a=>`<div><h2>${a[0]}</h2><p class="dim">${a[1]}</p></div>`).join('')}</div>`},
profil(c){const T=today(),{p}=muscles(),wn=muscles(mon(T)).n,H=S.hist,h=inR(S.hard,T),pz=inR(S.pause,T),off=S.quests.filter(q=>!q.days.includes(wd(T)));
 const wk=[...Array(8)].map((_,i)=>{const a=add(mon(T),(i-7)*7),b=add(a,6);return{a,n:H.filter(x=>x.d>=a&&x.d<=b).reduce((z,x)=>z+x.e.reduce((y,e)=>y+e.s.length,0),0)}}),mx=Math.max(1,...wk.map(w=>w.n));
 const rec=[...new Set(H.flatMap(x=>x.e.map(e=>e.i)))].map(i=>({x:ex(i),b:bestOf(i)})).filter(a=>a.b).slice(0,60),sets=H.reduce((z,x)=>z+x.e.reduce((y,e)=>y+e.s.length,0),0),ton=H.reduce((z,x)=>z+x.e.reduce((y,e)=>y+(ex(e.i).t==='w'?e.s.reduce((q,s)=>q+(s.k||0)*s.r,0):0),0),0);
 const A=[['İlk adım','1 antrenman bitir',H.length>0],['Alışkanlık','10 antrenman bitir',H.length>9],['Demir irade','50 antrenman bitir',H.length>49],['Yedi gece','7 gün seri yap',c.best>6],['Avcı','Bir canavar yen',c.kills>0],['Yük gemisi','Toplam 10 ton kaldır',ton>=1e4],['Dengeli','10 kas grubunun hepsini çalıştır',Object.keys(MU).every(m=>m==='x'||p[m]>0)],['Fener bekçisi','66 pencereyi yak',c.lit>65]];
 return `<h1>Kas rütbelerin</h1><p class="dim" style="margin-top:6px">Kaldırdığın kiloya değil, yaptığın sete göre yükselir. Hafif ekipmanla da S olursun.</p><div class="map">${body(m=>p[m]?RK[tier(p[m],MR)]:'#454545')}</div>
<div class="mus">${Object.keys(MU).map(m=>{const t=tier(p[m],MR),n=MR[t+1];return `<div class="mu">${rk(t)}<b>${MU[m]}</b><span class="dim">bu hafta ${wn[m]} set</span>${bar(n?(p[m]-MR[t])/(n-MR[t])*100:100)}</div>`}).join('')}</div>
<div class="sec"><h2>Haftalık setler</h2><div class="wkc">${wk.map(w=>`<div>${w.n||''}<i style="height:${w.n/mx*95}px"></i>${dt(w.a).getDate()}.${dt(w.a).getMonth()+1}</div>`).join('')}</div><div class="nums">${[[H.length,'antrenman'],[sets,'set'],[ton>=1000?fmt(ton/1000)+' t':fmt(ton)+' kg','toplam yük']].map(a=>`<div><h2>${a[0]}</h2><p class="dim">${a[1]}</p></div>`).join('')}</div></div>
<div class="sec"><h2>Rekorların</h2>${rec.length?`<ul class="goal">${rec.map(a=>`<li><span>${esc(a.x.n)}</span><b>${setTxt(a.x.t,a.b.s)}</b></li>`).join('')}</ul>`:'<p class="dim" style="margin-top:6px">İlk antrenmanından sonra burada görünecek.</p>'}</div>
<div class="sec"><h2>Geçmiş</h2>${H.length?[...H].reverse().slice(0,20).map(x=>`<button class="li" data-hist="${x.id}"><span><b>${esc(x.n)}</b><span class="dim">${nice(x.d)}, ${x.e.reduce((y,e)=>y+e.s.length,0)} set, ${x.min} dk</span></span><b>+${x.x} XP</b></button>`).join(''):'<p class="dim" style="margin-top:6px">Henüz antrenman yok.</p>'}</div>
<div class="sec"><h2>Güçlerin</h2>${Object.keys(ST).map(k=>`<div class="st"><b>${ST[k]}</b>${bar(c.stat[k]/Math.max(200,...Object.values(c.stat))*100)}<b>${Math.floor(c.stat[k]/10)}</b></div>`).join('')}</div>
<div class="sec"><h2>Başarımlar</h2><div class="ach">${A.map(a=>`<div class="${a[2]?'got':''}"><h3>${a[0]}</h3><p>${a[1]}</p></div>`).join('')}</div></div>
<div class="sec"><h2>Poyraz'ın yolu</h2><div class="forms">${R.map((r,i)=>`<article class="${i>c.r?'lock':''}">${hero(i,LZ)}<div><h3>${r[1]}, ${r[0]} rütbesi</h3><p class="dim">${i>c.r?r[2]+' XP’de açılır':r[3]}</p></div></article>`).join('')}</div></div>
<div class="sec"><h2>Ayarlar</h2><label for="nm">Karakterinin adı</label><input type="text" id="nm" maxlength="20" value="${esc(S.name)}">
<label>Setler arası dinlenme</label><div class="chips">${chips([[60,'60 sn'],[90,'90 sn'],[120,'2 dk'],[180,'3 dk']],'rest',k=>S.rest===k)}</div>
<div class="set"><div><b>Mola modu</b><p class="dim">Hastalık, sınav, tatil. Serin bozulmaz, ceza yazılmaz.</p></div><button class="btn${pz?'':' alt'}" data-pause aria-pressed="${pz}">${pz?'Moladan dön':'Mola ver'}</button></div>
<div class="set"><div><b>Zor mod</b><p class="dim">Boş geçen her plan günü 30 XP götürür. Dinlenme günleri sayılmaz.${c.lost?` Şimdiye kadar ${c.lost} XP gitti.`:''}</p></div><button class="btn${h?'':' alt'}" data-hard aria-pressed="${h}">${h?'Kapat':'Aç'}</button></div>
${off.length?`<h3 style="margin-top:20px">Başka günlerin alışkanlıkları</h3>${off.map(x=>`<button class="li" data-ed="${esc(x.id)}"><span><b>${esc(x.t)}</b><span class="dim">${x.days.map(d=>GN[d]).join(', ')}</span></span>Düzenle</button>`).join('')}`:''}
<div class="set"><div><b>Baştan başla</b><p class="dim">XP, kule ve antrenman geçmişi silinir.</p></div><button class="btn alt" data-reset>Sıfırla</button></div><p class="dim" style="margin-top:16px">${esc(cloud)}</p></div>`}};
/* aktif antrenman */
function work(){const W=S.cur,done=W.e.reduce((a,e)=>a+e.s.filter(s=>s.ok).length,0),all=W.e.reduce((a,e)=>a+e.s.length,0);
 return `<div class="wt"><div class="row"><div><b data-clk></b><p class="dim">${esc(W.n)}, ${done}/${all} set</p></div><button class="btn" data-fin>Bitir</button></div>${bar(all?done/all*100:0)}</div>
${W.e.map((e,n)=>{const x=ex(e.i),l=lastOf(e.i),two=x.t==='w'||x.t==='m',hit=l&&x.t==='w'&&e.r&&l.s.length>=e.s.length&&l.s.every(s=>s.r>=e.r&&s.k);
 return `<div class="ex"><button class="hd" data-info="${esc(x.i)}">${fig(x.p,x.q,1,'',x.m)}<span><h3>${esc(x.n)}</h3><span class="dim">${hit?`Geçen sefer hepsini yaptın, ${fmt(l.s[0].k+2.5)} kg dene`:esc(x.c||MU[x.m])}</span></span></button>
<div class="set1 th${two?'':' one'}"><span>Set</span><span>Geçen</span>${two?`<span>${x.t==='w'?'Kg':'Km'}</span>`:''}<span>${{w:'Tekrar',r:'Tekrar',s:'Saniye',m:'Dakika'}[x.t]}</span><span></span></div>
${e.s.map((s,j)=>{const p=l&&(l.s[j]||l.s[l.s.length-1]);return `<div class="set1${two?'':' one'}${s.ok?' dn':''}"><b>${j+1}</b><span class="dim">${p?(two?`${p.k?fmt(p.k):'0'}×${fmt(p.r)}`:p.r):'yeni'}</span>${two?`<input type="text" inputmode="decimal" id="k-${n}-${j}" data-f="k" aria-label="${j+1}. set ${x.t==='w'?'kilo':'kilometre'}" value="${s.k===''?'':esc(s.k)}" placeholder="${p?.k?fmt(p.k):'0'}">`:''}<input type="text" inputmode="decimal" id="r-${n}-${j}" data-f="r" aria-label="${j+1}. set ${x.t==='s'?'saniye':x.t==='m'?'dakika':'tekrar'}" value="${s.r===''?'':esc(s.r)}" placeholder="${e.r||p?.r||10}"><button class="ok" data-ok="${n}-${j}" aria-pressed="${!!s.ok}" aria-label="${j+1}. seti tamamla">${s.ok?TK:''}</button></div>`}).join('')}
<div class="exb"><button data-sa="${n}">Set ekle</button><button data-sd="${n}">Set sil</button><button data-sw="${n}">Değiştir</button><button data-xd="${n}">Hareketi çıkar</button></div></div>`}).join('')}
<button class="btn alt wide" data-addx>Hareket ekle</button><button class="del" data-cancel>Antrenmanı iptal et</button>`}
/* kütüphane */
const filt=()=>`<label for="xs">Ara</label><input type="text" id="xs" placeholder="Squat, şınav, curl…" value="${esc(F.s)}"><div class="chips sl">${chips([['','Hepsi'],...Object.entries(MU)],'fm',k=>F.m===k)}</div><div class="chips sl">${chips([['','Tüm ekipman'],...Object.entries(EQ)],'fq',k=>F.q===k)}</div>`;
const low=s=>s.toLocaleLowerCase('tr').replace(/ı/g,'i').replace(/ş/g,'s').replace(/ç/g,'c').replace(/ğ/g,'g').replace(/ö/g,'o').replace(/ü/g,'u');
const xlist=a=>{const l=[...S.cx,...EX].filter(x=>(!F.m||x.m===F.m)&&(!F.q||x.q===F.q)&&(!F.s||low(x.n+' '+MU[x.m]).includes(low(F.s.trim()))));return `<p class="dim" style="margin:12px 0 4px">${l.length} hareket</p>`+(l.map(x=>exRow(x,a,exRank(x.i))).join('')||'<p>Bu filtreyle hareket yok. Filtreyi değiştir ya da kendin ekle.</p>')};
let onPick=null,F0=null;
$('dg').addEventListener('close',()=>{if(F0){F=F0;F0=null}});
function picker(t,f,m){onPick=f;F0=F;F={m:m||'',q:'',s:''};$('dg').innerHTML=`<div class="row"><h2>${t}</h2><button class="btn alt" data-close>Kapat</button></div><div id="pf">${filt()}</div><div id="xl">${xlist('pick')}</div>`;$('dg').showModal()}
function info(i){const x=ex(i),b=bestOf(i),H=S.hist.filter(h=>h.e.some(e=>e.i===i)).slice(-5).reverse();
 $('dg').innerHTML=`<div class="row"><h2>${esc(x.n)}</h2><button class="btn alt" data-close>Kapat</button></div>${fig(x.p,x.q,1,'demo',x.m)}<p><b>${esc(x.c||'Kendi eklediğin hareket.')}</b></p><p class="dim" style="margin-top:8px">Ana kas: ${MU[x.m]}${x.s?`. Yardımcı: ${[...x.s].map(m=>MU[m]).join(', ')}`:''}. ${EQ[x.q]}. Kırmızı bölge çalışan ana kası gösterir; keskin ağrı hissedersen bırak.</p>${b?win('Rekorun',nice(H[0].d),`<h2>${setTxt(x.t,b.s)}</h2>${x.t==='w'&&b.s.k?`<p class="dim">Tahmini tek tekrar: ${fmt(b.v)} kg</p>`:''}`).replace('class="win','style="margin-top:16px" class="win'):''}
${H.length?`<ul class="goal">${H.map(h=>`<li><span>${nice(h.d)}</span><b style="white-space:normal;text-align:right">${h.e.find(e=>e.i===i).s.map(s=>setTxt(x.t,s)).join(', ')}</b></li>`).join('')}</ul>`:''}<button class="btn wide" data-put="${esc(i)}">${S.cur?'Bu antrenmana ekle':'Bununla antrenman başlat'}</button>${S.cx.some(c=>c.i===i)?`<button class="del" data-cdel="${esc(i)}">Hareketi sil</button>`:''}`;if(!$('dg').open)$('dg').showModal();$('dg').scrollTop=0}
const blank=(i,c=3,r=0)=>({i,r,s:[...Array(c)].map(()=>({k:'',r:''}))});
const begin=(r,p)=>{if(S.cur){location.hash='#antrenman';return say('Zaten süren bir antrenman var')}S.cur={n:r.n,t:Date.now(),p:p||'',e:r.e.map(e=>blank(e.i,e.c,e.r))};save();location.hash='#antrenman';scrollTo(0,0)};
function finish(){const W=S.cur,T=today(),e=W.e.map(e=>({i:e.i,s:e.s.filter(s=>s.ok).map(s=>({k:num(s.k),r:num(s.r)}))})).filter(e=>e.s.length);
 if(!e.length)return say('Önce en az bir seti tamamla');
 let g=0,c=0,n=0;const pr=[];for(const a of e){const x=ex(a.i);n+=a.s.length;for(const s of a.s)x.t==='m'?c+=Math.min(60,s.r*2):x.m==='x'?c+=6:g+=6;const b=bestOf(a.i),v=Math.max(...a.s.map(s=>score(x.t,s)));if(b&&v>b.v+.01)pr.push(x.n)}
 let x=Math.round(g+c+(n>=6||c>=40?30:0)+Math.min(3,pr.length)*15);const old=S.hist.filter(h=>h.d===T).reduce((z,h)=>z+h.x,0);x=Math.max(0,Math.min(x,200-old));
 const before=muscles().p,h={id:'w'+Date.now().toString(36),d:T,n:W.n,min:Math.max(1,Math.min(300,Math.round((Date.now()-W.t)/6e4))),e,x,c:c>g};
 S.hist.push(h);if(S.plan&&W.p){const[k,i]=W.p.split(':');if(k===S.plan.p)S.plan.i=(+i+1)%PR[k][1].length}
 const own=!W.p,keepR={id:'r'+Date.now().toString(36),n:W.n,e:W.e.map(a=>({i:a.i,c:a.s.length,r:a.r||num(a.s.find(s=>s.ok)?.r)||10}))};S.cur=null;stopRest();
 const after=muscles().p,upm=Object.keys(MU).filter(m=>tier(after[m],MR)>tier(before[m],MR)),prev=calc({...S,hist:S.hist.slice(0,-1)}).r;seen=null;save();const nr=calc(S).r;
 $('up').innerHTML=hero(nr)+win('Görev tamamlandı',`+${x} XP`,`<h2>${nr>prev?`${R[nr][0]} rütbesi! ${R[nr][1]}`:esc(h.n)}</h2><p style="margin-top:8px">${n} set, ${h.min} dakika. Bugünün penceresi yandı.</p>${pr.length?`<p style="margin-top:8px"><b>Yeni rekor:</b> ${pr.map(esc).join(', ')}</p>`:''}${upm.length?`<p style="margin-top:8px"><b>Kas rütbesi arttı:</b> ${upm.map(m=>`${MU[m]} ${R[tier(after[m],MR)][0]}`).join(', ')}</p>`:''}${x+old>=200?'<p class="dim" style="margin-top:8px">Günlük 200 XP sınırına ulaştın. Şimdi dinlen.</p>':''}`)+`<button class="btn wide" id="uk">Devam</button>${own?'<button class="btn alt wide" id="ur">Rutin olarak kaydet</button>':''}`;
 $('up').showModal();$('uk').onclick=()=>{$('up').close();location.hash='#bugun'};if(own)$('ur').onclick=()=>{keepR.n='Rutinim '+(S.rt.length+1);S.rt.push(keepR);save();$('ur').disabled=true;$('ur').textContent='Kaydedildi: '+keepR.n}}
/* dinlenme sayacı */
let rest=null,ac=null;
const startRest=()=>{rest={e:Date.now()+S.rest*1e3,n:S.rest};$('rest').hidden=false;tick()},stopRest=()=>{rest=null;$('rest').hidden=true};
$('rp').onclick=()=>{rest.e+=15e3;rest.n+=15;tick()};$('rs').onclick=stopRest;
const beep=()=>{try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.35)}catch{}try{navigator.vibrate?.(300)}catch{}};
let day=today();
function tick(){if(rest){const l=(rest.e-Date.now())/1e3;if(l<=0){stopRest();beep();say('Dinlenme bitti, sıradaki set!')}else{$('rc').textContent=clock(Math.ceil(l));$('rb').style.width=l/rest.n*100+'%'}}
 if(S?.cur)for(const e of document.querySelectorAll('[data-clk]'))e.textContent=clock((Date.now()-S.cur.t)/1e3);
 for(const e of document.querySelectorAll('[data-left]'))e.textContent=left();
 if(day!==today()){day=today();draw(1)}}
setInterval(tick,1000);document.addEventListener('visibilitychange',tick);

const onb=()=>win('Yeni sistem mesajı','',`<h2>Fenerin sana ihtiyacı var</h2><p style="margin-top:8px">Antrenman yap, kulede bir pencere yak. 66 pencerede fener yanar, Poyraz da seninle güçlenir.</p>`)+`<label for="on">Karakterine isim ver</label><input type="text" id="on" maxlength="20" placeholder="Poyraz" value="${esc(D.name)}">${setupForm()}<label>Yanına alışkanlık ekle</label><div class="chips">${chips(PRE.map((p,i)=>[i,p[0]]),'pre',k=>D.pick.includes(k))}</div><label>Zorluk</label><div class="chips">${chips([[0,'Normal, ceza yok'],[1,'Zor, boş gün −30 XP']],'hm',k=>D.hard===!!k)}</div><button class="btn wide" data-go style="margin-top:26px">Yola çık</button>`;
const tab=()=>{const h={evrim:'profil',ayarlar:'profil'}[location.hash.slice(1)]||location.hash.slice(1);return Object.hasOwn(V,h)?h:'bugun'};
function draw(force){const a=document.activeElement;if(!force&&a&&a.tagName==='INPUT'&&$('view').contains(a))return;
 const t=!S?'yeni':tab();document.body.dataset.tab=t;$('nav').hidden=!S;$('view').classList.toggle('open',last!==t);last=t;
 if(!S){drawHero();$('view').innerHTML=settled?onb():'<p>Kayıtlı yolculuğun aranıyor…</p>';return}
 const c=calc(S),f=a?.dataset&&$('view').contains(a)&&Object.entries(a.dataset)[0],fi=a?.id;drawHero(c);
 const sl=[...$('view').querySelectorAll('.sl')].map(e=>e.scrollLeft);
 $('view').innerHTML=setup?`<h1>Antrenman planın</h1>${setupForm()}<button class="btn wide" data-psave style="margin-top:22px">Planı kaydet</button><button class="btn alt wide" data-pcancel>Vazgeç</button>`:V[t](c);
 [...$('view').querySelectorAll('.sl')].forEach((e,i)=>e.scrollLeft=sl[i]||0);
 if(f&&f[0]!=='f')[...$('view').querySelectorAll('[data-'+f[0]+']')].find(e=>e.dataset[f[0]]===f[1])?.focus({preventScroll:true});
 for(const l of $('nav').children)l.hash==='#'+t?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current');
 if(seen!==null&&c.r>seen){$('up').innerHTML=hero(c.r)+win('Sistem mesajı','',`<h2>${R[c.r][0]} rütbesi!</h2><p style="margin-top:8px"><b>${R[c.r][1]}.</b> ${R[c.r][3]}</p>`)+`<button class="btn wide" id="uk">Devam</button>`;if(!$('up').open)$('up').showModal();$('uk').onclick=()=>$('up').close()}
 seen=c.r;tick()}
const relit=k=>{const l=S.log[k];if(!l)return;const q=due(S,k);l.lit=q.length>0&&q.filter(x=>l.done[x.id]).length>=Math.ceil(q.length/2)};
const flip=n=>{const T=today(),l=S[n]=S[n]||[];if(inR(l,T)){const e=l.find(x=>!x.b);if(e){e.b=add(T,-1);if(e.b<e.a)l.splice(l.indexOf(e),1)}}else l.push({a:T,b:null})};
/* alışkanlık penceresi */
let edit=null,days=[];
const drawDays=()=>$('qg').innerHTML=chips(GN.map((g,i)=>[i,g]),'g',i=>days.includes(i));
function openQ(q){edit=q||null;$('qh').textContent=q?'Alışkanlığı düzenle':'Yeni alışkanlık';$('qt').value=q?q.t:'';$('qs').value=q?q.s:'enerji';$('qx').value=q?q.x:20;days=q?[...q.days]:[0,1,2,3,4,5,6];$('qr').hidden=!q;drawDays();$('qd').showModal()}
$('qs').innerHTML=Object.entries(ST).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('qg').onclick=e=>{const g=e.target.dataset.g;if(g===undefined)return;days=days.includes(+g)?days.filter(d=>d!=g):[...days,+g].sort();drawDays()};
$('qc').onclick=()=>$('qd').close();
$('qr').onclick=()=>{$('qd').close();undoable('Alışkanlık silindi',()=>{S.quests=S.quests.filter(q=>q.id!==edit.id);relit(today())})};
$('qf').onsubmit=e=>{e.preventDefault();const t=$('qt').value.trim();if(!t)return;if(!days.length)return say('En az bir gün seç');
 const v={t,s:$('qs').value,x:+$('qx').value,days};if(edit)Object.assign(S.quests.find(q=>q.id===edit.id)||{},v);else S.quests.push({id:'q'+Date.now().toString(36),from:today(),...v});relit(today());$('qd').close();save()};
const fresh=()=>({v:2,u:0,name:'',start:today(),quests:[],log:{},pause:[],hard:[],hist:[],rt:[],cx:[],rest:90});
const mkPlan=()=>({p:pick(D.pl,D.days.length),pl:D.pl,lv:D.lv,days:[...D.days].sort(),i:0,from:today()});
const tog=(l,v)=>l.includes(v)?l.filter(x=>x!==v):[...l,v];
const redo=()=>$('dg').open?($('pf').innerHTML=filt(),$('xl').innerHTML=xlist('pick')):draw(1);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,T=today(),has=k=>k in d,W=S?.cur;
 if(has('do')){const q=S.quests.find(x=>x.id===d.do),l=S.log[T]=S.log[T]||{done:{},lit:false},was=l.lit;if(l.done[q.id])delete l.done[q.id];else l.done[q.id]={x:q.x,s:q.s};relit(T);save();if(l.lit&&!was)say('Kulede bir pencere yandı!')}
 else if(has('ed'))openQ(S.quests.find(x=>x.id===d.ed));else if(has('new'))openQ();
 else if(has('qt')){qtab=+d.qt;draw(1)}else if(has('tab'))location.hash='#'+d.tab;
 else if(has('setup')){if(S.plan)Object.assign(D,{pl:S.plan.pl,lv:S.plan.lv,days:[...S.plan.days]});setup=true;draw(1);$('view').scrollIntoView()}
 else if(has('pcancel')){setup=false;draw(1)}
 else if(has('psave')){if(!D.days.length)return say('En az bir gün seç');S.plan=mkPlan();setup=false;save();say('Planın hazır')}
 else if(has('pl')){D.pl=d.pl;draw(1)}else if(has('lv')){D.lv=+d.lv;draw(1)}else if(has('dy')){D.days=tog(D.days,+d.dy);draw(1)}
 else if(has('pre')){D.pick=tog(D.pick,+d.pre);draw(1)}else if(has('hm')){D.hard=d.hm==='1';draw(1)}
 else if(has('go')){if(!D.days.length)return say('En az bir antrenman günü seç');S={...fresh(),name:D.name.trim()||'Poyraz',quests:D.pick.sort((a,b)=>a-b).map(i=>({id:'n'+i,t:PRE[i][0],s:PRE[i][1],x:PRE[i][2],days:[0,1,2,3,4,5,6],from:T}))};S.plan=mkPlan();if(D.hard)S.hard=[{a:T,b:null}];save();scrollTo(0,0)}
 else if(has('start'))begin(next(),S.plan.p+':'+S.plan.i%PR[S.plan.p][1].length);
 else if(has('pr')){const[k,i]=d.pr.split(':');begin(parse(k,+i),d.pr)}
 else if(has('my'))begin(S.rt.find(r=>r.id===d.my),'my:0');
 else if(has('rdel'))undoable('Rutin silindi',()=>S.rt=S.rt.filter(r=>r.id!==d.rdel));
 else if(has('empty'))begin({n:'Serbest antrenman',e:[]});
 else if(has('ok')){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}const[n,j]=d.ok.split('-'),x=W.e[n],s=x.s[j],t=ex(x.i).t;s.ok=!s.ok;if(s.ok){const l=lastOf(x.i),p=l&&(l.s[j]||l.s[l.s.length-1]);if(s.r==='')s.r=String(x.r||p?.r||10);if(s.k===''&&(t==='w'||t==='m'))s.k=p?.k?fmt(p.k):'0';const nx=x.s[+j+1];if(nx&&nx.k===''&&t==='w')nx.k=s.k;if(!num(s.r)){s.ok=false;return say('Tekrar sayısını yaz')}}save();if(s.ok&&t!=='m')startRest()}
 else if(has('sa')){const l=W.e[d.sa].s;l.push({k:l[l.length-1]?.k??'',r:''});save()}
 else if(has('sd')){const l=W.e[d.sd].s;if(l.length>1)undoable('Set silindi',()=>l.pop());else say('Son set, hareketi çıkarabilirsin')}
 else if(has('xd'))undoable('Hareket çıkarıldı',()=>W.e.splice(+d.xd,1));
 else if(has('sw')){const o=W.e[d.sw];picker('Yerine ne yapalım?',i=>{W.e[d.sw]=blank(i,o.s.length,ex(i).t===ex(o.i).t?o.r:0);save()},ex(o.i).m)}
 else if(has('addx'))picker('Hareket ekle',i=>{W.e.push(blank(i,ex(i).t==='m'?1:3));save()});
 else if(has('pick')){$('dg').close();onPick(d.pick)}
 else if(has('put')){$('dg').close();const i=d.put;if(W){W.e.push(blank(i,ex(i).t==='m'?1:3));save();location.hash='#antrenman';say(ex(i).n+' eklendi')}else begin({n:'Serbest antrenman',e:[{i,c:ex(i).t==='m'?1:3,r:0}]})}
 else if(has('cancel'))undoable('Antrenman iptal edildi',()=>{S.cur=null;stopRest()});
 else if(has('fin'))finish();
 else if(has('info'))info(d.info);else if(has('close'))$('dg').close();
 else if(has('fm')){F.m=d.fm;redo()}else if(has('fq')){F.q=d.fq;redo()}
 else if(has('cx')){$('dg').innerHTML=`<h2>Kendi hareketin</h2><label for="cn">Adı</label><input type="text" id="cn" maxlength="40"><label for="cm">Ana kas</label><select id="cm">${Object.entries(MU).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><label for="cq">Ekipman</label><select id="cq">${Object.entries(EQ).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><label for="ct">Nasıl kaydedilsin?</label><select id="ct"><option value="w">Kilo ve tekrar</option><option value="r">Tekrar</option><option value="s">Saniye</option><option value="m">Km ve dakika</option></select><div class="row" style="margin-top:22px"><button class="btn alt" data-close>Vazgeç</button><button class="btn" data-csave>Kaydet</button></div>`;$('dg').showModal()}
 else if(has('csave')){const n=$('cn').value.trim();if(!n)return $('cn').focus();const m=$('cm').value;S.cx.push({i:'c'+Date.now().toString(36),n,m,s:'',q:$('cq').value,t:$('ct').value,p:{g:'bench',s:'row',o:'press',b:'curl',t:'tri',k:'crunch',q:'squat',h:'hinge',l:'thrust',c:'calf',x:'run'}[m],c:''});$('dg').close();save()}
 else if(has('cdel')){if(S.hist.some(h=>h.e.some(x=>x.i===d.cdel))||W?.e.some(x=>x.i===d.cdel))return say('Bu hareketin kaydı var, silinemez');$('dg').close();undoable('Hareket silindi',()=>S.cx=S.cx.filter(c=>c.i!==d.cdel))}
 else if(has('hist')){const h=S.hist.find(x=>x.id===d.hist);$('dg').innerHTML=`<div class="row"><h2>${esc(h.n)}</h2><button class="btn alt" data-close>Kapat</button></div><p class="dim">${nice(h.d)}, ${h.min} dk, +${h.x} XP</p><ul class="goal">${h.e.map(a=>{const x=ex(a.i);return `<li><span>${esc(x.n)}</span><b style="white-space:normal;text-align:right">${a.s.map(s=>setTxt(x.t,s)).join('<br>')}</b></li>`}).join('')}</ul><button class="del" data-hdel="${h.id}">Bu kaydı sil</button>`;$('dg').showModal()}
 else if(has('hdel')){$('dg').close();undoable('Antrenman kaydı silindi',()=>S.hist=S.hist.filter(h=>h.id!==d.hdel))}
 else if(has('rest')){S.rest=+d.rest;save()}
 else if(has('pause')){flip('pause');save()}else if(has('hard')){flip('hard');save()}
 else if(has('reset')){if(d.reset==='1')undoable('Yolculuk sıfırlandı',()=>{S={...fresh(),name:S.name,plan:S.plan&&{...S.plan,i:0,from:T},rt:S.rt,cx:S.cx,rest:S.rest,quests:S.quests.map(q=>({...q,from:T}))};seen=null});else{d.reset='1';b.textContent='Emin misin?';b.className='btn'}}});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='on')D.name=t.value;else if(t.id==='xs'){F.s=t.value;$('xl').innerHTML=xlist($('dg').open?'pick':'info')}
 else if(t.dataset.f&&S?.cur){const[f,n,j]=t.id.split('-');S.cur.e[n].s[j][f]=t.value.slice(0,7);quiet()}});
document.addEventListener('change',e=>{if(e.target.id==='nm'){S.name=e.target.value.trim()||'Poyraz';quiet();drawHero(calc(S))}});
addEventListener('hashchange',()=>{setup=false;draw(1);scrollTo(0,0)});
const hot=window.claude?.hot;hot?.snapshot?.(()=>({D,F:F0||F,rest}));
const start=d=>{if(d?.D){D=d.D;F=d.F||F}draw();if(d?.rest?.e>Date.now()&&S?.cur){rest=d.rest;$('rest').hidden=false}if(window.claude?.use)connect();else{settled=true;cloud='Yalnızca bu cihazda kayıtlı.';draw()}};
hot?.ready?hot.ready(start):start({});
}
