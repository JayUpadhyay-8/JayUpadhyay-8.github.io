/* =========================================================
   Modern App — Lenis smooth scroll, GSAP reveals, cursor,
   marquee, counters, loader, live clock
   ========================================================= */

(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // -------- Loader --------
  const loader = document.querySelector(".loader");
  const loaderCount = document.querySelector(".loader__count");
  if (loader) {
    let n = 0;
    const tick = () => {
      n += Math.ceil(Math.random() * 8) + 2;
      if (n >= 100) {
        n = 100;
        if (loaderCount) loaderCount.textContent = "100";
        setTimeout(() => {
          loader.classList.add("is-done");
          document.body.dispatchEvent(new CustomEvent("loader:done"));
        }, 320);
        return;
      }
      if (loaderCount) loaderCount.textContent = String(n).padStart(3, "0");
      setTimeout(tick, 60 + Math.random() * 80);
    };
    setTimeout(tick, 200);
  } else {
    document.body.dispatchEvent(new CustomEvent("loader:done"));
  }

  // -------- Lenis smooth scroll --------
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
    lenis.on("scroll", () => {
      if (window.ScrollTrigger) window.ScrollTrigger.update();
    });
  }

  // -------- Header scroll state --------
  const header = document.querySelector(".site-header");
  if (header) {
    const onScroll = () => {
      if (window.scrollY > 12) header.classList.add("scrolled");
      else header.classList.remove("scrolled");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // -------- Live clock (NY time) --------
  const clocks = document.querySelectorAll("[data-clock]");
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const update = () => {
      const t = fmt.format(new Date()) + " NY";
      clocks.forEach((c) => (c.textContent = t));
    };
    update();
    setInterval(update, 1000 * 30);
  }

  // -------- Custom cursor --------
  const cursor = document.querySelector(".cursor");
  const cursorDot = document.querySelector(".cursor__dot");
  if (cursor && cursorDot && window.matchMedia("(hover: hover)").matches) {
    let mx = 0, my = 0, cx = 0, cy = 0, dx = 0, dy = 0;
    window.addEventListener("pointermove", (e) => {
      mx = e.clientX;
      my = e.clientY;
      dx = e.clientX;
      dy = e.clientY;
    });
    const tick = () => {
      cx += (mx - cx) * 0.18;
      cy += (my - cy) * 0.18;
      cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
      cursorDot.style.transform = `translate(${dx}px, ${dy}px) translate(-50%, -50%)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    document.querySelectorAll("a, button, [data-cursor='hover']").forEach((el) => {
      el.addEventListener("mouseenter", () => cursor.classList.add("is-hover"));
      el.addEventListener("mouseleave", () => cursor.classList.remove("is-hover"));
    });
  }

  // -------- GSAP reveals --------
  function setupReveals() {
    if (!window.gsap || !window.ScrollTrigger || reduce) {
      document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-in"));
      return;
    }
    window.gsap.registerPlugin(window.ScrollTrigger);

    document.querySelectorAll(".reveal").forEach((el) => {
      window.ScrollTrigger.create({
        trigger: el,
        start: "top 88%",
        once: true,
        onEnter: () => el.classList.add("is-in"),
      });
    });

    // Hero title char animation
    const heroTitle = document.querySelector(".hero-title");
    if (heroTitle && !heroTitle.dataset.split) {
      heroTitle.dataset.split = "1";
      const lines = heroTitle.querySelectorAll(".line span");
      window.gsap.set(lines, { yPercent: 100 });
      document.body.addEventListener("loader:done", () => {
        window.gsap.to(lines, {
          yPercent: 0,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.08,
          delay: 0.2,
        });
      }, { once: true });
    }
  }

  // -------- Stats counters --------
  function setupCounters() {
    const counters = document.querySelectorAll("[data-count]");
    if (!counters.length || !window.ScrollTrigger || reduce) {
      counters.forEach((el) => {
        el.textContent = el.dataset.count;
      });
      return;
    }
    counters.forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const decimals = (el.dataset.count.split(".")[1] || "").length;
      window.ScrollTrigger.create({
        trigger: el,
        start: "top 85%",
        once: true,
        onEnter: () => {
          const obj = { v: 0 };
          window.gsap.to(obj, {
            v: target,
            duration: 2,
            ease: "expo.out",
            onUpdate: () => {
              el.textContent = obj.v.toFixed(decimals);
            },
          });
        },
      });
    });
  }

  // -------- Work list hover preview --------
  function setupWorkPreview() {
    const preview = document.querySelector(".work__preview");
    const rows = document.querySelectorAll("[data-preview]");
    if (!preview || !rows.length) return;

    let mx = 0, my = 0;
    window.addEventListener("pointermove", (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (preview.classList.contains("is-active")) {
        preview.style.left = mx + "px";
        preview.style.top = my + "px";
      }
    });

    rows.forEach((row) => {
      row.addEventListener("mouseenter", () => {
        const img = row.dataset.preview;
        if (img) {
          preview.style.backgroundImage = `url('${img}')`;
          preview.style.left = mx + "px";
          preview.style.top = my + "px";
          preview.classList.add("is-active");
        }
      });
      row.addEventListener("mouseleave", () => {
        preview.classList.remove("is-active");
      });
    });
  }

  // -------- Smooth in-page anchors via Lenis --------
  function setupAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      const id = a.getAttribute("href");
      if (!id || id === "#") return;
      a.addEventListener("click", (e) => {
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(target, { offset: -80 });
        else target.scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  // -------- Modal for MCP fullscreen --------
  function setupModal() {
    const modal = document.getElementById("experiment-modal");
    const openBtn = document.getElementById("open-experiment");
    const closeBtn = document.getElementById("close-experiment");
    if (!modal || !openBtn) return;
    openBtn.addEventListener("click", () => {
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
    });
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
      });
    }
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("open")) {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
      }
    });
  }

  // -------- Init --------
  function init() {
    setupReveals();
    setupCounters();
    setupWorkPreview();
    setupAnchors();
    setupModal();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
