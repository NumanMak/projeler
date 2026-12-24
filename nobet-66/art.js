/* Çizimler: Poyraz'ın rütbe halleri, canavarlar, kule, hareket figürü, kas haritası */
const R=[['E','Sönük Fener',0,'Elinde yanmayan bir fener, içinde inat var.'],['D','Yağmurluk',300,'İlk fırtınaya hazır.'],['C','İlk Kıvılcım',900,'Fener yandı.'],['B','Dalga Kıran',2000,'Dalgalar artık ondan çekiniyor.'],['A','Fırtına Kaptanı',3500,'Işığı ufuktan görünüyor.'],['S','Şafak Bekçisi',5500,'Gece ona ait değil, o geceye sahip.']];
const BO=[['Sis Ahtapotu','Bahaneleriyle yolunu kapatır.'],['Erteleme Balığı','“Yarın yaparsın” diye fısıldar.'],['Uyku Vatozu','Üstüne battaniye gibi çöker.']];
let uid=0; /* çizim kimlikleri */
/* görseller: img klasöründe, Poyraz'ın 6 rütbesi, 3 canavar, fenerin sönük ve yanan hâli, 3 antrenman yeri */
const pic=(n,alt,x='')=>`<img src="img/${n}.jpg" alt="${alt}"${x}>`,LZ=' loading="lazy"';
const hero=(r,x='')=>pic('rank-'+r,'Poyraz, '+R[r][1],x);
const beast=i=>pic('boss-'+i,BO[i][0],LZ);
/* n: yanan gece sayısı; fener her gece biraz daha aydınlanır */
const tower=(n,h)=>`<div class="tower">${pic('tower-off','Gece denizde fener kulesi')}${pic('tower-on','',` class="lit" style="opacity:${n?Math.min(1,.12+.88*n/66):0}"`)}<div>${h}</div></div>`;
const ST0='60 28 60 40 60 62 60 77 60 90';
const POSE={
push:['98 52 86 56 56 66 36 74 16 84 88 72 88 88','98 76 86 76 56 79 36 83 16 86 74 70 88 88'],
bench:['20 58 32 62 62 62 80 54 84 88 32 45 32 28','20 58 32 62 62 62 80 54 84 88 44 72 34 53'],
squat:['60 16 60 30 60 54 60 72 60 90 70 40 62 29','72 36 65 48 44 67 74 69 60 90 72 58 66 46'],
hinge:['60 16 60 30 60 54 60 72 60 90 61 44 63 58','90 42 77 47 46 52 56 72 56 90 77 62 75 78'],
lunge:['60 18 60 32 60 55 73 71 80 90 61 45 62 58 50 72 34 88','60 28 60 42 60 65 81 69 80 90 61 55 62 68 53 87 34 88'],
pull:['60 34 60 46 60 68 56 82 48 92 62 28 64 10','57 10 58 23 60 46 56 62 46 72 73 31 64 10'],
down:['56 24 56 38 54 66 78 66 78 88 62 24 66 10','56 24 56 38 54 66 78 66 78 88 73 50 68 35'],
row:['90 42 77 47 46 52 56 72 56 90 77 62 76 78','90 42 77 47 46 52 56 72 56 90 60 37 68 55'],
press:[ST0+' 71 50 70 36',ST0+' 66 24 64 9'],
raise:[ST0+' 61 52 63 65',ST0+' 76 39 92 37'],
curl:[ST0+' 60 54 64 68',ST0+' 60 54 73 42'],
tri:[ST0+' 60 54 74 45',ST0+' 60 54 66 70'],
dip:['62 22 60 36 58 60 64 74 50 84 62 50 62 62','70 40 64 52 56 73 64 86 48 91 48 50 62 62'],
plank:['98 60 86 65 56 71 36 78 16 85 86 88 101 88','98 61 86 66 56 73 36 79 16 85 86 88 101 88'],
crunch:['16 82 28 84 56 84 78 62 88 88 24 73 15 77','36 62 39 73 56 84 78 62 88 88 47 62 36 57'],
legs:['16 82 28 84 56 84 80 84 104 84 40 88 52 89','16 82 28 84 56 84 62 60 66 36 40 88 52 89'],
hang:['60 34 60 46 60 68 60 80 60 93 62 28 64 10','60 34 60 46 58 68 78 62 90 74 62 28 64 10'],
run:['70 20 64 34 58 56 74 66 66 84 54 46 66 52 46 70 30 74','70 18 64 32 58 54 60 72 44 84 74 44 84 34 70 66 80 82'],
thrust:['16 56 28 64 52 84 80 62 82 90 42 76 54 78','14 60 28 64 58 63 82 62 82 90 42 58 58 55'],
ext:['50 20 50 34 46 62 72 62 72 86 54 48 50 60','50 20 50 34 46 62 72 62 97 62 54 48 50 60'],
lcurl:['16 58 30 62 60 62 82 62 106 62 28 76 22 66','16 58 30 62 60 62 82 62 88 38 28 76 22 66'],
lpress:['24 44 32 56 42 78 58 52 82 38 40 70 48 80','24 44 32 56 42 78 60 62 90 30 40 70 48 80'],
calf:['60 28 60 40 60 62 60 77 60 90 61 52 62 64','60 20 60 32 60 54 60 69 61 82 61 44 62 56'],
jump:['72 40 65 52 44 69 74 71 60 90 58 66 48 74','60 10 60 23 60 46 58 60 56 74 66 10 68 -4'],
swim:['94 46 82 50 54 54 34 52 14 58 92 34 106 44','94 48 82 52 54 54 34 58 14 52 72 62 58 66'],
bike:['78 22 68 34 48 52 70 60 62 80 80 46 92 48 56 66 48 74','78 22 68 34 48 52 64 68 58 76 80 46 92 48 66 56 68 72'],
super:['96 84 84 86 56 86 36 86 16 86 97 88 110 88','96 73 84 78 56 86 36 80 16 71 97 72 110 65'],
twist:['30 44 36 58 56 82 78 64 94 82 48 62 60 58','30 44 36 58 56 82 78 64 94 82 40 74 46 84']};
const PROP={bench:'<rect x="12" y="70" width="58" height="6" rx="3"/><path d="M22 76V91M60 76V91"/>',lcurl:'<rect x="12" y="70" width="66" height="6" rx="3"/><path d="M22 76V91M66 76V91"/>',pull:'<path d="M34 10H94"/>',hang:'<path d="M34 10H94"/>',down:'<rect x="38" y="72" width="28" height="6" rx="3"/><path d="M52 78V91"/>',ext:'<rect x="34" y="68" width="32" height="6" rx="3"/><path d="M36 30V68M50 74V91"/>',dip:'<path d="M44 63H86M82 63V91"/>',lpress:'<path d="M18 48L38 88M90 18L100 50"/>',thrust:'<rect x="10" y="70" width="24" height="6" rx="3"/><path d="M22 76V91"/>',bike:'<circle cx="34" cy="80" r="12" fill="none"/><circle cx="94" cy="80" r="12" fill="none"/><path d="M34 80L48 56L88 58L94 80M60 80L48 56M88 58L92 48"/>',swim:'<path d="M0 62Q15 54 30 62T60 62T90 62T120 62"/>'};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* iki poz arası kare: uzun yol alan uzuv eklem açısıyla döner, yerinde duran uç (ayak, el) sabit kalır */
const V2={sub:(a,b)=>[a[0]-b[0],a[1]-b[1]],len:v=>Math.hypot(v[0],v[1]),ang:v=>Math.atan2(v[1],v[0]),mix:(a,b,t)=>a+(b-a)*t,
 pt:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],polar:(p,a,l)=>[p[0]+Math.cos(a)*l,p[1]+Math.sin(a)*l],
 turn:(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t};
