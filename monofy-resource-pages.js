(() => {
  "use strict";
  // Published lessons: list only public, intentionally shared Google Drive file IDs.
  const publishedLessons = [];
  const fileId = /^[A-Za-z0-9_-]{10,128}$/;
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  let lessons = [];
  function setLessons(entries) {
    const seen = new Set();
    lessons = (Array.isArray(entries) ? entries : []).flatMap((entry) => {
      if (!entry || typeof entry.id !== "string" || !fileId.test(entry.id) || seen.has(entry.id) ||
          typeof entry.title !== "string" || !entry.title.trim()) return [];
      seen.add(entry.id);
      return [{id: entry.id, title: entry.title.trim(), description: String(entry.description ?? "").trim(),
        duration: String(entry.duration ?? "").trim()}];
    });
  }
  function mount(container, page) {
    if (!container || !["aulas", "comunidade"].includes(page)) return false;
    const isLessons = page === "aulas";
    const section = node("section", "monofy-resource-page");
    const hero = node("header", "monofy-resource-hero");
    hero.append(node("span", "monofy-resource-kicker", isLessons ? "GUIA MONOFY" : "MONOFY"),
      node("h1", "", isLessons ? "Aulas" : "Comunidade"),
      node("p", "", isLessons ? "Aprenda a formatar seus trabalhos no Word, passo a passo."
        : "Um espaço para trocar ideias, compartilhar modelos e mostrar seus projetos."));
    section.append(hero);
    if (!isLessons || !lessons.length) {
      const empty = node("div", "monofy-resource-empty");
      empty.append(node("span", "monofy-resource-symbol", isLessons ? "▶" : "✦"),
        node("h2", "", isLessons ? "As aulas estão chegando" : "Em breve"),
        node("p", "", isLessons ? "Os vídeos vão aparecer aqui quando forem publicados."
          : "As publicações ainda não estão disponíveis."));
      empty.firstElementChild.setAttribute("aria-hidden", "true");
      section.append(empty);
    } else {
      const grid = node("div", "monofy-resource-grid");
      lessons.forEach((lesson) => {
        const card = node("article", "monofy-resource-card");
        const play = node("button", "monofy-resource-play", "▶  Assistir aula");
        play.type = "button";
        play.setAttribute("aria-label", "Assistir: " + lesson.title);
        play.addEventListener("click", () => {
          const frame = node("iframe", "monofy-resource-video");
          frame.src = "https://drive.google.com/file/d/" + lesson.id + "/preview";
          frame.title = "Aula: " + lesson.title;
          frame.allow = "fullscreen";
          frame.allowFullscreen = true;
          frame.referrerPolicy = "no-referrer";
          frame.tabIndex = 0;
          grid.querySelectorAll("iframe").forEach((existing) => {
            const existingButton = existing.parentElement.querySelector(".monofy-resource-play");
            existing.remove();
            existingButton.hidden = false;
          });
          play.hidden = true;
          play.after(frame);
          frame.focus();
        });
        const link = node("a", "monofy-resource-link", "Abrir no Google Drive");
        link.href = "https://drive.google.com/file/d/" + lesson.id + "/view";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        card.append(play, node("h2", "", lesson.title));
        if (lesson.duration) card.append(node("span", "monofy-resource-duration", lesson.duration));
        if (lesson.description) card.append(node("p", "", lesson.description));
        card.append(link);
        grid.append(card);
      });
      section.append(grid);
    }
    container.replaceChildren(section);
    return true;
  }
  setLessons(publishedLessons);
  window.MonofyResourcePages = Object.freeze({mount, setLessons});
})();
