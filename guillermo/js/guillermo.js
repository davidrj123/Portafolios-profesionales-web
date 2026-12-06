
const DATA_URL = "../data/guillermo/portfolio.json?v=personal-v3";

const normalize = value => String(value ?? "")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .trim();

const $ = (selector, scope = document) => scope.querySelector(selector);

function makeTag(label) {
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = label;
  return tag;
}

function makeSection(title, value, isList = false) {
  if (!value || (Array.isArray(value) && !value.length)) return null;
  const section = document.createElement("section");
  section.className = "dialog-section";
  const heading = document.createElement("h3");
  heading.textContent = title;
  section.append(heading);

  if (isList && Array.isArray(value)) {
    const tags = document.createElement("div");
    tags.className = "dialog-tags";
    value.forEach(item => tags.append(makeTag(item)));
    section.append(tags);
  } else {
    const paragraph = document.createElement("p");
    paragraph.textContent = value;
    section.append(paragraph);
  }
  return section;
}

function makeEvidenceSection(evidence) {
  if (!Array.isArray(evidence) || !evidence.length) return null;

  const section = document.createElement("section");
  section.className = "dialog-section dialog-evidence";

  const heading = document.createElement("h3");
  heading.textContent = "Evidencia del trabajo";

  const gallery = document.createElement("div");
  gallery.className = "evidence-gallery";

  evidence.forEach(item => {
    if (!item?.src) return;

    const figure = document.createElement("figure");
    figure.className = "evidence-figure";

    const image = document.createElement("img");
    image.src = item.src;
    image.alt = item.alt || "Evidencia de la actividad";
    image.loading = "lazy";

    const caption = document.createElement("figcaption");
    caption.textContent = item.caption || "Material incluido en la entrega original.";

    figure.append(image, caption);
    gallery.append(figure);
  });

  if (!gallery.children.length) return null;
  section.append(heading, gallery);
  return section;
}