function bone(A,B,i,j,P,t){const a=V2.sub(A[j],A[i]),b=V2.sub(B[j],B[i]);return V2.polar(P,V2.turn(V2.ang(a),V2.ang(b),t),V2.mix(V2.len(a),V2.len(b),t))}
function limbAt(A,B,r,m,e,R0,t){
 if(V2.len(V2.sub(A[e],B[e]))>6){const M=bone(A,B,r,m,R0,t);return[M,bone(A,B,m,e,M,t)]}
 const E=V2.pt(A[e],B[e],t),l1=V2.mix(V2.len(V2.sub(A[m],A[r])),V2.len(V2.sub(B[m],B[r])),t),l2=V2.mix(V2.len(V2.sub(A[e],A[m])),V2.len(V2.sub(B[e],B[m])),t);
 const d=V2.sub(E,R0),D=Math.max(.1,Math.min(V2.len(d),l1+l2-.01)),a=Math.acos(Math.max(-1,Math.min(1,(l1*l1+D*D-l2*l2)/(2*l1*D))));
 const S=t<.5?A:B,u=V2.sub(S[e],S[r]),v=V2.sub(S[m],S[r]),side=u[0]*v[1]-u[1]*v[0]<0?-1:1;
 return[V2.polar(R0,V2.ang(d)+side*a,l1),E]}
