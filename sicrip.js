(() => {
  const DATA = window.CONSTITUTION_DATA;
  if (!DATA) return;

  const state = {
    searchQuery: '',
    activeSection: 'all', // 'all', 'preamble', or section index 0..5
    onlyBookmarks: false,
    bookmarks: new Set(JSON.parse(localStorage.getItem('uz_const_bookmarks') || '[]')),
    fontSize: localStorage.getItem('uz_const_font') || 'md',
    theme: localStorage.getItem('uz_const_theme') || 'light',
  };

  // DOM Elements
  const htmlEl = document.documentElement;
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const sectionTabs = document.getElementById('sectionTabs');
  const tocList = document.getElementById('tocList');
  const articlesContainer = document.getElementById('articlesContainer');
  const resultsStatus = document.getElementById('resultsStatus');
  const emptyState = document.getElementById('emptyState');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');
  const jumpArticleInput = document.getElementById('jumpArticleInput');
  const jumpArticleBtn = document.getElementById('jumpArticleBtn');
  const bookmarksFilterBtn = document.getElementById('bookmarksFilterBtn');
  const bookmarkCountBadge = document.getElementById('bookmarkCountBadge');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const printBtn = document.getElementById('printBtn');
  const toastEl = document.getElementById('toast');

  // Mobile TOC
  const tocSidebar = document.getElementById('tocSidebar');
  const tocBackdrop = document.getElementById('tocBackdrop');
  const mobileTocBtn = document.getElementById('mobileTocBtn');
  const closeTocBtn = document.getElementById('closeTocBtn');

  // Quiz Modal
  const quizModal = document.getElementById('quizModal');
  const openQuizBtn = document.getElementById('openQuizBtn');
  const closeQuizBtn = document.getElementById('closeQuizBtn');
  const quizBackdrop = document.getElementById('quizBackdrop');
  const quizBody = document.getElementById('quizBody');

  const QUIZ_QUESTIONS = [
    {
      q: "Konstitutsiyaning 1-moddasiga ko'ra, O'zbekiston qanday davlat hisoblanadi?",
      options: [
        "Suveren, demokratik, huquqiy, ijtimoiy va dunyoviy davlat",
        "Federativ parlamentar respublika",
        "Faqat iqtisodiy va sanoatlashgan davlat",
        "Unitar konstitutsiyaviy monarxiya"
      ],
      answer: 0,
      note: "1-modda: O'zbekiston - boshqaruvning respublika shakliga ega bo'lgan suveren, demokratik, huquqiy, ijtimoiy va dunyoviy davlat."
    },
    {
      q: "2023-yilgi yangi tahrirdagi O'zbekiston Konstitutsiyasi nechta moddadan iborat?",
      options: ["128 ta modda", "140 ta modda", "155 ta modda", "162 ta modda"],
      answer: 2,
      note: "Yangi tahrirdagi Konstitutsiya Muqaddima, 6 ta bo'lim, 28 ta bob va 155 ta moddadan iborat."
    },
    {
      q: "Konstitutsiyaning qaysi qoidasi qayta ko'rib chiqilishi mumkin emas?",
      options: [
        "Vazirlar Mahkamasi tarkibi haqidagi qoida",
        "1-modda va 154-modda ikkinchi qismining qoidalari",
        "Byudjet tizimi haqidagi qoida",
        "Mahalliy hokimiyat organlari muddati"
      ],
      answer: 1,
      note: "154-modda: Ushbu Konstitutsiya 1-moddasining va ushbu modda ikkinchi qismining qoidalari qayta ko'rib chiqilishi mumkin emas."
    },
    {
      q: "Aybsizlik prezumpsiyasiga ko'ra, aybdorlikka oid barcha shubhalar bartaraf etilmasa kimning foydasiga hal qilinadi?",
      options: [
        "Tergov organining foydasiga",
        "Gumon qilinuvchi, ayblanuvchi, sudlanuvchi yoki mahkumning foydasiga",
        "Guvohlarning foydasiga",
        "Hech kimning foydasiga emas"
      ],
      answer: 1,
      note: "28-modda: Aybdorlikka oid barcha shubhalar, agar ularni bartaraf etish imkoniyatlari tugagan bo'lsa, gumon qilinuvchining, ayblanuvchining, sudlanuvchining yoki mahkumning foydasiga hal qilinishi kerak."
    },
    {
      q: "Konstitutsiyaning nechanchi moddasida har kim ta'lim olish huquqiga ega ekani belgilangan?",
      options: ["15-modda", "29-modda", "50-modda", "82-modda"],
      answer: 2,
      note: "50-modda: Har kim ta'lim olish huquqiga ega. Davlat uzluksiz ta'lim tizimi rivojlanishini ta'minlaydi."
    },
    {
      q: "O'zbekiston Respublikasida Konstitutsiya va qonunlarning ustunligi haqida qaysi moddada aytilgan?",
      options: ["15-modda", "45-modda", "93-modda", "110-modda"],
      answer: 0,
      note: "15-modda: O'zbekiston Respublikasida O'zbekiston Respublikasi Konstitutsiyasi va qonunlarining ustunligi so'zsiz tan olinadi."
    }
  ];

  let quizState = { idx: 0, score: 0, answered: false };

  // Utilities
  function normalizeText(str) {
    return (str || '')
      .toLowerCase()
      .replace(/[’‘`ʼ']/g, "'");
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlightMatch(text, query) {
    const safe = escapeHtml(text);
    if (!query || /^\d+$/.test(query)) return safe;
    const cleanQ = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      const regex = new RegExp(`(${cleanQ})`, 'gi');
      return safe.replace(regex, '<mark>$1</mark>');
    } catch {
      return safe;
    }
  }

  function copyText(text) {
    if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      try {
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error('execCommand failed'));
      } catch (err) {
        document.body.removeChild(ta);
        reject(err);
      }
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
  }

  function saveBookmarks() {
    localStorage.setItem('uz_const_bookmarks', JSON.stringify([...state.bookmarks]));
    bookmarkCountBadge.textContent = String(state.bookmarks.size);
  }

  function applyTheme(theme) {
    state.theme = theme;
    htmlEl.setAttribute('data-theme', theme);
    localStorage.setItem('uz_const_theme', theme);
  }

  function applyFontSize(size) {
    state.fontSize = size;
    localStorage.setItem('uz_const_font', size);
    articlesContainer.classList.remove('font-sm', 'font-md', 'font-lg');
    articlesContainer.classList.add(`font-${size}`);
    document.querySelectorAll('.font-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.font === size);
    });
  }

  // Render Section Tabs
  function renderTabs() {
    const tabs = [
      { id: 'all', label: 'Barchasi' },
      { id: 'preamble', label: 'Muqaddima' },
      ...DATA.sections.map((sec, idx) => ({
        id: String(idx),
        label: sec.title.split('.')[0]
      }))
    ];

    sectionTabs.innerHTML = tabs
      .map(
        (t) =>
          `<button type="button" class="tab-btn ${state.activeSection === t.id ? 'active' : ''}" data-section="${t.id}" role="tab">${escapeHtml(t.label)}</button>`
      )
      .join('');
  }

  // Render Sidebar Table of Contents
  function renderTOC() {
    let html = `<button type="button" class="toc-item-preamble" data-goto="preamble">MUQADDIMA</button>`;
    DATA.sections.forEach((sec, sIdx) => {
      html += `
        <div class="toc-section">
          <button type="button" class="toc-section-btn" data-section-jump="${sIdx}">
            <span>${escapeHtml(sec.title)}</span>
          </button>
          <div class="toc-chapters">
            ${sec.chapters
              .map(
                (chap, cIdx) => `
                  <a href="#chap-${sIdx}-${cIdx}" class="toc-chapter-link" data-chap-jump="${sIdx}-${cIdx}">
                    ${escapeHtml(chap.title)}
                  </a>
                `
              )
              .join('')}
          </div>
        </div>
      `;
    });
    tocList.innerHTML = html;
  }

  // Render Filtered Constitution Content
  function renderContent() {
    const qRaw = state.searchQuery.trim();
    const qNorm = normalizeText(qRaw);
    const numMatch = qRaw.match(/^(\d+)(?:-modda)?$/i);
    const targetArticleNum = numMatch ? Number(numMatch[1]) : null;

    let html = '';
    let shownArticlesCount = 0;
    let shownPreamble = false;

    // 1. Preamble
    const shouldCheckPreamble =
      !state.onlyBookmarks &&
      (state.activeSection === 'all' || state.activeSection === 'preamble');

    if (shouldCheckPreamble && DATA.preamble) {
      const preambleText = normalizeText(
        DATA.preamble.title + ' ' + DATA.preamble.paragraphs.join(' ')
      );
      const preambleMatches =
        !qNorm || (!targetArticleNum && preambleText.includes(qNorm));

      if (preambleMatches) {
        shownPreamble = true;
        html += `
          <article id="preamble-block" class="preamble-card">
            <h2>${escapeHtml(DATA.preamble.title)}</h2>
            ${DATA.preamble.paragraphs
              .map((p) => `<p>${highlightMatch(p, qRaw)}</p>`)
              .join('')}
          </article>
        `;
      }
    }

    // 2. Sections, Chapters, Articles
    DATA.sections.forEach((sec, sIdx) => {
      if (state.activeSection !== 'all' && state.activeSection !== String(sIdx)) {
        return;
      }

      let secInnerHtml = '';
      sec.chapters.forEach((chap, cIdx) => {
        let chapArticlesHtml = '';
        chap.articles.forEach((art) => {
          if (state.onlyBookmarks && !state.bookmarks.has(art.number)) return;

          if (qNorm) {
            if (targetArticleNum !== null) {
              if (art.number !== targetArticleNum) return;
            } else {
              const haystack = normalizeText(
                `${art.title} ${chap.title} ${sec.title} ${art.paragraphs.join(' ')}`
              );
              if (!haystack.includes(qNorm)) return;
            }
          }

          shownArticlesCount++;
          const isSaved = state.bookmarks.has(art.number);
          chapArticlesHtml += `
            <article id="article-${art.number}" class="article-card" data-article="${art.number}">
              <div class="article-head">
                <div class="article-title-wrap">
                  <span class="article-num-badge">${escapeHtml(art.title)}</span>
                  <span class="article-chapter-tag">${escapeHtml(chap.title)}</span>
                </div>
                <div class="article-actions">
                  <button type="button" class="mini-action-btn copy-btn" data-copy="${art.number}" title="Modda matnini nusxalash">
                    Nusxalash
                  </button>
                  <button type="button" class="mini-action-btn bookmark-btn ${isSaved ? 'bookmarked' : ''}" data-bookmark="${art.number}" title="Saqlash">
                    ${isSaved ? '★ Saqlangan' : '☆ Saqlash'}
                  </button>
                </div>
              </div>
              <div class="article-body">
                ${art.paragraphs
                  .map((p) => `<p>${highlightMatch(p, qRaw)}</p>`)
                  .join('')}
              </div>
            </article>
          `;
        });

        if (chapArticlesHtml) {
          secInnerHtml += `
            <div id="chap-${sIdx}-${cIdx}" class="chapter-block">
              <h3 class="chapter-heading">${escapeHtml(chap.title)}</h3>
              ${chapArticlesHtml}
            </div>
          `;
        }
      });

      if (secInnerHtml) {
        html += `
          <section id="sec-${sIdx}" class="section-block">
            <div class="section-banner">
              <h2>${escapeHtml(sec.title)}</h2>
            </div>
            ${secInnerHtml}
          </section>
        `;
      }
    });

    articlesContainer.innerHTML = html;

    const hasContent = shownArticlesCount > 0 || shownPreamble;
    emptyState.classList.toggle('hidden', hasContent);

    if (state.onlyBookmarks) {
      resultsStatus.textContent = `Saqlangan moddalar: ${shownArticlesCount} ta`;
    } else if (qRaw) {
      resultsStatus.textContent = `"${qRaw}" bo'yicha ${shownArticlesCount} ta modda topildi`;
    } else if (state.activeSection === 'preamble') {
      resultsStatus.textContent = 'Muqaddima ko‘rsatilmoqda';
    } else {
      resultsStatus.textContent = `Jami ${shownArticlesCount} ta modda ko'rsatilmoqda`;
    }
  }

  function jumpToArticle(num) {
    if (!num || num < 1 || num > 155) {
      showToast("Iltimos, 1 dan 155 gacha bo'lgan modda raqamini kiriting.");
      return;
    }
    state.activeSection = 'all';
    state.onlyBookmarks = false;
    state.searchQuery = '';
    searchInput.value = '';
    clearSearchBtn.classList.add('hidden');
    bookmarksFilterBtn.classList.remove('active');
    renderTabs();
    renderContent();

    const el = document.getElementById(`article-${num}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.classList.add('highlight-flash');
      setTimeout(() => el.classList.remove('highlight-flash'), 1800);
    }
    closeMobileToc();
  }

  function findArticleByNumber(num) {
    for (const sec of DATA.sections) {
      for (const chap of sec.chapters) {
        for (const art of chap.articles) {
          if (art.number === num) return art;
        }
      }
    }
    return null;
  }

  // Mobile TOC Drawer
  function openMobileToc() {
    tocSidebar.classList.add('open');
    tocBackdrop.classList.remove('hidden');
  }
  function closeMobileToc() {
    tocSidebar.classList.remove('open');
    tocBackdrop.classList.add('hidden');
  }

  // Quiz Rendering
  function renderQuiz() {
    if (quizState.idx >= QUIZ_QUESTIONS.length) {
      const percent = Math.round((quizState.score / QUIZ_QUESTIONS.length) * 100);
      quizBody.innerHTML = `
        <div style="text-align:center; padding: 12px 0;">
          <div style="font-size: 2.5rem; margin-bottom: 8px;">🏆</div>
          <h3 style="margin:0 0 8px;">Natija: ${quizState.score} / ${QUIZ_QUESTIONS.length} (${percent}%)</h3>
          <p style="color: var(--text-muted); margin: 0 0 20px;">
            ${percent >= 80 ? "Ajoyib! Konstitutsiyani juda yaxshi bilasiz." : "Yaxshi urinish! Moddalarni yana bir bor ko'zdan kechirishingiz mumkin."}
          </p>
          <button type="button" id="restartQuizBtn" class="primary-btn">Qayta boshlash</button>
        </div>
      `;
      document.getElementById('restartQuizBtn').addEventListener('click', () => {
        quizState = { idx: 0, score: 0, answered: false };
        renderQuiz();
      });
      return;
    }

    const item = QUIZ_QUESTIONS[quizState.idx];
    quizBody.innerHTML = `
      <div class="quiz-progress">Savol ${quizState.idx + 1} / ${QUIZ_QUESTIONS.length} • To'g'ri javoblar: ${quizState.score}</div>
      <p class="quiz-question">${escapeHtml(item.q)}</p>
      <div class="quiz-options">
        ${item.options
          .map(
            (opt, i) => `<button type="button" class="quiz-option" data-opt="${i}">${escapeHtml(opt)}</button>`
          )
          .join('')}
      </div>
      <div id="quizFeedback" class="quiz-feedback hidden"></div>
      <div class="quiz-footer">
        <button type="button" id="nextQuizBtn" class="primary-btn hidden">
          ${quizState.idx === QUIZ_QUESTIONS.length - 1 ? 'Natijani ko‘rish' : 'Keyingi savol →'}
        </button>
      </div>
    `;

    quizBody.querySelectorAll('.quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (quizState.answered) return;
        quizState.answered = true;
        const chosen = Number(btn.dataset.opt);
        const optionsEls = quizBody.querySelectorAll('.quiz-option');
        optionsEls.forEach((b, i) => {
          b.disabled = true;
          if (i === item.answer) b.classList.add('correct');
          else if (i === chosen) b.classList.add('wrong');
        });
        if (chosen === item.answer) quizState.score++;

        const fb = document.getElementById('quizFeedback');
        fb.textContent = item.note;
        fb.classList.remove('hidden');
        document.getElementById('nextQuizBtn').classList.remove('hidden');
      });
    });

    document.getElementById('nextQuizBtn').addEventListener('click', () => {
      quizState.idx++;
      quizState.answered = false;
      renderQuiz();
    });
  }

  // Event Listeners
  searchInput.addEventListener('input', () => {
    state.searchQuery = searchInput.value;
    clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
    renderContent();
  });

  clearSearchBtn.addEventListener('click', () => {
    state.searchQuery = '';
    searchInput.value = '';
    clearSearchBtn.classList.add('hidden');
    renderContent();
    searchInput.focus();
  });

  document.querySelectorAll('.tag-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.query || '';
      state.searchQuery = q;
      state.activeSection = 'all';
      state.onlyBookmarks = false;
      searchInput.value = q;
      clearSearchBtn.classList.remove('hidden');
      bookmarksFilterBtn.classList.remove('active');
      renderTabs();
      renderContent();
      document.getElementById('reader').scrollIntoView({ behavior: 'smooth' });
    });
  });

  sectionTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    state.activeSection = btn.dataset.section;
    renderTabs();
    renderContent();
  });

  tocList.addEventListener('click', (e) => {
    const preBtn = e.target.closest('[data-goto="preamble"]');
    if (preBtn) {
      state.activeSection = 'all';
      state.onlyBookmarks = false;
      renderTabs();
      renderContent();
      document.getElementById('preamble-block')?.scrollIntoView({ behavior: 'smooth' });
      closeMobileToc();
      return;
    }

    const secBtn = e.target.closest('[data-section-jump]');
    if (secBtn) {
      const sIdx = secBtn.dataset.sectionJump;
      state.activeSection = 'all';
      state.onlyBookmarks = false;
      renderTabs();
      renderContent();
      document.getElementById(`sec-${sIdx}`)?.scrollIntoView({ behavior: 'smooth' });
      closeMobileToc();
      return;
    }

    const chapLink = e.target.closest('[data-chap-jump]');
    if (chapLink) {
      e.preventDefault();
      const targetId = `chap-${chapLink.dataset.chapJump}`;
      state.activeSection = 'all';
      state.onlyBookmarks = false;
      state.searchQuery = '';
      searchInput.value = '';
      clearSearchBtn.classList.add('hidden');
      renderTabs();
      renderContent();
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      closeMobileToc();
    }
  });

  jumpArticleBtn.addEventListener('click', () => {
    jumpToArticle(Number(jumpArticleInput.value));
  });

  jumpArticleInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') jumpToArticle(Number(jumpArticleInput.value));
  });

  articlesContainer.addEventListener('click', (e) => {
    const copyBtn = e.target.closest('.copy-btn');
    if (copyBtn) {
      const num = Number(copyBtn.dataset.copy);
      const art = findArticleByNumber(num);
      if (art) {
        const fullText = `${art.title}\n${art.paragraphs.join('\n')}`;
        navigator.clipboard?.writeText(fullText).then(
          () => showToast(`${art.title} nusxalandi`),
          () => showToast("Nusxalashda xatolik yuz berdi")
        );
      }
      return;
    }

    const bmBtn = e.target.closest('.bookmark-btn');
    if (bmBtn) {
      const num = Number(bmBtn.dataset.bookmark);
      if (state.bookmarks.has(num)) {
        state.bookmarks.delete(num);
        showToast(`${num}-modda saqlanganlardan olib tashlandi`);
      } else {
        state.bookmarks.add(num);
        showToast(`${num}-modda saqlandi`);
      }
      saveBookmarks();
      renderContent();
    }
  });

  bookmarksFilterBtn.addEventListener('click', () => {
    state.onlyBookmarks = !state.onlyBookmarks;
    bookmarksFilterBtn.classList.toggle('active', state.onlyBookmarks);
    if (state.onlyBookmarks) {
      state.activeSection = 'all';
      renderTabs();
    }
    renderContent();
  });

  resetFiltersBtn.addEventListener('click', () => {
    state.searchQuery = '';
    state.activeSection = 'all';
    state.onlyBookmarks = false;
    searchInput.value = '';
    clearSearchBtn.classList.add('hidden');
    bookmarksFilterBtn.classList.remove('active');
    renderTabs();
    renderContent();
  });

  document.querySelectorAll('.font-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyFontSize(btn.dataset.font));
  });

  themeToggleBtn.addEventListener('click', () => {
    applyTheme(state.theme === 'light' ? 'dark' : 'light');
  });

  printBtn.addEventListener('click', () => window.print());

  mobileTocBtn.addEventListener('click', openMobileToc);
  closeTocBtn.addEventListener('click', closeMobileToc);
  tocBackdrop.addEventListener('click', closeMobileToc);

  openQuizBtn.addEventListener('click', () => {
    quizState = { idx: 0, score: 0, answered: false };
    renderQuiz();
    quizModal.classList.remove('hidden');
  });
  closeQuizBtn.addEventListener('click', () => quizModal.classList.add('hidden'));
  quizBackdrop.addEventListener('click', () => quizModal.classList.add('hidden'));

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== searchInput && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === 'Escape') {
      if (!quizModal.classList.contains('hidden')) {
        quizModal.classList.add('hidden');
      } else if (tocSidebar.classList.contains('open')) {
        closeMobileToc();
      } else if (state.searchQuery) {
        state.searchQuery = '';
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        renderContent();
      }
    }
  });

  // Init
  applyTheme(state.theme);
  applyFontSize(state.fontSize);
  saveBookmarks();
  renderTabs();
  renderTOC();
  renderContent();
})();