function openDetails(work, kind) {
  const dialog = $("[data-detail-dialog]");
  const content = $("[data-dialog-content]");
  content.replaceChildren();

  const category = document.createElement("span");
  category.className = "dialog-category";
  category.textContent = work.category || (kind === "project" ? "Proyecto académico" : "Actividad académica");

  const title = document.createElement("h2");
  title.id = "detail-title";
  title.textContent = work.title;

  content.append(category, title);
  if (work.image) {
    const figure = document.createElement("figure");
    figure.className = "dialog-evidence";
    const image = document.createElement("img");
    image.src = `../${work.image}`;
    image.alt = work.imageAlt || `Evidencia visual de ${work.title}`;
    image.loading = "lazy";
    image.decoding = "async";
    const caption = document.createElement("figcaption");
    caption.textContent = "Recurso visual extraído de los archivos originales del proyecto.";
    figure.append(image, caption);
    content.append(figure);
  }
  const description = makeSection("Descripción", work.fullDescription || work.description);
  if (description) content.append(description);

  const evidence = makeEvidenceSection(work.evidence);
  if (evidence) content.append(evidence);

  const metadata = [];
  if (work.subject) metadata.push(work.subject);
  if (work.date) metadata.push(new Date(`${work.date}T12:00:00`).toLocaleDateString("es-BO", {
    day: "2-digit", month: "long", year: "numeric"
  }));
  if (kind === "project") metadata.push("Proyecto");
  else if (work.type === "grupal") metadata.push("Trabajo colaborativo");
  else if (work.type === "individual") metadata.push("Trabajo individual");
  if (work.activityType) metadata.push(work.activityType);
  if (work.dateStatus === "referencia") metadata.push("Fecha de referencia (pendiente de verificar)");
  else if (work.dateStatus === "confirmada") metadata.push("Fecha confirmada");

  if (metadata.length) {
    const meta = makeSection("Ficha", metadata.join(" · "));
    if (meta) content.append(meta);
  }

  const technologies = makeSection("Tecnologías y conceptos", work.technologies, true);
  const learnings = makeSection("Aprendizajes", work.learnings);
  const reflection = makeSection("Reflexión", work.reflection);
  const dateContext = work.dateStatus === "referencia"
    ? makeSection("Nota sobre la fecha", work.dateNote)
    : work.dateSource ? makeSection("Fuente de fecha", work.dateSource) : null;
  [technologies, learnings, reflection, dateContext].filter(Boolean).forEach(section => content.append(section));

  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

const skillVisuals = [
  { match: /html|estructura|formulario/i, icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/html5/html5-original.svg", label: "ESTRUCTURA" },
  { match: /css|maquetacion|estilos/i, icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/css3/css3-original.svg", label: "DISEÑO VISUAL" },
  { match: /bootstrap|interfaz/i, icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/bootstrap/bootstrap-original.svg", label: "INTERFACES" },
  { match: /javascript|dom|eventos/i, icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/javascript/javascript-original.svg", label: "INTERACTIVIDAD" },
  { match: /investigacion|tecnologias|servicios/i, icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg", label: "ANÁLISIS" },
  { match: /git|github|colaborativo/i, icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/git/git-original.svg", label: "COLABORACIÓN" }
];
const technologyIcons = {
  HTML5:"html5", CSS3:"css3", JavaScript:"javascript", Bootstrap:"bootstrap",
  Git:"git", GitHub:"github", React:"react", Vue:"vuejs", TypeScript:"typescript",
  Angular:"angular", jQuery:"jquery", Elm:"elm", Swift:"swift", DOM:"javascript",
  Web:"html5", DHCP:"linux", VPN:"linux", Proxy:"linux", FTP:"linux", HPC:"linux",
  Groupware:"github", "Bases de datos":"mysql", Squid:"linux", Linux:"linux",
  ACL:"linux", Firewall:"linux", Redes:"linux"
};
const deviconUrl = name => `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${name}/${name}-original.svg`;
function renderVisualCards(selector, items, kind, fallback) {
  const container = $(selector);
  container.replaceChildren();
  const values = Array.isArray(items) ? items.filter(Boolean) : [];
  if (!values.length) {
    const note = document.createElement("p");
    note.textContent = fallback;
    container.append(note);
    return;
  }
  values.forEach((value, index) => {
    const card = document.createElement("article");
    card.className = kind === "skill" ? "skill-visual-card" : "technology-visual-card";
    const icon = document.createElement("img");
    const visual = kind === "skill"
      ? skillVisuals.find(item => item.match.test(value)) || skillVisuals[4]
      : null;
    const iconName = technologyIcons[value] || "code";
    icon.src = visual?.icon || deviconUrl(iconName);
    icon.alt = "";
    icon.loading = "lazy";
    icon.decoding = "async";
    icon.onerror = () => {
      icon.onerror = null;
      icon.src = "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/devicon/devicon-original.svg";
    };
    const number = document.createElement("span");
    number.className = "visual-card-index";
    number.textContent = String(index + 1).padStart(2, "0");
    const label = document.createElement("span");
    label.className = "visual-card-label";
    label.textContent = kind === "skill" ? visual?.label || "COMPETENCIA" : "TECNOLOGÍA";
    const title = document.createElement("h4");
    title.textContent = value;
    card.append(number, icon, label, title);
    container.append(card);
  });
}


function renderToolUsage(portfolio) {
  const container = $("[data-tool-usage]");
  if (!container) return;
  const works = [...(portfolio.tasks || []), ...(portfolio.projects || [])];
  const tools = portfolio.profile?.technologies || [];
  container.replaceChildren();
  tools.forEach((tool, index) => {
    const count = works.filter(work => (work.technologies || []).some(value =>
      normalize(value) === normalize(tool)
    )).length;
    const percentage = works.length ? Math.round(count / works.length * 100) : 0;
    const item = document.createElement("article");
    item.className = "tool-usage-item reveal";
    item.style.setProperty("--usage-delay", `${index * 75}ms`);
    const ring = document.createElement("div");
    ring.className = "usage-ring";
    ring.style.setProperty("--usage", `${percentage * 3.6}deg`);
    ring.setAttribute("role", "img");
    ring.setAttribute("aria-label", `${tool}: presente en ${percentage}% de los trabajos documentados`);
    const value = document.createElement("strong");
    value.textContent = `${percentage}%`;
    ring.append(value);
    const label = document.createElement("h4");
    label.textContent = tool;
    const detail = document.createElement("span");
    detail.textContent = `${count} de ${works.length} trabajos`;
    item.append(ring, label, detail);
    container.append(item);
  });
  observeReveals(container);
}

function renderProjects(projects) {
  const container = $("[data-project-list]");
  container.replaceChildren();

  projects.forEach((project, index) => {
    const card = document.createElement("article");
    card.className = "project-card reveal";

    const visual = document.createElement("div");
    visual.className = "project-visual";
    if (project.image) {
      const image = document.createElement("img");
      image.className = "project-evidence-image";
      image.src = `../${project.image}`;
      image.alt = project.imageAlt || `Imagen de ${project.title}`;
      image.loading = "lazy";
      visual.append(image);
    }
    const number = document.createElement("span");
    number.className = "project-number";
    number.textContent = `PROJECT / ${String(index + 1).padStart(2, "0")}`;
    const monogram = document.createElement("span");
    monogram.textContent = project.title.includes("Blue Lock") ? "BL" :
      project.title.includes("Sonora") ? "S." : "BN";
    visual.append(number);
    if (!project.image) visual.append(monogram);

    const category = document.createElement("span");
    category.className = "project-category";
    category.textContent = project.category || "Proyecto académico";

    const title = document.createElement("h3");
    title.textContent = project.title;

    const description = document.createElement("p");
    description.textContent = project.description || "";

    const tags = document.createElement("div");
    tags.className = "tag-list";
    (project.technologies || []).forEach(item => tags.append(makeTag(item)));

    const open = document.createElement("button");
    open.type = "button";
    open.className = "project-open";
    open.append(document.createTextNode("Ver mi proyecto"));
    const arrow = document.createElement("span");
    arrow.textContent = "↗";
    open.append(arrow);
    open.addEventListener("click", () => openDetails(project, "project"));

    card.append(visual, category, title, description, tags, open);
    container.append(card);
  });
}

function matchesFilter(work, filter) {
  if (filter === "all") return true;
  if (filter === "individual") return work.type === "individual";
  if (filter === "grupal") return work.type === "grupal";
  if (filter === "practice") return normalize(work.activityType).includes("practica");
  if (filter === "investigation") return normalize(work.activityType).includes("investigacion");
  return true;
}

function renderActivities(tasks) {
  const container = $("[data-activity-list]");
  const position = $("[data-carousel-position]");
  const progress = $("[data-carousel-progress]");
  const empty = $("[data-empty-results]");
  const search = $("[data-search]");
  const count = $("[data-result-count]");
  const filters = [...document.querySelectorAll("[data-filter]")];
  const allWorks = tasks.map(work => ({ ...work, kind: "task" }));
  let activeFilter = "all";
  let visibleWorks = [];

  let scrollSyncFrame = 0;
  let cachedItemStep = 0;
  const syncScrollState = () => {
    if (scrollSyncFrame) return;
    scrollSyncFrame = requestAnimationFrame(() => {
      scrollSyncFrame = 0;
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const ratio = maxScroll ? container.scrollLeft / maxScroll : 0;
    const itemStep = cachedItemStep || container.clientWidth;
    const activeIndex = Math.min(
      visibleWorks.length,
      Math.max(1, Math.floor(container.scrollLeft / Math.max(1, itemStep)) + 1)
    );
    if (position) position.textContent = visibleWorks.length
      ? `${String(activeIndex).padStart(2, "0")} / ${String(visibleWorks.length).padStart(2, "0")}`
      : "00 / 00";
    if (progress) progress.style.width = visibleWorks.length
      ? `${Math.max(4, ratio * 100)}%`
      : "0%";
    });
  };

  const update = () => {
    const query = normalize(search.value);
    visibleWorks = allWorks.filter(work => {
      const text = normalize([
        work.title, work.description, work.fullDescription, work.category,
        work.activityType, ...(work.technologies || [])
      ].join(" "));
      return matchesFilter(work, activeFilter) && (!query || text.includes(query));
    });

    container.replaceChildren();
    empty.hidden = visibleWorks.length > 0;
    count.textContent = `${visibleWorks.length} ${visibleWorks.length === 1 ? "ACTIVIDAD" : "ACTIVIDADES"}`;

    visibleWorks.forEach((work, index) => {
      const card = document.createElement("article");
      card.className = "activity-card carousel-card";

      const number = document.createElement("span");
      number.className = "activity-index";
      number.textContent = String(index + 1).padStart(2, "0");

      const evidence = document.createElement("div");
      evidence.className = "activity-thumb";
      const evidenceImage = work.evidence?.[0];
      if (evidenceImage?.src) {
        const image = document.createElement("img");
        image.src = evidenceImage.src;
        image.alt = evidenceImage.alt || `Evidencia de ${work.title}`;
        image.loading = "lazy";
        image.decoding = "async";
        evidence.append(image);
      } else {
        evidence.classList.add("activity-thumb--empty");
        evidence.textContent = "SIN\nEVIDENCIA";
      }

      const info = document.createElement("div");
      info.className = "activity-info";
      const category = document.createElement("span");
      category.className = "project-category";
      category.textContent = work.category || "Actividad académica";
      const title = document.createElement("h3");
      title.textContent = work.title;
      const description = document.createElement("p");
      description.textContent = work.description || "";

      const meta = document.createElement("div");
      meta.className = "activity-meta";
      const formattedDate = work.date ? new Date(`${work.date}T12:00:00`).toLocaleDateString("es-BO", {
        day: "2-digit", month: "short", year: "numeric"
      }) : null;
      [
        work.type === "grupal" ? "Colaborativa" : "Individual",
        work.activityType,
        formattedDate,
        work.dateStatus === "referencia" ? "Fecha de referencia" :
          work.dateStatus === "confirmada" ? "Fecha confirmada" : null,
        evidenceImage ? "Evidencia disponible" : "Evidencia pendiente"
      ].filter(Boolean).forEach(value => {
        const item = document.createElement("span");
        item.textContent = value;
        meta.append(item);
      });

      info.append(category, title, description, meta);
      const open = document.createElement("button");
      open.type = "button";
      open.className = "activity-open";
      open.setAttribute("aria-label", `Ver evidencia y detalles de ${work.title}`);
      open.textContent = "↗";
      open.addEventListener("click", () => openDetails(work, "task"));
      card.append(number, evidence, info, open);
      container.append(card);
    });

    container.scrollTo({ left: 0, behavior: "instant" });
    const firstCard = container.querySelector(".carousel-card");
    const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
    cachedItemStep = firstCard ? firstCard.getBoundingClientRect().width + gap : container.clientWidth;
    syncScrollState();
    observeReveals(container);
  };

  let searchDebounce;
  search.addEventListener("input", () => {
    window.clearTimeout(searchDebounce);
    searchDebounce = window.setTimeout(update, 110);
  });
  container.addEventListener("scroll", syncScrollState, { passive: true });
  container.addEventListener("wheel", event => {
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && container.scrollWidth > container.clientWidth) {
      event.preventDefault();
      container.scrollBy({ left: event.deltaY, behavior: "auto" });
    }
  }, { passive: false });
  filters.forEach(button => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      filters.forEach(item => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      update();
    });
  });
  update();
}
function renderTimeline(tasks, projects) {
  const container = $("[data-timeline]");
  const dated = [...tasks, ...projects]
    .filter(work => /^\d{4}-\d{2}-\d{2}$/.test(work.date || ""))
    .sort((a, b) => a.date.localeCompare(b.date));

  const columns = window.matchMedia('(max-width: 680px)').matches ? 1 : window.matchMedia('(max-width: 1000px)').matches ? 2 : 3;
  container.replaceChildren();
  container.style.setProperty("--timeline-columns", String(columns));
  dated.forEach((work, index) => {
    const item = document.createElement("li");
    const row = Math.floor(index / columns);
    const positionInRow = index % columns;
    const reverse = row % 2 === 1;
    const column = reverse ? columns - positionInRow : positionInRow + 1;
    const isRowEnd = positionInRow === columns - 1;
    item.className = `timeline-item timeline-step timeline-step--${index % 4} reveal`;
    item.style.gridColumn = String(column);
    item.style.gridRow = String(row + 1);
    item.dataset.step = String(index + 1).padStart(2, "0");
    item.dataset.pathArrow = isRowEnd ? (row < Math.ceil(dated.length / columns) - 1 ? "↓" : "FIN") : (reverse ? "←" : "→");
    if (isRowEnd) item.dataset.turnSide = reverse ? "left" : "right";
    item.style.setProperty("--step-index", String(index));

    const date = document.createElement("time");
    date.className = "timeline-date";
    date.dateTime = work.date;
    const formattedDate = new Date(`${work.date}T12:00:00`).toLocaleDateString("es-BO", {
      day: "2-digit", month: "long", year: "numeric"
    });
    date.textContent = work.dateStatus === "referencia"
      ? `${formattedDate} · fecha de referencia`
      : formattedDate;

    const body = document.createElement("div");
    body.className = "timeline-step-content";
    const title = document.createElement("h3");
    title.textContent = work.title;
    const description = document.createElement("p");
    description.textContent = work.description || "";
    body.append(title, description);
    item.append(date, body);
    container.append(item);
  });
  observeReveals(container);
}
let timelineResizeFrame = 0;
window.addEventListener("resize", () => {
  window.cancelAnimationFrame(timelineResizeFrame);
  timelineResizeFrame = window.requestAnimationFrame(() => {
    if (window.__portfolioTimelineData) renderTimeline(window.__portfolioTimelineData.tasks, window.__portfolioTimelineData.projects);
  });
}, { passive: true });
let revealObserver;
function observeReveals(scope = document) {
  const elements = scope.querySelectorAll(".reveal:not(.is-visible)");
  if (!("IntersectionObserver" in window)) {
    elements.forEach(element => element.classList.add("is-visible"));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
  }
  elements.forEach(element => revealObserver.observe(element));
}


function initNavigation() {
  const themeButton = $(".theme-toggle");
  const savedTheme = localStorage.getItem("guillermo-portfolio-theme");
  if (savedTheme === "light") document.body.classList.add("theme-light");
  const syncThemeButton = () => {
    const light = document.body.classList.contains("theme-light");
    themeButton.setAttribute("aria-label", light ? "Cambiar a tema oscuro" : "Cambiar a tema claro");
    themeButton.title = light ? "Cambiar a tema oscuro" : "Cambiar a tema claro";
    themeButton.querySelector("span").textContent = light ? "☾" : "◐";
    document.querySelector('meta[name="theme-color"]').content = light ? "#eef4f8" : "#080d18";
  };
  syncThemeButton();
  themeButton.addEventListener("click", () => {
    const light = document.body.classList.toggle("theme-light");
    localStorage.setItem("guillermo-portfolio-theme", light ? "light" : "dark");
    syncThemeButton();
  });

  const dialog = $("[data-detail-dialog]");
  $("[data-dialog-close]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  const railLinks = [...document.querySelectorAll(".section-rail a")];
  const sections = railLinks.map(link => document.querySelector(link.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        railLinks.forEach(link => link.classList.toggle("is-current", link.getAttribute("href") === `#${entry.target.id}`));
      });
    }, { rootMargin: "-38% 0px -48% 0px" });
    sections.forEach(section => sectionObserver.observe(section));
  }
}

function renderStats(portfolio) {
  const tasks = portfolio.tasks || [];
  const projects = portfolio.projects || [];
  const technologies = new Set(
    [...tasks, ...projects].flatMap(work => work.technologies || [])
  );
  const metrics = {
    tasks: tasks.length,
    projects: projects.length,
    group: tasks.filter(task => task.type === "grupal").length,
    technologies: technologies.size
  };
  const animateMetric = (element, target) => {
    element.dataset.target = String(target);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || target === 0) {
      element.textContent = String(target).padStart(2, "0");
      return;
    }
    const duration = 1150;
    const start = performance.now();
    const tick = now => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      element.textContent = String(Math.round(target * eased)).padStart(2, "0");
      if (progress < 1) requestAnimationFrame(tick);
      else element.closest(".stat")?.classList.add("is-counting");
    };
    requestAnimationFrame(tick);
  };
  Object.entries(metrics).forEach(([key, value]) => {
    const element = $(`[data-stat='${key}']`);
    if (element) animateMetric(element, value);
  });
}

