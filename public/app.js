/* =========================
   app.js (copy/paste) - FIXED (NO ERRORS)
   - EmailJS: service_acxyz4x
   - Admin template: template_f4iteul
   - Client template: template_h94zf8t
   - Public key: 6GXvBVvyPKoZ6blsv
   ========================= */

(() => {
  // ---------- HELPERS ----------
  const $ = (sel) => document.querySelector(sel);

  // ---------- EMAILJS CONFIG (SINGLE SOURCE OF TRUTH) ----------
  const EMAILJS_SERVICE_ID = "service_acxyz4x";
  const EMAILJS_PUBLIC_KEY = "6GXvBVvyPKoZ6blsv";
  const EMAILJS_TEMPLATE_ADMIN = "template_f4iteul"; // mail către TrendLift
  const EMAILJS_TEMPLATE_CLIENT = "template_h94zf8t"; // mail către client (autoresponder)

  let __emailjsInited = false;

  function initEmailJS() {
    if (__emailjsInited) return true;
    if (!window.emailjs || typeof window.emailjs.init !== "function") return false;

    try {
      window.emailjs.init(EMAILJS_PUBLIC_KEY);
      __emailjsInited = true;
      return true;
    } catch (e) {
      console.error("[EmailJS] init error:", e);
      return false;
    }
  }

  // ---------- CONTACT FORM (STRICT + EMAILJS) ----------
  const form = $("#contactForm");
  const statusEl = $("#formStatus");

  function setStatus(msg, isError = false) {
    if (!statusEl) return;
    if (isError) {
      statusEl.className = "text-sm px-4 py-3 rounded-xl text-center bg-red-900/40 border border-red-500/40 text-red-300";
    } else {
      statusEl.className = "text-sm px-4 py-3 rounded-xl text-center bg-green-900/40 border border-green-500/40 text-green-300";
    }
    statusEl.textContent = msg;
  }

  function hideStatus() {
    if (!statusEl) return;
    statusEl.className = "hidden text-sm px-4 py-3 rounded-xl text-center";
    statusEl.textContent = "";
  }

  // strictețe: filtre de caractere (nu doar pattern)
  const rxNameAllowed = /[^A-Za-zĂÂÎȘȚăâîșț\s.'-]/g;
  const rxEmailSpaces = /\s+/g;
  const rxPhoneAllowed = /[^0-9+\s.-]/g; // nu permite litere
  const rxDigitsOnly = /[^\d]/g; // doar cifre
  const rxRegComAllowed = /[^A-Za-z0-9/]/g; // J12/123/2024 (fără spații)
  const rxCompanyAllowed = /[^A-Za-z0-9ĂÂÎȘȚăâîșț\s&.,'"()-]/g;

  function sanitizeInput(el, replacerRx, toLower = false) {
    if (!el) return;
    const before = el.value;
    let v = before.replace(replacerRx, "");
    if (toLower) v = v.toLowerCase();
    if (v !== before) el.value = v;
  }

  function getEntityType() {
    const checked = form?.querySelector('input[name="entityType"]:checked');
    return checked?.value || "pf";
  }

  function toggleEntityFields(type) {
    const pfWrap = document.querySelector('[data-entity="pf"]');
    const pjWrap = document.querySelector('[data-entity="pj"]');

    if (pfWrap) pfWrap.classList.toggle("hidden", type !== "pf");
    if (pjWrap) pjWrap.classList.toggle("hidden", type !== "pj");

    // PF required
    const pfName = form?.elements?.pf_name;
    if (pfName) pfName.required = type === "pf";

    // PJ required
    const pjCompany = form?.elements?.pj_company;
    const pjCui = form?.elements?.pj_cui;
    const pjReg = form?.elements?.pj_regcom;
    const pjContact = form?.elements?.pj_contact;

    if (pjCompany) pjCompany.required = type === "pj";
    if (pjCui) pjCui.required = type === "pj";
    if (pjReg) pjReg.required = type === "pj";
    if (pjContact) pjContact.required = type === "pj";

    hideStatus();
  }

  function initContactForm() {
    if (!form) return;

    // anti-bot timing (hidden input id="formStarted")
    const started = form.querySelector("#formStarted");
    if (started) started.value = String(Date.now());

    // init toggle
    toggleEntityFields(getEntityType());

    // radio change
    form.querySelectorAll('input[name="entityType"]').forEach((r) => {
      r.addEventListener("change", () => toggleEntityFields(getEntityType()));
    });

    // elements
    const pfName = form.elements.pf_name;
    const pjCompany = form.elements.pj_company;
    const pjCui = form.elements.pj_cui;
    const pjReg = form.elements.pj_regcom;
    const pjContact = form.elements.pj_contact;

    const email = form.elements.email;
    const phone = form.elements.phone;

    // PF name / PJ contact: doar litere
    [pfName, pjContact].forEach((el) => {
      if (!el) return;
      el.addEventListener("input", () => sanitizeInput(el, rxNameAllowed, false));
      el.addEventListener("blur", () => (el.value = el.value.trim()));
    });

    // Company name: caractere uzuale
    if (pjCompany) {
      pjCompany.addEventListener("input", () =>
        sanitizeInput(pjCompany, rxCompanyAllowed, false)
      );
      pjCompany.addEventListener("blur", () => (pjCompany.value = pjCompany.value.trim()));
    }

    // CUI: doar cifre
    if (pjCui) {
      pjCui.addEventListener("input", () => sanitizeInput(pjCui, rxDigitsOnly, false));
    }

    // RegCom: fără spații, doar A-Z 0-9 /
    if (pjReg) {
      pjReg.addEventListener("input", () => {
        sanitizeInput(pjReg, rxRegComAllowed, false);
        pjReg.value = pjReg.value.toUpperCase();
      });
      pjReg.addEventListener("blur", () => (pjReg.value = pjReg.value.trim().toUpperCase()));
    }

    // Email: fără spații + lowercase
    if (email) {
      email.addEventListener("input", () => {
        email.value = email.value.replace(rxEmailSpaces, "").toLowerCase();
      });
      email.addEventListener("blur", () => (email.value = email.value.trim().toLowerCase()));
    }

    // Telefon: nu permite litere
    if (phone) {
      phone.addEventListener("input", () => sanitizeInput(phone, rxPhoneAllowed, false));
      phone.addEventListener("blur", () => (phone.value = phone.value.trim()));
    }

    // clear status on typing
    form.addEventListener("input", hideStatus);

    // submit
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form) return;

      // Honeypot anti-spam (input name="website")
      const hp = form.elements.website;
      if (hp && String(hp.value || "").trim().length > 0) {
        setStatus("Mulțumim! Mesajul tău a fost trimis.", false);
        form.reset();
        toggleEntityFields("pf");
        return;
      }

      // Anti-bot timing: < 3s => blocăm
      const startedVal = Number(started?.value || 0);
      if (startedVal && Date.now() - startedVal < 3000) {
        setStatus("Te rugăm încearcă din nou (verificare anti-spam).", true);
        return;
      }

      // HTML5 validation
      if (!form.checkValidity()) {
        form.reportValidity();
        setStatus("Te rugăm verifică și completează corect câmpurile.", true);
        return;
      }

      // extra strict checks
      const type = getEntityType();
      const emailVal = String(form.elements.email?.value || "").trim().toLowerCase();
      const phoneVal = String(form.elements.phone?.value || "").trim();
      const msgVal = String(form.elements.message?.value || "").trim();

      const clientName =
        type === "pf"
          ? String(form.elements.pf_name?.value || "").trim()
          : String(form.elements.pj_contact?.value || "").trim();

      if (!/^[A-Za-zĂÂÎȘȚăâîșț\s.'-]{2,60}$/.test(clientName)) {
        setStatus("Numele trebuie să conțină doar litere și spații (minim 2 caractere).", true);
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
        setStatus('Email invalid. Exemplu corect: "exemplu@mail.com".', true);
        return;
      }

      if (!/^\+?4?0\s?7\d{2}[\s.-]?\d{3}[\s.-]?\d{3}$/.test(phoneVal)) {
        setStatus("Telefon invalid. Exemplu: +40 770 804 419", true);
        return;
      }

      if (msgVal.length < 20) {
        setStatus("Mesajul trebuie să aibă minim 20 de caractere.", true);
        return;
      }

      if (type === "pj") {
        const cuiVal = String(form.elements.pj_cui?.value || "").trim();
        const regVal = String(form.elements.pj_regcom?.value || "").trim().toUpperCase();

        if (!/^\d{2,10}$/.test(cuiVal)) {
          setStatus("CUI trebuie să conțină doar cifre (2–10).", true);
          return;
        }

        if (!/^[A-Za-z]\d{1,2}\/\d{1,6}\/\d{4}$/.test(regVal)) {
          setStatus("Nr. Reg. Comerțului invalid. Exemplu: J12/123/2024", true);
          return;
        }
      }

      // EmailJS init
      const ok = initEmailJS();
      if (!ok) {
        setStatus("EmailJS nu este încărcat. Verifică script-ul EmailJS din index.html.", true);
        return;
      }

      const now = new Date();
      const dateStr = now.toLocaleString("ro-RO", {
        dateStyle: "medium",
        timeStyle: "short",
      });

      const subjectVal = String(form.elements.subject?.value || "Cerere ofertă").trim();

     const payload = {
  // ✅ pentru template (admin + client)
  entity_type: type === "pf" ? "Persoană fizică" : "Persoană juridică",
  client_name: clientName,

  // ✅ recipient client (folosește {{to_email}} în template client)
  to_email: emailVal,

  // ✅ reply-to (pentru răspuns rapid din inbox)
  reply_to: emailVal,

  // aliasuri pentru template-ul auto-reply ({{email}}, {{name}}, {{title}})
  email: emailVal,
  name: clientName,
  title: subjectVal,

  phone: phoneVal,
  subject: subjectVal,
  message: msgVal,
  date: dateStr,

  // PJ (goale la PF)
  company_name: String(form.elements.pj_company?.value || "").trim(),
  company_cui: String(form.elements.pj_cui?.value || "").trim(),
  company_reg: String(form.elements.pj_regcom?.value || "").trim().toUpperCase(),

  support_phone: "+40 770 804 419",
};


      try {
        setStatus("Se trimite mesajul…", false);

        // 1) mail către tine (admin)
        await window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ADMIN, payload);

        // 2) mail către client (autoresponder)
        // Dacă în EmailJS ai setat deja "Autoresponse", și primește dublu,
        // comentează linia de mai jos.
        try {
          await window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_CLIENT, payload);
        } catch (autoErr) {
          console.warn("[EmailJS] autoresponder failed (admin mail was sent):", autoErr);
        }

        setStatus("Mulțumim! Mesajul a fost trimis. Vei primi confirmare pe email.", false);

        form.reset();
        toggleEntityFields("pf");
        if (started) started.value = String(Date.now());
      } catch (err) {
        console.error("[EmailJS] send error:", err);
        setStatus("Eroare la trimitere. Încearcă din nou sau scrie-ne direct pe email.", true);
        if (started) started.value = String(Date.now());
      }
    });
  }

  initContactForm();

  // ---------- DATA MODAL ----------
  // IMPORTANT: acum folosim "youtube" (link) în loc de "video" (mp4)

  function ytThumb(id) {
    // încearcă maxres, dacă nu există, cade pe sd/hq automat cu onerror (mai jos)
    return `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  }

  function thumbFallback(imgEl, id) {
    // maxres -> sd -> hq
    const src = imgEl.getAttribute("src") || "";
    if (src.includes("maxresdefault")) {
      imgEl.src = `https://i.ytimg.com/vi/${id}/sddefault.jpg`;
    } else if (src.includes("sddefault")) {
      imgEl.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    }
  }

  // Expunem ca să meargă onerror="thumbFallback(...)"
  window.thumbFallback = thumbFallback;

  const projectData = {
    // RECLAME
    p1: {
      title: "Dash-Out — Spot Comercial",
      long: "Reclamă profesională pentru startup digital. Dash-Out are la bază activități în aer liber: explorări, drumeții, restaurante etc. Am transformat viziunea clientului într-o reclamă modernă.",
      locations: "—",
      actors: "Actori (spot) • (detalii la cerere)",
      client: "Dash-Out",
      deliverables: "1x spot principal (16:9) + cutdowns / assets campanie",
      year: "2024",
      tags: ["Commercial", "Digital", "Cinematic"],
      aspect: "wide",
      youtube: "https://youtu.be/6D5p-1RLIOM",
    },
    p2: {
      title: "QuixIT — Spot Comercial",
      long: "Reclamă pentru o aplicație de închirieri & trading de obiecte (casnice, electronice, sport, auto etc.). Producție cu locație, actori și scenariu amuzant.",
      locations: "—",
      actors: "Actori (spot) • (detalii la cerere)",
      client: "QuixIT",
      deliverables: "1x spot principal (16:9) + versiuni pentru campanii",
      year: "2024",
      tags: ["Commercial", "Story", "Actors"],
      aspect: "wide",
      youtube: "https://youtu.be/UKWQM3v2gg4",
    },
    p3: {
      title: "Țesături Transilvănene — Fabrică Textile",
      long: "Reclamă pentru fabrica de textile din Mediaș, Țesături Transilvănene. Am urmărit să transmitem povestea din interiorul fabricii: proces, oameni, tradiție și calitate.",
      locations: "Mediaș",
      actors: "Personal fabrică (documentare)",
      client: "Țesături Transilvănene",
      deliverables: "1x spot principal (16:9) + cutdowns/Reels (pachet)",
      year: "2024",
      tags: ["Commercial", "Factory", "Story"],
      aspect: "wide",
      youtube: "https://youtu.be/OO0Oy9CbsAA",
    },

    // MUSIC VIDEO
    mv1: {
      title: "Cyrcle Right — Music Video",
      long: "Experiență memorabilă de filmare. Am filmat în zone rurale în mai multe zile pentru a folosi locații și ținute diferite și pentru un storytelling vizual coerent.",
      locations: "Zone rurale (RO)",
      actors: "Trupă / cast",
      client: "Cyrcle Right",
      deliverables: "1x Music Video (16:9) + teasere (opțional)",
      year: "2024",
      tags: ["Music Video", "Cinematic", "Story"],
      aspect: "wide",
      youtube: "https://www.youtube.com/watch?v=t094ZKl3Q1Y",
    },

    mv2: {
      title: "Cyrcle Right — Ceva Bun (Animated Music Video)",
      long: "Music video animat pentru piesa \"Ceva Bun\" de la Cyrcle Right. Vizual unic, creat integral prin animație.",
      locations: "—",
      actors: "—",
      client: "Cyrcle Right",
      deliverables: "1x Animated Music Video (16:9)",
      year: "2024",
      tags: ["Music Video", "Animation", "Creative"],
      aspect: "wide",
      youtube: "https://youtu.be/_URpMDmJBgc",
    },

    // SOCIAL (Reels / Shorts)
    s0: {
      title: "TrendLift — Reclama Servicii",
      long: "Reclama de brand TrendLift realizata integral prin animatie 3D in After Effects. Prezentam calitatea si serviciile noastre printr-un visual cinematic creat de la zero.",
      locations: "--",
      actors: "--",
      client: "TrendLift (self-promo)",
      deliverables: "1x Reel 9:16 • Animatie 3D After Effects",
      year: "2025",
      tags: ["TrendLift", "3D", "Animation", "Self-promo"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/Uyt8wKeGG1Y",
    },
    s7: {
      title: "Hatrick Grill Cafe — Lava Cake",
      long: "Reel de promo pentru desertul Lava Cake de la Hatrick Grill Cafe. Focus pe textura produsului, prezentare apetisanta si ritm rapid.",
      locations: "Cluj-Napoca",
      actors: "--",
      client: "Hatrick Grill Cafe",
      deliverables: "1x Reel 9:16",
      year: "2025",
      tags: ["Food", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/_kytOaQdhTs",
    },
    s8: {
      title: "Hatrick Grill Cafe — Bar Promo",
      long: "Reel de promo pentru partea de bar a Hatrick Grill Cafe. Atmosfera, bauturi, prezentare dinamica.",
      locations: "Cluj-Napoca",
      actors: "--",
      client: "Hatrick Grill Cafe",
      deliverables: "1x Reel 9:16",
      year: "2025",
      tags: ["Food", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/lG-PNS-fitk",
    },
    s9: {
      title: "Hatrick Grill Cafe — Bar Promo 2",
      long: "Al doilea reel de promo pentru bar-ul Hatrick Grill Cafe. Atmosfera de seara, cocktail-uri, vibe.",
      locations: "Cluj-Napoca",
      actors: "--",
      client: "Hatrick Grill Cafe",
      deliverables: "1x Reel 9:16",
      year: "2025",
      tags: ["Food", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/1ytSM32gG8w",
    },
    s1: {
      title: "E.ON România — Casa Irisz (Covasna)",
      long: "Activitate caritabilă pentru centrul de zi Casa Irisz (Irisz Haz) din Covasna, care găzduiește persoane cu dizabilități. Obiectiv: pregătirea mesei și reabilitarea unor zone ale centrului. Am surprins momentele integral, cu focus pe emoție, impact și poveste.",
      locations: "Covasna",
      actors: "Echipă voluntari • beneficiari (context)",
      client: "E.ON România",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Social", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/FHxFj04c_IU",
    },
    s2: {
      title: "Wildcabin Panoramic Mărișel — Halloween Promo",
      long: "Unul dintre cele 5 promo-uri gândite special pentru închirierea cabanei de Halloween. Al 3-lea scenariu din serie: dialog + indicații scenice și coordonare regizorală a actorului.",
      locations: "Mărișel, Cluj",
      actors: "Actor (promo) • (detalii la cerere)",
      client: "Wildcabin Panoramic Mărișel",
      deliverables: "1x Reel 9:16 (serie de 5)",
      year: "2024",
      tags: ["Reel", "Script", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/DDviLorpjBE",
    },
    s3: {
      title: "ACS Rugby Cluj Junior — Baby Rugby",
      long: "Promo pentru ACS Rugby Cluj Junior, cu focus pe baby sport & baby rugby. În centrul materialului: Radu (junior) povestește despre experiența lui de 3 ani la antrenamente.",
      locations: "Cluj",
      actors: "Radu (junior) • copii",
      client: "ACS Rugby Cluj Junior",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Reel", "Kids", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/x5MRVAr75mQ",
    },
    s4: {
      title: "LovMonkey — Streetwear Brand (Timișoara)",
      long: "Reclamă pentru brand independent de haine. Material cu outfit-uri/hanorace prezentate, ritm rapid și framing clar de produs.",
      locations: "Timișoara",
      actors: "Model (în material) • (detalii la cerere)",
      client: "LovMonkey",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Reel", "Fashion", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/4lBhKx7xd64",
    },
    s5: {
      title: "Rugby U Cluj — Prezentare Echipament Nou",
      long: "Prezentarea noului echipament sportiv. Căpitanul echipei a făcut o demonstrație pe teren, iar noi am ales unghiurile potrivite pentru a evidenția echipamentul.",
      locations: "Cluj",
      actors: "Căpitan + jucători",
      client: "Rugby U Cluj",
      deliverables: "1x Reel 9:16",
      year: "2023",
      tags: ["Reel", "Sport", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/jMhAJvW66tE",
    },
    s6: {
      title: "dOpe Barbershop — Promo",
      long: "Unul dintre cele 10 videoclipuri de promovare pentru dOpe Barbershop — frizerie locală în Hunedoara. Stil fresh, montaj rapid, cadre curate și accent pe identitatea brandului.",
      locations: "Hunedoara",
      actors: "Barberi + client (în material)",
      client: "dOpe Barbershop",
      deliverables: "1x Reel 9:16 (serie de 10)",
      year: "2023",
      tags: ["Reel", "Local", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/IZHfI_f-c60",
    },

    // PLACEHOLDERS pentru pachete
    dash_r1: {
      title: "Dash-Out — Reel 1 (Cutdown)",
      long: "Cutdown 9:16 din pachetul Dash-Out.",
      locations: "—",
      actors: "—",
      client: "Dash-Out",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Dash-Out", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/eFG3Knrt9oE",
    },
    dash_r2: {
      title: "Dash-Out — Reel 2 (Cutdown)",
      long: "Cutdown 9:16 din pachetul Dash-Out.",
      locations: "—",
      actors: "—",
      client: "Dash-Out",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Dash-Out", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/M-tqqleNIjM",
    },
    tes_r1: {
      title: "Țesături Transilvănene — Reel 1 (Cutdown)",
      long: "Cutdown 9:16 din pachetul Țesături Transilvănene.",
      locations: "Mediaș",
      actors: "—",
      client: "Țesături Transilvănene",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Factory", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/_8Pgfr26aDA",
    },
    tes_r2: {
      title: "Țesături Transilvănene — Reel 2 (Cutdown)",
      long: "Cutdown 9:16 din pachetul Țesături Transilvănene.",
      locations: "Mediaș",
      actors: "—",
      client: "Țesături Transilvănene",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Factory", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/cEMvlSaFwxE",
    },
  };

  // Proiecte extra pentru butonul „Vezi mai multe”
  const extraProjects = [
    // dacă vrei, le migrăm și pe astea la YouTube ulterior
  ];

  let __scrollY = 0;

  function lockScroll(lock) {
    if (lock) {
      __scrollY = window.scrollY || 0;
      document.body.style.position = "fixed";
      document.body.style.top = `-${__scrollY}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
    } else {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      window.scrollTo(0, __scrollY);
    }
  }

  function setText(el, value) {
    if (!el) return;
    el.textContent = value || "—";
  }

  function renderTags(tags = []) {
    const modalTags = $("#modalTags");
    if (!modalTags) return;
    modalTags.innerHTML = "";
    tags.forEach((t) => {
      const chip = document.createElement("span");
      chip.textContent = t;
      modalTags.appendChild(chip);
    });
  }

  // YouTube helpers (Shorts + watch + youtu.be)
  function getYouTubeId(url = "") {
    const shorts = url.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/);
    if (shorts?.[1]) return shorts[1];

    const watch = url.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
    if (watch?.[1]) return watch[1];

    const short = url.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
    if (short?.[1]) return short[1];

    const emb = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/);
    if (emb?.[1]) return emb[1];

    return "";
  }

  function buildEmbedUrl(url, { autoplay = true } = {}) {
    const id = getYouTubeId(url);
    if (!id) return "";
    const params = new URLSearchParams({
      autoplay: autoplay ? "1" : "0",
      mute: "0",
      rel: "0",
      modestbranding: "1",
      playsinline: "1",
    });
    return `https://www.youtube.com/embed/${id}?${params.toString()}`;
  }

  // ---------- REEL CAROUSEL ----------
  function initReelCarousel() {
    const track = document.getElementById("reelTrack");
    const prevBtn = document.getElementById("reelPrev");
    const nextBtn = document.getElementById("reelNext");
    if (!track || !prevBtn || !nextBtn) return;

    let offset = 0;

    function getStep() {
      const item = track.querySelector(".reel-carousel__item");
      if (!item) return 200;
      return item.offsetWidth + 16; // width + gap
    }

    function getMaxOffset() {
      const carousel = document.getElementById("reelCarousel");
      if (!carousel) return 0;
      return Math.max(0, track.scrollWidth - carousel.offsetWidth);
    }

    function updateButtons() {
      prevBtn.disabled = offset <= 0;
      nextBtn.disabled = offset >= getMaxOffset();
    }

    function slide(dir) {
      const step = getStep();
      const max = getMaxOffset();
      offset = Math.max(0, Math.min(max, offset + step * dir));
      track.style.transform = "translateX(-" + offset + "px)";
      updateButtons();
    }

    prevBtn.addEventListener("click", function() { slide(-1); });
    nextBtn.addEventListener("click", function() { slide(1); });

    // swipe support
    let startX = 0;
    let isDragging = false;

    track.addEventListener("touchstart", function(e) {
      const t = e.touches && e.touches[0];
      if (!t) return;
      isDragging = true;
      startX = t.clientX;
    }, { passive: true });

    track.addEventListener("touchend", function(e) {
      if (!isDragging) return;
      isDragging = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      var dx = t.clientX - startX;
      if (dx < -35) slide(1);
      if (dx > 35) slide(-1);
    }, { passive: true });

    // recalculate on resize
    window.addEventListener("resize", function() {
      offset = Math.min(offset, getMaxOffset());
      track.style.transform = "translateX(-" + offset + "px)";
      updateButtons();
    });

    updateButtons();
  }

  initReelCarousel();

  // ---------- SMOOTH SCROLL ----------
  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- PRICING → CONTACT AUTOFILL ----------
  const pricingMessages = {
    standard: {
      subject: "Pachet Standard — Social Media Content",
      message: "Bună! Sunt interesat/ă de Pachetul Standard (10 Reels/lună). Aș vrea mai multe detalii despre proces și disponibilitate.",
    },
    premium: {
      subject: "Pachet Premium — Producție Completă",
      message: "Bună! Sunt interesat/ă de Pachetul Premium (25 Reels/lună, filmare profesională + VFX). Aș vrea să discutăm detaliile.",
    },
    custom: {
      subject: "Pachet Custom — Cerere personalizată",
      message: "Bună! Am nevoie de un pachet personalizat. Iată pe scurt ce am în vedere:\n\n",
    },
  };

  function selectPricing(plan) {
    const data = pricingMessages[plan];
    if (!data) return;

    const subjectField = form?.elements?.subject;
    const messageField = form?.elements?.message;

    if (subjectField) subjectField.value = data.subject;
    if (messageField) {
      messageField.value = data.message;
      messageField.focus();
    }

    scrollToSection("contact");
  }

  // expunem pentru onclick din HTML
  window.scrollToSection = scrollToSection;
  window.scrollToTop = scrollToTop;
  window.selectPricing = selectPricing;

  // ---------- MOBILE MENU ----------
  const menuBtn = $("#menuBtn");
  const mobileMenu = $("#mobileMenu");

  function openMobileMenu() {
    if (!mobileMenu) return;
    mobileMenu.classList.remove("modal-hidden");
    menuBtn?.setAttribute("aria-expanded", "true");
  }

  function closeMobileMenu() {
    if (!mobileMenu) return;
    mobileMenu.classList.add("modal-hidden");
    menuBtn?.setAttribute("aria-expanded", "false");
  }

  window.closeMobileMenu = closeMobileMenu;

  menuBtn?.addEventListener("click", () => {
    if (!mobileMenu) return;
    const isOpen = !mobileMenu.classList.contains("modal-hidden");
    if (isOpen) closeMobileMenu();
    else openMobileMenu();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth >= 768) closeMobileMenu();
  });

  // ---------- VIDEO MODAL ----------
  const videoModal = $("#videoModal");
  const videoBackdrop = $("#videoBackdrop");
  const closeModalBtn = $("#closeModalBtn");

  const videoTitle = $("#videoTitle");
  const videoLongDesc = $("#videoLongDesc");
  const videoLocations = $("#videoLocations");
  const videoActors = $("#videoActors");
  const videoClient = $("#videoClient");
  const videoDeliverables = $("#videoDeliverables");
  const videoYear = $("#videoYear");

  // iframe player
  const modalPlayer = $("#modalPlayer");

  // IMPORTANT: scroll container pentru modal (nu body!)
  const modalWrap = videoModal?.querySelector(".modal-wrap");
  const modalBody = videoModal?.querySelector(".modal-body");

  let __lastFocusEl = null;

  function openVideoModal(projectId) {
    const data = projectData[projectId];
    if (!data) return;

    __lastFocusEl = document.activeElement;

    // vertical / wide toggle (CSS decide aspect)
    videoModal.classList.toggle("is-vertical", data.aspect === "vertical");

    if (videoTitle) videoTitle.textContent = data.title || "Proiect";
    setText(videoLongDesc, data.long);
    setText(videoLocations, data.locations);
    setText(videoActors, data.actors);
    setText(videoClient, data.client);
    setText(videoDeliverables, data.deliverables);
    setText(videoYear, data.year);

    renderTags(data.tags || []);

    // reset scroll
    if (modalWrap) modalWrap.scrollTop = 0;
    if (modalBody) modalBody.scrollTop = 0;

    // set youtube embed
    const embedUrl = buildEmbedUrl(data.youtube, { autoplay: true });
    if (modalPlayer) modalPlayer.src = embedUrl;

    // show modal + lock background
    videoModal?.classList.remove("modal-hidden");
    lockScroll(true);

    // focus close
    closeModalBtn?.focus({ preventScroll: true });
  }

  function closeVideoModal() {
    videoModal?.classList.add("modal-hidden");

    // stop playback
    if (modalPlayer) modalPlayer.src = "";

    lockScroll(false);
    videoModal?.classList.remove("is-vertical");

    if (__lastFocusEl && typeof __lastFocusEl.focus === "function") {
      __lastFocusEl.focus({ preventScroll: true });
    }
    __lastFocusEl = null;
  }

  window.openVideoModal = openVideoModal;

  videoBackdrop?.addEventListener("click", closeVideoModal);
  closeModalBtn?.addEventListener("click", closeVideoModal);

  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      videoModal &&
      !videoModal.classList.contains("modal-hidden")
    ) {
      closeVideoModal();
    }
  });

  // ---------- LOAD MORE PROJECTS ----------
  let loadIndex = 0;

  function createProjectCard(p, delay = 0) {
    const card = document.createElement("div");
    card.className = "project-card bg-tl-gray rounded-lg overflow-hidden animate-slide-up";
    if (delay) card.style.animationDelay = `${delay}s`;

    card.innerHTML = `
      <div class="relative overflow-hidden">
        <img src="${p.img}" alt="${p.title}" class="w-full h-64 object-cover project-image" loading="lazy">
        <div class="absolute inset-0 bg-black/55 opacity-0 hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <button class="play-button" aria-label="Redă ${p.title}">
            <i class="fas fa-play text-white text-xl"></i>
          </button>
        </div>
      </div>
      <div class="p-6">
        <h3 class="text-xl font-bold mb-2">${p.title}</h3>
        <p class="text-gray-400 text-sm mb-4">${p.short}</p>
        <div class="flex justify-between items-center">
          <span class="text-tl-orange text-sm font-semibold">${p.category}</span>
          <span class="text-gray-500 text-sm">${p.year}</span>
        </div>
      </div>
    `;

    card.querySelector("button")?.addEventListener("click", () => openVideoModal(p.id));
    return card;
  }

  function loadMoreProjects() {
    const grid = $("#projectsGrid");
    const btn = $("#loadMoreBtn");
    if (!grid || !btn) return;

    const chunk = extraProjects.slice(loadIndex, loadIndex + 3);

    chunk.forEach((p, idx) => {
      projectData[p.id] = {
        title: p.title,
        short: p.short,
        long: p.long,
        locations: p.locations,
        actors: p.actors,
        client: p.client,
        deliverables: p.deliverables,
        year: p.year,
        tags: p.tags,
        aspect: p.aspect || "wide",
        youtube: p.youtube || "",
      };

      grid.appendChild(createProjectCard(p, 0.05 * idx));
    });

    loadIndex += chunk.length;

    if (loadIndex >= extraProjects.length) {
      btn.textContent = "NU MAI SUNT PROIECTE";
      btn.disabled = true;
      btn.classList.add("opacity-50", "cursor-not-allowed");
    }
  }

  window.loadMoreProjects = loadMoreProjects;

  // ---------- FOOTER YEAR ----------
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ---------- LEGAL MODAL + COOKIES ----------
  const legalModal = document.getElementById("legalModal");
  const legalTitle = document.getElementById("legalTitle");
  const legalContent = document.getElementById("legalContent");

  const legalTexts = {
    terms: {
      title: "Termeni și Condiții",
      html: `
        <p><b>1. Obiect</b> — TrendLift prestează servicii de producție video, post-producție, conținut pentru Social Media și servicii conexe (design grafic / web).</p>
        <p><b>2. Ofertă & contractare</b> — Detaliile (brief, livrabile, termene, buget) se stabilesc prin ofertă și/sau contract. Orice modificări ulterioare pot implica costuri și termene suplimentare.</p>
        <p><b>3. Drepturi de autor</b> — Materialele livrate pot include elemente licențiate (muzică, fonturi, stock). Utilizarea se face conform licențelor. Drepturile finale se stabilesc contractual.</p>
        <p><b>4. Revizii</b> — Numărul de revizii și ce înseamnă „revizie” se stabilesc în ofertă/contract. Modificările care schimbă direcția/brief-ul pot fi tarifate separat.</p>
        <p><b>5. Plăți</b> — Avansul, tranșele și termenul de plată se stabilesc contractual. Neplata poate duce la suspendarea livrării.</p>
        <p><b>6. Limitări</b> — Nu garantăm rezultate de marketing (vizualizări/vânzări) fără un pachet de strategie/media buying; oferim producția și optimizarea livrabilelor.</p>
        <p><b>7. Contact</b> — Pentru întrebări, folosește secțiunea Contact sau email.</p>
        <p class="text-gray-400 text-sm mt-4">Acest document este informativ și nu înlocuiește contractul semnat.</p>
      `,
    },
    privacy: {
      title: "Politica de Confidențialitate",
      html: `
        <p><b>Date colectate</b> — prin formular: nume, email, telefon, subiect (opțional) și mesaj.</p>
        <p><b>Scop</b> — pentru a răspunde solicitărilor, a trimite oferte și a comunica despre proiect.</p>
        <p><b>Temei</b> — consimțământ (când completezi formularul) și interes legitim pentru comunicarea comercială solicitată.</p>
        <p><b>Stocare</b> — păstrăm datele strict cât este necesar pentru comunicare și/sau derulare contractuală.</p>
        <p><b>Drepturi</b> — acces, rectificare, ștergere, restricționare, opoziție, portabilitate, retragerea consimțământului.</p>
        <p><b>Contact</b> — pentru solicitări privind datele: <a class="underline hover:text-tl-orange" href="mailto:contact@trendlift.marketing">contact@trendlift.marketing</a>.</p>
      `,
    },
    cookies: {
      title: "Politica de Cookies",
      html: `
        <p>Folosim cookies pentru funcționalități esențiale și pentru a îmbunătăți experiența. Unele cookies pot fi setate de servicii terțe (ex: analytics), doar dacă sunt activate.</p>
        <p><b>Tipuri</b>: esențiale (necesare), preferințe (ex: consimțământ), statistice (ex: măsurare trafic).</p>
        <p><b>Control</b>: poți accepta/respinge din banner, iar din browser poți șterge cookies oricând.</p>
      `,
    },
  };

  function openLegalModal(type) {
    if (!legalModal || !legalContent || !legalTitle) return;
    const data = legalTexts[type] || legalTexts.terms;
    legalTitle.textContent = data.title;
    legalContent.innerHTML = data.html;
    legalModal.classList.remove("modal-hidden");
    document.body.classList.add("modal-open");
  }

  function closeLegalModal() {
    if (!legalModal) return;
    legalModal.classList.add("modal-hidden");
    document.body.classList.remove("modal-open");
  }

  window.openLegalModal = openLegalModal;
  window.closeLegalModal = closeLegalModal;

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && legalModal && !legalModal.classList.contains("modal-hidden")) {
      closeLegalModal();
    }
  });

  // Cookies banner
  const cookieBanner = document.getElementById("cookieBanner");
  const COOKIE_KEY = "tl_cookie_consent"; // accepted | declined

  function showCookieBanner() {
    if (!cookieBanner) return;
    cookieBanner.classList.remove("cookie-hidden");
  }
  function hideCookieBanner() {
    if (!cookieBanner) return;
    cookieBanner.classList.add("cookie-hidden");
  }

  function acceptCookies() {
    localStorage.setItem(COOKIE_KEY, "accepted");
    hideCookieBanner();
  }
  function declineCookies() {
    localStorage.setItem(COOKIE_KEY, "declined");
    hideCookieBanner();
  }

  window.acceptCookies = acceptCookies;
  window.declineCookies = declineCookies;

  try {
    const consent = localStorage.getItem(COOKIE_KEY);
    if (!consent) showCookieBanner();
  } catch (e) {}

  // IMPORTANT:
  // Am eliminat handler-ul vechi "demo submit" ca să nu trimită de 2 ori.
  // Formularul e gestionat DOAR în initContactForm().

  // ============================
  // HERO GEOMETRIC BACKGROUND
  // ============================

  function initHeroShapes() {
    const canvas = document.getElementById("heroShapes");
    const hero = document.getElementById("acasa");
    if (!canvas || !hero) return;

    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const brand = {
      purple: "#7853a0",
      orange: "#d88f1d",
      white: "#ffffff",
    };

    const colors = [
      { hex: brand.purple, fillA: 0.28, strokeA: 0.44 },
      { hex: brand.orange, fillA: 0.24, strokeA: 0.40 },
      { hex: brand.white, fillA: 0.11, strokeA: 0.18 },
    ];

    const state = {
      dpr: 1,
      w: 0,
      h: 0,
      raf: 0,
      running: true,
      shapes: [],
      lastT: performance.now(),
    };

    const rand = (min, max) => min + Math.random() * (max - min);
    const pick = (arr) => arr[(Math.random() * arr.length) | 0];

    function hexToRgba(hex, a) {
      const h = hex.replace("#", "").trim();
      const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
      const n = parseInt(full, 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return `rgba(${r},${g},${b},${a})`;
    }

    function resize() {
      const rect = hero.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      state.dpr = dpr;
      state.w = Math.max(1, Math.floor(rect.width));
      state.h = Math.max(1, Math.floor(rect.height));

      canvas.width = Math.floor(state.w * dpr);
      canvas.height = Math.floor(state.h * dpr);
      canvas.style.width = `${state.w}px`;
      canvas.style.height = `${state.h}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function roundedRectPath(x, y, w, h, r) {
      const rr = Math.max(0, Math.min(r, Math.min(w, h) * 0.5));
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    // Icon types: Adobe apps + film tools
    const ICON_TYPES = ["premiere", "aftereffects", "photoshop", "audition", "camera", "scissors", "filmstrip"];

    function spawnShape() {
      const type = pick(ICON_TYPES);
      const c = pick(colors);

      const base = Math.min(state.w, state.h);
      const size = rand(base * 0.05, base * 0.13);

      const dir = pick(["SE", "NE", "SW", "NW"]);
      const margin = Math.max(state.w, state.h) * 0.25;
      const speed = rand(25, 65);
      const diag = speed / Math.sqrt(2);

      let x, y, vx, vy;
      if (dir === "SE") { x = rand(-margin, state.w * 0.25); y = rand(-margin, state.h * 0.25); vx = +diag; vy = +diag; }
      else if (dir === "NE") { x = rand(-margin, state.w * 0.25); y = rand(state.h * 0.75, state.h + margin); vx = +diag; vy = -diag; }
      else if (dir === "SW") { x = rand(state.w * 0.75, state.w + margin); y = rand(-margin, state.h * 0.25); vx = -diag; vy = +diag; }
      else { x = rand(state.w * 0.75, state.w + margin); y = rand(state.h * 0.75, state.h + margin); vx = -diag; vy = -diag; }

      return {
        type, x, y, size,
        vx, vy,
        rot: rand(-0.5, 0.5),
        vr: rand(-0.18, 0.18),
        alpha: rand(0.18, 0.38),
        color: c.hex,
        blur: rand(0.5, 1.8),
      };
    }

    function populate() {
      const area = state.w * state.h;
      const count = Math.max(12, Math.min(26, Math.round(area / 52000)));
      state.shapes = Array.from({ length: count }, () => spawnShape());
    }

    function drawIcon(s) {
      const { type, size: sz, alpha, color } = s;
      const h = sz;

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = alpha;
      ctx.shadowColor = "rgba(0,0,0,0.4)";
      ctx.shadowBlur = 16 + s.blur * 10;
      ctx.shadowOffsetY = 6;

      const r = h * 0.18; // corner radius for adobe tiles

      function adobeTile(bg, letter, letterColor) {
        const hw = h * 0.5;
        // rounded rect background
        roundedRectPath(-hw, -hw, h, h, r);
        ctx.fillStyle = bg;
        ctx.fill();
        // letter
        ctx.shadowBlur = 0;
        ctx.fillStyle = letterColor || "#ffffff";
        ctx.font = `900 ${h * 0.52}px Arial Black, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(letter, 0, h * 0.04);
      }

      if (type === "premiere") {
        adobeTile("#00005b", "Pr", "#9999ff");

      } else if (type === "aftereffects") {
        adobeTile("#00005b", "Ae", "#9999ff");

      } else if (type === "photoshop") {
        adobeTile("#001e36", "Ps", "#4fccff");

      } else if (type === "audition") {
        adobeTile("#00202e", "Au", "#00e4bb");

      } else if (type === "camera") {
        // Camera body
        ctx.strokeStyle = color;
        ctx.lineWidth = h * 0.06;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        // body rect
        const bw = h * 0.9, bh = h * 0.6;
        roundedRectPath(-bw * 0.5, -bh * 0.5 + h * 0.05, bw, bh, h * 0.1);
        ctx.stroke();
        // lens circle
        ctx.beginPath();
        ctx.arc(0, h * 0.05, h * 0.2, 0, Math.PI * 2);
        ctx.stroke();
        // viewfinder bump
        roundedRectPath(-h * 0.12, -bh * 0.5 - h * 0.12, h * 0.24, h * 0.14, h * 0.04);
        ctx.stroke();

      } else if (type === "scissors") {
        ctx.strokeStyle = color;
        ctx.lineWidth = h * 0.07;
        ctx.lineCap = "round";
        // blade 1
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-h * 0.38, -h * 0.42);
        ctx.stroke();
        // blade 2
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(h * 0.38, -h * 0.42);
        ctx.stroke();
        // handle circles
        ctx.beginPath();
        ctx.arc(-h * 0.22, h * 0.28, h * 0.14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(h * 0.22, h * 0.28, h * 0.14, 0, Math.PI * 2);
        ctx.stroke();
        // connecting lines to handles
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-h * 0.12, h * 0.16);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(h * 0.12, h * 0.16);
        ctx.stroke();

      } else if (type === "blade") {
        // razor / edit blade
        ctx.strokeStyle = color;
        ctx.fillStyle = hexToRgba(color, 0.15);
        ctx.lineWidth = h * 0.05;
        ctx.lineJoin = "round";
        // blade shape: long thin parallelogram
        ctx.beginPath();
        ctx.moveTo(-h * 0.45, -h * 0.12);
        ctx.lineTo(h * 0.45, -h * 0.12);
        ctx.lineTo(h * 0.3, h * 0.12);
        ctx.lineTo(-h * 0.45, h * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // cutting edge line
        ctx.strokeStyle = color;
        ctx.lineWidth = h * 0.025;
        ctx.beginPath();
        ctx.moveTo(h * 0.1, -h * 0.12);
        ctx.lineTo(h * 0.45, -h * 0.12);
        ctx.lineTo(h * 0.3, h * 0.12);
        ctx.lineTo(h * 0.08, h * 0.12);
        ctx.stroke();

      } else if (type === "filmstrip") {
        ctx.strokeStyle = color;
        ctx.fillStyle = hexToRgba(color, 0.12);
        ctx.lineWidth = h * 0.05;
        ctx.lineJoin = "round";
        // main strip
        const sw = h * 0.9, sh = h * 0.55;
        roundedRectPath(-sw * 0.5, -sh * 0.5, sw, sh, h * 0.06);
        ctx.fill();
        ctx.stroke();
        // sprocket holes top
        for (let i = -1; i <= 1; i++) {
          roundedRectPath(i * h * 0.26 - h * 0.07, -sh * 0.5 - h * 0.14, h * 0.14, h * 0.12, h * 0.03);
          ctx.fillStyle = hexToRgba(color, 0.5);
          ctx.fill();
          ctx.stroke();
        }
        // sprocket holes bottom
        for (let i = -1; i <= 1; i++) {
          roundedRectPath(i * h * 0.26 - h * 0.07, sh * 0.5 + h * 0.02, h * 0.14, h * 0.12, h * 0.03);
          ctx.fillStyle = hexToRgba(color, 0.5);
          ctx.fill();
          ctx.stroke();
        }
        // frame dividers
        ctx.strokeStyle = hexToRgba(color, 0.4);
        ctx.lineWidth = h * 0.03;
        for (const xi of [-0.28, 0.28]) {
          ctx.beginPath();
          ctx.moveTo(xi * h, -sh * 0.5);
          ctx.lineTo(xi * h, sh * 0.5);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    function drawShape(s) { drawIcon(s); }

    function outOfBounds(s) {
      const margin = Math.max(state.w, state.h) * 0.3;
      return s.x < -margin || s.x > state.w + margin || s.y < -margin || s.y > state.h + margin;
    }

    function tick(t) {
      if (!state.running) return;

      const dt = Math.min(0.05, (t - state.lastT) / 1000);
      state.lastT = t;

      ctx.fillStyle = "rgba(0,0,0,0.10)";
      ctx.fillRect(0, 0, state.w, state.h);

      for (let i = 0; i < state.shapes.length; i++) {
        const s = state.shapes[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vr * dt;

        drawShape(s);

        if (outOfBounds(s)) state.shapes[i] = spawnShape();
      }

      state.raf = requestAnimationFrame(tick);
    }

    function onVis() {
      const hidden = document.hidden;
      state.running = !hidden;
      if (state.running) {
        state.lastT = performance.now();
        cancelAnimationFrame(state.raf);
        state.raf = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(state.raf);
      }
    }

    resize();
    populate();
    state.lastT = performance.now();
    state.raf = requestAnimationFrame(tick);

    let resizeTimer = null;

    function remapShapes(prevW, prevH, nextW, nextH) {
      if (!prevW || !prevH) return;
      const sx = nextW / prevW;
      const sy = nextH / prevH;
      for (const s of state.shapes) {
        s.x *= sx;
        s.y *= sy;
      }
    }

    function onResizeStable() {
      const prevW = state.w;
      const prevH = state.h;

      resize();

      const dw = Math.abs(state.w - prevW);
      const dh = Math.abs(state.h - prevH);

      if (dw < 6 && dh < 6) return;

      remapShapes(prevW, prevH, state.w, state.h);

      const area = state.w * state.h;
      const desired = Math.max(12, Math.min(26, Math.round(area / 52000)));

      if (state.shapes.length < desired) {
        for (let i = state.shapes.length; i < desired; i++) state.shapes.push(spawnShape());
      } else if (state.shapes.length > desired) {
        state.shapes.length = desired;
      }
    }

    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(onResizeStable, 160);
    });

    document.addEventListener("visibilitychange", onVis);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initHeroShapes, { once: true });
  } else {
    initHeroShapes();
  }
})(); // ✅ end IIFE