/* J: 0 baş, 1 omuz, 2 kalça, 3 diz, 4 ayak, 5 dirsek, 6 el, 7-8 ikinci bacak */
function between(A,B,t){if(!t)return A;if(t===1)return B;const sh=V2.pt(A[1],B[1],t),hip=V2.pt(A[2],B[2],t),J=[bone(A,B,1,0,sh,t),sh,hip];
 [J[3],J[4]]=limbAt(A,B,2,3,4,hip,t);[J[5],J[6]]=limbAt(A,B,1,5,6,sh,t);
 if(A.length>7)[J[7],J[8]]=limbAt(A,B,2,7,8,hip,t);return J}
const n1=v=>Math.round(v*10)/10,xy=p=>n1(p[0])+' '+n1(p[1]);
/* uçlara doğru incelen uzuv */
function cap(p,q,r1,r2){const d=V2.sub(q,p),l=V2.len(d)||1,nx=-d[1]/l,ny=d[0]/l,o=(P,r,s)=>xy([P[0]+nx*r*s,P[1]+ny*r*s]);
 return`M${o(p,r1,1)}L${o(q,r2,1)}A${r2} ${r2} 0 0 0 ${o(q,r2,-1)}L${o(p,r1,-1)}A${r1} ${r1} 0 0 0 ${o(p,r1,1)}Z`}
