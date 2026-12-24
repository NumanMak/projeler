/* Sir Webster · tema.js
   1) menü simgeleri + telefon sekme çubuğu
   2) canlı maskot: göz kırpma, imleci izleyen gözler, şapka selamı
   3) açılış sahnesi: Sir Webster ipten iner, ağ atar, ağ düşerken sayfa açılır (oturumda bir kez, geçilebilir)
   4) sayfa içi hareket: sayılar sayılır, ağ örülür, aşağıdaki kartlar kayarak gelir, doğru cevapta kıvılcım
   Sayfaların kendi betiklerine dokunmaz. Tüm hareket prefers-reduced-motion ile kapanır. */
(function () {
  "use strict";

  var AZ_HAREKET = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  var html = document.documentElement;

  /* ---------------------------------------------------------------- 1) gezinti */
  var IK = {
    menu: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10.5V19h12v-8.5"/><path d="M10 19v-5h4v5"/>',
    kartlar: '<rect x="4" y="7" width="13" height="12" rx="3"/><path d="M8 7V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-1"/>',
    test: '<circle cx="12" cy="12" r="8"/><path d="m8.6 12.2 2.4 2.4 4.5-5"/>',
    bosluk: '<path d="M4 18.5h16"/><path d="m14.5 5.5 4 4L9 19H5v-4z"/>',
    hikaye: '<path d="M12 6.5C10 5 7.5 4.6 4.5 5v12.5c3-.4 5.5 0 7.5 1.5 2-1.5 4.5-1.9 7.5-1.5V5c-3-.4-5.5 0-7.5 1.5z"/><path d="M12 6.5V19"/>',
    ilerleme: '<path d="M5 19V11M12 19V5M19 19v-6"/>',
    veri: '<path d="M12 4v10"/><path d="m8 10.5 4 4 4-4"/><path d="M5 18.5h14"/>'
  };
  var ADLAR = { menu: "Ana sayfa", kartlar: "Kartlar", test: "Test", hikaye: "Hikaye", ilerleme: "İlerleme" };

  function svg(ad, sinif) {
    return '<svg class="' + (sinif || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + IK[ad] + "</svg>";
  }

  function menuSimgeleri() {
    document.querySelectorAll(".yan nav a[data-sayfa]").forEach(function (a) {
      var k = a.getAttribute("data-sayfa");
      if (IK[k] && !a.querySelector("svg")) a.insertAdjacentHTML("afterbegin", svg(k, "ik"));
      // Etiketi sarmala: dar ekranda dock yalnızca etkin sayfanın adını gösterir.
      if (!a.querySelector(".et")) {
        var et = document.createElement("span");
        et.className = "et";
        Array.prototype.slice.call(a.childNodes).forEach(function (n) { if (n.nodeType === 3 && n.textContent.trim()) et.appendChild(n); });
        a.appendChild(et);
      }
    });
  }

  function sekmeBar() {
    if (!document.querySelector(".yan") || document.querySelector(".sekme-bar")) return;
    var simdi = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
    var nav = document.createElement("nav");
    nav.className = "sekme-bar";
    nav.setAttribute("aria-label", "Hızlı menü");
    nav.innerHTML = Object.keys(ADLAR).map(function (k) {
      return '<a href="' + k + '.html"' + (k === simdi ? ' class="aktif" aria-current="page"' : "") + ">" + svg(k) + "<span>" + ADLAR[k] + "</span></a>";
    }).join("");
    document.body.appendChild(nav);
  }

  /* ---------------------------------------------------------------- 2) maskot */
  var maskotlar = [];

  function maskotuHazirla(s) {
    if (s.dataset.hazir) return;
    s.dataset.hazir = "1";
    s.querySelectorAll("circle").forEach(function (c) {
      var cy = c.getAttribute("cy"), r = +c.getAttribute("r"), cx = +c.getAttribute("cx");
      var dolu = c.getAttribute("fill") !== "none";
      if (dolu && r <= 8 && (cy === "88" || cy === "89" || cy === "87.5") && (cx < 92 || cx > 108)) {
        c.classList.add("goz");
        if (r <= 4) c.classList.add("bebek"); // gözbebeği ve parıltısı imleci izler
      }
    });
    var parcalar = [
      s.querySelector('ellipse[cx="100"][cy="64"]'),
      s.querySelector('rect[x="76"][y="22"]'),
      s.querySelector('rect[x="76"][y="50"]'),
      s.querySelector('ellipse[cx="100"][cy="22"]')
    ];
    if (parcalar.every(Boolean)) {
      var g = document.createElementNS(NS, "g");
      g.setAttribute("class", "sapka");
      parcalar[0].parentNode.insertBefore(g, parcalar[0]);
      parcalar.forEach(function (p) { g.appendChild(p); });
    }
    function selam() {
      s.classList.add("selamla");
      setTimeout(function () { s.classList.remove("selamla"); }, 900);
    }
    s.addEventListener("pointerenter", selam);
    s.addEventListener("click", selam);
    s._selam = selam;
    if (s.querySelector(".bebek")) maskotlar.push(s);
  }

  function maskotlariHazirla() {
    document.querySelectorAll("svg.maskot").forEach(maskotuHazirla);
  }

  // Gözler imleci izler (yalnızca ince imleçli cihazlarda; mobilde yok)
  function gozTakibi() {
    if (AZ_HAREKET || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var bekliyor = false, px = 0, py = 0;
    addEventListener("pointermove", function (e) {
      px = e.clientX; py = e.clientY;
      if (bekliyor) return;
      bekliyor = true;
      requestAnimationFrame(function () {
        bekliyor = false;
        maskotlar.forEach(function (s) {
          if (!s.isConnected) return;
          var r = s.getBoundingClientRect();
          if (r.bottom < 0 || r.top > innerHeight || r.width < 60) return;
          var dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height * 0.43);
          var d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220) * 2.6;
          var x = (dx / d) * k, y = (dy / d) * k;
          s.querySelectorAll(".bebek").forEach(function (b) { b.style.translate = x.toFixed(2) + "px " + y.toFixed(2) + "px"; });
        });
      });
    }, { passive: true });
  }

  /* ---------------------------------------------------------------- 3) açılış sahnesi */
  var introBitti = false;
  function icerigiBaslat() {
    html.classList.remove("intro-bekle");
    introBitti = true;
    document.dispatchEvent(new Event("sw-intro-bitti"));
  }

  function ag(W, H, cx, cy) {
    // Gerçek bir örümcek ağı: dalgalı kirişler + içe sarkan halkalar. pathLength=1 ile "çizilir".
    var R = Math.hypot(W, H) / 2 * 1.08, N = 13, i, k;
    var acilar = [];
    for (i = 0; i < N; i++) acilar.push((i / N) * Math.PI * 2 + (Math.sin(i * 2.3) * 0.06) - Math.PI / 2);
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("class", "intro-ag");
    s.setAttribute("viewBox", "0 0 " + W + " " + H);
    s.setAttribute("width", W); s.setAttribute("height", H);
    function yol(d, gecikme, sinif) {
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", d); p.setAttribute("pathLength", "1");
      p.setAttribute("class", "ip " + (sinif || ""));
      p.style.setProperty("--d", gecikme.toFixed(3) + "s");
      s.appendChild(p);
    }
    acilar.forEach(function (a, j) {
      yol("M" + cx + " " + cy + " L" + (cx + Math.cos(a) * R) + " " + (cy + Math.sin(a) * R), 1.35 + j * 0.025, "kiris");
    });
    var HALKA = 9;
    for (k = 1; k <= HALKA; k++) {
      var r = R * Math.pow(k / HALKA, 1.18) * 0.98, d = "";
      for (i = 0; i < N; i++) {
        var a1 = acilar[i], a2 = acilar[(i + 1) % N] + (i === N - 1 ? Math.PI * 2 : 0);
        var m = (a1 + a2) / 2, sark = r * 0.9;
        d += (i === 0 ? "M" + (cx + Math.cos(a1) * r) + " " + (cy + Math.sin(a1) * r) : "") +
          " Q" + (cx + Math.cos(m) * sark) + " " + (cy + Math.sin(m) * sark) + " " + (cx + Math.cos(a2) * r) + " " + (cy + Math.sin(a2) * r);
      }
      yol(d, 1.55 + k * 0.07, "halka");
    }
    return s;
  }

  function aciliş() {
    var kaynak = document.querySelector(".giris svg.maskot") || document.querySelector("svg.maskot");
    var zorla = /[?&]intro/.test(location.search);
    var goruldu = false;
    try { goruldu = !!sessionStorage.getItem("sw_intro"); } catch (e) {}
    if (!document.querySelector(".giris") || !kaynak || AZ_HAREKET || (goruldu && !zorla)) {
      icerigiBaslat();
      return;
    }
    try { sessionStorage.setItem("sw_intro", "1"); } catch (e) {}

    var W = innerWidth, H = innerHeight, cy = H * 0.46;
    var kutu = document.createElement("div");
    kutu.className = "intro";
    kutu.setAttribute("aria-hidden", "true");
    kutu.style.setProperty("--my", Math.round(cy - 100) + "px");

    var zemin = document.createElement("div");
    zemin.className = "intro-zemin";
    kutu.appendChild(zemin);
    kutu.appendChild(ag(W, H, W / 2, cy));

    var inis = document.createElement("div");
    inis.className = "intro-inis";
    var sallan = document.createElement("div");
    sallan.className = "intro-sallan";
    var fil = document.createElement("i");
    fil.className = "intro-fil";
    var mas = kaynak.cloneNode(true);
    mas.removeAttribute("data-hazir");
    mas.setAttribute("class", "maskot mas-acik intro-mas");
    mas.removeAttribute("role"); mas.removeAttribute("aria-label");
    sallan.appendChild(fil); sallan.appendChild(mas);
    inis.appendChild(sallan);
    kutu.appendChild(inis);

    var gec = document.createElement("button");
    gec.type = "button"; gec.className = "intro-gec"; gec.textContent = "Geç"; gec.setAttribute("aria-hidden", "false");
    kutu.appendChild(gec);

    html.appendChild(kutu);
    html.classList.add("intro-var");
    maskotuHazirla(mas);

    var zamanlar = [];
    function at(ms, fn) { zamanlar.push(setTimeout(fn, ms)); }
    var bitti = false;
    function kapat(hizli) {
      if (bitti) return; bitti = true;
      zamanlar.forEach(clearTimeout);
      if (hizli) {
        kutu.classList.add("intro-hizli");
        icerigiBaslat();
        setTimeout(function () { kutu.remove(); html.classList.remove("intro-var"); }, 320);
      } else {
        kutu.remove(); html.classList.remove("intro-var");
      }
    }
    kutu.addEventListener("click", function () { kapat(true); });
    addEventListener("keydown", function t(e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { removeEventListener("keydown", t); kapat(true); } });

    at(1250, function () { if (mas._selam) mas._selam(); });     // şapkasını kaldırır
    at(1300, function () { mas.classList.add("firlat"); });       // ağı atmadan önce eğilir
    at(2350, icerigiBaslat);                                      // ağ düşerken sayfa açılır
    at(3500, function () { kapat(false); });
  }

  /* ---------------------------------------------------------------- 4) sayfa içi hareket */
  function sayilariSay() {
    document.querySelectorAll(".sayim .deger, .serit .deger").forEach(function (el) {
      var t = el.firstChild;
      if (!t || t.nodeType !== 3) return;
      var m = t.textContent.match(/\d+/);
      if (!m) return;
      var hedef = parseInt(m[0], 10), once = t.textContent.slice(0, m.index), sonra = t.textContent.slice(m.index + m[0].length);
      if (!hedef) return;
      var yap = function () {
        var t0 = performance.now(), sure = 900;
        t.textContent = once + "0" + sonra;
        (function kare(now) {
          var p = Math.min(1, (now - t0) / sure), e = 1 - Math.pow(1 - p, 4); // güçlü ease-out
          t.textContent = once + Math.round(hedef * e) + sonra;
          if (p < 1) requestAnimationFrame(kare);
        })(t0);
      };
      var io = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { io.disconnect(); yap(); } }, { threshold: 0.6 });
      io.observe(el);
    });
  }

  function agiOr() {
    var a = document.querySelector("svg.ag");
    if (!a || a.classList.contains("hazir")) return;
    a.querySelectorAll(".iplik").forEach(function (p, i) {
      p.setAttribute("pathLength", "1");
      p.style.setProperty("--i", i);
    });
    a.querySelectorAll(".dugum").forEach(function (g, i) { g.style.setProperty("--i", i); });
    a.classList.add("hazir");
    var io = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { io.disconnect(); a.classList.add("canli"); } }, { threshold: 0.25 });
    io.observe(a);
  }

  function kaydirarakGelsin() {
    if (!("IntersectionObserver" in window)) return;
    var secici = ".izgara > *, .hikaye-kart, .satir, .tablo-kapsayici, .ders-kart, .kart-alan, .panel + .panel";
    var liste = Array.prototype.slice.call(document.querySelectorAll(secici)).filter(function (el) {
      return el.getBoundingClientRect().top > innerHeight * 0.92; // ilk ekranda olanlar zaten giriş animasyonuyla geliyor
    });
    var io = new IntersectionObserver(function (girdiler) {
      var sira = 0;
      girdiler.forEach(function (g) {
        if (!g.isIntersecting) return;
        var el = g.target;
        el.style.transitionDelay = Math.min(sira++, 5) * 60 + "ms";
        el.classList.add("rv-goster");
        io.unobserve(el);
        // Geliş bitince sınıfları kaldır: kartın kendi hover geçişleri geri gelsin.
        setTimeout(function () { el.classList.remove("rv", "rv-goster"); el.style.transitionDelay = ""; }, 1100);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    liste.forEach(function (el) { el.classList.add("rv"); io.observe(el); });
  }

  function kivilcim(x, y, adet, yaricap) {
    if (AZ_HAREKET) return;
    var renkler = ["#d9b13f", "#f3efe3", "#8c2433", "#d9b13f"];
    for (var i = 0; i < adet; i++) {
      var d = document.createElement("i");
      d.className = "kivilcim";
      d.style.cssText = "left:" + x + "px;top:" + y + "px;background:" + renkler[i % renkler.length] + ";width:" + (4 + (i % 3) * 2) + "px;height:" + (4 + (i % 3) * 2) + "px";
      document.body.appendChild(d);
      var a = (Math.PI * 2 * i) / adet + Math.random() * 0.5, v = yaricap * (0.55 + Math.random() * 0.6);
      var an = d.animate([
        { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
        { transform: "translate(calc(-50% + " + Math.cos(a) * v + "px), calc(-50% + " + (Math.sin(a) * v - 14) + "px)) scale(1)", opacity: 1, offset: 0.55 },
        { transform: "translate(calc(-50% + " + Math.cos(a) * v * 1.1 + "px), calc(-50% + " + (Math.sin(a) * v + 26) + "px)) scale(.4)", opacity: 0 }
      ], { duration: 620 + Math.random() * 160, easing: "cubic-bezier(.23,1,.32,1)" });
      an.onfinish = (function (n) { return function () { n.remove(); }; })(d);
    }
  }

  function basariKivilcimi() {
    new MutationObserver(function (kayitlar) {
      kayitlar.forEach(function (k) {
        var h = k.target;
        if (k.type === "attributes" && h.classList && h.classList.contains("secenek") && h.classList.contains("dogru") && !h.dataset.kv) {
          h.dataset.kv = "1";
          var r = h.getBoundingClientRect();
          kivilcim(r.left + r.width / 2, r.top + r.height / 2, 9, 62);
        }
        k.addedNodes && k.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          var s = n.matches && n.matches(".sonuc-sayi") ? n : (n.querySelector && n.querySelector(".sonuc-sayi"));
          if (s) { var r2 = s.getBoundingClientRect(); kivilcim(r2.left + 40, r2.top + r2.height / 2, 22, 130); }
        });
      });
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  }

  /* Sir Webster tebrik eder: 3, 6, 9 doğru üst üste. Cevap vermeyi engellemez (pointer-events yok),
     ekranın köşesine ipinden iner, şapkasını kaldırır, ~3 sn sonra ipinden çıkar. */
  var TEBRIK_ALT = ["Splendid, efendim.", "Şapka çıkarırım.", "Kusursuz bir seri.", "Bu gidişle sözlük sizden öğrenecek.", "Aferin, efendim."];
  var tebrikAktif = false, aktifKutu = null;

  /* o: baslik, alt, uzgun (üzgün/teselli), madalya, kivilcim [adet, yarıçap], titre, bekle (meşgulse sıraya gir), sure */
  function webstersGel(o, deneme) {
    var kaynak = document.querySelector("svg.maskot");
    if (!kaynak) return;
    if (tebrikAktif) {
      if (o.bekle && (deneme || 0) < 8) setTimeout(function () { webstersGel(o, (deneme || 0) + 1); }, 700);
      return;
    }
    tebrikAktif = true;
    var kutu = document.createElement("div");
    kutu.className = "tebrik" + (o.uzgun ? " tebrik-uzgun" : "");
    kutu.setAttribute("role", "status");
    kutu.innerHTML = '<div class="tebrik-sallan"><i class="tebrik-fil"></i></div><div class="tebrik-balon"><b></b><span></span></div>';
    kutu.querySelector("b").textContent = o.baslik;
    kutu.querySelector("span").textContent = o.alt;
    var mas = kaynak.cloneNode(true);
    mas.removeAttribute("data-hazir"); mas.removeAttribute("role"); mas.removeAttribute("aria-label");
    mas.setAttribute("class", "maskot tebrik-mas");
    kutu.querySelector(".tebrik-sallan").appendChild(mas);
    if (o.madalya) { var m = document.createElement("i"); m.className = "tebrik-madalya"; m.textContent = "★"; m.setAttribute("aria-hidden", "true"); kutu.querySelector(".tebrik-sallan").appendChild(m); }
    document.body.appendChild(kutu);
    aktifKutu = kutu;
    maskotuHazirla(mas);
    if (navigator.vibrate) navigator.vibrate(o.uzgun ? [30] : [18, 40, 18]);
    if (!o.uzgun) {
      setTimeout(function () { if (mas._selam) mas._selam(); }, 650);
      setTimeout(function () {
        var r = mas.getBoundingClientRect(), k = o.kivilcim || [14, 90];
        kivilcim(r.left + r.width / 2, r.top + r.height * 0.35, k[0], k[1]);
      }, 560);
    }
    var sure = o.sure || 3000;
    setTimeout(function () { kutu.classList.add("tebrik-git"); }, sure);
    setTimeout(function () { kutu.remove(); tebrikAktif = false; aktifKutu = null; }, sure + 700);
  }

  function seriTebrigi() {
    var c = document.getElementById("combo");
    if (!c) return;
    var son = 0;
    new MutationObserver(function () {
      var b = c.querySelector("b");
      var n = b ? parseInt(b.textContent, 10) || 0 : 0;
      if (n > son && n % 3 === 0) webstersGel({
        baslik: n >= 6 ? "Olağanüstü! " + n + " doğru üst üste" : "Üst üste " + n + " doğru!",
        alt: TEBRIK_ALT[Math.floor(Math.random() * TEBRIK_ALT.length)],
        kivilcim: n >= 6 ? [22, 120] : [14, 90]
      });
      son = n;
    }).observe(c, { childList: true, characterData: true, subtree: true });
  }

  /* kusursuz ders: dersin sonunda hiç boş can yoksa madalya */
  function kusursuzDers() {
    var bb = document.getElementById("bitisBaslik");
    if (!bb) return;
    new MutationObserver(function () {
      if (bb.textContent.trim() !== "Ders tamamlandı") return;
      var c = document.getElementById("canlar");
      if (c && !c.querySelector(".bos")) webstersGel({
        baslik: "Kusursuz ders!", alt: "Tek canınızı bile yitirmediniz. Madalya sizin, efendim.",
        madalya: true, kivilcim: [30, 150], sure: 4200, bekle: true
      });
    }).observe(bb, { childList: true, characterData: true, subtree: true });
  }

  /* son can: üzülür, moral verir */
  function sonCan() {
    var c = document.getElementById("canlar");
    if (!c) return;
    var onceki = c.querySelectorAll(".dolu").length;
    new MutationObserver(function () {
      var simdi = c.querySelectorAll(".dolu").length;
      if (simdi === 1 && onceki > 1) webstersGel({ baslik: "Son canınız, efendim.", alt: "Sakin olun, bir centilmen telaş etmez.", uzgun: true });
      onceki = simdi;
    }).observe(c, { childList: true });
  }

  /* yeni kelime öğrenildi: Webster'ın balonu "artık öğrenildi" derse */
  function ogrenilenKelime() {
    var bl = document.getElementById("balon");
    if (!bl) return;
    new MutationObserver(function () {
      var m = /"([^"]+)" artık öğrenildi/.exec(bl.textContent);
      if (!m) return;
      var alt = "\"" + m[1] + "\" artık sizin, efendim.";
      if (aktifKutu) { aktifKutu.querySelector("span").textContent = alt; return; }
      webstersGel({ baslik: "Yeni kelime öğrendiniz!", alt: alt, madalya: true, kivilcim: [20, 110] });
    }).observe(bl, { childList: true, characterData: true, subtree: true });
  }

  /* günler sonra dönüş: oturumda bir kez */
  function ozlem() {
    try {
      var ad = localStorage.getItem("sw_aktif");
      if (!ad) return;
      var anahtar = "sw_son_ziyaret_" + ad, son = parseInt(localStorage.getItem(anahtar), 10);
      var ilk = !sessionStorage.getItem("sw_ozlem");
      sessionStorage.setItem("sw_ozlem", "1");
      localStorage.setItem(anahtar, String(Date.now()));
      var gun = son ? Math.floor((Date.now() - son) / 864e5) : 0;
      if (ilk && gun >= 2 && document.body.dataset.sayfa === "menu") setTimeout(function () {
        webstersGel({ baslik: gun + " gündür yoktunuz, efendim", alt: "Ağ sizsiz sessiz kaldı. Hoş geldiniz!", kivilcim: [10, 70], sure: 3800, bekle: true });
      }, 900);
    } catch (e) {}
  }

  /* kelime ağında düğüme tıklayınca kelimeyi sesli okur */
  function agdaOku() {
    var ag = document.querySelector(".ag");
    if (!ag || !window.speechSynthesis) return;
    ag.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest(".dugum")) return;
      setTimeout(function () {
        var k = document.querySelector("#agDetay .kelime");
        if (!k || !k.textContent.trim()) return;
        var u = new SpeechSynthesisUtterance(k.textContent.trim());
        u.lang = "en-GB"; u.rate = .9;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      }, 0);
    });
  }

  function sayfaHareketi() {
    seriTebrigi();
    kusursuzDers();
    sonCan();
    ogrenilenKelime();
    ozlem();
    agdaOku();
    sayilariSay();
    agiOr();
    kaydirarakGelsin();
    basariKivilcimi();
  }

  /* ---------------------------------------------------------------- başlat */
  function basla() {
    menuSimgeleri();
    sekmeBar();
    maskotlariHazirla();
    gozTakibi();
    new MutationObserver(maskotlariHazirla).observe(document.body, { childList: true, subtree: true });
    aciliş();
    if (introBitti || !html.classList.contains("intro-var")) sayfaHareketi();
    else document.addEventListener("sw-intro-bitti", sayfaHareketi, { once: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", basla);
  else basla();
})();
