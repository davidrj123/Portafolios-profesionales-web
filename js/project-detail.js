function appendDetailSection(container, title, content) {
  if (content == null || content === "" || (Array.isArray(content) && content.length === 0)) return;
  const section = document.createElement("section");
  section.className = "detail-section";
  const heading = document.createElement("h3");
  heading.textContent = title;
  section.append(heading);

  if (Array.isArray(content)) {
    const list = document.createElement("ul");
    for (const item of content) {
      const listItem = document.createElement("li");
      listItem.textContent = item.title || item;
      list.append(listItem);
    }
    section.append(list);
  } else {
    const paragraph = document.createElement("p");
    paragraph.textContent = content;
    section.append(paragraph);
  }
  container.append(section);
}

function isSafeUrl(value) {
  try {
    return ["http:", "https:"].includes(new URL(value, window.location.href).protocol);
  } catch {
    return false;
  }
}

function getEvidenceTarget(item) {
  if (typeof item.url === "string" && isSafeUrl(item.url)) return item.url;
  if (typeof item.path !== "string") return null;
  if (/^(?:[A-Za-z]:[\\/]|\\\\|\/)/.test(item.path)) return null;
  if (item.path.split(/[\\/]/).includes("..")) return null;
  try {
    const url = new URL(item.path, window.location.href);
    if (url.origin !== window.location.origin) return null;
    return url.href;
  } catch {
    return null;
  }
}