const dot=(c,r)=>`M${xy([c[0]-r,c[1]])}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
const SKIN='#e8b08c',FAR='#a9745a',TOP='#7d93a3',SHORT='#2e4260',SHORT2='#1f2d44',SHOE='#edf3f4',HOT='#ff4d5e',HAIR='#4a1f45';
function person(J,eq,pat,m){const out=[],add=(d,f,s)=>out.push({d,f,s}),[hd,sh,hip,kn,ft,el,ha]=J,two=J.length>7;
 const unit=(a,b)=>{const d=V2.sub(b,a),l=V2.len(d)||1;return[d[0]/l,d[1]/l]},move=(p,u,k)=>[p[0]+u[0]*k,p[1]+u[1]*k],side=u=>[u[1],-u[0]];
 const leg=(k,f,near)=>{const mid=V2.pt(hip,k,.6),calf=V2.pt(k,f,.35),u=unit(k,f);
  add(cap(hip,k,5.6,3.3),near?SKIN:FAR);add(cap(hip,mid,6,4.6),near?SHORT:SHORT2);
  if(near&&(m==='q'||m==='h'))add(cap(V2.pt(hip,k,.25),V2.pt(hip,k,.85),4.6,3.1),HOT);
  add(cap(k,calf,3.3,3.8),near?SKIN:FAR);add(cap(calf,f,3.8,1.9),near?SKIN:FAR);if(near&&m==='c')add(cap(V2.pt(k,f,.12),V2.pt(k,f,.58),3.4,2.8),HOT);
  add(cap(move(f,u,.4),move(move(f,u,1.2),side(u),5.5),2.9,2.1),near?SHOE:'#9bb2c0')};
 const arm=(e,h)=>{add(cap(sh,e,3.9,2.7),SKIN);if(m==='b'||m==='t')add(cap(V2.pt(sh,e,.22),V2.pt(sh,e,.85),3.4,2.6),HOT);
  add(cap(e,h,2.9,1.8),SKIN);add(dot(h,2.4),SKIN)};
 const off=p=>[p[0]+4,p[1]-2.5],neck=V2.pt(sh,hd,.8);
 /* uzaktaki kol ve bacak */
 add(cap(off(sh),off(el),3.5,2.4),FAR);add(cap(off(el),off(ha),2.6,1.7),FAR);
 if(two)leg(J[7],J[8],0);else leg(off(kn),off(ft),0);
 leg(kn,ft,1);
 const chest=V2.pt(sh,hip,.28),waist=V2.pt(sh,hip,.7);
 add(cap(sh,neck,2.9,2.6),SKIN);
 add(cap(sh,chest,5.2,6.8),TOP);add(cap(chest,waist,6.8,4.8),TOP);add(cap(waist,hip,4.8,5.8),SHORT);
 if(m==='g'||m==='s')add(cap(V2.pt(sh,hip,.14),V2.pt(sh,hip,.45),4.7,4.7),HOT);
 if(m==='k')add(cap(V2.pt(sh,hip,.52),V2.pt(sh,hip,.86),3.8,3.8),HOT);
 if(m==='l')add(dot(hip,5),HOT);
 /* baş ve saç */
 const u=unit(sh,hd),back=side(u),top=move(move(hd,u,2.6),back,1.4);
 add(cap(move(top,back,3),move(move(hd,back,11),u,-3),3,.6),HAIR);add(dot(hd,6.3),SKIN);add(cap(move(move(top,back,-3.4),u,1.4),move(move(hd,back,3.8),u,-.4),2.5,4),HAIR);
 add(dot(move(move(hd,back,-3.4),u,-.6),.9),'#2b1420');
 /* ağırlık */
 const free=!['ext','lcurl','lpress','swim','run','bike','crunch','legs'].includes(pat);
 if(free&&eq==='h'){add(dot(ha,9.5),'#363d45','#8d99a5');add(dot(ha,6),'#59626c');add(dot(ha,2),'#cfd8df')}
 if(free&&eq==='d'){add(cap(move(ha,[-1,0],5),move(ha,[1,0],5),1.3,1.3),'#cfd8df');add(cap(move(ha,[-1,0],5.5),move(ha,[-1,0],4),3.8,3.8),'#444c55','#8d99a5');add(cap(move(ha,[1,0],4),move(ha,[1,0],5.5),3.8,3.8),'#444c55','#8d99a5')}
 if(free&&eq==='k'){add(dot([ha[0],ha[1]+7],5.5),'#444c55','#8d99a5');add(cap(ha,[ha[0],ha[1]+4],1.4,1.4),'#8d99a5')}
 if(free&&eq==='c')add(cap(ha,pat==='down'?[66,-8]:pat==='tri'?[88,-8]:pat==='row'?[116,64]:[114,90],.5,.5),'#cfd8df');
 if(free&&(eq==='c'||eq==='m'))add(cap(move(ha,[-1,0],4),move(ha,[1,0],4),1.6,1.6),'#ffc454');
 arm(el,ha);if(m==='o')add(dot(V2.pt(sh,el,.12),4.3),HOT);
 return out}
function fig(pat,eq,mv,cls='',m=''){
 const P=POSE[pat]||POSE.press,[A,B]=P.map(s=>{const a=s.split(' ').map(Number);return Array.from({length:a.length/2},(_,i)=>[a[i*2],a[i*2+1]])}),go=mv&&!calm;
 /* uçlarda kısa bekleme, arada yumuşak geçiş */
 const ts=[0,.16,.5,.84,1,1,.84,.5,.16,0,0],times='0;.07;.16;.27;.36;.5;.62;.76;.88;.95;1';
 const frames=(go?ts:[0]).map(t=>person(between(A,B,t),eq,pat,m));
 const parts=frames[0].map((p,i)=>`<path d="${p.d}" fill="${p.f}"${p.s?` stroke="${p.s}" stroke-width="1.2"`:''}>${go?`<animate attributeName="d" dur="3.2s" repeatCount="indefinite" values="${frames.map(f=>f[i].d).join(';')}" keyTimes="${times}"/>`:''}</path>`).join('');
 return`<svg class="${cls}" viewBox="0 -10 120 110" aria-hidden="true"><ellipse cx="60" cy="95" rx="52" ry="3.5" fill="#000" opacity=".35"/><path d="M4 94.5H116" stroke="#4d5359" stroke-width="1.5" stroke-linecap="round"/><g fill="#4d5359" stroke="#9aa2a9" stroke-width="3" stroke-linecap="round">${PROP[pat]||''}</g>${parts}</svg>`}

/* Kas haritası: c(kas) renk döndürür */
const half=(d,c)=>`<path d="${d}" fill="${c}"/><path d="${d}" fill="${c}" transform="translate(200 0) scale(-1 1)"/>`;
function body(c){
 const base='#1f1f1f',sil=half('M100 14C84 14 82 40 92 48V58C78 62 60 64 56 82L48 130L40 172C38 184 50 186 52 174L66 124L68 100L72 146C66 170 66 200 74 236L76 300L70 312H90L94 236L100 178Z',base);
 return `<svg viewBox="0 0 420 326" role="img" aria-label="Kas haritası, önden ve arkadan"><g>${sil}
${half('M97 68C84 66 76 70 74 80C74 94 86 98 97 94Z',c('g'))}${half('M72 68C60 68 56 78 56 90C64 90 70 86 72 78Z',c('o'))}${half('M56 94C64 94 67 98 66 108L60 126L50 122Z',c('b'))}${half('M97 99C88 101 80 100 76 98L79 142L97 156Z',c('k'))}${half('M74 154C68 180 70 206 77 230H91L96 180Z',c('q'))}${half('M78 240H91L89 292H79Z',c('c'))}</g>
<g transform="translate(220 0)">${sil}${half('M98 60C84 64 76 72 74 84L79 118L98 134Z',c('s'))}${half('M72 68C60 68 56 78 56 90C64 90 70 86 72 78Z',c('o'))}${half('M56 94C64 94 67 98 66 108L60 126L50 122Z',c('t'))}${half('M98 138C82 140 72 148 73 168C80 180 92 180 98 172Z',c('l'))}${half('M72 180C70 200 72 214 78 230H91L96 180C88 186 78 186 72 180Z',c('h'))}${half('M78 238C74 256 76 274 80 292H89L92 240Z',c('c'))}</g></svg>`}
