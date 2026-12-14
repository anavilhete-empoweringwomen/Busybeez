/* ==========================================================================
   BUSYBEEZ — INTERACTION & MOTION
   Vanilla JS, no dependencies. Every effect respects prefers-reduced-motion,
   and the heavy ones (parallax, pinned scroll) switch off on small screens.
   ========================================================================== */
(() => {
  "use strict";

  const CFG = window.BUSYBEEZ || {};
  const doc = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const isDesktop = () => window.innerWidth > 900;

  /* ---------------------------------------------------------------------
     1. Config binding — phone, email, hours etc.
     --------------------------------------------------------------------- */
  function bindConfig() {
    $$("[data-bind]").forEach((el) => {
      const key = el.dataset.bind;
      if (CFG[key] == null || CFG[key] === "") return;
      el.textContent = CFG[key];
    });
    $$("[data-href]").forEach((el) => {
      const k = el.dataset.href;
      if (k === "email" && CFG.email) el.href = "mailto:" + CFG.email;
    });
    $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  }

  /* ---------------------------------------------------------------------
     2. Media: skeleton → loaded, graceful fallback if an image fails
     --------------------------------------------------------------------- */
  // Backup photos: if an image fails, the next one in this list is tried,
  // so visitors never see an empty frame.
  const U = (id, w) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=72`;
  const POOL = [
    "photo-1524758631624-e2822e304c36", "photo-1497366216548-37526070297c", "photo-1497366811353-6870744d04b2",
    "photo-1502672260266-1c1ef2d93688", "photo-1484154218962-a197022b5858", "photo-1600585154340-be6161a56a0c",
    "photo-1600210492486-724fe5c67fb0", "photo-1486406146926-c627a92ad1ab", "photo-1441986300917-64674bd600d8",
  ];
  const used = new Set();
  function retryImage(img, media) {
    const tries = parseInt(img.dataset.tries || "0", 10);
    const w = (img.currentSrc || img.src).match(/w=(\d+)/)?.[1] || "1200";
    // prefer a backup not already on the page, then any
    let pick = POOL.slice(tries).find((id) => !used.has(id) && !img.src.includes(id));
    if (!pick && tries < POOL.length) pick = POOL[tries];
    if (!pick || tries >= POOL.length) { media.classList.add("is-fallback"); return; }
    img.dataset.tries = String(tries + 1);
    used.add(pick);
    img.src = U(pick, w);
  }
  function initMedia() {
    $$(".media img").forEach((img) => { const id = (img.src.match(/photo-[\w-]+/) || [])[0]; if (id) used.add(id); });
    $$(".media").forEach((m) => {
      const img = $("img", m);
      if (!img) return;
      if (!m.dataset.label) m.dataset.label = img.alt || "Busybeez";
      const done = () => { if (img.naturalWidth) { m.classList.remove("is-fallback"); m.classList.add("is-loaded"); } };
      img.addEventListener("load", done);
      img.addEventListener("error", () => retryImage(img, m));
      if (img.complete) img.naturalWidth ? done() : retryImage(img, m);
    });
  }
  window.__bbRetryImage = retryImage;

  /* ---------------------------------------------------------------------
     3. Text splitting (word-masked reveals + scroll highlight)
     --------------------------------------------------------------------- */
  function splitWords(el, wrapClass) {
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) return frag.appendChild(document.createTextNode(" "));
            frag.appendChild(wrapClass(p));
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && !child.matches("br")) {
          walk(child);
        }
      });
    };
    walk(el);
  }

  function initSplits() {
    $$("[data-split]").forEach((el) => {
      let i = 0;
      el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
      splitWords(el, (word) => {
        const w = document.createElement("span");
        w.className = "w";
        w.setAttribute("aria-hidden", "true");
        const s = document.createElement("span");
        s.textContent = word;
        s.style.setProperty("--i", i++);
        w.appendChild(s);
        return w;
      });
      el.classList.add("split");
    });
    $$("[data-scrub]").forEach((el) => {
      splitWords(el, (word) => {
        const s = document.createElement("span");
        s.className = "sw";
        s.textContent = word;
        return s;
      });
      el.classList.add("scrub");
    });
  }

  /* ---------------------------------------------------------------------
     4. Reveal on scroll
     --------------------------------------------------------------------- */
  function initReveals() {
    const targets = $$("[data-reveal], .split, [data-stagger], .areas__map, [data-observe]");
    if (reduced || !("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("is-in"));
      return;
    }
    // A fully clipped element never "intersects", so wipe reveals are
    // observed through their parent and the class is passed down.
    const proxies = new Map();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          (proxies.get(e.target) || [e.target]).forEach((t) => t.classList.add("is-in"));
          io.unobserve(e.target);
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 }
    );
    targets.forEach((t) => {
      if (t.dataset.reveal === "wipe" && t.parentElement) {
        const p = t.parentElement;
        if (!proxies.has(p)) proxies.set(p, targets.includes(p) ? [p] : []);
        proxies.get(p).push(t);
        io.observe(p);
      } else {
        if (proxies.has(t) && !proxies.get(t).includes(t)) proxies.get(t).push(t);
        io.observe(t);
      }
    });
  }

  /* ---------------------------------------------------------------------
     5. Loader (first visit per session) + page transitions
     --------------------------------------------------------------------- */
  function finishLoading() {
    doc.classList.remove("is-loading");
    requestAnimationFrame(() => requestAnimationFrame(initReveals));
  }

  function initLoader() {
    const loader = $(".loader");
    const curtain = $(".curtain");

    // Arrived via an internal page transition: lift the curtain.
    if (doc.classList.contains("from-transition") && curtain) {
      curtain.classList.add("is-out");
      curtain.addEventListener("animationend", () => {
        curtain.classList.remove("is-out");
        doc.classList.remove("from-transition");
      }, { once: true });
    }

    if (!loader || doc.classList.contains("no-loader") || reduced) {
      if (loader) loader.remove();
      finishLoading();
      return;
    }

    try { sessionStorage.setItem("bb-visited", "1"); } catch (e) {}
    const bar = $(".loader__bar", loader);
    const count = $(".loader__count", loader);
    const start = performance.now();
    const MIN = 1500, MAX = 2600;
    let loaded = document.readyState === "complete";
    window.addEventListener("load", () => (loaded = true), { once: true });

    const tick = (now) => {
      const t = now - start;
      // Ease towards 90% while waiting, complete once loaded & min time passed.
      const target = loaded && t > MIN ? 1 : Math.min(0.9, t / MAX);
      const p = Math.min(1, parseFloat(bar.style.getPropertyValue("--p") || 0) + (target - (parseFloat(bar.style.getPropertyValue("--p")) || 0)) * 0.12);
      bar.style.setProperty("--p", p.toFixed(3));
      count.textContent = String(Math.round(p * 100)).padStart(3, "0");
      if ((p > 0.995 && loaded && t > MIN) || t > MAX + 800) {
        bar.style.setProperty("--p", 1);
        count.textContent = "100";
        loader.classList.add("is-done");
        setTimeout(finishLoading, 380);
        setTimeout(() => loader.remove(), 1200);
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function initTransitions() {
    const curtain = $(".curtain");
    if (!curtain || reduced) return;
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a");
      if (!a || e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.hash) return; // same-page anchor
      e.preventDefault();
      document.body.classList.remove("menu-open");
      try { sessionStorage.setItem("bb-transition", "1"); } catch (err) {}
      curtain.classList.add("is-in");
      setTimeout(() => (location.href = url.href), 620);
    });
    // Back/forward cache: never leave the curtain down.
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) curtain.classList.remove("is-in", "is-out");
    });
  }

  /* ---------------------------------------------------------------------
     6. Header: glass on scroll, hide on scroll down, mobile menu
     --------------------------------------------------------------------- */
  function initHeader() {
    const header = $(".header");
    if (!header) return;
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle("is-scrolled", y > 30);
      const menuOpen = document.body.classList.contains("menu-open");
      // header is pinned permanently so the quote button is always reachable
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const burger = $(".burger");
    const menu = $(".mobile-menu");
    if (burger && menu) {
      const setOpen = (open) => {
        document.body.classList.toggle("menu-open", open);
        burger.setAttribute("aria-expanded", String(open));
        burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        menu.setAttribute("aria-hidden", String(!open));
        menu.toggleAttribute("inert", !open);
        if (open) header.classList.remove("is-hidden");
      };
      setOpen(false);
      burger.addEventListener("click", () => setOpen(!document.body.classList.contains("menu-open")));
      document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));
      window.addEventListener("resize", () => isDesktop() && setOpen(false));
    }
  }

  /* ---------------------------------------------------------------------
     7. Buttons: fill origin follows cursor + magnetic pull
     --------------------------------------------------------------------- */
  function initButtons() {
    if (!finePointer) return;
    $$(".btn").forEach((b) => {
      b.addEventListener("pointerenter", (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--mx", e.clientX - r.left + "px");
        b.style.setProperty("--my", e.clientY - r.top + "px");
      });
      b.addEventListener("pointerleave", (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--mx", e.clientX - r.left + "px");
        b.style.setProperty("--my", e.clientY - r.top + "px");
      });
    });
    if (reduced) return;
    $$("[data-magnetic]").forEach((el) => {
      const strength = parseFloat(el.dataset.magnetic) || 0.3;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) * strength;
        const y = (e.clientY - (r.top + r.height / 2)) * strength;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  /* ---------------------------------------------------------------------
     8. Scroll-driven effects (single rAF loop)
     --------------------------------------------------------------------- */
  function initScrollFX() {
    const parallax = $$("[data-parallax]").map((el) => ({ el, speed: parseFloat(el.dataset.parallax) || 0.1, cur: 0 }));
    const scrubs = $$(".scrub").map((el) => ({ el, words: $$(".sw", el), last: -1 }));
    const hs = $(".hscroll");
    const hsTrack = hs && $(".hscroll__track", hs);
    const hsBar = hs && $(".hscroll__progress", hs);
    const stepsEl = $(".steps");
    const steps = stepsEl ? $$(".step", stepsEl) : [];
    const progressEls = $$("[data-progress]");

    let hsDistance = 0;
    const sizeHS = () => {
      if (!hs) return;
      if (!isDesktop() || reduced) { hs.style.height = ""; hsTrack.style.transform = ""; return; }
      hsDistance = Math.max(0, hsTrack.scrollWidth - window.innerWidth);
      hs.style.height = hsDistance + window.innerHeight + "px";
    };
    sizeHS();
    window.addEventListener("resize", sizeHS);
    window.addEventListener("load", sizeHS);

    // progress of an element through the viewport: 0 when its top hits `start`, 1 when its bottom hits `end`
    const prog = (el, start = 0.85, end = 0.35) => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const a = r.top - vh * start;
      const total = r.height + vh * (start - end);
      return clamp(-a / total);
    };

    const frame = () => {
      const vh = window.innerHeight;

      // Parallax (desktop only, lerped for silkiness)
      if (!reduced && isDesktop()) {
        parallax.forEach((p) => {
          const r = p.el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) return;
          const target = (r.top + r.height / 2 - vh / 2) * -p.speed;
          p.cur += (target - p.cur) * 0.14;
          p.el.style.transform = `translate3d(0, ${p.cur.toFixed(2)}px, 0)`;
        });
      }

      // Word highlight
      scrubs.forEach((s) => {
        const p = reduced ? 1 : prog(s.el, 0.82, 0.42);
        const n = Math.round(p * s.words.length);
        if (n === s.last) return;
        s.words.forEach((w, i) => w.classList.toggle("on", i < n));
        s.last = n;
      });

      // Pinned horizontal services
      if (hs && isDesktop() && !reduced) {
        const r = hs.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        hsTrack.style.transform = `translate3d(${(-p * hsDistance).toFixed(1)}px,0,0)`;
        if (hsBar) hsBar.style.setProperty("--p", p.toFixed(3));
      }

      // How-it-works line
      if (stepsEl) {
        const p = reduced ? 1 : prog(stepsEl, 0.75, 0.55);
        stepsEl.style.setProperty("--p", p.toFixed(3));
        steps.forEach((s, i) => s.classList.toggle("is-active", p >= i / steps.length + 0.02 || p > 0.98));
      }

      // Generic progress vars (urgent clock, etc.)
      progressEls.forEach((el) => el.style.setProperty("--p", (reduced ? 0.6 : prog(el, 0.9, 0.2)).toFixed(3)));

      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------------
     9. Services page: filters, accordion, sticky feature image
     --------------------------------------------------------------------- */
  function initServices() {
    const filterBar = $(".filters");
    if (!filterBar) return;
    const btns = $$("button", filterBar);
    const pill = $(".filters__pill", filterBar);
    const groups = $$(".svc-group");

    const movePill = (btn) => {
      if (!pill) return;
      pill.style.width = btn.offsetWidth + "px";
      pill.style.transform = `translateX(${btn.offsetLeft}px)`;
    };
    const apply = (f, scroll) => {
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === f)));
      groups.forEach((g) => (g.hidden = !(f === "all" || g.dataset.cat === f)));
      const active = btns.find((b) => b.dataset.filter === f);
      if (active) movePill(active);
      if (scroll) {
        const top = $(".svc-groups").getBoundingClientRect().top + window.scrollY - 140;
        window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
      }
      // make sure newly shown content is visible even if already scrolled past
      groups.forEach((g) => !g.hidden && $$("[data-reveal], [data-stagger], .split", g).forEach((el) => el.classList.add("is-in")));
    };
    btns.forEach((b) => b.addEventListener("click", () => apply(b.dataset.filter, true)));
    window.addEventListener("resize", () => movePill(btns.find((b) => b.getAttribute("aria-pressed") === "true") || btns[0]));

    // Accordion rows
    groups.forEach((g) => {
      const feature = $(".svc-feature .media", g);
      const featureImg = feature && $("img", feature);
      const caption = $(".svc-feature__caption .chip span:last-child", g);
      const rows = $$(".svc-row", g);
      const open = (row) => {
        rows.forEach((r) => {
          const on = r === row && !r.classList.contains("is-open");
          r.classList.toggle("is-open", on);
          $(".svc-row__btn", r).setAttribute("aria-expanded", String(on));
        });
        if (row.classList.contains("is-open") && featureImg && row.dataset.img && featureImg.getAttribute("src") !== row.dataset.img) {
          feature.classList.add("is-swapping");
          setTimeout(() => {
            feature.classList.remove("is-fallback");
            featureImg.src = row.dataset.img;
            featureImg.alt = row.dataset.alt || "";
            feature.dataset.label = row.dataset.alt || "";
            if (caption) caption.textContent = $(".svc-row__title", row).textContent;
            const show = () => feature.classList.remove("is-swapping");
            featureImg.complete ? show() : featureImg.addEventListener("load", show, { once: true });
            featureImg.dataset.tries = "0";
          }, 280);
        }
      };
      rows.forEach((r) => $(".svc-row__btn", r).addEventListener("click", () => open(r)));
    });

    // Deep links: ?filter=commercial or #office-cleaning
    const params = new URLSearchParams(location.search);
    apply(params.get("filter") || "all", false);
    if (location.hash) {
      const row = $(location.hash);
      if (row && row.classList.contains("svc-row")) {
        const g = row.closest(".svc-group");
        if (g && g.hidden) apply("all", false);
        if (!row.classList.contains("is-open")) $(".svc-row__btn", row).click();
        setTimeout(() => window.scrollTo({ top: row.getBoundingClientRect().top + window.scrollY - 160 }), 50);
      }
    }
    requestAnimationFrame(() => movePill(btns.find((b) => b.getAttribute("aria-pressed") === "true") || btns[0]));
  }

  /* ---------------------------------------------------------------------
     10. Areas page: postcode checker
     --------------------------------------------------------------------- */
  function initAreas() {
    const form = $("#postcode-check");
    if (!form) return;
    const input = $("input", form);
    const out = $(".checker__result", form);
    const cov = CFG.coverage || {};
    const zoneOf = (area) =>
      (cov.central || []).includes(area) ? "Central London" :
      (cov.inner || []).includes(area) ? "Inner London" :
      (cov.outer || []).includes(area) ? "Outer London" : null;
    const icons = {
      yes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>',
      maybe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 7.5v5.5M12 16.5v.5"/></svg>'
    };
    const render = (cls, icon, html) => {
      out.className = "checker__result " + cls;
      out.innerHTML = icon + "<p>" + html + "</p>";
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = input.value.trim().toUpperCase().replace(/\s+/g, " ");
      $$(".pc.is-hit").forEach((t) => t.classList.remove("is-hit"));
      const m = raw.match(/^([A-Z]{1,2})(\d[A-Z\d]?)(\s*\d[A-Z]{2})?$/);
      if (!m) {
        render("is-maybe", icons.maybe, "Please enter a UK postcode or the first part of one — for example <strong>SW1A</strong> or <strong>E14</strong>.");
        return;
      }
      const area = m[1];
      const zone = zoneOf(area);
      const hit = $(`.pc[data-pc="${area}"]`);
      if (hit) hit.classList.add("is-hit");
      if (zone) {
        render("is-yes", icons.yes, `<strong>${m[1]}${m[2]}</strong> is in ${zone} — within our core coverage. <a class="link-line" href="contact.html?postcode=${encodeURIComponent(raw)}">Request a quote</a>`);
      } else {
        render("is-maybe", icons.maybe, `<strong>${m[1]}${m[2]}</strong> sits outside Greater London. We also work across surrounding areas, so <a class="link-line" href="contact.html?postcode=${encodeURIComponent(raw)}">tell us where you are</a> and we'll confirm.`);
      }
    });
  }

  /* ---------------------------------------------------------------------
     11. Quote form: prefill, validation, real submission
     --------------------------------------------------------------------- */
  function initQuoteForm() {
    const form = $("#quote-form");
    if (!form) return;
    const status = $(".form__status", form);
    const submitBtn = $("button[type=submit]", form);
    const success = $(".success");

    // Prefill from URL (?service=office-cleaning&type=commercial&urgent=1&postcode=E14)
    const q = new URLSearchParams(location.search);
    if (q.get("service")) {
      const sel = form.elements.service;
      const opt = Array.from(sel.options).find((o) => o.value === q.get("service"));
      if (opt) sel.value = opt.value;
    }
    const type = q.get("type") || (form.elements.service.selectedOptions[0] && form.elements.service.selectedOptions[0].closest("optgroup")?.dataset.type);
    if (type) { const r = form.querySelector(`input[name=sector][value=${type}]`); if (r) r.checked = true; }
    if (q.get("urgent") === "1") { const r = form.querySelector("input[name=urgent][value=yes]"); if (r) r.checked = true; }
    if (q.get("postcode")) form.elements.postcode.value = q.get("postcode");

    // Keep sector in sync when choosing a service
    form.elements.service.addEventListener("change", () => {
      const t = form.elements.service.selectedOptions[0]?.closest("optgroup")?.dataset.type;
      if (t && t !== "both") { const r = form.querySelector(`input[name=sector][value=${t}]`); if (r) r.checked = true; }
    });

    // Date: no past dates
    if (form.elements.date) form.elements.date.min = new Date().toISOString().slice(0, 10);

    const rules = {
      name: (v) => v.trim().length >= 2 || "Please tell us your name.",
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Please enter a valid email address.",
      phone: (v) => !v.trim() || v.replace(/[^\d]/g, "").length >= 10 || "That phone number looks too short.",
      service: (v) => !!v || "Choose the type of cleaning you need.",
      postcode: (v) => /^[A-Za-z]{1,2}\d[A-Za-z\d]?(\s*\d[A-Za-z]{2})?$/.test(v.trim()) || "Please enter a UK postcode (the first part is fine, e.g. SE1).",
    };
    const setErr = (name, msg) => {
      const field = form.elements[name]?.closest(".field");
      if (!field) return;
      field.classList.toggle("is-invalid", !!msg);
      const err = $(".field__err", field);
      if (err) err.textContent = msg || "";
      form.elements[name].setAttribute("aria-invalid", msg ? "true" : "false");
    };
    const validate = (name) => {
      const ok = rules[name](form.elements[name].value);
      setErr(name, ok === true ? "" : ok);
      return ok === true;
    };
    Object.keys(rules).forEach((n) => {
      const el = form.elements[n];
      el.addEventListener("blur", () => el.value && validate(n));
      el.addEventListener("input", () => el.closest(".field").classList.contains("is-invalid") && validate(n));
    });

    const label = (name) => {
      const el = form.elements[name];
      if (!el) return "";
      if (el.tagName === "SELECT") return el.selectedOptions[0]?.textContent.trim() || "";
      if (el instanceof RadioNodeList) { const c = Array.from(el).find((r) => r.checked); return c ? c.dataset.label || c.value : ""; }
      return el.value.trim();
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.elements.botcheck && form.elements.botcheck.checked) return; // honeypot
      const results = Object.keys(rules).map(validate);
      if (results.includes(false)) {
        const first = $(".field.is-invalid input, .field.is-invalid select, .field.is-invalid textarea", form);
        if (first) { first.focus({ preventScroll: true }); first.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" }); }
        status.textContent = "A few details need checking — see the highlighted fields.";
        return;
      }

      const data = {
        "Full name": label("name"),
        "Company": label("company") || "—",
        "Email": label("email"),
        "Phone": label("phone") || "—",
        "Cleaning required": label("service"),
        "Commercial or residential": label("sector"),
        "Postcode / location": label("postcode"),
        "Preferred date": label("date") || "Flexible",
        "Urgent / last-minute": label("urgent"),
        "Additional information": label("message") || "—",
      };
      const urgent = form.querySelector("input[name=urgent]:checked")?.value === "yes";
      const subject = `${urgent ? "URGENT — " : ""}Quote request: ${data["Cleaning required"]} (${data["Postcode / location"]})`;

      submitBtn.setAttribute("aria-busy", "true");
      status.textContent = "Sending your request…";
      const f = CFG.form || {};

      try {
        if (f.provider === "formsubmit") {
          const res = await fetch("https://formsubmit.co/ajax/" + encodeURIComponent(CFG.email), {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ _subject: subject, _template: "table", _captcha: "false", _replyto: data.Email, email: data.Email, ...data }),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok || String(json.success) === "false") throw new Error(json.message || "Send failed");
          showSuccess("sent");
        } else if (f.provider === "web3forms" && f.web3formsKey) {
          const res = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ access_key: f.web3formsKey, subject, from_name: "Busybeez website", replyto: data.Email, ...data }),
          });
          const json = await res.json();
          if (!res.ok || json.success === false) throw new Error(json.message || "Send failed");
          showSuccess("sent");
        } else if (f.provider === "formspree" && f.formspreeEndpoint) {
          const res = await fetch(f.formspreeEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ _subject: subject, _replyto: data.Email, ...data }),
          });
          if (!res.ok) throw new Error("Send failed");
          showSuccess("sent");
        } else {
          // No form service configured yet — hand off to the visitor's email app.
          const body = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n");
          location.href = `mailto:${CFG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
          showSuccess("mail");
        }
      } catch (err) {
        status.innerHTML = `Sorry — that didn't send. Please try again, or email us at <a class="link-line" href="mailto:${CFG.email}">${CFG.email}</a>.`;
      } finally {
        submitBtn.removeAttribute("aria-busy");
      }
    });

    function showSuccess(mode) {
      if (!success) return;
      const firstName = label("name").split(" ")[0];
      $("[data-success-name]", success).textContent = firstName;
      $("[data-success-msg]", success).textContent =
        mode === "mail"
          ? "Your email app should have opened with your request filled in — just press send and it's with us."
          : "Your request is with us. We'll be in touch shortly with your free quote.";
      form.hidden = true;
      success.classList.add("is-visible");
      success.setAttribute("tabindex", "-1");
      success.focus({ preventScroll: true });
      window.scrollTo({ top: success.getBoundingClientRect().top + window.scrollY - 140, behavior: reduced ? "auto" : "smooth" });
    }
    const again = $("[data-reset]", success || document);
    if (again) again.addEventListener("click", () => { form.reset(); form.hidden = false; success.classList.remove("is-visible"); status.textContent = ""; });
  }

  /* ---------------------------------------------------------------------
     12. Smooth anchor scrolling & back-to-top
     --------------------------------------------------------------------- */
  function initAnchors() {
    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        if (id === "#") return;
        const t = id === "#top" ? document.body : $(id);
        if (!t) return;
        e.preventDefault();
        const top = id === "#top" ? 0 : t.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
      });
    });
  }

  /* ---------------------------------------------------------------------
     13. Ambient background: orbs drift with the pointer and scroll
     --------------------------------------------------------------------- */
  function initAmbient() {
    const amb = $(".ambient");
    if (!amb || reduced) return;
    let tx = 0, ty = 0, cx = 0, cy = 0;
    if (finePointer) window.addEventListener("pointermove", (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    const loop = () => {
      cx += (tx - cx) * 0.04; cy += (ty - cy) * 0.04;
      amb.style.setProperty("--px", cx.toFixed(3));
      amb.style.setProperty("--py", cy.toFixed(3));
      amb.style.setProperty("--sy", (window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)).toFixed(3));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------------------
     Boot
     --------------------------------------------------------------------- */
  bindConfig();
  initMedia();
  initSplits();
  initHeader();
  initButtons();
  initTransitions();
  initServices();
  initAreas();
  initQuoteForm();
  initAnchors();
  initScrollFX();
  initAmbient();
  initLoader();
})();