function getEvidenceKind(item, target) {
  if (item.type) return normalizeEvidenceType(item.type);
  const lowerTarget = target.split(/[?#]/)[0].toLowerCase();
  if (/\.(png|jpe?g|gif|webp|svg)$/.test(lowerTarget)) return "image";
  if (/\.pdf$/.test(lowerTarget)) return "pdf";
  if (/\.zip$/.test(lowerTarget)) return "document";
  if (/\.((docx?|xlsx?|pptx?|txt|md|csv))$/.test(lowerTarget)) return "document";
  if (/(youtube\.com|youtu\.be|vimeo\.com)/.test(lowerTarget)) return "video";
  if (/github\.com/.test(lowerTarget)) return "github";
  return "link";
}

function normalizeEvidenceType(value) {
  const normalized = String(value).toLowerCase();
  if (["image", "screenshots", "screenshot", "captura"].includes(normalized)) return "image";
  if (["pdf"].includes(normalized)) return "pdf";
  if (["document", "documents", "archivo", "file", "zip"].includes(normalized)) return "document";
  if (["github", "repository", "repositorio"].includes(normalized)) return "github";
  if (["video"].includes(normalized)) return "video";
  return "link";
}

function isValidDate(value) {
  if (typeof value !== "string") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function openWorkDetail(work, evidence, portfolioSubject) {
  const dialog = document.querySelector("[data-work-detail]");
  const content = dialog.querySelector("[data-detail-content]");
  content.replaceChildren();

  const header = document.createElement("header");
  header.className = "detail-header";
  if (work.category) {
    const category = document.createElement("span");
    category.className = "detail-category";
    category.textContent = work.category;
    header.append(category);
  }
  const title = document.createElement("h2");
  title.id = "work-detail-title";
  title.textContent = work.title;
  header.append(title);
  content.append(header);

  appendDetailSection(content, "Descripción", work.fullDescription || work.description);

  const metadata = document.createElement("dl");
  metadata.className = "detail-meta";
  const fields = [
    ["Materia", work.subject || portfolioSubject],
    ["Fecha", isValidDate(work.date) ? work.date : null],
    ["Tipo", work.kind === "project"
      ? "Proyecto"
      : work.type === "individual"
        ? "Individual"
        : work.type === "grupal"
          ? "Grupal"
          : null],
    ["Categoría", work.category],
    ["Actividad", work.activityType]
  ];
  for (const [label, value] of fields) {
    if (!value) continue;
    const term = document.createElement("dt");
    term.textContent = label;
    const description = document.createElement("dd");
    description.textContent = value;
    metadata.append(term, description);
  }
  if (metadata.childElementCount) content.append(metadata);

  appendDetailSection(content, "Tecnologías", Array.isArray(work.technologies) ? work.technologies : null);
  appendDetailSection(content, "Aprendizajes", work.learnings);
  appendDetailSection(content, "Reflexión", work.reflection);

  const workEvidence = evidence.filter(item =>
    item.workId === work.id && item.workType === work.kind);
  const validEvidence = workEvidence
    .map(item => ({ item, target: getEvidenceTarget(item) }))
    .filter(entry => entry.target);
  if (validEvidence.length) {
    const section = document.createElement("section");
    section.className = "detail-section";
    const heading = document.createElement("h3");
    heading.textContent = "Evidencias";
    section.append(heading);

    const gallery = document.createElement("div");
    gallery.className = "detail-evidence";
    for (const { item, target } of validEvidence) {
      const kind = getEvidenceKind(item, target);
      if (kind === "image") {
        const figure = document.createElement("figure");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "detail-evidence-image";
        button.setAttribute("aria-label", `Ampliar imagen: ${item.title || "Evidencia"}`);
        const image = document.createElement("img");
        image.src = target;
        image.alt = item.title || "Evidencia";
        image.loading = "lazy";
        button.append(image);
        button.addEventListener("click", () => openEvidenceLightbox(target, item.title || "Evidencia"));
        figure.append(button);
        if (item.title) {
          const caption = document.createElement("figcaption");
          caption.textContent = item.title;
          figure.append(caption);
        }
        gallery.append(figure);
        continue;
      }

      const link = document.createElement("a");
      link.href = target;
      link.textContent = item.title || kind;
      link.className = `evidence-link evidence-link--${kind}`;
      if (typeof item.path === "string" && typeof item.url !== "string") link.setAttribute("download", "");
      else {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      gallery.append(link);
    }
    section.append(gallery);
    content.append(section);
  }

  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function openEvidenceLightbox(target, title) {
  const lightbox = document.querySelector("[data-evidence-lightbox]");
  if (!lightbox) return;
  const image = lightbox.querySelector("[data-evidence-lightbox-image]");
  const heading = lightbox.querySelector("[data-evidence-lightbox-title]");
  image.src = target;
  image.alt = title;
  image.draggable = false;
  heading.textContent = title;
  if (typeof lightbox.showModal === "function") lightbox.showModal();
  else lightbox.setAttribute("open", "");
  requestAnimationFrame(() => setEvidenceZoom(lightbox, 1, true));
}

function setEvidenceZoom(lightbox, scale, resetPosition = false) {
  const stage = lightbox.querySelector(".evidence-lightbox-image");
  const image = lightbox.querySelector("[data-evidence-lightbox-image]");
  if (!image.naturalWidth || !image.naturalHeight || !stage.clientWidth || !stage.clientHeight) return;

  const currentRect = image.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  const currentZoom = Number(image.dataset.zoom || 1);
  const anchorX = resetPosition || !currentRect.width
    ? .5
    : Math.min(1, Math.max(0, (stageRect.left + stage.clientWidth / 2 - currentRect.left) / currentRect.width));
  const anchorY = resetPosition || !currentRect.height
    ? .5
    : Math.min(1, Math.max(0, (stageRect.top + stage.clientHeight / 2 - currentRect.top) / currentRect.height));
  const originX = currentRect.left - stageRect.left + stage.scrollLeft;
  const originY = currentRect.top - stageRect.top + stage.scrollTop;
  const zoom = Math.min(3, Math.max(1, scale));
  const fitScale = Math.min(
    1,
    stage.clientWidth / image.naturalWidth,
    stage.clientHeight / image.naturalHeight
  );
  const width = image.naturalWidth * fitScale * zoom;
  const height = image.naturalHeight * fitScale * zoom;

  image.style.width = `${width}px`;
  image.style.height = `${height}px`;
  image.dataset.zoom = String(zoom);
  stage.classList.toggle("is-zoomed", zoom > 1);
  stage.scrollLeft = resetPosition
    ? 0
    : originX + anchorX * width - stage.clientWidth / 2;
  stage.scrollTop = resetPosition
    ? 0
    : originY + anchorY * height - stage.clientHeight / 2;

  const zoomReset = lightbox.querySelector("[data-evidence-zoom-reset]");
  if (zoomReset) zoomReset.textContent = `${Math.round(zoom * 100)}%`;
}

export function initWorkDetail() {
  const dialog = document.querySelector("[data-work-detail]");
  const closeButton = dialog.querySelector("[data-detail-close]");
  const lightbox = document.querySelector("[data-evidence-lightbox]");
  const lightboxClose = lightbox?.querySelector("[data-evidence-lightbox-close]");
  const lightboxImage = lightbox?.querySelector("[data-evidence-lightbox-image]");
  const zoomOut = lightbox?.querySelector("[data-evidence-zoom-out]");
  const zoomReset = lightbox?.querySelector("[data-evidence-zoom-reset]");
  const zoomIn = lightbox?.querySelector("[data-evidence-zoom-in]");
  const stage = lightbox?.querySelector(".evidence-lightbox-image");
  if (stage) {
    stage.tabIndex = 0;
    stage.setAttribute("aria-label", "Imagen ampliada; usa la rueda o arrastra para desplazarte");
    let panStart = null;
    stage.addEventListener("pointerdown", event => {
      if (Number(lightboxImage.dataset.zoom || 1) <= 1 || event.button !== 0) return;
      panStart = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        left: stage.scrollLeft,
        top: stage.scrollTop
      };
      stage.setPointerCapture(event.pointerId);
      stage.classList.add("is-panning");
      event.preventDefault();
    });
    stage.addEventListener("pointermove", event => {
      if (!panStart || event.pointerId !== panStart.pointerId) return;
      stage.scrollLeft = panStart.left - (event.clientX - panStart.x);
      stage.scrollTop = panStart.top - (event.clientY - panStart.y);
    });
    const stopPanning = event => {
      if (!panStart || (event && event.pointerId !== panStart.pointerId)) return;
      panStart = null;
      stage.classList.remove("is-panning");
    };
    stage.addEventListener("pointerup", stopPanning);
    stage.addEventListener("pointercancel", stopPanning);
    stage.addEventListener("lostpointercapture", stopPanning);
  }
  const currentZoom = () => Number(lightboxImage?.dataset.zoom || 1);
  zoomOut?.addEventListener("click", () => setEvidenceZoom(lightbox, currentZoom() - .25));
  zoomReset?.addEventListener("click", () => setEvidenceZoom(lightbox, 1, true));
  zoomIn?.addEventListener("click", () => setEvidenceZoom(lightbox, currentZoom() + .25));
  lightboxImage?.addEventListener("load", () =>
    setEvidenceZoom(lightbox, currentZoom(), true));
  window.addEventListener("resize", () => {
    if (lightbox?.open) setEvidenceZoom(lightbox, currentZoom());
  });
  const closeLightbox = () => {
    if (!lightbox) return;
    if (typeof lightbox.close === "function") lightbox.close();
    else lightbox.removeAttribute("open");
  };
  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightbox) {
    lightbox.addEventListener("click", event => {
      if (event.target === lightbox) closeLightbox();
    });
    lightbox.addEventListener("cancel", event => {
      event.preventDefault();
      closeLightbox();
    });
  }
  const closeDialog = () => {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  };
  closeButton.addEventListener("click", () => {
    closeDialog();
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) closeDialog();
  });
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    closeDialog();
  });
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeDialog();
    }
  });
}
