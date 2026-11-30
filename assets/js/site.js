gsap.registerPlugin(SplitText, TextPlugin, ScrollTrigger);

window.Webflow = window.Webflow || [];
window.Webflow.push(() => {
  const css = document.createElement("style");
  css.textContent = "option { color: #000; }";
  document.head.appendChild(css);

  const lenis = new Lenis({
    duration: 0.9,
    easing: (t) => 1 - Math.pow(1 - t, 3),
    allowNestedScroll: true,
    smoothWheel: true,
    smoothTouch: false,
  });

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }

  requestAnimationFrame(raf);

  if (typeof ScrollTrigger !== "undefined") {
    lenis.on("scroll", ScrollTrigger.update);
    ScrollTrigger.refresh();
  }
});

window.Webflow = window.Webflow || [];
window.Webflow.push(() => {
  const counters = document.querySelectorAll(".counter");

  function runCounter(element) {
    const raw = element.textContent.trim();
    const numeric = raw.replace(/[^0-9.,-]/g, "").replace(/,/g, "");
    const target = parseFloat(numeric);
    if (Number.isNaN(target)) {
      return;
    }

    const decimals = (numeric.split(".")[1] || "").length;
    const duration = parseFloat(element.getAttribute("data-duration")) || 2;
    const counter = { value: 0 };
    const format = (value) => value.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

    element.textContent = format(0);
    gsap.to(counter, {
      value: target,
      duration,
      ease: "power1.out",
      onUpdate: () => {
        element.textContent = format(counter.value);
      },
    });
  }

  const observer = new IntersectionObserver(
    (entries) => {
      const visibleCounters = entries.filter((entry) => entry.isIntersecting);
      visibleCounters.forEach((entry, index) => {
        window.setTimeout(() => runCounter(entry.target), index * 300);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.2 },
  );

  counters.forEach((counter) => observer.observe(counter));
});
