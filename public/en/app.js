/* =========================
   app.js — EN (UK) version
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
    statusEl.classList.remove("hidden", "bg-green-900/40", "border", "border-green-500/40", "text-green-300", "bg-red-900/40", "border-red-500/40", "text-red-300");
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
  const rxNameAllowed = /[^A-Za-z\s.'-]/g;
  const rxEmailSpaces = /\s+/g;
  const rxPhoneAllowed = /[^0-9+\s.-]/g;
  const rxDigitsOnly = /[^\d]/g;
  const rxRegComAllowed = /[^A-Za-z0-9\s]/g;
  const rxCompanyAllowed = /[^A-Za-z0-9\s&.,'"()-]/g;

  function sanitizeInput(el, replacerRx, toLower = false) {
    if (!el) return;
    const before = el.value;
    let v = before.replace(replacerRx, "");
    if (toLower) v = v.toLowerCase();
    if (v !== before) el.value = v;
  }

  function getEntityType() {
    const checked = form?.querySelector('input[name="entityType"]:checked');
    return checked?.value || "individual";
  }

  function toggleEntityFields(type) {
    const pfWrap = document.querySelector('[data-entity="individual"]');
    const pjWrap = document.querySelector('[data-entity="business"]');

    if (pfWrap) pfWrap.classList.toggle("hidden", type !== "individual");
    if (pjWrap) pjWrap.classList.toggle("hidden", type !== "business");

    // Individual required
    const pfName = form?.elements?.pf_name;
    if (pfName) pfName.required = type === "individual";

    // Business required
    const pjCompany = form?.elements?.pj_company;
    const pjContact = form?.elements?.pj_contact;

    if (pjCompany) pjCompany.required = type === "business";
    if (pjContact) pjContact.required = type === "business";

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
        setStatus("Thank you! Your message has been sent.", false);
        form.reset();
        toggleEntityFields("individual");
        return;
      }

      // Anti-bot timing: < 3s => block
      const startedVal = Number(started?.value || 0);
      if (startedVal && Date.now() - startedVal < 3000) {
        setStatus("Please try again (anti-spam check).", true);
        return;
      }

      // HTML5 validation
      if (!form.checkValidity()) {
        form.reportValidity();
        setStatus("Please check and fill in all fields correctly.", true);
        return;
      }

      // extra strict checks
      const type = getEntityType();
      const emailVal = String(form.elements.email?.value || "").trim().toLowerCase();
      const phoneVal = String(form.elements.phone?.value || "").trim();
      const msgVal = String(form.elements.message?.value || "").trim();

      const clientName =
        type === "individual"
          ? String(form.elements.pf_name?.value || "").trim()
          : String(form.elements.pj_contact?.value || "").trim();

      if (!/^[A-Za-z\s.'-]{2,60}$/.test(clientName)) {
        setStatus("Name must contain only letters and spaces (minimum 2 characters).", true);
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
        setStatus('Invalid email. Example: "hello@example.com".', true);
        return;
      }

      if (!/^\+?[\d\s.\-]{7,20}$/.test(phoneVal)) {
        setStatus("Invalid phone number. Example: +44 749 381 1853", true);
        return;
      }

      if (msgVal.length < 20) {
        setStatus("Message must be at least 20 characters.", true);
        return;
      }

      // EmailJS init
      const ok = initEmailJS();
      if (!ok) {
        setStatus("EmailJS not loaded. Check the EmailJS script in index.html.", true);
        return;
      }

      const now = new Date();
      const dateStr = now.toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      });

      const subjectVal = String(form.elements.subject?.value || "Quote request").trim();

      const payload = {
        entity_type: type === "individual" ? "Individual" : "Business",
        client_name: clientName,
        to_email: emailVal,
        reply_to: emailVal,
        email: emailVal,
        name: clientName,
        title: subjectVal,
        phone: phoneVal,
        subject: subjectVal,
        message: msgVal,
        date: dateStr,
        company_name: String(form.elements.pj_company?.value || "").trim(),
        company_cui: "",
        company_reg: "",
        support_phone: "+44 749 381 1853",
      };


      try {
        setStatus("Sending your message…", false);

        await window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ADMIN, payload);

        try {
          await window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_CLIENT, payload);
        } catch (autoErr) {
          console.warn("[EmailJS] autoresponder failed (admin mail was sent):", autoErr);
        }

        setStatus("Thank you! Your message has been sent. You'll receive a confirmation by email.", false);

        form.reset();
        toggleEntityFields("individual");
        if (started) started.value = String(Date.now());
      } catch (err) {
        console.error("[EmailJS] send error:", err);
        setStatus("Error sending message. Please try again or email us directly.", true);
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
    // ADS
    p1: {
      title: "Dash-Out — Commercial Spot",
      long: "Professional ad for a digital startup. Dash-Out is centred around outdoor activities: explorations, hikes, restaurants, etc. We transformed the client's vision into a modern commercial.",
      locations: "—",
      actors: "Actors (spot) • (details on request)",
      client: "Dash-Out",
      deliverables: "1x main spot (16:9) + cutdowns / campaign assets",
      year: "2024",
      tags: ["Commercial", "Digital", "Cinematic"],
      aspect: "wide",
      youtube: "https://youtu.be/6D5p-1RLIOM",
    },
    p2: {
      title: "QuixIT — Commercial Spot",
      long: "Ad for a rental & trading app for everyday objects (household, electronics, sport, automotive, etc.). Production with location, actors and a humorous script.",
      locations: "—",
      actors: "Actors (spot) • (details on request)",
      client: "QuixIT",
      deliverables: "1x main spot (16:9) + campaign versions",
      year: "2024",
      tags: ["Commercial", "Story", "Actors"],
      aspect: "wide",
      youtube: "https://youtu.be/UKWQM3v2gg4",
    },
    p3: {
      title: "Transylvanian Textiles — Textile Factory",
      long: "Ad for the textile factory in Mediaș. We aimed to tell the story from inside the factory: process, people, tradition and quality.",
      locations: "Mediaș",
      actors: "Factory staff (documentary)",
      client: "Transylvanian Textiles",
      deliverables: "1x main spot (16:9) + cutdowns/Reels (package)",
      year: "2024",
      tags: ["Commercial", "Factory", "Story"],
      aspect: "wide",
      youtube: "https://youtu.be/OO0Oy9CbsAA",
    },

    // MUSIC VIDEO
    mv1: {
      title: "Cyrcle Right — Music Video",
      long: "A memorable shoot experience. We filmed across rural locations over multiple days, using different settings and outfits to build a coherent visual story.",
      locations: "Rural locations",
      actors: "Band / cast",
      client: "Cyrcle Right",
      deliverables: "1x Music Video (16:9) + teasers (optional)",
      year: "2024",
      tags: ["Music Video", "Cinematic", "Story"],
      aspect: "wide",
      youtube: "https://www.youtube.com/watch?v=t094ZKl3Q1Y",
    },

    mv2: {
      title: "Cyrcle Right — Ceva Bun (Animated Music Video)",
      long: "Animated music video for Cyrcle Right's track \"Ceva Bun\". Unique visual style, created entirely through animation.",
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
      title: "TrendLift — Services Promo",
      long: "TrendLift brand promo created entirely through 3D animation in After Effects. Showcasing our quality and services through a cinematic visual built from scratch.",
      locations: "--",
      actors: "--",
      client: "TrendLift (self-promo)",
      deliverables: "1x Reel 9:16 • 3D Animation After Effects",
      year: "2025",
      tags: ["TrendLift", "3D", "Animation", "Self-promo"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/Uyt8wKeGG1Y",
    },
    s7: {
      title: "Hatrick Grill Cafe — Lava Cake",
      long: "Promo reel for the Lava Cake dessert at Hatrick Grill Cafe. Focus on product texture, appetising presentation and fast pacing.",
      locations: "Cluj-Napoca",
      actors: "—",
      client: "Hatrick Grill Cafe",
      deliverables: "1x Reel 9:16",
      year: "2025",
      tags: ["Food", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/_kytOaQdhTs",
    },
    s8: {
      title: "Hatrick Grill Cafe — Bar Promo",
      long: "Promo reel for the bar area at Hatrick Grill Cafe. Atmosphere, drinks, dynamic presentation.",
      locations: "Cluj-Napoca",
      actors: "—",
      client: "Hatrick Grill Cafe",
      deliverables: "1x Reel 9:16",
      year: "2025",
      tags: ["Food", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/lG-PNS-fitk",
    },
    s9: {
      title: "Hatrick Grill Cafe — Bar Promo 2",
      long: "Second promo reel for the Hatrick Grill Cafe bar. Evening atmosphere, cocktails, vibe.",
      locations: "Cluj-Napoca",
      actors: "—",
      client: "Hatrick Grill Cafe",
      deliverables: "1x Reel 9:16",
      year: "2025",
      tags: ["Food", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/1ytSM32gG8w",
    },
    s1: {
      title: "E.ON — Casa Irisz (Charity Project)",
      long: "Charity event for the Casa Irisz day centre, which supports people with disabilities. Objective: meal preparation and facility renovation. We captured the full event with a focus on emotion, impact and storytelling.",
      locations: "Covasna",
      actors: "Volunteer team • beneficiaries (context)",
      client: "E.ON",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Social", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/FHxFj04c_IU",
    },
    s2: {
      title: "Wildcabin Panoramic — Halloween Promo",
      long: "One of 5 promos created for the Halloween cabin rental campaign. Third scenario in the series: scripted dialogue, acting direction and location coordination.",
      locations: "Mărișel",
      actors: "Actor (promo) • (details on request)",
      client: "Wildcabin Panoramic",
      deliverables: "1x Reel 9:16 (series of 5)",
      year: "2024",
      tags: ["Reel", "Script", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/DDviLorpjBE",
    },
    s3: {
      title: "ACS Rugby Cluj Junior — Baby Rugby",
      long: "Promo for ACS Rugby Cluj Junior, focused on baby sport & baby rugby. At the centre of the piece: Radu (junior) talks about his 3 years of training experience.",
      locations: "Cluj",
      actors: "Radu (junior) • children",
      client: "ACS Rugby Cluj Junior",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Reel", "Kids", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/x5MRVAr75mQ",
    },
    s4: {
      title: "LovMonkey — Streetwear Brand",
      long: "Ad for an independent clothing brand. Content featuring outfits/hoodies, fast pacing and clear product framing.",
      locations: "Timișoara",
      actors: "Model • (details on request)",
      client: "LovMonkey",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Reel", "Fashion", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/4lBhKx7xd64",
    },
    s5: {
      title: "Rugby U Cluj — New Kit Reveal",
      long: "Presentation of the new sports kit. The team captain demonstrated on the pitch and we chose the right angles to highlight the equipment.",
      locations: "Cluj",
      actors: "Captain + players",
      client: "Rugby U Cluj",
      deliverables: "1x Reel 9:16",
      year: "2023",
      tags: ["Reel", "Sport", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/jMhAJvW66tE",
    },
    s6: {
      title: "dOpe Barbershop — Promo",
      long: "One of 10 promo videos for dOpe Barbershop — a local barbershop. Fresh style, fast editing, clean shots and a strong focus on brand identity.",
      locations: "Hunedoara",
      actors: "Barbers + client (in footage)",
      client: "dOpe Barbershop",
      deliverables: "1x Reel 9:16 (series of 10)",
      year: "2023",
      tags: ["Reel", "Local", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/IZHfI_f-c60",
    },

    // Cutdowns
    dash_r1: {
      title: "Dash-Out — Reel 1 (Cutdown)",
      long: "9:16 cutdown from the Dash-Out package.",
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
      long: "9:16 cutdown from the Dash-Out package.",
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
      title: "Transylvanian Textiles — Reel 1 (Cutdown)",
      long: "9:16 cutdown from the Transylvanian Textiles package.",
      locations: "Mediaș",
      actors: "—",
      client: "Transylvanian Textiles",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Factory", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/_8Pgfr26aDA",
    },
    tes_r2: {
      title: "Transylvanian Textiles — Reel 2 (Cutdown)",
      long: "9:16 cutdown from the Transylvanian Textiles package.",
      locations: "Mediaș",
      actors: "—",
      client: "Transylvanian Textiles",
      deliverables: "1x Reel 9:16",
      year: "2024",
      tags: ["Factory", "Reel", "9:16"],
      aspect: "vertical",
      youtube: "https://youtube.com/shorts/cEMvlSaFwxE",
    },
  };

  // Proiecte extra pentru butonul „Vezi mai multe"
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

  // expunem pentru onclick din HTML
  window.scrollToSection = scrollToSection;
  window.scrollToTop = scrollToTop;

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
      btn.textContent = "NO MORE PROJECTS";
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
      title: "Terms & Conditions",
      html: `
        <p><b>1. Services</b> — TrendLift provides video production, post-production, social media content and related services (graphic design / web).</p>
        <p><b>2. Quotes & Agreements</b> — Project details (brief, deliverables, timelines, budget) are agreed via quote and/or contract. Changes after agreement may incur additional costs and time.</p>
        <p><b>3. Intellectual Property</b> — Delivered materials may include licensed elements (music, fonts, stock). Usage is governed by the respective licences. Final rights are agreed contractually.</p>
        <p><b>4. Revisions</b> — The number of revisions and what constitutes a "revision" are defined in the quote/contract. Changes that alter the brief or direction may be charged separately.</p>
        <p><b>5. Payments</b> — Deposit, instalments and payment terms are agreed contractually. Non-payment may result in suspension of delivery.</p>
        <p><b>6. Limitations</b> — We do not guarantee marketing results (views/sales) without a strategy/media-buying package; we provide production and deliverable optimisation.</p>
        <p><b>7. Contact</b> — For any queries, use the Contact section or email us directly.</p>
        <p class="text-gray-400 text-sm mt-4">This document is informational and does not replace a signed contract.</p>
      `,
    },
    privacy: {
      title: "Privacy Policy",
      html: `
        <p><b>Data collected</b> — via the contact form: name, email, phone, subject (optional) and message.</p>
        <p><b>Purpose</b> — to respond to enquiries, send quotes and communicate about the project.</p>
        <p><b>Lawful basis</b> — consent (when you submit the form) and legitimate interest for requested commercial communication.</p>
        <p><b>Retention</b> — we keep data only as long as necessary for communication and/or contractual purposes.</p>
        <p><b>Your rights</b> — access, rectification, erasure, restriction, objection, portability, and withdrawal of consent.</p>
        <p><b>Contact</b> — for data-related requests: <a class="underline hover:text-tl-orange" href="mailto:contact@trendlift.marketing">contact@trendlift.marketing</a>.</p>
      `,
    },
    cookies: {
      title: "Cookie Policy",
      html: `
        <p>We use cookies for essential functionality and to improve your experience. Some cookies may be set by third-party services (e.g. analytics), only when enabled.</p>
        <p><b>Types</b>: essential (required), preferences (e.g. consent), statistics (e.g. traffic measurement).</p>
        <p><b>Control</b>: you can accept or decline via the banner, and delete cookies at any time through your browser settings.</p>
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

      const r = h * 0.18;

      function adobeTile(bg, letter, letterColor) {
        const hw = h * 0.5;
        roundedRectPath(-hw, -hw, h, h, r);
        ctx.fillStyle = bg;
        ctx.fill();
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
        ctx.strokeStyle = color;
        ctx.lineWidth = h * 0.06;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        const bw = h * 0.9, bh = h * 0.6;
        roundedRectPath(-bw * 0.5, -bh * 0.5 + h * 0.05, bw, bh, h * 0.1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, h * 0.05, h * 0.2, 0, Math.PI * 2);
        ctx.stroke();
        roundedRectPath(-h * 0.12, -bh * 0.5 - h * 0.12, h * 0.24, h * 0.14, h * 0.04);
        ctx.stroke();
      } else if (type === "scissors") {
        ctx.strokeStyle = color;
        ctx.lineWidth = h * 0.07;
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-h * 0.38, -h * 0.42); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(h * 0.38, -h * 0.42); ctx.stroke();
        ctx.beginPath(); ctx.arc(-h * 0.22, h * 0.28, h * 0.14, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(h * 0.22, h * 0.28, h * 0.14, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-h * 0.12, h * 0.16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(h * 0.12, h * 0.16); ctx.stroke();
      } else if (type === "blade") {
        ctx.strokeStyle = color;
        ctx.fillStyle = hexToRgba(color, 0.15);
        ctx.lineWidth = h * 0.05;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(-h * 0.45, -h * 0.12); ctx.lineTo(h * 0.45, -h * 0.12);
        ctx.lineTo(h * 0.3, h * 0.12); ctx.lineTo(-h * 0.45, h * 0.12);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (type === "filmstrip") {
        ctx.strokeStyle = color;
        ctx.fillStyle = hexToRgba(color, 0.12);
        ctx.lineWidth = h * 0.05;
        ctx.lineJoin = "round";
        const sw = h * 0.9, sh = h * 0.55;
        roundedRectPath(-sw * 0.5, -sh * 0.5, sw, sh, h * 0.06);
        ctx.fill(); ctx.stroke();
        for (let i = -1; i <= 1; i++) {
          roundedRectPath(i * h * 0.26 - h * 0.07, -sh * 0.5 - h * 0.14, h * 0.14, h * 0.12, h * 0.03);
          ctx.fillStyle = hexToRgba(color, 0.5); ctx.fill(); ctx.stroke();
          roundedRectPath(i * h * 0.26 - h * 0.07, sh * 0.5 + h * 0.02, h * 0.14, h * 0.12, h * 0.03);
          ctx.fillStyle = hexToRgba(color, 0.5); ctx.fill(); ctx.stroke();
        }
        ctx.strokeStyle = hexToRgba(color, 0.4);
        ctx.lineWidth = h * 0.03;
        for (const xi of [-0.28, 0.28]) {
          ctx.beginPath(); ctx.moveTo(xi * h, -sh * 0.5); ctx.lineTo(xi * h, sh * 0.5); ctx.stroke();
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