function hidePageLoader() {
  const loader = $("[data-page-loader]");
  if (!loader) return;
  loader.classList.add("is-hidden");
  window.setTimeout(() => loader.remove(), 650);
}

async function init() {
  initNavigation();
  // Se elimina el listener global de scroll: no había ningún indicador visible que lo necesitara.
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error("No se pudo cargar el contenido del portafolio.");
    const portfolio = await response.json();

    const profile = portfolio.profile || {};
    if (profile.biography) $("[data-biography]").textContent = profile.biography;
    if (profile.objectives) $("[data-objectives]").textContent = profile.objectives;
    renderVisualCards("[data-skills]", profile.skills, "skill", "Habilidades por documentar.");
    renderVisualCards("[data-technologies]", profile.technologies, "technology", "Tecnologías por registrar.");
    renderToolUsage(portfolio);
    renderStats(portfolio);
    renderProjects(portfolio.projects || []);
    renderActivities(portfolio.tasks || []);
    window.__portfolioTimelineData = { tasks: portfolio.tasks || [], projects: portfolio.projects || [] };
    renderTimeline(window.__portfolioTimelineData.tasks, window.__portfolioTimelineData.projects);
    observeReveals();
  } catch (error) {
    console.error(error);
    $("[data-biography]").textContent = "No se pudo cargar el contenido. Abre el proyecto mediante un servidor local o desde GitHub Pages.";
    $("[data-result-count]").textContent = "CONTENIDO NO DISPONIBLE";
  } finally {
    window.requestAnimationFrame(() => window.setTimeout(hidePageLoader, 220));
  }
}

init();