// =========================
// About Slider (Firebase Storage) - SAFE INIT
// =========================

(function () {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootAboutSlider);
  } else {
    bootAboutSlider();
  }
})();

function bootAboutSlider() {
  const root = document.getElementById("aboutSlider");
  if (!root) return;

  waitForFirebaseStorage()
    .then(() => initAboutSlider(root))
    .catch((err) => {
      console.error("[Slider] Firebase not ready:", err);
      const subEl = document.getElementById("aboutSliderSub");
      if (subEl)
        subEl.textContent =
          "Firebase nu e inițializat (init.js / app-compat lipsă).";
    });
}

function waitForFirebaseStorage({ timeoutMs = 8000, tickMs = 100 } = {}) {
  const start = Date.now();

  return new Promise((resolve, reject) => {
    const t = setInterval(() => {
      const ok = !!(window.firebase && typeof window.firebase.storage === "function");
      if (ok) {
        clearInterval(t);
        resolve(true);
        return;
      }

      if (Date.now() - start > timeoutMs) {
        clearInterval(t);
        reject(new Error("Timeout: firebase.storage() not available"));
      }
    }, tickMs);
  });
}

async function initAboutSlider(root) {
  if (!root) return;
  const folderPath = root.getAttribute("data-path") || "images/slider_foto";

  const captions = {
    slider1: { title: "Behind the scenes", sub: "Dash-Out — Casa Numaa, Cluj-Napoca" },
    slider2: { title: "Behind the scenes", sub: "Cartea Vie (CONAF) — filmare in sala de clasa, Tg. Jiu" },
    slider3: { title: "Behind the scenes", sub: "Rugby Junior — setări gimbal în timpul antrenamentelor" },
    slider4: { title: "Behind the scenes", sub: "U Cluj Rugby — vestiar, promo sponsor protein bar" },
    slider5: { title: "Behind the scenes", sub: "Dash-Out — Wonderland Cluj, terenul de tenis" },
    slider6: { title: "Behind the scenes", sub: "Cyrcle Right — Danela (Music Video)" },
    slider7: { title: "Behind the scenes", sub: "Dash-Out — filmări în apartament" },
    slider8: { title: "Behind the scenes", sub: "Dash-Out — filmări în apartament" },
  };

  const titleEl = document.getElementById("aboutSliderTitle");
  const subEl = document.getElementById("aboutSliderSub");
  const dotsWrap = root.querySelector(".tl-slider__dots");
  const btnPrev = root.querySelector(".tl-slider__btn--prev");
  const btnNext = root.querySelector(".tl-slider__btn--next");

  let slides = [];
  let items = [];
  let index = 0;
  let timer = null;
  const INTERVAL = 6000;

  try {
    items = await fetchSliderItemsFromFirebase(folderPath);
  } catch (err) {
    console.error("[Slider] Firebase list failed:", err);
    if (subEl) subEl.textContent = "Nu pot încărca imaginile din Firebase Storage.";
    return;
  }

  if (!items.length) {
    if (subEl) subEl.textContent = "Nu s-au găsit imagini în Storage.";
    return;
  }

  items.sort((a, b) => a.order - b.order);

  root.querySelectorAll(".tl-slider__slide").forEach((n) => n.remove());
  if (dotsWrap) dotsWrap.innerHTML = "";

  slides = items.map((it, i) => {
    const slide = document.createElement("div");
    slide.className = "tl-slider__slide" + (i === 0 ? " is-active" : "");
    slide.dataset.key = it.key;

    const img = document.createElement("img");
    img.className = "tl-slider__img";
    img.loading = i === 0 ? "eager" : "lazy";
    img.alt = `${it.key} — TrendLift BTS`;
    img.src = it.url;

    slide.appendChild(img);
    root.appendChild(slide);

    if (dotsWrap) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "tl-slider__dot" + (i === 0 ? " is-active" : "");
      dot.setAttribute("aria-label", `Imaginea ${i + 1}`);
      dot.addEventListener("click", () => goTo(i, true));
      dotsWrap.appendChild(dot);
    }

    return slide;
  });

  setCaption(items[0].key);

  btnPrev?.addEventListener("click", () => prev(true));
  btnNext?.addEventListener("click", () => next(true));

  start();
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", start);

  attachSwipe(root, { onLeft: () => next(true), onRight: () => prev(true) });

  function start() {
    stop();
    timer = setInterval(() => next(false), INTERVAL);
  }
  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }
  function prev(user) {
    goTo((index - 1 + slides.length) % slides.length, user);
  }
  function next(user) {
    goTo((index + 1) % slides.length, user);
  }
  function goTo(i, user) {
    if (i === index) return;

    slides[index].classList.remove("is-active");
    slides[i].classList.add("is-active");

    if (dotsWrap) {
      const dots = Array.from(dotsWrap.children);
      dots[index]?.classList.remove("is-active");
      dots[i]?.classList.add("is-active");
    }

    index = i;
    setCaption(items[index].key);

    if (user) start();
  }
  function setCaption(key) {
    const c = captions[key] || { title: "Behind the scenes", sub: "—" };
    if (titleEl) titleEl.textContent = c.title;
    if (subEl) subEl.textContent = c.sub;
  }
}

