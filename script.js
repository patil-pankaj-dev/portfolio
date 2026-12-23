(() => {
  const pages = Array.from(document.querySelectorAll(".page"));
  const indicator = document.getElementById("scroll-indicator");
  const fill = document.getElementById("scroll-indicator-fill");
  const countEl = document.getElementById("scroll-indicator-count");
  const resumeLink = document.getElementById("resume-link");
  const toast = document.getElementById("toast");

  let activeIndex = 0;
  let toastTimer = null;
  let ticking = false;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  function updateScrollIndicator() {
    if (!indicator || !fill || !countEl || pages.length === 0) return;

    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const rawProgress = Math.min(1, Math.max(0, scrollTop / maxScroll));
    // Fill smoothly between 1/5 (first page) and 100% (final page)
    const minFill = 100 / pages.length;
    const fillPercent = minFill + rawProgress * (100 - minFill);
    fill.style.width = `${fillPercent.toFixed(2)}%`;

    // Determine currently active page based on viewport midpoint
    const midpoint = scrollTop + window.innerHeight * 0.45;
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
      isLast ? "Back to top" : `Next page (${Math.min(pages.length, activeIndex + 2)}/${pages.length})`
    );
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      updateScrollIndicator();
      ticking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  updateScrollIndicator();

  if (indicator) {
    indicator.addEventListener("click", () => {
      const nextIndex = activeIndex >= pages.length - 1 ? 0 : activeIndex + 1;
      pages[nextIndex].scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // Smooth reveal for project sections while scrolling
  const revealItems = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  }

  // Friendly notice for placeholder #resume anchor
  if (resumeLink) {
    resumeLink.addEventListener("click", (event) => {
      event.preventDefault();
      window.history.replaceState(null, "", "#resume");
      showToast("Resume document will be linked here soon.");
    });
  }
})();
