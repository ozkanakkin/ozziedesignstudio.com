/* Ozzie — small, dependency-free interactions.
   Header state · mobile menu · active nav link · page light clouds · hero photo canvas ·
   soft scroll reveal (+ word-by-word headlines) · animated numbers · copy email ·
   package → form prefill · quote form (service card ticks, progress line, send animation) · project gallery */
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const EMAIL = "ozziedesignstudio@hotmail.com";

  // The site is dark-only now: clear the old light/dark choice returning visitors may have saved
  try { localStorage.removeItem("theme"); } catch (e) { /* private mode */ }

  /* Year ------------------------------------------------------------------ */
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* Header border once the page scrolls ----------------------------------- */
  const header = document.querySelector("[data-header]");
  if (header) {
    const onScroll = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
      header.classList.toggle("is-top", window.scrollY <= 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* Mobile menu ----------------------------------------------------------- */
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const menu = document.getElementById("mobile-menu");
  if (menuBtn && menu) {
    const setOpen = (open) => {
      menuBtn.setAttribute("aria-expanded", String(open));
      menu.hidden = !open;
      root.classList.toggle("menu-open", open);
    };
    menuBtn.addEventListener("click", () => setOpen(menuBtn.getAttribute("aria-expanded") !== "true"));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") { setOpen(false); menuBtn.focus(); }
    });
    document.addEventListener("click", (e) => {
      if (!menu.hidden && !menu.contains(e.target) && !menuBtn.contains(e.target)) setOpen(false);
    });
    window.matchMedia("(min-width: 900px)").addEventListener("change", (e) => { if (e.matches) setOpen(false); });
  }

  /* Highlight the nav link of the section in view ------------------------- */
  const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  if (navLinks.length && "IntersectionObserver" in window) {
    const byId = new Map(navLinks.map((a) => [a.getAttribute("href").slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const link = byId.get(en.target.id);
        if (!link) return;
        if (en.isIntersecting) {
          navLinks.forEach((a) => a.removeAttribute("aria-current"));
          link.setAttribute("aria-current", "true");
        } else if (link.hasAttribute("aria-current") && en.boundingClientRect.top > 0) {
          link.removeAttribute("aria-current"); // scrolled back up above this section
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    byId.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* Light clouds behind the page: they drift on their own in CSS. Here they wander slowly
     across the screen as the page scrolls, and on a mouse a soft light follows the pointer
     while the clouds lean away from it. All of it is eased in one rAF loop that stops when idle. */
  const glow = document.querySelector("[data-glow]");
  if (glow && !reduceMotion.matches) {
    const scrollProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };
    let sp = scrollProgress(), spT = sp;           // scroll: 0 at the top, 1 at the bottom
    let tx = 0, ty = 0, x = 0, y = 0;              // the light that follows the mouse
    let ptx = 0, pty = 0, px = 0, py = 0;          // the clouds leaning away from it
    let raf = 0;
    const set = (name, value) => glow.style.setProperty(name, value);
    const tick = () => {
      sp += (spT - sp) * 0.08;
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;      // the light trails the pointer a little
      px += (ptx - px) * 0.04; py += (pty - py) * 0.04; // the clouds lean even slower
      set("--sp", sp.toFixed(4));
      set("--mx", x.toFixed(1) + "px"); set("--my", y.toFixed(1) + "px");
      set("--px", px.toFixed(3)); set("--py", py.toFixed(3));
      const moving = Math.abs(spT - sp) > 0.0005 || Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ||
        Math.abs(ptx - px) + Math.abs(pty - py) > 0.002;
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
    set("--sp", sp.toFixed(4));
    window.addEventListener("scroll", () => { spT = scrollProgress(); wake(); }, { passive: true });

    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        tx = e.clientX; ty = e.clientY;
        ptx = tx / window.innerWidth - 0.5; pty = ty / window.innerHeight - 0.5;
        if (!glow.classList.contains("is-pointer")) { x = tx; y = ty; glow.classList.add("is-pointer"); }
        wake();
      }, { passive: true });
      document.addEventListener("mouseout", (e) => {
        if (e.relatedTarget) return;                   // still inside the page
        glow.classList.remove("is-pointer");
        ptx = 0; pty = 0; wake();
      });
    }
  }

  /* Hero photo canvas: live frame size, İzmir time, tap to open on touch screens, and with a
     mouse the photo and tags drift for depth while Özkan's cursor trails the pointer. */
  const visual = document.querySelector("[data-photo]");
  if (visual) {
    const frame = visual.querySelector(".hero__photo");
    const size = visual.querySelector("[data-photo-size]");
    if (size && frame && "ResizeObserver" in window) {
      new ResizeObserver(() => {
        size.textContent = Math.round(frame.offsetWidth) + " × " + Math.round(frame.offsetHeight);
      }).observe(frame);
      size.hidden = false;
    }
    const clock = visual.querySelector("[data-photo-clock]");
    if (clock) {
      const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" });
      const tick = () => { clock.textContent = fmt.format(new Date()); };
      tick();
      setInterval(tick, 20000);
      clock.parentElement.hidden = false;
    }
    if (window.matchMedia("(hover: none)").matches) {
      visual.addEventListener("click", () => visual.classList.toggle("is-open"));
    }
    const cursor = visual.querySelector(".photo-cursor");
    if (cursor && !reduceMotion.matches && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let px = 0, py = 0, tpx = 0, tpy = 0;          // depth: -1 → 1 across the frame
      let cx = 0, cy = 0, tcx = 0, tcy = 0;          // the cursor's offset from where it rests
      let raf = 0;
      const tick = () => {
        px += (tpx - px) * 0.08; py += (tpy - py) * 0.08;
        cx += (tcx - cx) * 0.07; cy += (tcy - cy) * 0.07;
        visual.style.setProperty("--px", px.toFixed(3));
        visual.style.setProperty("--py", py.toFixed(3));
        cursor.style.setProperty("--cx", cx.toFixed(1) + "px");
        cursor.style.setProperty("--cy", cy.toFixed(1) + "px");
        const moving = Math.abs(tpx - px) + Math.abs(tpy - py) > 0.002 || Math.abs(tcx - cx) + Math.abs(tcy - cy) > 0.5;
        raf = moving ? requestAnimationFrame(tick) : 0;
      };
      const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
      visual.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const r = visual.getBoundingClientRect();
        tpx = ((e.clientX - r.left) / r.width) * 2 - 1;
        tpy = ((e.clientY - r.top) / r.height) * 2 - 1;
        // trail a little behind and below-right of the pointer, like a teammate's cursor,
        // but never past the frame's edges (it would push the page wider)
        const x = Math.max(0, Math.min(r.width - cursor.offsetWidth, e.clientX - r.left + 24));
        const y = Math.max(0, Math.min(r.height - cursor.offsetHeight, e.clientY - r.top + 20));
        tcx = x - cursor.offsetLeft;
        tcy = y - cursor.offsetTop;
        visual.classList.add("is-following");
        wake();
      }, { passive: true });
      visual.addEventListener("pointerleave", () => {
        tpx = tpy = tcx = tcy = 0;
        visual.classList.remove("is-following");
        wake();
      });
    }
  }

  /* Soft reveal on scroll ------------------------------------------------- */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length && "IntersectionObserver" in window && !reduceMotion.matches) {
    root.classList.add("js-reveal");
    // Packages: tag the pieces of each deliverable drawing so CSS can build it piece by piece.
    // Groups that carry a transform (a phone, a browser) are opened up so their contents build in.
    document.querySelectorAll(".package__visual svg").forEach((svg) => {
      const parts = [];
      [...svg.children].forEach((el) => {
        if (el.tagName.toLowerCase() === "g" && el.hasAttribute("transform")) parts.push(...el.children);
        else parts.push(el);
      });
      parts.forEach((el, i) => {
        el.style.setProperty("--pd", Math.round((i / parts.length) * 900) + "ms");
        // Pieces with their own hover animation build in another way (see style.css)
        if (!el.matches(".mi-draw, .mi-flick, .mi-caret")) el.classList.add("part");
      });
    });
    // Headlines marked data-split rise in word by word: each word gets a mask (.split-word).
    // Screen readers get the whole sentence from aria-label instead of the pieces.
    document.querySelectorAll("[data-split]").forEach((el) => {
      if (el.children.length) return;               // plain text only
      const text = el.textContent.trim();
      el.setAttribute("aria-label", text);
      el.textContent = "";
      text.split(/\s+/).forEach((word, i) => {
        if (i) el.append(" ");
        const mask = document.createElement("span");
        const inner = document.createElement("span");
        mask.className = "split-word";
        mask.setAttribute("aria-hidden", "true");
        inner.textContent = word;
        inner.style.setProperty("--wi", String(i));
        mask.append(inner);
        el.append(mask);
      });
    });
    const onEnter = (entries, observer) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-in"); observer.unobserve(en.target); }
      });
    };
    const io = new IntersectionObserver(onEnter, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    // Project cards and the contact card wait until a fifth is on screen, so their entrance plays in view
    const ioLate = new IntersectionObserver(onEnter, { threshold: 0.2 });
    revealEls.forEach((el) => (el.matches(".work-card, .contact-card") ? ioLate : io).observe(el));
  }

  /* In numbers: count up + draw the mini charts once the card is in view --- */
  const stats = document.querySelector("[data-stats]");
  if (stats) {
    // One dot per client, coloured by region (counts come from the legend)
    const dots = stats.querySelector("[data-dots]");
    const legend = [...stats.querySelectorAll("[data-region][data-count]")];
    if (dots) {
      let i = 0;
      legend.forEach((btn) => {
        for (let k = 0; k < Number(btn.dataset.count); k++) {
          const dot = document.createElement("i");
          dot.dataset.region = btn.dataset.region;
          dot.style.setProperty("--i", String(i++));
          dots.appendChild(dot);
        }
      });
    }

    // Legend: hover / focus previews a region, click (or tap) pins it
    const clients = stats.querySelector(".clients");
    let pinned = null;
    const show = (region) => {
      if (region) clients.dataset.active = region; else delete clients.dataset.active;
      legend.forEach((b) => b.classList.toggle("is-active", b.dataset.region === region));
    };
    legend.forEach((btn) => {
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("pointerenter", () => show(btn.dataset.region));
      btn.addEventListener("pointerleave", () => show(pinned));
      btn.addEventListener("focus", () => show(btn.dataset.region));
      btn.addEventListener("blur", () => show(pinned));
      btn.addEventListener("click", () => {
        pinned = pinned === btn.dataset.region ? null : btn.dataset.region;
        legend.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.region === pinned)));
        show(pinned);
      });
    });

    // Bars: a tap shows that year's count on touch screens
    const bars = stats.querySelector(".bars__list");
    if (bars) {
      bars.addEventListener("click", (e) => {
        const bar = e.target.closest("li");
        bars.querySelectorAll(".is-tip").forEach((b) => { if (b !== bar) b.classList.remove("is-tip"); });
        if (bar) bar.classList.toggle("is-tip");
      });
    }

    // Count-up (skipped when the visitor prefers reduced motion)
    const nums = [...stats.querySelectorAll("[data-count-to]")];
    if ("IntersectionObserver" in window && !reduceMotion.matches) {
      root.classList.add("js-stats");
      nums.forEach((n) => { n.textContent = "0"; });
      const countUp = (el) => {
        const to = Number(el.dataset.countTo);
        const start = performance.now();
        const dur = 1300;
        const tick = (now) => {
          const p = Math.min(1, (now - start) / dur);
          el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };
      const statsIo = new IntersectionObserver((entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        statsIo.disconnect();
        setTimeout(() => {
          stats.classList.add("is-live");
          nums.forEach(countUp);
        }, 200);
      }, { threshold: 0.35 });
      statsIo.observe(stats);
    }
  }

  /* Toolkit tiles and "Included" items: a tap opens one at a time
     (hover and keyboard focus are handled in CSS) */
  [".tool", ".assurance"].forEach((selector) => {
    const items = [...document.querySelectorAll(selector)];
    items.forEach((item) => {
      item.addEventListener("click", () => {
        const on = !item.classList.contains("is-on");
        items.forEach((i) => i.classList.remove("is-on"));
        item.classList.toggle("is-on", on);
      });
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(selector)) items.forEach((i) => i.classList.remove("is-on"));
    });
  });

  /* Copy email ------------------------------------------------------------ */
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const label = btn.querySelector("[data-copy-label]");
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        if (label) {
          label.textContent = "Copied";
          setTimeout(() => { label.textContent = "Copy"; }, 1800);
        }
      } catch (e) {
        window.location.href = "mailto:" + btn.dataset.copy;
      }
    });
  });

  /* "Get my quote" on a package pre-selects that service in the form;
     data-prefill-message also starts the message (only if it is still empty) */
  document.querySelectorAll("[data-prefill], [data-prefill-message]").forEach((link) => {
    link.addEventListener("click", () => {
      const box = link.dataset.prefill && document.querySelector('input[name="services"][value="' + link.dataset.prefill + '"]');
      if (box) { box.checked = true; box.dispatchEvent(new Event("change", { bubbles: true })); }
      const message = document.getElementById("f-message");
      if (link.dataset.prefillMessage && message && !message.value.trim()) {
        message.value = link.dataset.prefillMessage;
        message.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
  });

  /* Quote form (Formspree) ------------------------------------------------ */
  const form = document.querySelector("[data-quote-form]");
  if (form) {
    const status = form.querySelector("[data-form-status]");
    const btn = form.querySelector("[data-submit]");
    const btnLabel = btn.querySelector("[data-submit-label]");
    const sendText = btnLabel.textContent;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const TICK = '<svg class="form-status__icon" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="14"/><path pathLength="1" d="M8.5 14.5l3.6 3.6 7.4-7.6"/></svg>';
    const say = (msg, state) => {
      status.textContent = msg;
      status.dataset.state = state || "";
      if (state === "success") status.insertAdjacentHTML("afterbegin", TICK);
    };

    // Service cards: a lime tick that pops in and is drawn when the card is picked
    form.querySelectorAll(".pick__box").forEach((box) => {
      box.insertAdjacentHTML("beforeend", '<svg class="pick__tick" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10"/><path pathLength="1" d="M6 10.4l2.7 2.7 5.3-5.6"/></svg>');
    });
    btn.insertAdjacentHTML("beforeend", '<span class="btn__dots" aria-hidden="true"><i></i><i></i><i></i></span>');

    // Progress line: one step each for name, a valid email, a service and the message.
    // The send button looks "ready" once the required fields are valid.
    const progress = form.querySelector("[data-form-progress]");
    const count = form.querySelector("[data-progress-count]");
    const nameField = form.querySelector("#f-name");
    const emailField = form.querySelector("#f-email");
    const messageField = form.querySelector("#f-message");
    const required = [...form.querySelectorAll("[required]")];
    const steps = [
      () => nameField.value.trim() !== "",
      () => emailField.value.trim() !== "" && emailField.validity.valid,
      () => !!form.querySelector('input[name="services"]:checked'),
      () => messageField.value.trim() !== "",
    ];
    let sent = false;                                // just sent: the line stays full until the next edit
    const update = () => {
      const done = sent ? steps.length : steps.filter((s) => s()).length;
      if (progress) {
        progress.style.setProperty("--p", String(done / steps.length));
        progress.classList.toggle("is-full", done === steps.length);
        count.textContent = sent ? "Sent" : done + "/" + steps.length;
      }
      form.classList.toggle("is-ready", !sent && required.every((el) => el.validity.valid));
    };
    if (progress) progress.hidden = false;
    const onEdit = () => { sent = false; update(); };
    form.addEventListener("input", onEdit);
    form.addEventListener("change", onEdit);
    form.addEventListener("reset", () => setTimeout(update));
    update();

    // With a mouse, the send button leans toward the pointer when it comes close
    if (!reduceMotion.matches && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const pull = (x, y) => {
        btn.style.setProperty("--bx", x.toFixed(1) + "px");
        btn.style.setProperty("--by", y.toFixed(1) + "px");
      };
      form.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || btn.disabled) return;
        const r = btn.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const near = Math.abs(dx) < r.width / 2 + 60 && Math.abs(dy) < r.height / 2 + 40;
        if (near) pull(Math.max(-10, Math.min(10, dx * 0.18)), Math.max(-6, Math.min(6, dy * 0.25)));
        else pull(0, 0);
      }, { passive: true });
      form.addEventListener("pointerleave", () => pull(0, 0));
    }

    // Before Formspree is connected, a local preview (localhost) plays the whole send animation
    // without sending anything, so it can be tried out. On the live site it asks for an email instead.
    const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const notConnected = form.action.includes("YOUR_FORM_ID");
      if (notConnected && !isLocal) {
        say("This form isn’t connected yet. Please email " + EMAIL + " directly.", "error");
        return;
      }
      const data = new FormData(form);
      const services = data.getAll("services");
      data.delete("services");
      data.append("services", services.length ? services.join(", ") : "None selected");
      btn.style.minWidth = btn.offsetWidth + "px";    // the button keeps its width while the label changes
      btn.disabled = true;
      btn.classList.remove("is-back");
      btn.classList.add("is-sending");
      btnLabel.textContent = "Sending";
      say("Sending…", "sending");
      let ok = false;
      try {
        const request = notConnected
          ? Promise.resolve({ ok: true })
          : fetch(form.action, { method: "POST", body: data, headers: { Accept: "application/json" } });
        // Let the sending state show for a moment, even on a fast connection
        const [res] = await Promise.all([request, wait(reduceMotion.matches ? 0 : 1100)]);
        if (!res.ok) throw new Error(String(res.status));
        ok = true;
      } catch (err) {
        say("Something went wrong. Please email " + EMAIL + " instead.", "error");
      }
      btn.disabled = false;
      btn.classList.remove("is-sending");
      btnLabel.textContent = sendText;
      btn.style.minWidth = "";
      btn.classList.add("is-back");                  // the arrow comes back in from the other side
      setTimeout(() => btn.classList.remove("is-back"), 600);
      if (ok) {
        form.reset();
        sent = true;
        say("Thank you, your request is in. You’ll hear back within one working day." +
          (notConnected ? " (Local preview: nothing was sent.)" : ""), "success");
      }
    });
  }

  /* Project gallery ---------------------------------------------------------
     A click on a project card opens its screens (from the card's <template>) in the <dialog>.
     Swipe or scroll the row, use the arrows or ← →; Esc, × or a click on the empty area closes. */
  const gallery = document.querySelector("[data-gallery]");
  if (gallery && typeof gallery.showModal === "function") {
    const track = gallery.querySelector("[data-gallery-track]");
    const count = gallery.querySelector("[data-gallery-count]");
    const titleEl = gallery.querySelector("[data-gallery-title]");
    const catEl = gallery.querySelector("[data-gallery-cat]");
    const [prevBtn, nextBtn] = gallery.querySelectorAll("[data-gallery-step]");
    let slides = [];
    let current = 0;
    let frame = 0;

    const allFit = () => track.scrollWidth <= track.clientWidth + 2;
    const nearest = () => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let dist = Infinity;
      slides.forEach((s, i) => {
        const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid);
        if (d < dist) { dist = d; best = i; }
      });
      return best;
    };
    const update = () => {
      frame = 0;
      const fits = allFit();
      gallery.classList.toggle("has-scroll", !fits);
      current = nearest();
      count.textContent = fits
        ? slides.length + (slides.length === 1 ? " screen" : " screens")
        : current + 1 + " / " + slides.length;
      prevBtn.disabled = fits || current === 0;
      nextBtn.disabled = fits || current === slides.length - 1;
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };

    const go = (step) => {
      const s = slides[Math.max(0, Math.min(slides.length - 1, current + step))];
      if (!s) return;
      track.scrollTo({
        left: s.offsetLeft + s.offsetWidth / 2 - track.clientWidth / 2,
        behavior: reduceMotion.matches ? "auto" : "smooth",
      });
    };

    const open = (card) => {
      const tpl = card && card.querySelector("template.work-card__screens");
      if (!tpl) return;
      titleEl.textContent = card.querySelector(".work-card__title").textContent;
      catEl.textContent = (card.querySelector(".work-card__cat") || {}).textContent || "";
      gallery.style.setProperty("--pc", getComputedStyle(card).getPropertyValue("--pc").trim() || "var(--accent)");
      track.replaceChildren();
      slides = [...tpl.content.querySelectorAll("img")].map((src, i) => {
        const fig = document.createElement("figure");
        fig.className = "gallery__slide gallery__slide--" + (src.dataset.kind === "web" ? "web" : "phone");
        fig.style.setProperty("--i", i);
        const img = src.cloneNode();
        img.decoding = "async";
        if (!img.complete) img.addEventListener("load", queue, { once: true });
        fig.append(img);
        track.append(fig);
        return fig;
      });
      gallery.classList.remove("is-closing");
      gallery.showModal();
      track.scrollLeft = 0;
      update();
    };

    const close = () => {
      if (!gallery.open || gallery.classList.contains("is-closing")) return;
      if (reduceMotion.matches) { gallery.close(); return; }
      gallery.classList.add("is-closing");
      const done = () => { clearTimeout(timer); gallery.removeEventListener("animationend", onEnd); gallery.close(); };
      const onEnd = (e) => { if (e.target === gallery) done(); };
      const timer = setTimeout(done, 400);   // in case the animation event never comes
      gallery.addEventListener("animationend", onEnd);
    };

    document.querySelectorAll("[data-gallery-open]").forEach((btn) => {
      btn.addEventListener("click", () => open(btn.closest(".work-card")));
    });
    gallery.querySelector("[data-gallery-close]").addEventListener("click", close);
    prevBtn.addEventListener("click", () => go(-1));
    nextBtn.addEventListener("click", () => go(1));
    gallery.addEventListener("cancel", (e) => { e.preventDefault(); close(); });   // Esc
    gallery.addEventListener("click", (e) => {
      // the empty area around the screens (not a screen or a button) closes it
      if (e.target === gallery || e.target === track || e.target.matches(".gallery__bar, .gallery__nav, .gallery__info")) close();
    });
    gallery.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    gallery.addEventListener("close", () => {
      gallery.classList.remove("is-closing", "has-scroll");
      track.replaceChildren();
      slides = [];
    });
    track.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", () => { if (gallery.open) queue(); });
  }
})();
