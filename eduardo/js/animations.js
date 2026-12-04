export function initEntranceAnimations() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (typeof Element === "undefined" || typeof Element.prototype.animate !== "function") return;

  const hero = document.querySelector(".hero-copy");
  if (hero) {
    hero.animate(
      [
        { transform: "translateY(24px)", opacity: 0, filter: "blur(8px)" },
        { transform: "translateY(0)", opacity: 1, filter: "blur(0)" }
      ],
      { duration: 900, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" }
    );
  }

  document.querySelectorAll(".student-card").forEach((card, index) => {
    card.animate(
      [
        { transform: "translateY(48px)", opacity: 0 },
        { transform: "translateY(0)", opacity: 1 }
      ],
      {
        duration: 900,
        delay: 180 + index * 160,
        easing: "cubic-bezier(.16,1,.3,1)",
        fill: "both"
      }
    );
  });
}

export function runScreenTransition(onCovered, color = "#080d18") {
  const overlay = document.querySelector(".transition-overlay");
  const word = document.querySelector(".transition-word");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches
    || !overlay
    || typeof overlay.animate !== "function") {
    onCovered();
    return;
  }
  overlay.style.backgroundColor = color;
  overlay.style.transformOrigin = "bottom";

  let contentChanged = false;
  const transition = async () => {
    await overlay.animate(
      [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
      { duration: 480, easing: "cubic-bezier(.83,0,.17,1)", fill: "both" }
    ).finished;
    await word.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 200, easing: "ease-out", fill: "both" }
    ).finished;
    contentChanged = true;
    onCovered();
    await word.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 180, easing: "ease-in", fill: "both" }
    ).finished;
    overlay.style.transformOrigin = "top";
    await overlay.animate(
      [{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }],
      { duration: 580, easing: "cubic-bezier(.83,0,.17,1)", fill: "both" }
    ).finished;
  };
  transition().catch(error => {
    if (error.name !== "AbortError" && !contentChanged) {
      console.error("No se pudo completar la transición de pantalla.", error);
      onCovered();
    } else if (error.name !== "AbortError") {
      console.error("No se pudo completar la salida de la transición.", error);
    }
  });
}

const contentTransitions = new WeakMap();
export function runContentTransition(element, onCovered) {
  if (!element || typeof onCovered !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches
    || typeof element.animate !== "function") {
    onCovered();
    return;
  }

  contentTransitions.get(element)?.cancel();
  const closing = element.animate(
    [
      { opacity: 1, transform: "translateY(0)" },
      { opacity: 0, transform: "translateY(8px)" }
    ],
    { duration: 160, easing: "ease-in" }
  );
  contentTransitions.set(element, closing);
  closing.finished.then(() => {
    if (contentTransitions.get(element) !== closing) return;
    onCovered();
    if (element.hidden) {
      contentTransitions.delete(element);
      return;
    }
    const opening = element.animate(
      [
        { opacity: 0, transform: "translateY(-8px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      { duration: 260, easing: "cubic-bezier(.16,1,.3,1)" }
    );
    contentTransitions.set(element, opening);
    opening.finished.then(() => {
      if (contentTransitions.get(element) === opening) contentTransitions.delete(element);
    }).catch(error => {
      if (error.name !== "AbortError") console.error("No se pudo abrir el contenido.", error);
    });
  }).catch(error => {
    if (error.name !== "AbortError") console.error("No se pudo cerrar el contenido.", error);
  });
}

export function initContentAnimations() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const targets = document.querySelectorAll(
    ".profile-hero-content, .profile-portrait, .section-heading, .stat-card, "
    + ".capability-card, .work-card, .showcase-value, .timeline-item, "
    + ".comparison-person"
  );
  if (reducedMotion || !("IntersectionObserver" in window)) {
    targets.forEach(target => target.classList.add("is-revealed"));
    return;
  }
  document.body.classList.add("motion-ready");
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
  targets.forEach(target => {
    target.classList.add("motion-reveal");
    observer.observe(target);
  });
}