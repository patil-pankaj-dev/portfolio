(() => {
  const pages = Array.from(document.querySelectorAll(".page"));
  const indicator = document.getElementById("scroll-indicator");
  const fill = document.getElementById("scroll-indicator-fill");
  const countEl = document.getElementById("scroll-indicator-count");
  const resumeLink = document.getElementById("resume-link");
  const toast = document.getElementById("toast");

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let activeIndex = 0;
  let toastTimer = null;
  let ticking = false;
  let isTransitioning = false;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  function applyCrossfade(scrollTop, vh) {
    if (prefersReducedMotion || isTransitioning) return;

    const isDesktop = window.innerWidth > 1024;
    if (!isDesktop) {
      // Gentle reveal crossfade on stacked mobile/tablet layouts
      pages.forEach((page) => {
        const inner = page.querySelector(".page-inner");
        if (!inner) return;
        const rect = page.getBoundingClientRect();
        const visiblePx = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
        const ratio = Math.min(1, Math.max(0, visiblePx / Math.min(rect.height, vh)));
        const opacity = 0.25 + 0.75 * Math.pow(ratio, 0.85);
        inner.style.opacity = opacity.toFixed(3);
        inner.style.transform = "translate3d(0, 0, 0)";
      });
      return;
    }

    // Full-screen smooth fade/crossfade tied cleanly to scroll position
    pages.forEach((page) => {
      const inner = page.querySelector(".page-inner");
      if (!inner) return;
      const pageTop = page.offsetTop;
      const pageHeight = Math.max(1, page.offsetHeight);
      const distance = (scrollTop - pageTop) / pageHeight; // 0 when perfectly aligned
      const absDist = Math.min(1, Math.abs(distance));

      // Smooth cosine-eased crossfade: 1 when active, smoothly fades to 0 as next page completes
      const eased = 0.5 * (1 + Math.cos(Math.PI * absDist));
      const opacity = Math.max(0, Math.min(1, Math.pow(eased, 1.15)));
      const shiftY = -distance * 26;
      const scale = 1 - absDist * 0.02;

      page.classList.toggle("is-fading", absDist > 0.01 && absDist < 0.99);
      inner.style.opacity = opacity.toFixed(3);
      inner.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    });
  }

  function updateScrollState() {
    if (!indicator || !fill || !countEl || pages.length === 0) return;

    const vh = Math.max(1, window.innerHeight);
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    const rawProgress = Math.min(1, Math.max(0, scrollTop / maxScroll));

    const minFill = 100 / pages.length;
    const fillPercent = minFill + rawProgress * (100 - minFill);
    fill.style.width = `${fillPercent.toFixed(2)}%`;

    // Active page switches cleanly once the previous page has scrolled past midpoint
    const midpoint = scrollTop + vh * 0.5;
    let current = 0;
    for (let i = 0; i < pages.length; i += 1) {
      if (midpoint >= pages[i].offsetTop) {
        current = i;
      }
    }
    activeIndex = current;
    countEl.textContent = `${activeIndex + 1}/${pages.length}`;

    const isLast = activeIndex === pages.length - 1 || rawProgress >= 0.96;
    indicator.classList.toggle("is-at-end", isLast);
    indicator.setAttribute(
      "aria-label",
      isLast ? "Scroll back to top" : "Scroll to next page"
    );
    indicator.setAttribute(
      "title",
      isLast
        ? "Back to top"
        : `Next page (${Math.min(pages.length, activeIndex + 2)}/${pages.length})`
    );

    applyCrossfade(scrollTop, vh);
  }

  function crossfadeToPage(targetIndex) {
    const clamped = Math.max(0, Math.min(pages.length - 1, targetIndex));
    const targetPage = pages[clamped];
    if (!targetPage) return;

    if (prefersReducedMotion) {
      targetPage.scrollIntoView({ behavior: "auto", block: "start" });
      return;
    }

    if (clamped === activeIndex && Math.abs(window.scrollY - targetPage.offsetTop) < 8) {
      return;
    }

    const fromInner = pages[activeIndex]?.querySelector(".page-inner");
    const toInner = targetPage.querySelector(".page-inner");
    isTransitioning = true;
    document.body.classList.add("is-crossfading");

    if (fromInner) {
      fromInner.style.opacity = "0";
      fromInner.style.transform = "translate3d(0, -14px, 0) scale(0.985)";
    }

    window.setTimeout(() => {
      if (toInner) {
        toInner.style.transition = "none";
        toInner.style.opacity = "0";
        toInner.style.transform = "translate3d(0, 18px, 0) scale(0.988)";
      }

      // Jump cleanly to the exact start of the target page (no halfway stop)
      window.scrollTo({
        top: targetPage.offsetTop,
        behavior: "instant",
      });

      // Force reflow so incoming fade starts smoothly from opacity 0
      if (toInner) {
        void toInner.offsetWidth;
        toInner.style.transition = "";
        toInner.style.opacity = "1";
        toInner.style.transform = "translate3d(0, 0, 0) scale(1)";
      }

      activeIndex = clamped;
      countEl.textContent = `${activeIndex + 1}/${pages.length}`;
      const isLast = activeIndex === pages.length - 1;
      indicator.classList.toggle("is-at-end", isLast);

      const vh = Math.max(1, window.innerHeight);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const rawProgress = Math.min(1, Math.max(0, targetPage.offsetTop / maxScroll));
      const minFill = 100 / pages.length;
      fill.style.width = `${(minFill + rawProgress * (100 - minFill)).toFixed(2)}%`;

      window.setTimeout(() => {
        document.body.classList.remove("is-crossfading");
        isTransitioning = false;
        updateScrollState();
      }, 320);
    }, 220);
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      updateScrollState();
      ticking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  window.addEventListener("load", updateScrollState);
  updateScrollState();

  // Bottom scroll indicator crossfades cleanly to next page (or back to top on Page 5)
  if (indicator) {
    indicator.addEventListener("click", () => {
      const nextIndex = activeIndex >= pages.length - 1 ? 0 : activeIndex + 1;
      crossfadeToPage(nextIndex);
    });
  }

  // Internal section links (#home, #magicback, #filehub, #minios, #smalllanguagemodel)
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    const href = anchor.getAttribute("href");
    if (!href || href === "#resume" || href === "#") return;
    const target = document.querySelector(href);
    if (!target || !target.classList.contains("page")) return;
    const targetIndex = pages.indexOf(target);
    if (targetIndex === -1) return;

    anchor.addEventListener("click", (event) => {
      event.preventDefault();
      window.history.replaceState(null, "", href);
      crossfadeToPage(targetIndex);
    });
  });

  // Friendly notice for placeholder #resume anchor
  if (resumeLink) {
    resumeLink.addEventListener("click", (event) => {
      event.preventDefault();
      window.history.replaceState(null, "", "#resume");
      showToast("Resume document will be linked here soon.");
    });
  }
})();
