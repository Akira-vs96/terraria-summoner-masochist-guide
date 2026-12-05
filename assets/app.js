(() => {
  const STORAGE_KEY = "terraria_masochist_death_summoner_progress_v1";

  const searchInput = document.getElementById("searchInput");
  const searchClear = document.getElementById("searchClear");
  const searchStatus = document.getElementById("searchStatus");
  const eraTabs = Array.from(document.querySelectorAll(".era-tab"));
  const tierBtns = Array.from(document.querySelectorAll(".tier-filter-btn"));
  const bossTables = Array.from(document.querySelectorAll("table.boss-table"));
  const eraSections = Array.from(document.querySelectorAll(".era-section"));
  const bossRows = Array.from(document.querySelectorAll("tr.boss-row"));
  const checkboxes = Array.from(document.querySelectorAll(".boss-check"));
  const progressCountEl = document.getElementById("progressCount");
  const progressPctEl = document.getElementById("progressPct");
  const progressFillEl = document.getElementById("progressFill");
  const hideDefeatedBtn = document.getElementById("hideDefeatedBtn");
  const resetProgressBtn = document.getElementById("resetProgressBtn");
  const emptyState = document.getElementById("emptyState");
  const fabTop = document.getElementById("fabTop");

  // Modal elements
  const modalBackdrop = document.getElementById("itemModalBackdrop");
  const modalSprite = document.getElementById("itemModalSprite");
  const modalRu = document.getElementById("itemModalRu");
  const modalEn = document.getElementById("itemModalEn");
  const modalClose = document.getElementById("itemModalClose");
  const modalCopyEn = document.getElementById("itemModalCopyEn");
  const modalCopyRu = document.getElementById("itemModalCopyRu");
  const modalFilterBtn = document.getElementById("itemModalFilterBtn");
  const modalBossList = document.getElementById("itemModalBossList");

  let activeEra = "all";
  let activeTier = "all";
  let hideDefeated = false;
  let defeatedSet = loadProgress();
  let currentModalItem = null;

  const FALLBACK_SVG =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">' +
        '<rect x="2" y="2" width="20" height="20" rx="4" fill="#1A202E" stroke="#A855F7" stroke-width="1.5"/>' +
        '<path d="M12 6l1.8 4.2L18 12l-4.2 1.8L12 18l-1.8-4.2L6 12l4.2-1.8z" fill="#D8B4FE"/>' +
      "</svg>"
    );

  document.querySelectorAll("img.boss-sprite, img.item-sprite").forEach((img) => {
    img.addEventListener("error", () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = "1";
      img.src = FALLBACK_SVG;
    });
  });

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(defeatedSet)));
    } catch {
      // Ignore storage quota errors
    }
  }

  function updateProgressUI() {
    const total = bossRows.length;
    const done = defeatedSet.size;
    const pct = total ? Math.round((done / total) * 100) : 0;
    if (progressCountEl) progressCountEl.textContent = `${done} / ${total}`;
    if (progressPctEl) progressPctEl.textContent = `${pct}%`;
    if (progressFillEl) progressFillEl.style.width = `${pct}%`;

    bossRows.forEach((row) => {
      const id = row.dataset.bossId;
      const isDone = defeatedSet.has(id);
      row.classList.toggle("defeated", isDone);
      const cb = row.querySelector(".boss-check");
      if (cb && cb.checked !== isDone) cb.checked = isDone;
    });
  }

  function applyTierFilter() {
    bossTables.forEach((tbl) => {
      tbl.classList.remove("tier-min", "tier-norm", "tier-max");
      if (activeTier === "min") tbl.classList.add("tier-min");
      else if (activeTier === "norm") tbl.classList.add("tier-norm");
      else if (activeTier === "max") tbl.classList.add("tier-max");
    });
  }

  function applyFilters() {
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    if (searchClear) searchClear.classList.toggle("visible", query.length > 0);

    document.querySelectorAll(".item-chip").forEach((chip) => {
      if (!query) {
        chip.classList.remove("highlight-match");
        return;
      }
      const hay = (chip.dataset.search || chip.textContent || "").toLowerCase();
      chip.classList.toggle("highlight-match", hay.includes(query));
    });

    eraSections.forEach((sec) => {
      const secEra = sec.dataset.era;
      let visible = activeEra === "all" || activeEra === secEra;
      if (query && activeEra === "all" && secEra === "intro") {
        visible = false;
      }
      sec.classList.toggle("hidden-era", !visible);
    });

    let visibleBosses = 0;
    bossRows.forEach((row) => {
      const rowEra = row.dataset.era;
      const eraOk = activeEra === "all" || activeEra === rowEra;
      const defeatedOk = !hideDefeated || !defeatedSet.has(row.dataset.bossId);
      const hay = row.dataset.search || "";
      const queryOk = !query || hay.includes(query);
      const show = eraOk && defeatedOk && queryOk;
      row.classList.toggle("hidden-row", !show);
      if (show) visibleBosses++;
    });

    let visibleRefCards = 0;
    document.querySelectorAll(".ref-card").forEach((card) => {
      if (!query) {
        card.style.display = "";
        visibleRefCards++;
        return;
      }
      const hay = (card.textContent || "").toLowerCase();
      const match = hay.includes(query);
      card.style.display = match ? "" : "none";
      if (match) visibleRefCards++;
    });

    eraSections.forEach((sec) => {
      const secEra = sec.dataset.era;
      if (secEra === "pre-hardmode" || secEra === "hardmode" || secEra === "post-ml") {
        if (activeEra !== "all" && activeEra !== secEra) return;
        const anyVisible = sec.querySelector("tr.boss-row:not(.hidden-row)");
        sec.classList.toggle("hidden-era", !anyVisible && (query.length > 0 || hideDefeated));
      }
    });

    if (searchStatus) {
      if (query) {
        searchStatus.textContent = `Найдено боссов: ${visibleBosses} | разделов справочника: ${visibleRefCards}`;
        searchStatus.classList.add("visible");
      } else {
        searchStatus.classList.remove("visible");
      }
    }

    if (emptyState) {
      const nothing = visibleBosses === 0 && visibleRefCards === 0;
      emptyState.classList.toggle("visible", nothing && (query.length > 0 || hideDefeated));
    }
  }

  function findBossesForItem(ruName) {
    const target = ruName.toLowerCase();
    const matches = [];
    const tierNames = ["Минимум", "Норма", "Максимум"];
    bossRows.forEach((row) => {
      const cells = row.querySelectorAll("td");
      const foundTiers = [];
      for (let i = 1; i <= 3; i++) {
        if (!cells[i]) continue;
        const chips = cells[i].querySelectorAll(".item-chip");
        for (const ch of chips) {
          if ((ch.dataset.ru || "").toLowerCase() === target) {
            foundTiers.push(tierNames[i - 1]);
            break;
          }
        }
      }
      if (foundTiers.length) {
        const num = row.querySelector(".boss-num")?.textContent || "";
        const ru = row.querySelector(".boss-ru")?.textContent || "";
        const sprite = row.querySelector("img.boss-sprite")?.getAttribute("src") || FALLBACK_SVG;
        matches.push({
          bossId: row.dataset.bossId,
          era: row.dataset.era,
          num,
          ru,
          sprite,
          tiers: foundTiers.join(" / "),
        });
      }
    });
    return matches;
  }

  function openItemModal(chip) {
    if (!modalBackdrop) return;
    const ru = chip.dataset.ru || chip.querySelector(".item-ru")?.textContent || "Предмет";
    const en = chip.dataset.en || "";
    const imgSrc = chip.querySelector("img.item-sprite")?.getAttribute("src") || FALLBACK_SVG;

    currentModalItem = { ru, en };
    modalSprite.src = imgSrc;
    modalSprite.alt = ru;
    modalRu.textContent = ru;
    modalEn.textContent = en || "—";
    if (modalCopyEn) {
      modalCopyEn.style.display = en ? "" : "none";
      modalCopyEn.textContent = "Копировать EN";
    }
    if (modalCopyRu) modalCopyRu.textContent = "Копировать RU";

    const bosses = findBossesForItem(ru);
    modalBossList.innerHTML = "";
    if (bosses.length === 0) {
      modalBossList.innerHTML = '<div style="color:var(--mute);font-size:13px;">Упоминается в общем справочнике.</div>';
    } else {
      bosses.forEach((b) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "modal-boss-link";
        btn.innerHTML = `
          <img src="${b.sprite}" alt="">
          <span><strong>${b.num}</strong> ${b.ru}</span>
          <span class="modal-boss-tier">${b.tiers}</span>
        `;
        btn.addEventListener("click", () => {
          closeItemModal();
          if (activeEra !== "all" && activeEra !== b.era) {
            activeEra = "all";
            eraTabs.forEach((t) => t.classList.toggle("active", t.dataset.target === "all"));
          }
          if (searchInput && searchInput.value) {
            searchInput.value = "";
          }
          applyFilters();
          const row = document.querySelector(`tr.boss-row[data-boss-id="${b.bossId}"]`);
          if (row) {
            row.scrollIntoView({ behavior: "smooth", block: "center" });
            row.classList.remove("flash-boss");
            void row.offsetWidth;
            row.classList.add("flash-boss");
          }
        });
        modalBossList.appendChild(btn);
      });
    }

    modalBackdrop.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeItemModal() {
    if (!modalBackdrop) return;
    modalBackdrop.classList.remove("open");
    document.body.style.overflow = "";
  }

  async function copyText(text, btn, defaultLabel) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Скопировано ✓";
      setTimeout(() => { btn.textContent = defaultLabel; }, 1400);
    } catch {
      btn.textContent = text;
    }
  }

  // Event listeners
  checkboxes.forEach((cb) => {
    cb.addEventListener("change", () => {
      const id = cb.dataset.bossId;
      if (cb.checked) defeatedSet.add(id);
      else defeatedSet.delete(id);
      saveProgress();
      updateProgressUI();
      if (hideDefeated) applyFilters();
    });
  });

  eraTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeEra = tab.dataset.target;
      eraTabs.forEach((t) => t.classList.toggle("active", t === tab));
      applyFilters();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  tierBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTier = btn.dataset.tier;
      tierBtns.forEach((b) => b.classList.toggle("active", b === btn));
      applyTierFilter();
    });
  });

  if (searchInput) searchInput.addEventListener("input", applyFilters);

  if (searchClear) {
    searchClear.addEventListener("click", () => {
      searchInput.value = "";
      applyFilters();
      searchInput.focus();
    });
  }

  if (hideDefeatedBtn) {
    hideDefeatedBtn.addEventListener("click", () => {
      hideDefeated = !hideDefeated;
      hideDefeatedBtn.classList.toggle("active", hideDefeated);
      hideDefeatedBtn.textContent = hideDefeated ? "Показать всех" : "Скрыть пройденных";
      applyFilters();
    });
  }

  if (resetProgressBtn) {
    resetProgressBtn.addEventListener("click", () => {
      if (!defeatedSet.size) return;
      if (confirm("Сбросить отметки всех пройденных боссов?")) {
        defeatedSet.clear();
        saveProgress();
        updateProgressUI();
        applyFilters();
      }
    });
  }

  // Tap/click any item chip to open mobile-friendly item modal
  document.addEventListener("click", (e) => {
    const chip = e.target.closest(".item-chip");
    if (!chip) return;
    openItemModal(chip);
  });

  if (modalClose) modalClose.addEventListener("click", closeItemModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeItemModal();
    });
  }
  if (modalCopyEn) {
    modalCopyEn.addEventListener("click", () => copyText(currentModalItem?.en, modalCopyEn, "Копировать EN"));
  }
  if (modalCopyRu) {
    modalCopyRu.addEventListener("click", () => copyText(currentModalItem?.ru, modalCopyRu, "Копировать RU"));
  }
  if (modalFilterBtn) {
    modalFilterBtn.addEventListener("click", () => {
      if (!currentModalItem?.ru || !searchInput) return;
      searchInput.value = currentModalItem.ru;
      if (activeEra === "general") {
        activeEra = "all";
        eraTabs.forEach((t) => t.classList.toggle("active", t.dataset.target === "all"));
      }
      closeItemModal();
      applyFilters();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  if (fabTop) {
    window.addEventListener("scroll", () => {
      fabTop.classList.toggle("visible", window.scrollY > 450);
    }, { passive: true });
    fabTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (modalBackdrop?.classList.contains("open")) {
        closeItemModal();
        return;
      }
      if (document.activeElement === searchInput) {
        searchInput.value = "";
        applyFilters();
        searchInput.blur();
      }
    } else if (e.key === "/" && document.activeElement !== searchInput && !modalBackdrop?.classList.contains("open")) {
      e.preventDefault();
      searchInput?.focus();
    }
  });

  updateProgressUI();
  applyTierFilter();
  applyFilters();
})();