async function fetchSliderItemsFromFirebase(folderPath) {
  const ref = window.firebase.storage().ref(folderPath);
  const res = await ref.listAll();

  const files = await Promise.all(
    res.items.map(async (itemRef) => {
      const url = await itemRef.getDownloadURL();
      const name = itemRef.name || "";
      const key = normalizeKey(name);
      const order = extractOrder(key);
      return { url, name, key, order };
    })
  );

  return files.filter((f) => /^slider[1-8]$/.test(f.key));
}

function normalizeKey(filename) {
  const base = (filename || "").split(".")[0] || "";
  return base.trim().toLowerCase().replace(/\s+/g, "_");
}
function extractOrder(key) {
  const m = (key || "").match(/slider(\d+)/);
  return m ? Number(m[1]) : 999;
}

function attachSwipe(el, { onLeft, onRight }) {
  let startX = 0;
  let startY = 0;
  let isDown = false;

  el.addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches?.[0];
      if (!t) return;
      isDown = true;
      startX = t.clientX;
      startY = t.clientY;
    },
    { passive: true }
  );

  el.addEventListener(
    "touchend",
    (e) => {
      if (!isDown) return;
      isDown = false;

      const t = e.changedTouches?.[0];
      if (!t) return;

      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dy) > Math.abs(dx)) return;

      if (dx < -35) onLeft?.();
      if (dx > 35) onRight?.();
    },
    { passive: true }
  );
}

// =========================
// SCROLL REVEAL
// =========================
(function initScrollReveal() {
  function run() {
    const els = document.querySelectorAll(".sr, .sr-title, .sr-card");

    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0,
        rootMargin: "0px 0px 0px 0px",
      }
    );

    els.forEach((el) => observer.observe(el));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => requestAnimationFrame(run));
  } else {
    requestAnimationFrame(run);
  }
})();
