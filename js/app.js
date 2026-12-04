/* =========================================================
   יום טוב — מתכנן משימות יומי ושבועי
   הכל נשמר מקומית בדפדפן (localStorage)
   ========================================================= */
(() => {
  'use strict';

  // ---------- Constants ----------
  const STORE_KEY = 'yomtov.v1';
  const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const DAY_LETTERS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  const PRI = {
    urgent: { name: 'דחוף', emoji: '🔥', xp: 30, rank: 0, desc: 'חייב לקרות, ומהר' },
    high: { name: 'חשוב', emoji: '⭐', xp: 20, rank: 1, desc: 'משמעותי, כדאי לא לדחות' },
    normal: { name: 'רגיל', emoji: '🔹', xp: 10, rank: 2, desc: 'חלק מהשגרה' },
    low: { name: 'אם יהיה זמן', emoji: '🌙', xp: 5, rank: 3, desc: 'נחמד, לא קריטי' },
  };
  const PRI_KEYS = ['urgent', 'high', 'normal', 'low'];
  const CAT_COLORS = ['#5aa9ff', '#ffb53d', '#2fbf9f', '#ff7a6b', '#8f7bff', '#ff7a9a', '#7fb5c4', '#c084fc', '#f97316'];
  const LEVEL_TITLES = ['מתחילים בקטנה', 'צוברים תאוצה', 'מסודרים', 'מכונה משומנת', 'אלופי השגרה', 'מאסטרים של זמן', 'כוכבי הפרודוקטיביות', 'אגדה מהלכת'];
  const ESTIMATES = [[0, 'בלי'], [5, '5 דק׳'], [15, '15 דק׳'], [30, '30 דק׳'], [60, 'שעה'], [120, '2+ שעות']];
  const QUOTES = [
    'צעד קטן היום, קפיצה גדולה מחר.',
    'לא צריך לעשות הכל. רק את הדבר הבא.',
    'סדר בראש מתחיל בסדר ברשימה.',
    'כל וי קטן הוא ניצחון אמיתי.',
    'קודם החשוב, אחר כך הדחוף, ובסוף כל השאר.',
    'אנרגיה טובה + רשימה ברורה = יום מעולה.',
    'מה שנכתב, נעשה. מה שנעשה, נחגג.',
    'אחת אחת, בקצב שלך.',
    'גם התקדמות איטית היא התקדמות.',
    'הדרך הכי טובה להתחיל היא פשוט להתחיל.',
    'מגיע לך להרגיש גאווה על כל דבר שסימנת.',
    'היום זה הזמן הכי טוב לעשות את זה.',
  ];
  const BADGES = [
    { id: 'first', ico: '🌱', name: 'צעד ראשון', desc: 'השלמת משימה ראשונה', test: s => s.c.totalDone >= 1 },
    { id: 'five', ico: '🖐️', name: 'חמישייה', desc: '5 משימות ביום אחד', test: s => s.bestDay >= 5 },
    { id: 'ten', ico: '🚀', name: 'יום על-אש', desc: '10 משימות ביום אחד', test: s => s.bestDay >= 10 },
    { id: 'streak3', ico: '🔥', name: 'שלושה ברצף', desc: 'רצף של 3 ימים', test: s => s.bestStreak >= 3 },
    { id: 'streak7', ico: '☄️', name: 'שבוע של אש', desc: 'רצף של 7 ימים', test: s => s.bestStreak >= 7 },
    { id: 'perfect', ico: '💎', name: 'יום מושלם', desc: 'סיום כל משימות היום', test: s => s.c.perfectDays >= 1 },
    { id: 'urgent10', ico: '🧯', name: 'כיבוי שריפות', desc: '10 משימות דחופות', test: s => s.c.urgentDone >= 10 },
    { id: 'focus', ico: '🎧', name: 'בזרימה', desc: 'סשן ריכוז שלם', test: s => s.c.focusSessions >= 1 },
    { id: 'early', ico: '🐦', name: 'ציפור מוקדמת', desc: 'משימה לפני 8:00', test: s => s.c.early >= 1 },
    { id: 'night', ico: '🦉', name: 'ינשוף לילה', desc: 'משימה אחרי 23:00', test: s => s.c.night >= 1 },
    { id: 'total50', ico: '🏅', name: 'חצי מאה', desc: '50 משימות בסך הכל', test: s => s.c.totalDone >= 50 },
    { id: 'total100', ico: '👑', name: 'מאה עגולה', desc: '100 משימות בסך הכל', test: s => s.c.totalDone >= 100 },
  ];

  // ---------- Utils ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
  const today = () => ymd(new Date());
  const weekStart = s => { const d = parseYmd(s); d.setDate(d.getDate() - d.getDay()); return ymd(d); };
  const dayDiff = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
  const dow = s => parseYmd(s).getDay();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- State ----------
  let state = load();
  const QA_BLANK = () => ({ priority: null, when: null, date: null, repeat: null, category: undefined, remind: undefined });
  let ui = {
    view: 'today', weekOffset: 0, doneOpen: true,
    filter: { q: '', cat: 'all', pri: 'all', status: 'open' },
    combo: 0, lastDoneAt: 0,
    qa: QA_BLANK(), levelBefore: null, finalizeTimer: null,
  };
  const isMobile = () => matchMedia('(max-width: 640px)').matches;
  try { const v = localStorage.getItem('yomtov.view'); if (v) ui.view = v; } catch (e) { /* ignore */ }

  function defaultState() {
    return {
      version: 1,
      tasks: [],
      templates: [],
      categories: [
        { id: 'work', name: 'עבודה', emoji: '💼', color: '#5aa9ff' },
        { id: 'home', name: 'בית', emoji: '🏠', color: '#ffb53d' },
        { id: 'personal', name: 'אישי', emoji: '🌱', color: '#2fbf9f' },
        { id: 'health', name: 'בריאות', emoji: '💪', color: '#ff7a6b' },
        { id: 'study', name: 'לימודים', emoji: '📚', color: '#8f7bff' },
        { id: 'shop', name: 'קניות', emoji: '🛒', color: '#ff7a9a' },
      ],
      xp: 0,
      log: {},            // date -> { n, xp }
      c: { totalDone: 0, urgentDone: 0, focusSessions: 0, perfectDays: 0, early: 0, night: 0 },
      badges: {},         // id -> date unlocked
      celebrated: {},     // date -> true
      settings: { name: '', gender: null, theme: 'auto', sound: true, dateMode: 'both', alarm: 'gentle' },
      seeded: false,
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        const d = defaultState();
        return { ...d, ...s, c: { ...d.c, ...(s.c || {}) }, settings: { ...d.settings, ...(s.settings || {}) } };
      }
    } catch (e) { console.warn('load failed', e); }
    return defaultState();
  }
  let saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
      catch (e) { toast('⚠️', 'לא הצלחתי לשמור. כדאי לייצא גיבוי מההגדרות.'); }
    }, 120);
  }

  // ---------- Seed (first run) ----------
  function seed() {
    const t = today();
    const mk = (o) => ({ id: uid(), title: '', notes: '', priority: 'normal', category: null, date: t, week: null, done: false, doneAt: null, createdAt: Date.now(), subtasks: [], estimate: 0, templateId: null, sample: true, xp: 0, ...o });
    state.tasks.push(
      mk({ title: 'להגיש את הדוח החודשי', priority: 'urgent', category: 'work', estimate: 60, notes: 'לצרף את הגרפים מהמצגת' }),
      mk({ title: 'להתקשר לסבתא', priority: 'high', category: 'personal', estimate: 15 }),
      mk({ title: 'לקרוא 20 עמודים בספר', priority: 'low', category: 'study', estimate: 30 }),
      mk({ title: 'לקנות מצרכים לשבת', priority: 'normal', category: 'shop', date: null, week: weekStart(t), subtasks: [{ id: uid(), title: 'חלב וגבינות', done: true }, { id: uid(), title: 'לחם', done: false }, { id: uid(), title: 'פירות וירקות', done: false }] }),
      mk({ title: 'אימון ריצה', priority: 'high', category: 'health', date: addDays(t, 1), estimate: 30 }),
      mk({ title: 'לסדר את ארון הבגדים', priority: 'low', category: 'home', date: addDays(t, 2), estimate: 60 }),
      mk({ title: 'לתכנן את השבוע ✨', priority: 'normal', category: 'personal', done: true, doneAt: Math.max(parseYmd(t).getTime() + 1000, Date.now() - 1000 * 60 * 40), xp: 10 }),
    );
    const tpl = { id: uid(), title: 'לשתות 8 כוסות מים 💧', notes: '', priority: 'normal', category: 'health', estimate: 0, subtasks: [], repeat: { type: 'daily', days: [] }, start: t, gen: [], sample: true };
    state.templates.push(tpl);
    state.xp = 10;
    state.log[t] = { n: 1, xp: 10 };
    state.c.totalDone = 1;
    state.seeded = true;
    ensureRecurring(t, addDays(weekStart(t), 6));
    save();
  }

  // ---------- Recurring ----------
  function repeatMatches(rep, dateStr) {
    if (!rep || rep.type === 'none') return false;
    const d = dow(dateStr);
    if (rep.type === 'daily') return true;
    if (rep.type === 'weekdays') return d <= 4;
    if (rep.type === 'weekly') return (rep.days || []).includes(d);
    return false;
  }
  function ensureRecurring(from, to) {
    const t = today();
    let changed = false;
    // drop unfinished repeating tasks from past days (yesterday's "drink water" is not today's job)
    const n0 = state.tasks.length;
    state.tasks = state.tasks.filter(x => !(x.templateId && !x.done && x.date && x.date < t));
    if (state.tasks.length !== n0) changed = true;
    if (from < t) from = t;
    if (to < from) { if (changed) save(); return; }
    for (const tpl of state.templates) {
      for (let d = from; d <= to; d = addDays(d, 1)) {
        if (d < tpl.start) continue;
        const key = d;
        if (tpl.gen.includes(key)) continue;
        if (!repeatMatches(tpl.repeat, d)) continue;
        tpl.gen.push(key);
        state.tasks.push({
          id: uid(), title: tpl.title, notes: tpl.notes, priority: tpl.priority, category: tpl.category,
          date: d, week: null, done: false, doneAt: null, createdAt: Date.now(),
          subtasks: (tpl.subtasks || []).map(s => ({ id: uid(), title: s, done: false })),
          estimate: tpl.estimate, templateId: tpl.id, sample: !!tpl.sample, xp: 0, remind: tpl.remind || null,
        });
        changed = true;
      }
      if (tpl.gen.length > 120) tpl.gen = tpl.gen.filter(k => k >= addDays(t, -30));
    }
    if (changed) save();
  }

  // ---------- Selectors ----------
  const cat = id => state.categories.find(c => c.id === id);
  const getTask = id => state.tasks.find(t => t.id === id);
  const sortTasks = arr => arr.sort((a, b) => (PRI[a.priority].rank - PRI[b.priority].rank) || ((a.date || '9') > (b.date || '9') ? 1 : (a.date || '9') < (b.date || '9') ? -1 : 0) || (a.createdAt - b.createdAt));
  // A repeating task from a past day just expires — it must not pile up as "overdue"
  const isOverdue = t => !t.done && t.date && t.date < today() && !t.templateId;
  const doneOn = (t, d) => t.done && t.doneAt && ymd(new Date(t.doneAt)) === d;

  function todayTasks() {
    const t = today();
    return state.tasks.filter(x => x.date === t);
  }
  function thisWeekTasks(ws = weekStart(today())) {
    const we = addDays(ws, 6);
    return state.tasks.filter(x => (x.date && x.date >= ws && x.date <= we) || x.week === ws);
  }

  // ---------- XP / Levels / Streak ----------
  const xpForLevel = l => 100 + (l - 1) * 60; // XP needed to go from l to l+1
  function levelInfo(xp) {
    let level = 1, rest = xp;
    while (rest >= xpForLevel(level)) { rest -= xpForLevel(level); level++; }
    return { level, into: rest, need: xpForLevel(level), title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)] };
  }
  function streakInfo() {
    const t = today();
    let cur = 0;
    let d = (state.log[t]?.n > 0) ? t : addDays(t, -1);
    while (state.log[d]?.n > 0) { cur++; d = addDays(d, -1); }
    // best streak
    const days = Object.keys(state.log).filter(k => state.log[k].n > 0).sort();
    let best = 0, run = 0, prev = null;
    for (const k of days) { run = (prev && dayDiff(prev, k) === 1) ? run + 1 : 1; best = Math.max(best, run); prev = k; }
    return { cur, best: Math.max(best, cur), activeToday: state.log[t]?.n > 0 };
  }
  function bestDay() { return Math.max(0, ...Object.values(state.log).map(v => v.n || 0)); }

  // ---------- Actions ----------
  function newTask(o) {
    const t = {
      id: uid(), title: '', notes: '', priority: 'normal', category: null, date: today(), week: null,
      done: false, doneAt: null, createdAt: Date.now(), subtasks: [], estimate: 0, templateId: null, xp: 0, remind: null, ...o,
    };
    state.tasks.push(t);
    return t;
  }

  function completeTask(id, el) {
    const t = getTask(id); if (!t || t.done) return;
    const now = Date.now();
    ui.combo = (now - ui.lastDoneAt < 120000) ? ui.combo + 1 : 1;
    ui.lastDoneAt = now;
    const base = PRI[t.priority].xp + t.subtasks.filter(s => s.done).length * 2;
    const bonus = ui.combo > 1 ? Math.min(ui.combo - 1, 5) * 5 : 0;
    const gained = base + bonus;
    const before = levelInfo(state.xp).level;

    t.done = true; t.doneAt = now; t.xp = gained;
    t.subtasks.forEach(s => s.done = true);
    const d = ymd(new Date(now));
    state.log[d] = state.log[d] || { n: 0, xp: 0 };
    state.log[d].n++; state.log[d].xp += gained;
    state.xp += gained;
    state.c.totalDone++;
    if (t.priority === 'urgent') state.c.urgentDone++;
    const h = new Date(now).getHours();
    if (h >= 4 && h < 8) state.c.early++;
    if (h >= 23 || h < 3) state.c.night++;
    save();

    // --- the fun part ---
    playDone(ui.combo);
    if (state.settings.sound && navigator.vibrate) { try { navigator.vibrate([12, 40, 22]); } catch (e) { /* ignore */ } }
    if (el) {
      el.classList.add('done', 'just-done');
      const chk = $('.check', el);
      const r = (chk || el).getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      burst(cx, cy, { count: t.priority === 'urgent' ? 46 : t.priority === 'high' ? 36 : 26, power: t.priority === 'urgent' ? 9 : 7 });
      floatXp(cx, cy - 10, `+${gained} XP`, ui.combo > 1 ? `קומבו ×${ui.combo}!` : '');
    }
    renderSidebar(true);
    renderHero();

    // One re-render after a burst of quick checks, so every card finishes its animation
    if (ui.levelBefore == null) ui.levelBefore = before;
    clearTimeout(ui.finalizeTimer);
    ui.finalizeTimer = setTimeout(() => {
      const lb = ui.levelBefore; ui.levelBefore = null;
      const after = levelInfo(state.xp).level;
      renderView();
      const tasksToday = todayTasks();
      const allDone = tasksToday.length >= 2 && tasksToday.every(x => x.done) && !state.tasks.some(isOverdue);
      if (after > lb) {
        celebrate('level', after);
      } else if (allDone && !state.celebrated[today()] && (t.date === today())) {
        state.celebrated[today()] = true;
        state.c.perfectDays++;
        save();
        celebrate('day', tasksToday.length);
      }
      checkBadges();
    }, 950);
  }

  function uncompleteTask(id) {
    const t = getTask(id); if (!t || !t.done) return;
    const d = ymd(new Date(t.doneAt));
    if (state.log[d]) { state.log[d].n = Math.max(0, state.log[d].n - 1); state.log[d].xp = Math.max(0, state.log[d].xp - (t.xp || 0)); }
    state.xp = Math.max(0, state.xp - (t.xp || 0));
    state.c.totalDone = Math.max(0, state.c.totalDone - 1);
    if (t.priority === 'urgent') state.c.urgentDone = Math.max(0, state.c.urgentDone - 1);
    t.done = false; t.doneAt = null; t.xp = 0;
    save();
    playUndo();
    renderAll();
  }

  function deleteTask(id) {
    const idx = state.tasks.findIndex(t => t.id === id); if (idx < 0) return;
    const [t] = state.tasks.splice(idx, 1);
    save(); renderAll();
    toast('🗑️', `"${esc(t.title)}" נמחקה`, 'ביטול', () => { state.tasks.splice(idx, 0, t); save(); renderAll(); });
  }

  function moveTask(id, where) {
    const t = getTask(id); if (!t) return;
    Object.assign(t, where);
    save(); renderAll();
  }

  function postpone(id) {
    const t = getTask(id); if (!t) return;
    const prev = { date: t.date, week: t.week };
    const base = (t.date && t.date >= today()) ? t.date : today();
    t.date = addDays(base, 1); t.week = null;
    save(); renderAll();
    toast('⏭️', `הועבר ל${dateLabel(t.date)}`, 'ביטול', () => { Object.assign(t, prev); save(); renderAll(); });
  }

  function toggleSub(taskId, subId) {
    const t = getTask(taskId); if (!t) return;
    const s = t.subtasks.find(x => x.id === subId); if (!s) return;
    s.done = !s.done;
    if (s.done) playTick();
    save();
    if (s.done && t.subtasks.every(x => x.done) && !t.done) {
      const el = document.querySelector(`.task[data-id="${t.id}"]`);
      completeTask(t.id, el);
    } else renderView();
  }

  // ---------- Hebrew wording & dates ----------
  // g(masculine, feminine, neutral) — picks the form the user chose in settings
  function g(m, f, n = m) { const s = state.settings.gender; return s === 'm' ? m : s === 'f' ? f : n; }

  // 24 -> כ״ד, 15 -> ט״ו, 787 -> תשפ״ז
  function gematria(num) {
    const ones = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
    const tens = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
    const hund = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
    let s = hund[Math.floor(num / 100)] || '';
    const r = num % 100;
    s += r === 15 ? 'טו' : r === 16 ? 'טז' : tens[Math.floor(r / 10)] + ones[r % 10];
    return s.length === 1 ? s + '׳' : s.slice(0, -1) + '״' + s.slice(-1);
  }
  // { day: 'כ״ד', month: 'כסלו', year: 'תשפ״ז' }
  function hebrewParts(d) {
    try {
      const parts = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d);
      const get = t => (parts.find(p => p.type === t) || {}).value || '';
      let day = get('day'), month = get('month').trim(), year = get('year');
      if (/^\d+$/.test(day)) day = gematria(+day);
      if (/^\d+$/.test(year)) year = gematria(+year % 1000);
      month = month.replace(/^ב(?=\S)/, ''); // some browsers give "בכסלו"
      return { day, month, year };
    } catch (e) { return null; }
  }
  function hebrewDateStr(d, withYear = true) {
    const p = hebrewParts(d); if (!p) return '';
    return `${p.day} ב${p.month}${withYear && p.year ? ' ' + p.year : ''}`;
  }
  function weekHeb(d) {
    if ((state.settings.dateMode || 'both') === 'greg') return '';
    const p = hebrewParts(d);
    return p ? ` · ${p.day} ${p.month}` : '';
  }
  function heroDate(now) {
    const mode = state.settings.dateMode || 'both';
    let weekday = '', greg = '';
    try {
      weekday = new Intl.DateTimeFormat('he-IL', { weekday: 'long' }).format(now);
      greg = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', ...(mode === 'greg' ? { year: 'numeric' } : {}) }).format(now);
    } catch (e) { greg = now.toLocaleDateString(); }
    const heb = hebrewDateStr(now);
    if (mode === 'hebrew' && heb) return `${weekday} · ${heb}`;
    if (mode === 'greg' || !heb) return `${weekday} · ${greg}`;
    return `${weekday} · ${heb} · ${greg}`;
  }

  // ---------- Labels ----------
  function dateLabel(d) {
    if (!d) return 'ללא תאריך';
    const t = today(); const diff = dayDiff(t, d);
    if (diff === 0) return 'היום';
    if (diff === 1) return 'מחר';
    if (diff === -1) return 'אתמול';
    if (diff === 2) return 'מחרתיים';
    if (diff > 2 && diff < 7) return `יום ${DAY_NAMES[dow(d)]}`;
    if (diff < 0 && diff > -7) return `${DAY_NAMES[dow(d)]} שעבר`;
    const x = parseYmd(d);
    return `${x.getDate()}/${x.getMonth() + 1}`;
  }
  function estLabel(m) { return m >= 120 ? '2+ שע׳' : m >= 60 ? `${m / 60} שע׳` : `${m} דק׳`; }
  function repeatLabel(rep) {
    if (!rep || rep.type === 'none') return '';
    if (rep.type === 'daily') return 'כל יום';
    if (rep.type === 'weekdays') return 'א׳–ה׳';
    if (rep.type === 'weekly') return (rep.days || []).sort().map(d => DAY_LETTERS[d]).join(' ');
    return '';
  }

  // ---------- Rendering ----------
  function renderAll() { renderSidebar(); renderHero(); renderView(); }

  function renderSidebar(dropBall) {
    const li = levelInfo(state.xp);
    const badge = $('#level-badge');
    if (badge.textContent !== String(li.level) && badge.textContent !== '') { badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); }
    badge.textContent = li.level;
    $('#level-title').textContent = li.title;
    $('#level-xp').textContent = `${li.into} / ${li.need} XP · סה״כ ${state.xp}`;
    $('#xp-fill').style.width = `${(li.into / li.need) * 100}%`;
    const st = streakInfo();
    $('#streak-num').textContent = st.cur;
    $('#streak').classList.toggle('cold', !st.activeToday);
    $('#streak').title = st.activeToday ? `רצף של ${st.cur} ימים — כל הכבוד!` : g('סמן משימה היום כדי לשמור על הרצף', 'סמני משימה היום כדי לשמור על הרצף', 'סמנו משימה היום כדי לשמור על הרצף');

    // counts
    const t = today();
    const openToday = state.tasks.filter(x => !x.done && (x.date === t || isOverdue(x))).length;
    const openWeek = thisWeekTasks().filter(x => !x.done).length;
    const openAll = state.tasks.filter(x => !x.done).length;
    $('#count-today').textContent = openToday || '';
    $('#count-week').textContent = openWeek || '';
    $('#count-all').textContent = openAll || '';

    // jar
    const ws = weekStart(t);
    const doneWeek = state.tasks.filter(x => x.done && x.doneAt && ymd(new Date(x.doneAt)) >= ws).sort((a, b) => a.doneAt - b.doneAt);
    $('#jar-count').textContent = `${doneWeek.length} השבוע`;
    const balls = $('#jar-balls');
    const size = doneWeek.length > 40 ? 11 : 17;
    const shown = doneWeek.slice(-110);
    balls.innerHTML = shown.map((x, i) => {
      const c = cat(x.category)?.color || '#ff9f7f';
      const isNew = dropBall && i === shown.length - 1;
      return `<span class="ball${isNew ? ' drop' : ''}" style="width:${size}px;height:${size}px;background:radial-gradient(circle at 35% 30%, #fff8 0, ${c} 45%, ${c})"></span>`;
    }).join('');
  }

  function renderHero() {
    const now = new Date();
    const h = now.getHours();
    const wd = now.getDay();
    let greet = h >= 5 && h < 12 ? 'בוקר טוב' : h >= 12 && h < 17 ? 'צהריים טובים' : h >= 17 && h < 21 ? 'ערב טוב' : 'לילה טוב';
    let emoji = h >= 5 && h < 12 ? '☀️' : h >= 12 && h < 17 ? '😊' : h >= 17 && h < 21 ? '🌇' : '🌙';
    if ((wd === 5 && h >= 12) || (wd === 6 && h < 18)) { greet = 'שבת שלום'; emoji = '🕯️'; }
    else if (wd === 6 && h >= 18) { greet = 'שבוע טוב'; emoji = '✨'; }
    const name = state.settings.name?.trim();
    const em = `<span class="greet-emoji" aria-hidden="true">${emoji}</span>`;
    // two parts, so on a phone the greeting and the name sit on their own lines (emoji stays with the name)
    $('#hero-greet').classList.toggle('long', greet.length > 9);
    $('#hero-greet').innerHTML = name
      ? `<span class="g-line">${esc(greet)},</span> <span class="g-line">${esc(name)}${em}</span>`
      : `<span class="g-line">${esc(greet)}${em}</span>`;
    $('#hero-date').textContent = heroDate(now);

    const tt = todayTasks();
    const done = tt.filter(x => x.done).length;
    const total = tt.length;
    const pct = total ? Math.round(done / total * 100) : 0;
    const C = 2 * Math.PI * 50;
    const fg = $('#ring-fg');
    fg.style.strokeDasharray = C;
    fg.style.strokeDashoffset = C * (1 - pct / 100);
    $('#ring-pct').textContent = `${pct}%`;
    $('#ring-sub').textContent = total ? `${done} מתוך ${total}` : 'אין עדיין';
    $('#hero-ring').classList.toggle('full', total > 0 && done === total);

    const left = total - done;
    const q = QUOTES[(parseYmd(today()).getTime() / 86400000 | 0) % QUOTES.length];
    let line;
    if (!total) line = `${q} מה על הפרק היום?`;
    else if (!left) line = 'סיימת את כל משימות היום! 🎉 עכשיו מגיע לך לנוח.';
    else if (done === 0) line = `${left} משימות מחכות לך היום. ${q}`;
    else line = `כבר ${done} בכיס, נשארו ${left}. ${q}`;
    $('#hero-quote').textContent = line;
    $('#hero-under').textContent = line;
  }

  function renderView() {
    $$('.nav-item, .tabbar button').forEach(b => b.classList.toggle('active', b.dataset.view === ui.view));
    const v = $('#view');
    const fn = { today: viewToday, week: viewWeek, all: viewAll, board: viewBoard, wins: viewWins, stats: viewStats }[ui.view] || viewToday;
    v.innerHTML = fn();
    afterRender();
  }
  function switchView(view) {
    ui.view = view;
    try { localStorage.setItem('yomtov.view', view); } catch (e) { /* ignore */ }
    const v = $('#view'); v.style.animation = 'none'; void v.offsetWidth; v.style.animation = '';
    renderView();
    $('#quick-add').hidden = (view === 'wins' || view === 'stats');
    closeQuick();
    // land on the new screen's title, not the top of the page
    requestAnimationFrame(() => $('#view').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  // --- task card ---
  const CHECK_SVG = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function taskHTML(t, ctx = {}) {
    const c = cat(t.category);
    const tpl = t.templateId && state.templates.find(x => x.id === t.templateId);
    const meta = [];
    if (t.priority !== 'normal' || ctx.showPri) meta.push(`<span class="tag p">${PRI[t.priority].emoji} ${PRI[t.priority].name}</span>`);
    if (c) meta.push(`<span class="tag cat" style="--cc:${c.color}">${esc(c.emoji)} ${esc(c.name)}</span>`);
    if (!ctx.hideDate) {
      if (isOverdue(t)) meta.push(`<span class="tag overdue">⏰ ${dateLabel(t.date)}</span>`);
      else if (t.week) meta.push(`<span class="tag">🗓️ במהלך השבוע</span>`);
      else meta.push(`<span class="tag">📅 ${dateLabel(t.date)}</span>`);
    }
    if (t.remind && !t.done) meta.push(`<span class="tag remind ${t.rFired === remindKey(t) ? 'fired' : ''}" title="תזכורת">🔔 ${t.remind}</span>`);
    if (tpl) meta.push(`<span class="tag" title="משימה חוזרת">🔁 ${repeatLabel(tpl.repeat)}</span>`);
    if (t.estimate) meta.push(`<span class="tag">⏱ ${estLabel(t.estimate)}</span>`);
    if (t.subtasks.length) {
      const d = t.subtasks.filter(s => s.done).length;
      meta.push(`<span class="tag sub-progress">${d}/${t.subtasks.length} <i><b style="width:${d / t.subtasks.length * 100}%"></b></i></span>`);
    }
    if (t.done && t.doneAt && ctx.showDoneTime) meta.push(`<span class="tag">✓ ${new Date(t.doneAt).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</span>`);

    const subs = (!t.done && t.subtasks.length && !ctx.compact) ? `<div class="task-subs">${t.subtasks.map(s => `
      <div class="mini-sub ${s.done ? 'on' : ''}" data-act="sub" data-sub="${s.id}"><span class="mini-box">${s.done ? '✓' : ''}</span><span>${esc(s.title)}</span></div>`).join('')}</div>` : '';

    return `<div class="task ${t.done ? 'done' : ''}" data-id="${t.id}" data-p="${t.priority}" draggable="${!t.done}">
      <button class="check" data-act="toggle" aria-label="${t.done ? 'ביטול סימון' : 'סימון כהושלם'}">${CHECK_SVG}</button>
      <div class="task-body" data-act="edit">
        <div class="task-title">${esc(t.title)}</div>
        ${t.notes && !ctx.compact ? `<div class="task-notes">${esc(t.notes)}</div>` : ''}
        ${subs}
        ${meta.length ? `<div class="task-meta">${meta.join('')}</div>` : ''}
      </div>
      <span class="done-stamp">בוצע!</span>
      <div class="task-actions">
        <button class="focus-btn" data-act="focus" title="מצב ריכוז">▶</button>
        <button class="tomorrow-btn" data-act="postpone" title="דחייה למחר">⏭</button>
        <button data-act="edit" title="עריכה">✎</button>
        <button data-act="delete" title="מחיקה">🗑</button>
      </div>
    </div>`;
  }

  function emptyHTML(img, title, text) {
    return `<div class="empty"><img src="assets/${img}" alt="" /><h3>${title}</h3><p>${text}</p></div>`;
  }

  // --- Today ---
  function viewToday() {
    const t = today();
    const overdue = sortTasks(state.tasks.filter(isOverdue));
    const open = sortTasks(state.tasks.filter(x => x.date === t && !x.done));
    const weekly = sortTasks(state.tasks.filter(x => x.week === weekStart(t) && !x.done));
    const doneToday = state.tasks.filter(x => doneOn(x, t)).sort((a, b) => b.doneAt - a.doneAt);
    const totalToday = state.tasks.filter(x => x.date === t).length;
    const hasSamples = state.tasks.some(x => x.sample) || state.templates.some(x => x.sample);

    let h = `<div class="view-head"><h2 class="view-title">☀️ המשימות של היום</h2>
      <span class="view-sub">${open.length ? `${open.length} פתוחות` : ''}${open.length && doneToday.length ? ' · ' : ''}${doneToday.length ? `${doneToday.length} הושלמו` : ''}</span></div>`;

    if (hasSamples) {
      h += `<div class="section"><div class="empty small">👋 אלה משימות לדוגמה כדי ש${g('תראה', 'תראי', 'תראו')} איך זה עובד. <button class="chip" data-act="clear-samples" style="margin-inline-start:8px">מחיקת הדוגמאות והתחלה נקייה</button></div></div>`;
    }

    if (overdue.length) {
      h += `<div class="section"><div class="section-head">⏰ נשארו מהימים הקודמים <span class="pill">${overdue.length}</span><span class="line"></span><button data-act="roll-all">העברת הכל להיום</button></div>
        <div class="list">${overdue.map(x => taskHTML(x)).join('')}</div></div>`;
    }

    if (open.length) {
      const groups = PRI_KEYS.map(p => [p, open.filter(x => x.priority === p)]).filter(([, a]) => a.length);
      h += `<div class="section"><div class="list">${groups.map(([p, arr]) => arr.map(x => taskHTML(x, { hideDate: true })).join('')).join('')}</div></div>`;
    } else if (!overdue.length) {
      h += totalToday && doneToday.length
        ? emptyHTML('mascot-happy.png', 'סיימת הכל להיום! 🎉', 'עבודה מדהימה. אפשר להתפנק, או להוסיף עוד משהו למעלה.')
        : emptyHTML('mascot-relax.png', 'אין משימות להיום', 'יום רגוע באופק. אפשר להוסיף משימה בשורה למעלה, או פשוט ליהנות.');
    }

    if (weekly.length) {
      h += `<div class="section" style="margin-top:22px"><div class="section-head">🗓️ במהלך השבוע (בלי יום מסוים) <span class="pill">${weekly.length}</span><span class="line"></span></div>
        <div class="list">${weekly.map(x => taskHTML(x, { hideDate: true })).join('')}</div></div>`;
    }

    if (doneToday.length) {
      h += `<div class="section" style="margin-top:22px">
        <button class="done-toggle ${ui.doneOpen ? 'open' : ''}" data-act="toggle-done-list">🏆 ${doneToday.length === 1 ? 'סיימת היום משימה אחת' : `סיימת היום ${doneToday.length} משימות`} · +${doneToday.reduce((s, x) => s + (x.xp || 0), 0)} XP <span class="arrow">⌄</span></button>
        ${ui.doneOpen ? `<div class="list">${doneToday.map(x => taskHTML(x, { hideDate: true, showDoneTime: true, compact: true })).join('')}</div>` : ''}</div>`;
    }
    return h;
  }

  // --- Week ---
  function viewWeek() {
    const t = today();
    const ws = addDays(weekStart(t), ui.weekOffset * 7);
    const we = addDays(ws, 6);
    ensureRecurring(ws, we);
    const s = parseYmd(ws), e = parseYmd(we);
    const range = `${s.getDate()}/${s.getMonth() + 1} – ${e.getDate()}/${e.getMonth() + 1}`;
    const label = ui.weekOffset === 0 ? 'השבוע' : ui.weekOffset === 1 ? 'השבוע הבא' : ui.weekOffset === -1 ? 'שבוע שעבר' : range;

    let h = `<div class="view-head"><h2 class="view-title">🗓️ ${label} <span class="view-sub">${range}</span></h2>
      <div class="week-nav"><button data-act="week-prev">→ קודם</button>${ui.weekOffset ? '<button data-act="week-now">השבוע</button>' : ''}<button data-act="week-next">הבא ←</button></div></div>
      <div class="week-grid">`;

    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i);
      const tasks = state.tasks.filter(x => x.date === d);
      const open = sortTasks(tasks.filter(x => !x.done));
      const done = tasks.filter(x => x.done);
      const pct = tasks.length ? done.length / tasks.length : 0;
      const C = 2 * Math.PI * 14;
      const dd = parseYmd(d);
      h += `<div class="day-col ${d === t ? 'today' : ''} ${d < t ? 'past' : ''}" data-drop-date="${d}">
        <div class="day-head" ${d < t ? 'data-act="toggle-day"' : ''}><div class="day-num">${dd.getDate()}</div>
          <div class="day-name">${DAY_NAMES[i]}<small>${d === t ? 'היום' : dayDiff(t, d) === 1 ? 'מחר' : `${dd.getDate()}/${dd.getMonth() + 1}`}${weekHeb(dd)}</small></div>
          ${tasks.length ? `<div class="day-prog ${pct === 1 ? 'full' : ''}"><svg viewBox="0 0 34 34"><circle class="bg" cx="17" cy="17" r="14"/><circle class="fg" cx="17" cy="17" r="14" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - pct)}"/></svg><span>${pct === 1 ? '★' : `${done.length}/${tasks.length}`}</span></div>` : ''}
        </div>
        ${open.map(x => taskHTML(x, { hideDate: true, compact: true })).join('')}
        ${done.map(x => taskHTML(x, { hideDate: true, compact: true })).join('')}
        <button class="day-add" data-act="day-add" data-date="${d}">＋ הוספה</button>
      </div>`;
    }
    const weekly = state.tasks.filter(x => x.week === ws);
    const wOpen = sortTasks(weekly.filter(x => !x.done)), wDone = weekly.filter(x => x.done);
    h += `<div class="day-col weekly" data-drop-week="${ws}">
      <div class="day-head"><div class="day-num">✦</div><div class="day-name">במהלך השבוע<small>בלי יום מסוים</small></div></div>
      ${wOpen.map(x => taskHTML(x, { hideDate: true, compact: true })).join('')}
      ${wDone.map(x => taskHTML(x, { hideDate: true, compact: true })).join('')}
      <button class="day-add" data-act="day-add" data-week="${ws}">＋ הוספה</button>
    </div></div>
    <p class="board-tip" style="margin:14px 6px">💡 אפשר לגרור משימות בין הימים.</p>`;
    return h;
  }

  // --- All ---
  function viewAll() {
    const f = ui.filter;
    const t = today();
    let list = state.tasks.filter(x => {
      if (f.status === 'open' && x.done) return false;
      if (f.status === 'done' && !x.done) return false;
      if (f.cat !== 'all' && x.category !== f.cat) return false;
      if (f.pri !== 'all' && x.priority !== f.pri) return false;
      if (f.q && !(x.title + ' ' + x.notes).toLowerCase().includes(f.q.toLowerCase())) return false;
      return true;
    });
    // hide far-future recurring clutter
    list = list.filter(x => !(x.templateId && !x.done && x.date && dayDiff(t, x.date) > 1));
    sortTasks(list);

    const groups = [
      ['⏰ באיחור', list.filter(x => isOverdue(x))],
      ['☀️ היום', list.filter(x => x.date === t)],
      ['🌤️ מחר', list.filter(x => x.date === addDays(t, 1))],
      ['🗓️ בהמשך השבוע', list.filter(x => (x.date && x.date > addDays(t, 1) && x.date <= addDays(weekStart(t), 6)) || x.week === weekStart(t))],
      ['🔭 בהמשך', list.filter(x => (x.date && x.date > addDays(weekStart(t), 6) && x.date > addDays(t, 1)) || (x.week && x.week > weekStart(t)))],
      ['📦 בלי תאריך', list.filter(x => !x.date && !x.week)],
      ['📜 עבר', list.filter(x => x.done && ((x.date && x.date < t) || (x.week && x.week < weekStart(t))))],
    ];

    let h = `<div class="view-head"><h2 class="view-title">📋 כל המשימות</h2><span class="view-sub">${list.length} משימות</span></div>
      <div class="filters">
        <label class="search">🔎<input id="f-search" type="search" placeholder="חיפוש…" value="${esc(f.q)}" /></label>
        ${[['open', 'פתוחות'], ['done', 'הושלמו'], ['all', 'הכל']].map(([k, n]) => `<button class="chip ${f.status === k ? 'on' : ''}" data-act="f-status" data-v="${k}">${n}</button>`).join('')}
      </div>
      <div class="filters">
        <button class="chip ${f.cat === 'all' ? 'on' : ''}" data-act="f-cat" data-v="all">כל הקטגוריות</button>
        ${state.categories.map(c => `<button class="chip ${f.cat === c.id ? 'on' : ''}" data-act="f-cat" data-v="${c.id}">${esc(c.emoji)} ${esc(c.name)}</button>`).join('')}
      </div>
      <div class="filters">
        <button class="chip ${f.pri === 'all' ? 'on' : ''}" data-act="f-pri" data-v="all">כל הרמות</button>
        ${PRI_KEYS.map(p => `<button class="chip p-chip ${f.pri === p ? 'on' : ''}" style="--pc:var(--p-${p})" data-act="f-pri" data-v="${p}">${PRI[p].emoji} ${PRI[p].name}</button>`).join('')}
      </div>`;

    const seen = new Set();
    let any = false;
    for (const [title, arr] of groups) {
      const items = arr.filter(x => !seen.has(x.id));
      items.forEach(x => seen.add(x.id));
      if (!items.length) continue;
      any = true;
      h += `<div class="section"><div class="section-head">${title} <span class="pill">${items.length}</span><span class="line"></span></div>
        <div class="list">${items.map(x => taskHTML(x)).join('')}</div></div>`;
    }
    if (!any) h += emptyHTML('mascot-relax.png', 'לא נמצאו משימות', `${g('נסה', 'נסי', 'נסו')} לשנות את הסינון, או להוסיף משימה חדשה.`);
    return h;
  }

  // --- Board ---
  function viewBoard() {
    const t = today();
    const open = state.tasks.filter(x => !x.done && !(x.templateId && x.date && x.date > t));
    let h = `<div class="view-head"><h2 class="view-title">🎯 לוח עדיפויות</h2><span class="board-tip">${g('גרור', 'גררי', 'גררו')} משימה בין העמודות כדי לשנות את החשיבות שלה</span></div><div class="board">`;
    for (const p of PRI_KEYS) {
      const arr = sortTasks(open.filter(x => x.priority === p));
      h += `<div class="board-col" data-p="${p}" data-drop-pri="${p}">
        <div class="board-head"><div class="board-emoji">${PRI[p].emoji}</div><div><h3>${PRI[p].name}</h3><small>${PRI[p].desc}</small></div><span class="count">${arr.length}</span></div>
        ${arr.map(x => taskHTML(x, { compact: true })).join('') || '<div class="empty small">אין כאן כלום ✨</div>'}
      </div>`;
    }
    return h + '</div>';
  }

  // --- Wins ---
  function viewWins() {
    const t = today();
    const done = state.tasks.filter(x => x.done && x.doneAt).sort((a, b) => b.doneAt - a.doneAt);
    const ws = weekStart(t);
    const weekN = Object.entries(state.log).filter(([d]) => d >= ws).reduce((s, [, v]) => s + v.n, 0);
    const st = streakInfo();

    let h = `<div class="wins-hero"><img src="assets/trophy.png" alt="" />
      <div><h2>הניצחונות שלי</h2><p>כל משימה שסימנת היא הוכחה ש${g('אתה מתקדם', 'את מתקדמת', 'את/ה מתקדם/ת')}. ${g('תסתכל', 'תסתכלי', 'תסתכלו')} כמה עשית!</p>
      <div class="wins-stats">
        <div><b>${state.c.totalDone}</b><small>משימות בסך הכל</small></div>
        <div><b>${weekN}</b><small>השבוע</small></div>
        <div><b>${bestDay()}</b><small>שיא יומי</small></div>
        <div><b>${st.best}</b><small>רצף שיא (ימים)</small></div>
      </div></div></div>`;

    // heatmap — 20 weeks
    const weeks = 26;
    const start = addDays(weekStart(t), -7 * (weeks - 1));
    let cells = '';
    for (let i = 0; i < weeks * 7; i++) {
      const d = addDays(start, i);
      const n = d > t ? -1 : (state.log[d]?.n || 0);
      const l = n <= 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 7 ? 3 : 4;
      cells += n < 0 ? '<i style="visibility:hidden"></i>' : `<i data-l="${l}" class="${d === t ? 'today' : ''}" title="${dateLabel(d)} · ${n} משימות"></i>`;
    }
    h += `<div class="heat-card"><h3>🌈 מפת ההתמדה שלי</h3><div class="heat">${cells}</div>
      <div class="heat-legend">פחות <i style="background:var(--surface-2)"></i><i style="background:#ffd9c2"></i><i style="background:#ffab92"></i><i style="background:#ff7a8a"></i><i style="background:#8f7bff"></i> יותר</div></div>`;

    if (!done.length) return h + emptyHTML('mascot-happy.png', 'עוד אין ניצחונות', `${g('סמן', 'סמני', 'סמנו')} את המשימה הראשונה וזה יתחיל להתמלא 💪`);

    const byDay = {};
    done.forEach(x => { const d = ymd(new Date(x.doneAt)); (byDay[d] = byDay[d] || []).push(x); });
    Object.keys(byDay).sort().reverse().slice(0, 21).forEach(d => {
      const arr = byDay[d];
      const xp = arr.reduce((s, x) => s + (x.xp || 0), 0);
      const dd = parseYmd(d);
      h += `<div class="timeline-day"><h4>${dateLabel(d)} <span style="color:var(--text-3);font-weight:400">${DAY_NAMES[dd.getDay()]}, ${dd.getDate()}/${dd.getMonth() + 1}</span> <span class="xp">${arr.length} ✓ · +${xp} XP</span></h4>
        <div class="win-grid">${arr.map(x => `<div class="win" data-p="${x.priority}" data-id="${x.id}">
          <div class="win-medal">${PRI[x.priority].emoji === '🔹' ? '✓' : PRI[x.priority].emoji}</div>
          <div><div class="win-title">${esc(x.title)}</div><div class="win-time">${new Date(x.doneAt).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}${cat(x.category) ? ' · ' + esc(cat(x.category).emoji + ' ' + cat(x.category).name) : ''}</div></div>
          <button class="win-undo" data-act="toggle" title="ביטול סימון">↺</button>
        </div>`).join('')}</div></div>`;
    });
    return h;
  }

  // --- Stats ---
  function viewStats() {
    const t = today();
    const ws = weekStart(t);
    const lws = addDays(ws, -7);
    const sumRange = (a, b) => Object.entries(state.log).filter(([d]) => d >= a && d <= b).reduce((s, [, v]) => s + v.n, 0);
    const thisW = sumRange(ws, addDays(ws, 6));
    const lastW = sumRange(lws, addDays(lws, 6));
    const delta = thisW - lastW;
    const st = streakInfo();
    const wk = thisWeekTasks();
    const rate = wk.length ? Math.round(wk.filter(x => x.done).length / wk.length * 100) : 0;
    const li = levelInfo(state.xp);

    let h = `<div class="view-head"><h2 class="view-title">✨ התקדמות והישגים</h2></div>
      <div class="stat-grid">
        <div class="stat"><div class="ico">✅</div><b>${thisW}</b><small>הושלמו השבוע</small><div class="delta ${delta >= 0 ? 'up' : 'down'}">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)} לעומת שבוע שעבר</div></div>
        <div class="stat"><div class="ico">🔥</div><b>${st.cur}</b><small>ימים ברצף</small><div class="delta up">שיא: ${st.best}</div></div>
        <div class="stat"><div class="ico">🎯</div><b>${rate}%</b><small>ממשימות השבוע הושלמו</small></div>
        <div class="stat"><div class="ico">⚡</div><b>${state.xp}</b><small>XP · רמה ${li.level}</small><div class="delta up">${li.need - li.into} XP לרמה הבאה</div></div>
      </div>`;

    // last 14 days bars
    const days = [];
    for (let i = 13; i >= 0; i--) days.push(addDays(t, -i));
    const max = Math.max(1, ...days.map(d => state.log[d]?.n || 0));
    h += `<div class="two-col"><div class="card"><h3>📊 שבועיים אחרונים</h3><div class="bars">${days.map(d => {
      const n = state.log[d]?.n || 0;
      return `<div class="bar ${d === t ? 'today' : ''}"><em>${n || ''}</em><i style="height:${n / max * 100}%"></i><span>${DAY_LETTERS[dow(d)]}</span></div>`;
    }).join('')}</div></div>`;

    // by category (last 30 days)
    const from = addDays(t, -29);
    const recent = state.tasks.filter(x => x.done && x.doneAt && ymd(new Date(x.doneAt)) >= from);
    const byCat = state.categories.map(c => [c, recent.filter(x => x.category === c.id).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
    const noCat = recent.filter(x => !cat(x.category)).length;
    const cmax = Math.max(1, ...byCat.map(([, n]) => n), noCat);
    h += `<div class="card"><h3>🧩 לפי קטגוריה (30 יום)</h3><div class="hbars">${byCat.map(([c, n]) => `
      <div class="hbar"><span>${esc(c.emoji)} ${esc(c.name)}</span><div class="track"><i style="width:${n / cmax * 100}%;background:${c.color}"></i></div><b>${n}</b></div>`).join('')}
      ${noCat ? `<div class="hbar"><span>✦ בלי קטגוריה</span><div class="track"><i style="width:${noCat / cmax * 100}%;background:var(--text-3)"></i></div><b>${noCat}</b></div>` : ''}
      ${!byCat.length && !noCat ? `<p class="muted">עוד אין נתונים — זה יתמלא ככל ש${g('תסמן', 'תסמני', 'תסמנו')} משימות.</p>` : ''}
      <h3 style="margin-top:18px">🎚️ לפי חשיבות</h3>
      ${PRI_KEYS.map(p => { const n = recent.filter(x => x.priority === p).length; const pm = Math.max(1, recent.length); return `<div class="hbar"><span>${PRI[p].emoji} ${PRI[p].name}</span><div class="track"><i style="width:${n / pm * 100}%;background:var(--p-${p})"></i></div><b>${n}</b></div>`; }).join('')}
    </div></div></div>`;

    const s = { c: state.c, bestDay: bestDay(), bestStreak: st.best };
    const unlocked = BADGES.filter(b => state.badges[b.id] || b.test(s)).length;
    h += `<div class="section-head" style="margin-top:8px;font-size:16px;color:var(--text)">🏅 תגי הישג <span class="pill">${unlocked}/${BADGES.length}</span><span class="line"></span></div>
      <div class="badges">${BADGES.map(b => {
        const on = state.badges[b.id] || b.test(s);
        return `<div class="badge ${on ? '' : 'locked'}"><div class="b-ico">${b.ico}</div><h4>${b.name}</h4><p>${b.desc}</p></div>`;
      }).join('')}</div>`;
    return h;
  }

  // ---------- After render: wire view-specific bits ----------
  function afterRender() {
    const s = $('#f-search');
    if (s) s.addEventListener('input', e => {
      ui.filter.q = e.target.value;
      const pos = e.target.selectionStart;
      renderView();
      const n = $('#f-search'); n.focus(); n.setSelectionRange(pos, pos);
    });
  }

  // ---------- Badges ----------
  function checkBadges() {
    const s = { c: state.c, bestDay: bestDay(), bestStreak: streakInfo().best };
    let delay = 0;
    for (const b of BADGES) {
      if (!state.badges[b.id] && b.test(s)) {
        state.badges[b.id] = today();
        setTimeout(() => { toast(b.ico, `תג חדש: <b>${b.name}</b> — ${b.desc}`); playBadge(); }, delay);
        delay += 1400;
      }
    }
    save();
  }

  // ---------- Celebrate ----------
  function celebrate(kind, n) {
    const ov = $('#celebrate');
    if (kind === 'day') {
      $('#cel-img').src = 'assets/mascot-happy.png';
      $('#cel-title').textContent = 'יום מושלם!';
      $('#cel-text').textContent = `סימנת את כל ${n} המשימות של היום. זה בדיוק מה שנקרא לעשות סדר. מגיע לך רגע של גאווה 💛`;
    } else {
      $('#cel-img').src = 'assets/trophy.png';
      $('#cel-title').textContent = `עלית לרמה ${n}!`;
      $('#cel-text').textContent = `התואר החדש שלך: "${levelInfo(state.xp).title}". ממשיכים לטפס!`;
    }
    ov.hidden = false;
    confetti();
    playFanfare();
  }

  // ---------- Editor ----------
  let draft = null;
  function openEditor(id, preset = {}) {
    const t = id ? getTask(id) : null;
    const tpl = t?.templateId ? state.templates.find(x => x.id === t.templateId) : null;
    draft = t ? JSON.parse(JSON.stringify(t)) : {
      id: null, title: '', notes: '', priority: 'normal', category: null, date: today(), week: null, subtasks: [], estimate: 0, remind: null, ...preset,
    };
    draft.remind = draft.remind || null;
    draft.repeat = tpl ? JSON.parse(JSON.stringify(tpl.repeat)) : (preset.repeat || { type: 'none', days: [] });
    draft.whenMode = draft.week ? 'week' : !draft.date ? 'none' : draft.date === today() ? 'today' : draft.date === addDays(today(), 1) ? 'tomorrow' : 'date';
    $('#ed-heading').textContent = t ? 'עריכת משימה' : 'משימה חדשה';
    $('#ed-delete').hidden = !t;
    $('#ed-title').value = draft.title;
    $('#ed-notes').value = draft.notes || '';
    renderEditor();
    $('#editor-overlay').hidden = false;
    setTimeout(() => $('#ed-title').focus(), 50);
  }
  function renderEditor() {
    $('#ed-priority').innerHTML = PRI_KEYS.map(p => `<button data-p="${p}" class="${draft.priority === p ? 'on' : ''}" data-ed="pri" data-v="${p}"><span>${PRI[p].emoji}</span>${PRI[p].name}</button>`).join('');
    $('#ed-category').innerHTML = `<button class="chip ${!draft.category ? 'on' : ''}" data-ed="cat" data-v="">בלי</button>` +
      state.categories.map(c => `<button class="chip ${draft.category === c.id ? 'on' : ''}" data-ed="cat" data-v="${c.id}">${esc(c.emoji)} ${esc(c.name)}</button>`).join('');
    const w = draft.whenMode;
    $('#ed-when').innerHTML = [['today', '☀️ היום'], ['tomorrow', '🌤️ מחר'], ['week', '🗓️ במהלך השבוע'], ['date', '📅 תאריך…'], ['none', '📦 בלי תאריך']]
      .map(([k, n]) => `<button class="chip ${w === k ? 'on' : ''}" data-ed="when" data-v="${k}">${n}</button>`).join('');
    const di = $('#ed-date');
    di.hidden = w !== 'date';
    if (w === 'date') di.value = draft.date || today();
    // reminder: "none" or a time of day (on the task's day; a task without a day gets today)
    $('#ed-remind').innerHTML = [['', 'בלי תזכורת'], ['on', '⏰ להזכיר לי בשעה…']]
      .map(([k, n]) => `<button class="chip ${(!!draft.remind) === !!k ? 'on' : ''}" data-ed="remind" data-v="${k}">${n}</button>`).join('');
    $('#ed-remind-extra').hidden = !draft.remind;
    if (draft.remind && $('#ed-remind-time').value !== draft.remind) $('#ed-remind-time').value = draft.remind;
    const hint = $('#ed-remind-hint');
    hint.hidden = !draft.remind;
    if (draft.remind) {
      const day = draft.week || !draft.date ? 'היום' : draft.date === today() ? 'היום' : draft.date === addDays(today(), 1) ? 'מחר' : dateLabel(draft.date);
      hint.textContent = `אזכיר לך ${day} ב-${draft.remind}${draft.repeat.type !== 'none' ? ', בכל פעם שהמשימה חוזרת' : ''}, כשהאפליקציה פתוחה. ` +
        `כדי לקבל תזכורת גם כשהיא סגורה – ${g('לחץ', 'לחצי')} "גם ליומן של הטלפון".`;
    }
    $('#ed-repeat').innerHTML = [['none', 'לא חוזרת'], ['daily', '🔁 כל יום'], ['weekdays', 'ימי חול (א׳–ה׳)'], ['weekly', 'ימים קבועים בשבוע']]
      .map(([k, n]) => `<button class="chip ${draft.repeat.type === k ? 'on' : ''}" data-ed="rep" data-v="${k}">${n}</button>`).join('');
    const wd = $('#ed-weekdays');
    wd.hidden = draft.repeat.type !== 'weekly';
    wd.innerHTML = DAY_LETTERS.map((l, i) => `<button class="${(draft.repeat.days || []).includes(i) ? 'on' : ''}" data-ed="wd" data-v="${i}">${l}</button>`).join('');
    $('#ed-estimate').innerHTML = ESTIMATES.map(([m, n]) => `<button class="chip ${draft.estimate === m ? 'on' : ''}" data-ed="est" data-v="${m}">${n}</button>`).join('');
    $('#ed-subtasks').innerHTML = draft.subtasks.map(s => `<div class="sub-row" data-sid="${s.id}">
      <span class="mini-box" data-ed="sub-toggle" style="${s.done ? 'background:var(--teal);border-color:var(--teal);color:#fff' : ''}">${s.done ? '✓' : ''}</span>
      <input type="text" value="${esc(s.title)}" data-ed-sub="${s.id}" />
      <button data-ed="sub-del" title="הסרה">✕</button></div>`).join('');
  }
  function editorClick(e) {
    const b = e.target.closest('[data-ed]'); if (!b) return;
    const v = b.dataset.v;
    switch (b.dataset.ed) {
      case 'pri': draft.priority = v; break;
      case 'cat': draft.category = v || null; break;
      case 'when':
        draft.whenMode = v;
        if (v === 'today') { draft.date = today(); draft.week = null; }
        if (v === 'tomorrow') { draft.date = addDays(today(), 1); draft.week = null; }
        if (v === 'week') { draft.date = null; draft.week = weekStart(today()); }
        if (v === 'date') { draft.date = draft.date || today(); draft.week = null; }
        if (v === 'none') { draft.date = null; draft.week = null; }
        break;
      case 'rep':
        draft.repeat = { type: v, days: v === 'weekly' ? (draft.repeat.days?.length ? draft.repeat.days : [dow(draft.date || today())]) : [] };
        if (v !== 'none' && !draft.date) { draft.date = today(); draft.week = null; draft.whenMode = 'today'; }
        break;
      case 'wd': {
        const i = +v; const days = new Set(draft.repeat.days || []);
        days.has(i) ? days.delete(i) : days.add(i);
        draft.repeat.days = [...days].sort();
        break;
      }
      case 'est': draft.estimate = +v; break;
      case 'remind':
        draft.remind = v ? (draft.remind || nextRoundTime()) : null;
        if (v) askNotifyPermission();
        break;
      case 'sub-toggle': { const s = draft.subtasks.find(x => x.id === b.closest('.sub-row').dataset.sid); s.done = !s.done; break; }
      case 'sub-del': draft.subtasks = draft.subtasks.filter(x => x.id !== b.closest('.sub-row').dataset.sid); break;
    }
    renderEditor();
  }
  function addDraftSub() {
    const i = $('#ed-sub-input'); const v = i.value.trim(); if (!v) return;
    draft.subtasks.push({ id: uid(), title: v, done: false }); i.value = ''; renderEditor(); i.focus();
  }
  function saveEditor() {
    draft.title = $('#ed-title').value.trim();
    draft.notes = $('#ed-notes').value.trim();
    if (!draft.title) { $('#ed-title').focus(); $('#ed-title').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(0)' }], { duration: 300 }); return; }
    if ($('#ed-sub-input').value.trim()) addDraftSub();
    if (draft.repeat.type === 'weekly' && !draft.repeat.days.length) draft.repeat = { type: 'none', days: [] };
    if (draft.remind && !draft.date) { draft.date = today(); draft.week = null; } // a reminder needs a day
    const fields = { title: draft.title, notes: draft.notes, priority: draft.priority, category: draft.category, date: draft.date, week: draft.week, subtasks: draft.subtasks, estimate: draft.estimate, remind: draft.remind || null };

    let t;
    if (draft.id) {
      t = getTask(draft.id);
      if (t.remind !== fields.remind || t.date !== fields.date) t.snooze = null; // new time → arm again
      Object.assign(t, fields); t.sample = false;
    } else t = newTask(fields);

    const rep = draft.repeat;
    const tpl = t.templateId && state.templates.find(x => x.id === t.templateId);
    const tf = today();
    if (tpl) {
      if (rep.type === 'none') {
        state.templates = state.templates.filter(x => x.id !== tpl.id);
        state.tasks = state.tasks.filter(x => !(x.templateId === tpl.id && !x.done && x.id !== t.id && x.date > tf));
        state.tasks.forEach(x => { if (x.templateId === tpl.id) x.templateId = null; });
      } else {
        Object.assign(tpl, { title: t.title, notes: t.notes, priority: t.priority, category: t.category, estimate: t.estimate, subtasks: t.subtasks.map(s => s.title), repeat: rep, remind: t.remind, sample: false });
        state.tasks = state.tasks.filter(x => !(x.templateId === tpl.id && !x.done && x.id !== t.id && x.date > tf && !repeatMatches(rep, x.date)));
        state.tasks.forEach(x => {
          if (x.templateId === tpl.id && !x.done && x.id !== t.id && x.date > tf) Object.assign(x, { title: t.title, notes: t.notes, priority: t.priority, category: t.category, estimate: t.estimate, remind: t.remind, sample: false });
        });
        tpl.gen = tpl.gen.filter(k => k <= tf || state.tasks.some(x => x.templateId === tpl.id && x.date === k));
      }
    } else if (rep.type !== 'none') {
      if (!t.date) { t.date = tf; t.week = null; }
      const nt = { id: uid(), title: t.title, notes: t.notes, priority: t.priority, category: t.category, estimate: t.estimate, subtasks: t.subtasks.map(s => s.title), repeat: rep, remind: t.remind, start: t.date, gen: [t.date] };
      state.templates.push(nt);
      t.templateId = nt.id;
    }
    ensureRecurring(tf, addDays(weekStart(tf), 13));
    save();
    closeOverlays();
    renderAll();
    if (!draft.id) { playPlop(); highlight(t.id); }
  }

  function highlight(id, scroll = true) {
    requestAnimationFrame(() => {
      const el = document.querySelector(`.task[data-id="${id}"]`);
      if (el) { if (scroll) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); el.animate([{ boxShadow: '0 0 0 4px rgba(255,122,138,.5)' }, { boxShadow: '0 0 0 0 rgba(255,122,138,0)' }], { duration: 1200 }); }
    });
  }

  // ---------- Quick add (natural language) ----------
  const DAY_WORDS = { 'ראשון': 0, 'שני': 1, 'שלישי': 2, 'רביעי': 3, 'חמישי': 4, 'שישי': 5, 'שבת': 6 };
  function parseQuick(raw) {
    let s = ' ' + raw + ' ';
    const r = { title: '', priority: null, category: null, newCat: null, date: undefined, week: undefined, repeat: null, remind: null };
    const take = (re, fn) => { s = s.replace(re, (...m) => { fn(...m); return ' '; }); };

    // a time = a reminder: "בשעה 17:00", "ב-8:30", "ב17:00", "17:00"
    take(/\s(?:תזכיר לי\s)?(?:בשעה\s|ב[-־]?)?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/g, (m, h, mi) => { r.remind = `${pad(+h)}:${mi}`; });
    s = s.replace(/([^\s!])(!+)(?=\s)/g, (m, a, b) => { r.priority = b.length > 1 ? 'urgent' : (r.priority || 'high'); return a + ' '; });
    take(/\s!!+(?=\s)/g, () => r.priority = 'urgent');
    take(/\s!(?=\s)/g, () => { if (!r.priority) r.priority = 'high'; });
    take(/\s\?(?=\s)/g, () => r.priority = r.priority || 'low');
    take(/\sדחוף(?=\s)/g, () => r.priority = 'urgent');
    take(/\s#([^\s#]+)/g, (m, name) => {
      const c = state.categories.find(c => c.name === name) || state.categories.find(c => c.name.startsWith(name));
      if (c) r.category = c.id; else r.newCat = name;
    });
    take(/\s(כל\s)?(?:ב?יום\s|ב)(ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת)(?=\s)/g, (m, every, dn) => {
      const target = DAY_WORDS[dn];
      if (every) r.repeat = { type: 'weekly', days: [target] };
      const diff = (target - dow(today()) + 7) % 7;
      r.date = addDays(today(), diff); r.week = null;
    });
    take(/\sכל יום חול(?=\s)/g, () => r.repeat = { type: 'weekdays', days: [] });
    take(/\sכל יום(?=\s)/g, () => r.repeat = { type: 'daily', days: [] });
    take(/\s(?:ב)?היום(?=\s)/g, () => { r.date = today(); r.week = null; });
    take(/\sמחרתיים(?=\s)/g, () => { r.date = addDays(today(), 2); r.week = null; });
    take(/\sמחר(?=\s)/g, () => { r.date = addDays(today(), 1); r.week = null; });
    take(/\s(?:ב)?השבוע(?=\s)/g, () => { r.date = null; r.week = weekStart(today()); });
    take(/\s(?:בשבוע הבא|שבוע הבא)(?=\s)/g, () => { r.date = null; r.week = addDays(weekStart(today()), 7); });
    r.title = s.replace(/\s+/g, ' ').trim();
    return r;
  }
  // --- Quick-add options panel: pick priority / when / repeat / category before adding ---
  // ui.qa holds explicit picks; null/undefined = "auto" (from the typed text, else defaults)
  function qaEffective() {
    const v = $('#qa-input').value.trim();
    const r = v ? parseQuick(v) : { title: '', priority: null, category: null, newCat: null, date: undefined, week: undefined, repeat: null };
    const q = ui.qa, t = today();
    let date = t, week = null;
    if (q.when) {
      if (q.when === 'tomorrow') date = addDays(t, 1);
      else if (q.when === 'week') { date = null; week = weekStart(t); }
      else if (q.when === 'none') date = null;
      else if (q.when === 'date') date = q.date || t;
    } else if (r.week) { date = null; week = r.week; }
    else if (r.date !== undefined) date = r.date;

    const repType = q.repeat || (r.repeat && r.repeat.type) || 'none';
    const repeat = { type: repType, days: [] };
    if (repType !== 'none' && !date) { date = t; week = null; } // a repeating task needs a start day
    if (repType === 'weekly') repeat.days = (!q.repeat && r.repeat && r.repeat.days && r.repeat.days.length) ? r.repeat.days : [dow(date)];

    const whenMode = week ? (week === weekStart(t) ? 'week' : 'date')
      : !date ? 'none' : q.when === 'date' ? 'date' : date === t ? 'today' : date === addDays(t, 1) ? 'tomorrow' : 'date';

    let category = null, newCat = null;
    if (q.category !== undefined) category = q.category;
    else if (r.category) category = r.category;
    else if (r.newCat) newCat = r.newCat;

    const remind = q.remind !== undefined ? q.remind : (r.remind || null);
    return { title: r.title || v, priority: q.priority || r.priority || 'normal', date, week, whenMode, repeat, category, newCat, remind };
  }
  function renderQuickOptions() {
    const box = $('#qa-options');
    const e = qaEffective();
    const chip = (kind, v, label, on) => `<button type="button" class="chip ${on ? 'on' : ''}" data-qa="${kind}" data-v="${v}">${label}</button>`;
    const repDay = DAY_NAMES[dow(e.date || today())];
    box.innerHTML = `
      <div class="qa-opt-row"><span class="qa-opt-label">חשיבות</span><div class="qa-opt-chips">
        ${PRI_KEYS.map(p => `<button type="button" class="chip p-chip ${e.priority === p ? 'on' : ''}" style="--pc:var(--p-${p})" data-qa="pri" data-v="${p}">${PRI[p].emoji} ${PRI[p].name}</button>`).join('')}
      </div></div>
      <div class="qa-opt-row"><span class="qa-opt-label">מתי</span><div class="qa-opt-chips">
        ${[['today', '☀️ היום'], ['tomorrow', '🌤️ מחר'], ['week', '🗓️ השבוע'], ['date', '📅 תאריך'], ['none', '📦 בלי']].map(([k, n]) => chip('when', k, n, e.whenMode === k)).join('')}
        ${e.whenMode === 'date' ? `<input type="date" id="qa-date" value="${e.date || today()}" />` : ''}
      </div></div>
      <div class="qa-opt-row"><span class="qa-opt-label">חוזרת</span><div class="qa-opt-chips">
        ${[['none', 'לא'], ['daily', '🔁 כל יום'], ['weekdays', 'ימי חול'], ['weekly', `כל יום ${repDay}`]].map(([k, n]) => chip('rep', k, n, e.repeat.type === k)).join('')}
      </div></div>
      <div class="qa-opt-row"><span class="qa-opt-label">תזכורת</span><div class="qa-opt-chips">
        ${chip('remind', '', 'בלי', !e.remind)}
        ${chip('remind', 'on', e.remind ? `🔔 ${e.remind}` : '⏰ בשעה…', !!e.remind)}
        ${e.remind ? `<input type="time" id="qa-remind" value="${e.remind}" />` : ''}
      </div></div>
      <div class="qa-opt-row"><span class="qa-opt-label">קטגוריה</span><div class="qa-opt-chips">
        ${chip('cat', '', 'בלי', !e.category && !e.newCat)}
        ${e.newCat ? `<button type="button" class="chip on" data-qa="cat" data-v="__new">✨ ${esc(e.newCat)}</button>` : ''}
        ${state.categories.map(c => chip('cat', c.id, `${esc(c.emoji)} ${esc(c.name)}`, e.category === c.id)).join('')}
      </div></div>
      <div class="qa-opt-foot">
        <button type="button" data-qa="more">📝 עוד פרטים (הערות, תתי-משימות, זמן)</button>
        <button type="button" data-qa="close" class="qa-close">סגירה ✕</button>
      </div>`;
  }
  function openQuick() {
    const qa = $('#quick-add');
    if (!qa.classList.contains('open')) { qa.classList.add('open'); renderQuickOptions(); }
  }
  function closeQuick() {
    $('#quick-add').classList.remove('open');
    ui.qa = QA_BLANK();
  }
  function createCategory(name) {
    const c = { id: uid(), name, emoji: '🏷️', color: CAT_COLORS[state.categories.length % CAT_COLORS.length] };
    state.categories.push(c);
    return c;
  }
  function openQuickDetails() {
    const e = qaEffective();
    const category = e.newCat ? createCategory(e.newCat).id : e.category;
    openEditor(null, { title: e.title, priority: e.priority, category, date: e.date, week: e.week, remind: e.remind, ...(e.repeat.type !== 'none' ? { repeat: e.repeat } : {}) });
    $('#qa-input').value = '';
    closeQuick();
  }
  function quickAdd() {
    const inp = $('#qa-input');
    const v = inp.value.trim(); if (!v) { inp.focus(); return; }
    const e = qaEffective();
    if (!e.title) return;
    const category = e.newCat ? createCategory(e.newCat).id : e.category;
    const remindDay = e.remind && !e.date ? today() : e.date; // a reminder needs a day
    const t = newTask({ title: e.title, priority: e.priority, category, date: remindDay, week: e.remind && !e.date ? null : e.week, remind: e.remind });
    if (e.remind) askNotifyPermission();
    if (e.repeat.type !== 'none') {
      const tpl = { id: uid(), title: t.title, notes: '', priority: t.priority, category: t.category, estimate: 0, subtasks: [], repeat: e.repeat, remind: t.remind, start: t.date, gen: [t.date] };
      state.templates.push(tpl); t.templateId = tpl.id;
      ensureRecurring(today(), addDays(weekStart(today()), 13));
    }
    save();
    inp.value = '';
    ui.qa = QA_BLANK();
    if (document.activeElement === inp) renderQuickOptions(); else closeQuick();
    playPlop();
    if (ui.view === 'wins' || ui.view === 'stats') ui.view = 'today';
    renderAll(); highlight(t.id, false);
    const where = t.week ? 'לרשימת השבוע' : !t.date ? 'לרשימה (בלי תאריך)' : t.date === today() ? 'להיום' : `ל${dateLabel(t.date)}`;
    toast('✨', `"${esc(t.title)}" נוספה ${where}${t.templateId ? ' 🔁' : ''}${t.remind ? ` · 🔔 ${t.remind}` : ''}`);
  }

  // inline add in week columns
  function inlineAdd(btn) {
    const inp = document.createElement('input');
    inp.className = 'day-input'; inp.placeholder = 'מה להוסיף? (Enter)';
    btn.replaceWith(inp); inp.focus();
    const commit = () => {
      const v = inp.value.trim();
      if (v) {
        const r = parseQuick(v);
        const date = btn.dataset.date || (r.remind ? today() : null);
        newTask({ title: r.title || v, priority: r.priority || 'normal', category: r.category, date, week: date ? null : (btn.dataset.week || null), remind: r.remind });
        save(); playPlop();
      }
      renderAll();
    };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') renderView(); });
    inp.addEventListener('blur', () => { if (inp.value.trim()) commit(); else renderView(); });
  }

  // ---------- Settings ----------
  function openSettings() {
    $('#set-name').value = state.settings.name || '';
    renderSettings();
    $('#settings').hidden = false;
  }
  function renderSettings() {
    const opt = (key, list) => list.map(([k, n]) => `<button class="chip ${(state.settings[key] || '') === k ? 'on' : ''}" data-set="${key}" data-v="${k}">${n}</button>`).join('');
    $('#set-gender').innerHTML = opt('gender', [['m', '🙋‍♂️ לשון זכר'], ['f', '🙋‍♀️ לשון נקבה']]);
    $('#set-date').innerHTML = opt('dateMode', [['both', 'עברי + לועזי'], ['hebrew', 'עברי בלבד'], ['greg', 'לועזי בלבד']]);
    $('#set-date-preview').textContent = heroDate(new Date());
    $('#set-alarm').innerHTML = opt('alarm', [['gentle', '🎵 צליל עדין'], ['loud', '🔔 צלצול חזק וממושך']]);
    $('#set-theme').innerHTML = [['auto', '🌗 אוטומטי (לפי השעה)'], ['light', '☀️ יום'], ['dark', '🌙 לילה']]
      .map(([k, n]) => `<button class="chip ${state.settings.theme === k ? 'on' : ''}" data-set-theme="${k}">${n}</button>`).join('');
    $('#set-cats').innerHTML = state.categories.map(c => `<span class="cat-item" style="--cc:${c.color}">${esc(c.emoji)} ${esc(c.name)}<button data-del-cat="${c.id}" title="הסרה">✕</button></span>`).join('');
  }
  async function exportData() {
    state.settings.lastBackup = Date.now();
    save();
    const json = JSON.stringify(state, null, 2);
    const name = `yom-tov-backup-${today()}.json`;
    // On a phone: open the share sheet (WhatsApp, email, Files…) — plain downloads are unreliable there
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare) {
      try {
        const file = new File([json], name, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'גיבוי · יום טוב' });
          toast('💾', 'הגיבוי נשמר');
          return;
        }
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('💾', 'קובץ הגיבוי ירד');
  }
  function importData(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const s = JSON.parse(r.result);
        if (!Array.isArray(s.tasks)) throw new Error('bad');
        if (!confirm('לייבא את הגיבוי? הנתונים הנוכחיים יוחלפו.')) return;
        const d = defaultState();
        state = { ...d, ...s, c: { ...d.c, ...(s.c || {}) }, settings: { ...d.settings, ...(s.settings || {}) } };
        save(); applyTheme(); renderAll(); closeOverlays();
        toast('✅', 'הגיבוי יובא בהצלחה');
      } catch (e) { toast('⚠️', 'הקובץ לא נראה כמו גיבוי תקין'); }
    };
    r.readAsText(file);
  }

  // ---------- Theme ----------
  function applyTheme() {
    let th = state.settings.theme;
    if (th === 'auto') { const h = new Date().getHours(); th = (h >= 19 || h < 6) ? 'dark' : 'light'; }
    document.documentElement.dataset.theme = th;
    $$('[data-act-global="theme"]').forEach(b => b.textContent = th === 'dark' ? '☀️' : '🌙');
    $('#btn-theme').textContent = th === 'dark' ? '☀️' : '🌙';
    document.querySelector('meta[name="theme-color"]').content = th === 'dark' ? '#15112a' : '#ff8a72';
  }
  function toggleTheme() {
    const cur = document.documentElement.dataset.theme;
    state.settings.theme = cur === 'dark' ? 'light' : 'dark';
    save(); applyTheme();
  }
  function updateSoundBtn() {
    const ico = state.settings.sound ? '🔊' : '🔇';
    $('#btn-sound').textContent = ico;
    $$('[data-act-global="sound"]').forEach(b => b.textContent = ico);
  }

  // ---------- Focus timer ----------
  const APP_TITLE = 'יום טוב · מתכנן המשימות';
  const focus = { id: null, total: 25 * 60, left: 25 * 60, running: false, timer: null, ringing: false, alarmTimer: null, alarmStop: null, wake: null, keep: null };
  function openFocus(id) {
    const t = getTask(id); if (!t) return;
    if (focus.running && focus.id === id) { showFocus(); return; } // back from the mini timer
    stopFocus(); stopAlarm();
    focus.id = id;
    const mins = t.estimate && t.estimate <= 60 ? (t.estimate <= 5 ? 5 : t.estimate <= 15 ? 15 : t.estimate <= 30 ? 25 : 45) : 25;
    setFocusMinutes(mins);
    $('#focus-task').textContent = t.title;
    showFocus();
  }
  function showFocus() { $('#focus').hidden = false; $('#focus-mini').hidden = true; drawFocus(); }
  function minimizeFocus() {
    $('#focus').hidden = true;
    $('#focus-mini').hidden = !focus.running;
    if (!focus.running) document.title = APP_TITLE;
  }
  function endFocus() { // ✕ — stop the session completely
    stopFocus(); stopAlarm();
    $('#focus').hidden = true; $('#focus-mini').hidden = true;
    document.title = APP_TITLE;
  }
  function setFocusMinutes(m) {
    stopFocus(); stopAlarm();
    focus.total = focus.left = m * 60;
    $$('#focus-presets button').forEach(b => b.classList.toggle('active', +b.dataset.min === m));
    drawFocus();
  }
  function drawFocus() {
    const m = Math.floor(focus.left / 60), s = focus.left % 60;
    const time = `${pad(m)}:${pad(s)}`;
    $('#focus-time').textContent = time;
    $('#focus-mini-time').textContent = time;
    const C = 2 * Math.PI * 96;
    const fg = $('#focus-fg');
    fg.style.strokeDasharray = C;
    fg.style.strokeDashoffset = C * (1 - (focus.total - focus.left) / focus.total);
    $('#focus-toggle').textContent = focus.running ? '❚❚ השהייה' : (focus.left > 0 && focus.left < focus.total ? '▶ המשך' : '▶ התחלה');
    if (!focus.ringing) document.title = focus.running ? `${time} · ריכוז` : APP_TITLE;
  }
  function toggleFocus() {
    if (focus.running) { stopFocus(); drawFocus(); return; }
    stopAlarm();
    if (focus.left <= 0) focus.left = focus.total;
    focus.running = true;
    ac();
    keepAwake(true);
    // loud mode: ask once for notifications, so the alarm can also pop up if the app is in the background
    if (state.settings.alarm === 'loud' && 'Notification' in window && Notification.permission === 'default') {
      try { Notification.requestPermission(); } catch (e) { /* ignore */ }
    }
    const endAt = Date.now() + focus.left * 1000;
    focus.timer = setInterval(() => {
      focus.left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      drawFocus();
      if (focus.left <= 0) finishFocus();
    }, 250);
    drawFocus();
  }
  function stopFocus() {
    focus.running = false;
    clearInterval(focus.timer);
    keepAwake(false);
    $('#focus-mini').hidden = true;
  }
  function finishFocus() {
    stopFocus();
    state.c.focusSessions++; state.xp += 5; save();
    renderSidebar(); checkBadges();
    showFocus();
    const t = getTask(focus.id);
    notifyTimeUp(t ? t.title : '');
    // start the sound first: startLoudAlarm resets the alarm panel, so show it afterwards
    if (state.settings.alarm === 'loud') startLoudAlarm();
    else { playFanfare(); tone(1046.5, 0.9, 0.5, 'triangle', 0.14, true); tone(1318.51, 1.0, 0.7, 'triangle', 0.12, true); vibrate([300, 120, 300]); }
    $('#focus-alarm').hidden = false;
    $('.focus-card').classList.add('ringing');
    drawFocus();
  }
  function notifyTimeUp(title) {
    if (!document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
    const body = title ? `נגמר הזמן ל"${title}"` : 'נגמר זמן הריכוז';
    navigator.serviceWorker?.getRegistration().then(reg => {
      if (reg) reg.showNotification('⏰ הזמן נגמר!', { body, icon: 'assets/icon-192.png', tag: 'yomtov-timer', requireInteraction: true, vibrate: [500, 200, 500, 200, 500] });
      else new Notification('⏰ הזמן נגמר!', { body });
    }).catch(() => {});
  }
  function vibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ignore */ } }
  // A loud, repeating alarm that keeps going until it is stopped (max 2 minutes).
  // It ignores the app's mute button on purpose — that is the whole point of "loud".
  function startLoudAlarm(label = 'נגמר הזמן!') {
    stopAlarm();
    focus.ringing = true;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* iOS 17+: play even on silent mode */ }
    const ring = () => {
      const a = ac(); if (!a) return;
      [0, 0.18, 0.36, 0.54].forEach((t, i) => {
        tone(i % 2 ? 1318.51 : 987.77, t, 0.16, 'square', 0.32, true);
        tone(i % 2 ? 2637 : 1975.5, t, 0.14, 'sawtooth', 0.06, true);
      });
      vibrate([450, 150, 450]);
      document.title = document.title.startsWith('⏰') ? `🔔 ${label}` : `⏰ ${label}`;
    };
    ring();
    focus.alarmTimer = setInterval(ring, 1300);
    focus.alarmStop = setTimeout(stopAlarm, 120000);
  }
  function stopAlarm() {
    focus.ringing = false;
    clearInterval(focus.alarmTimer); clearTimeout(focus.alarmStop);
    vibrate(0);
    const al = $('#focus-alarm'); if (al) al.hidden = true;
    $('.focus-card')?.classList.remove('ringing');
    document.title = APP_TITLE;
  }
  function testAlarm() {
    ac();
    if (state.settings.alarm === 'loud') { startLoudAlarm(); clearTimeout(focus.alarmStop); focus.alarmStop = setTimeout(stopAlarm, 3200); }
    else { playFanfare(); }
  }
  // Keep the screen on while the timer runs (otherwise the phone sleeps and the alarm can't ring),
  // plus a silent sound so the audio stays ready.
  async function keepAwake(on) {
    if (on) {
      try { if ('wakeLock' in navigator && !focus.wake) { focus.wake = await navigator.wakeLock.request('screen'); focus.wake.addEventListener('release', () => { focus.wake = null; }); } } catch (e) { focus.wake = null; }
      try {
        const a = ac();
        if (a && !focus.keep) { const o = a.createOscillator(), g = a.createGain(); g.gain.value = 0.00001; o.connect(g).connect(a.destination); o.start(); focus.keep = o; }
      } catch (e) { /* ignore */ }
    } else {
      try { if (focus.wake) await focus.wake.release(); } catch (e) { /* ignore */ }
      focus.wake = null;
      try { if (focus.keep) focus.keep.stop(); } catch (e) { /* ignore */ }
      focus.keep = null;
    }
  }

  // ---------- Reminders ----------
  // A task can carry `remind: "HH:MM"` (on its day). While the app is open we check every few seconds;
  // when the time comes: a popup + sound (loud if the timer alarm is set to loud) + vibration,
  // and a system notification if the app is in the background. Missed ones (up to 12 hours) show on return.
  // `rFired` remembers which day+time was already shown; `snooze` is a one-off timestamp ("10 more minutes").
  const REM_WINDOW = 12 * 3600000;
  const rem = { queue: [], current: null };
  function nextRoundTime() { // the next half hour, at least 10 minutes away
    const d = new Date(Date.now() + 10 * 60000);
    d.setMinutes(d.getMinutes() <= 30 ? 30 : 60, 0, 0);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function remindKey(t) { return t.remind && t.date ? `${t.date}T${t.remind}` : null; }
  function remindTs(t) {
    if (!t.remind || !t.date) return null;
    const d = parseYmd(t.date); const [h, m] = t.remind.split(':').map(Number);
    d.setHours(h, m, 0, 0); return d.getTime();
  }
  function askNotifyPermission() {
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* ignore */ }
  }
  function checkReminders() {
    const now = Date.now();
    for (const t of state.tasks) {
      if (t.done || rem.queue.includes(t.id) || rem.current === t.id) continue;
      const base = remindTs(t);
      const dueBase = base && base <= now && now - base < REM_WINDOW && t.rFired !== remindKey(t);
      const dueSnooze = t.snooze && t.snooze <= now;
      if (dueBase || dueSnooze) rem.queue.push(t.id);
    }
    if (!rem.current) showNextReminder();
  }
  function showNextReminder() {
    const id = rem.queue.shift(); if (!id) return;
    const t = getTask(id); if (!t || t.done) { showNextReminder(); return; }
    const due = t.snooze && t.snooze <= Date.now() ? t.snooze : remindTs(t);
    t.rFired = remindKey(t); t.snooze = null; save();
    rem.current = id;
    const at = new Date(due).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
    const late = Date.now() - due > 5 * 60000;
    $('#remind-kicker').textContent = late ? `⏰ תזכורת שפספסת · ${at}` : `⏰ תזכורת · ${at}`;
    $('#remind-title').textContent = t.title;
    $('#remind-sub').textContent = t.notes || g('הגיע הזמן. בוא נעשה את זה! 💪', 'הגיע הזמן. בואי נעשה את זה! 💪');
    $('#remind').hidden = false;
    if (state.settings.alarm === 'loud') startLoudAlarm('תזכורת!');
    else { playChime(); vibrate([300, 120, 300, 120, 300]); }
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      const body = t.title;
      navigator.serviceWorker?.getRegistration().then(reg => {
        if (reg) reg.showNotification('🔔 תזכורת', { body, icon: 'assets/icon-192.png', tag: 'yomtov-' + t.id, requireInteraction: true, vibrate: [400, 150, 400] });
        else new Notification('🔔 תזכורת', { body });
      }).catch(() => {});
    }
  }
  function closeReminder() {
    stopAlarm();
    $('#remind').hidden = true;
    rem.current = null;
    renderView();
    setTimeout(showNextReminder, 350);
  }
  function playChime() { // soft "ding-dong" x2, plays even when the app's sounds are off
    ac();
    [0, 1.3].forEach(o => { tone(1318.51, o, 0.6, 'sine', 0.2, true); tone(1046.5, o + 0.32, 0.9, 'sine', 0.2, true); tone(2637, o, 0.25, 'triangle', 0.04, true); });
  }
  // .ics file with an alarm at the reminder time: the phone's calendar then reminds even when the app is closed
  function addToCalendar(o) {
    const t = o.date || today(), [h, m] = (o.remind || '09:00').split(':');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const dt = `${t.replace(/-/g, '')}T${h}${m}00`;
    const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const days = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    const rep = o.repeat || { type: 'none' };
    const rrule = rep.type === 'daily' ? 'RRULE:FREQ=DAILY'
      : rep.type === 'weekdays' ? 'RRULE:FREQ=WEEKLY;BYDAY=SU,MO,TU,WE,TH'
      : rep.type === 'weekly' && rep.days?.length ? `RRULE:FREQ=WEEKLY;BYDAY=${rep.days.map(i => days[i]).join(',')}` : '';
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//YomTov//HE', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      `UID:${uid()}@yomtov`, `DTSTAMP:${stamp}`, `DTSTART:${dt}`, `DURATION:PT${clamp(o.estimate || 15, 5, 240)}M`,
      `SUMMARY:${icsEsc('✅ ' + o.title)}`, o.notes ? `DESCRIPTION:${icsEsc(o.notes)}` : '', rrule,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(o.title)}`, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].filter(Boolean);
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'tizkoret.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    toast('📅', g('פתח את הקובץ שירד ובחר "הוספה ליומן"', 'פתחי את הקובץ שירד ובחרי "הוספה ליומן"'));
  }

  // ---------- Toasts / floating ----------
  function toast(ico, html, actionLabel, action) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="t-ico">${ico}</span><span>${html}</span>${actionLabel ? `<button>${actionLabel}</button>` : ''}`;
    $('#toasts').appendChild(el);
    const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
    if (actionLabel) el.querySelector('button').onclick = () => { action(); kill(); };
    setTimeout(kill, actionLabel ? 5500 : 3800);
  }
  function floatXp(x, y, text, sub) {
    const el = document.createElement('div');
    el.className = 'float-xp';
    el.style.left = x + 'px'; el.style.top = (y - 20) + 'px';
    el.innerHTML = `${text}${sub ? `<small>${sub}</small>` : ''}`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }

  // ---------- Particles (canvas) ----------
  const fxC = $('#fx'); const fx = fxC.getContext('2d');
  let parts = []; let fxRunning = false;
  const FX_COLORS = ['#ff7a6b', '#ffb36b', '#ffd166', '#2fbf9f', '#5aa9ff', '#8f7bff', '#ff7a9a'];
  function fitFx() { const d = window.devicePixelRatio || 1; fxC.width = innerWidth * d; fxC.height = innerHeight * d; fx.setTransform(d, 0, 0, d, 0, 0); }
  fitFx(); addEventListener('resize', fitFx);
  function burst(x, y, { count = 28, power = 7 } = {}) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = power * (0.4 + Math.random() * 0.8);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2.5, g: 0.22, life: 1, decay: 0.014 + Math.random() * 0.016, size: 3 + Math.random() * 5, color: FX_COLORS[i % FX_COLORS.length], shape: ['c', 'r', 's'][i % 3], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, drag: 0.96 });
    }
    runFx();
  }
  function confetti() {
    const W = innerWidth, H = innerHeight;
    for (let i = 0; i < 170; i++) {
      const left = i % 2 === 0;
      parts.push({ x: left ? -10 : W + 10, y: H * 0.75, vx: (left ? 1 : -1) * (6 + Math.random() * 12), vy: -(10 + Math.random() * 12), g: 0.3, life: 1, decay: 0.006 + Math.random() * 0.006, size: 5 + Math.random() * 7, color: FX_COLORS[i % FX_COLORS.length], shape: i % 3 ? 'r' : 's', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, drag: 0.985, flutter: true });
    }
    for (let i = 0; i < 90; i++) {
      parts.push({ x: Math.random() * W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, g: 0.06, life: 1, decay: 0.004 + Math.random() * 0.004, size: 5 + Math.random() * 6, color: FX_COLORS[i % FX_COLORS.length], shape: 'r', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, drag: 0.99, flutter: true });
    }
    runFx();
  }
  function star(ctx, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  function runFx() {
    if (fxRunning) return; fxRunning = true;
    const step = () => {
      fx.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
      for (const p of parts) {
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx + (p.flutter ? Math.sin(p.rot * 3) * 0.6 : 0); p.y += p.vy; p.rot += p.vr; p.life -= p.decay;
        fx.save(); fx.globalAlpha = clamp(p.life * 1.4, 0, 1); fx.translate(p.x, p.y); fx.rotate(p.rot); fx.fillStyle = p.color;
        if (p.shape === 'c') { fx.beginPath(); fx.arc(0, 0, p.size / 2, 0, Math.PI * 2); fx.fill(); }
        else if (p.shape === 's') star(fx, p.size * 0.7);
        else { fx.scale(1, p.flutter ? Math.abs(Math.cos(p.rot * 2)) + 0.2 : 1); fx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
        fx.restore();
      }
      if (parts.length) requestAnimationFrame(step); else { fxRunning = false; fx.clearRect(0, 0, innerWidth, innerHeight); }
    };
    requestAnimationFrame(step);
  }

  // ---------- Sound (Web Audio, synthesized) ----------
  let actx = null;
  function ac() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (actx.state === 'suspended') actx.resume(); return actx; }
  function tone(freq, at = 0, dur = 0.18, type = 'sine', vol = 0.13, force = false) {
    if (!state.settings.sound && !force) return;
    const a = ac(); if (!a) return;
    const t0 = a.currentTime + at;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
  function playDone(combo) {
    const i = Math.min(combo - 1, 6);
    tone(SCALE[i], 0, 0.16, 'triangle', 0.14);
    tone(SCALE[i + 2], 0.07, 0.22, 'triangle', 0.12);
    tone(SCALE[i + 3] * 2, 0.14, 0.35, 'sine', 0.05);
  }
  function playTick() { tone(1318.51, 0, 0.08, 'triangle', 0.07); }
  function playPlop() { tone(392, 0, 0.09, 'sine', 0.12); tone(587.33, 0.05, 0.12, 'sine', 0.09); }
  function playUndo() { tone(659.25, 0, 0.1, 'sine', 0.08); tone(440, 0.07, 0.15, 'sine', 0.07); }
  function playBadge() { [783.99, 1046.5, 1318.51].forEach((f, i) => tone(f, i * 0.08, 0.3, 'triangle', 0.09)); }
  function playFanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.12));
    tone(1046.5, 0.5, 0.7, 'triangle', 0.1); tone(1318.51, 0.5, 0.7, 'sine', 0.07); tone(1567.98, 0.5, 0.8, 'sine', 0.05);
  }

  // ---------- Overlays ----------
  function closeOverlays() {
    $('#editor-overlay').hidden = true;
    $('#settings').hidden = true;
    $('#celebrate').hidden = true;
    $('#welcome').hidden = true;
    if (!$('#focus').hidden) { if (focus.ringing) stopAlarm(); minimizeFocus(); }
  }

  // ---------- Events ----------
  function bind() {
    // navigation
    $$('.nav-item, .tabbar button').forEach(b => b.addEventListener('click', () => switchView(b.dataset.view)));

    // view delegation
    $('#view').addEventListener('click', e => {
      const a = e.target.closest('[data-act]'); if (!a) return;
      const card = a.closest('[data-id]');
      const id = card?.dataset.id;
      switch (a.dataset.act) {
        case 'toggle': { const t = getTask(id); if (!t) return; t.done ? uncompleteTask(id) : completeTask(id, card.classList.contains('task') ? card : null); break; }
        case 'edit': if (e.target.closest('[data-act="sub"]')) return; openEditor(id); break;
        case 'sub': toggleSub(id, a.dataset.sub); break;
        case 'delete': deleteTask(id); break;
        case 'postpone': postpone(id); break;
        case 'focus': openFocus(id); break;
        case 'roll-all': state.tasks.filter(isOverdue).forEach(t => t.date = today()); save(); renderAll(); toast('☀️', 'כל המשימות הועברו להיום'); break;
        case 'toggle-done-list': ui.doneOpen = !ui.doneOpen; renderView(); break;
        case 'toggle-day': a.closest('.day-col').classList.toggle('expanded'); break;
        case 'week-prev': ui.weekOffset--; renderView(); break;
        case 'week-next': ui.weekOffset++; renderView(); break;
        case 'week-now': ui.weekOffset = 0; renderView(); break;
        case 'day-add': inlineAdd(a); break;
        case 'f-status': ui.filter.status = a.dataset.v; renderView(); break;
        case 'f-cat': ui.filter.cat = a.dataset.v; renderView(); break;
        case 'f-pri': ui.filter.pri = a.dataset.v; renderView(); break;
        case 'clear-samples': {
          const removedDone = state.tasks.filter(x => x.sample && x.done);
          state.tasks = state.tasks.filter(x => !x.sample);
          state.templates = state.templates.filter(x => !x.sample);
          removedDone.forEach(x => { const d = ymd(new Date(x.doneAt)); if (state.log[d]) { state.log[d].n = Math.max(0, state.log[d].n - 1); state.log[d].xp = Math.max(0, state.log[d].xp - x.xp); } state.xp = Math.max(0, state.xp - x.xp); state.c.totalDone = Math.max(0, state.c.totalDone - 1); });
          save(); renderAll(); toast('🧹', 'הדוגמאות נמחקו. בהצלחה עם המשימות שלך!');
          break;
        }
      }
    });

    // drag & drop
    let dragId = null;
    $('#view').addEventListener('dragstart', e => {
      const t = e.target.closest('.task'); if (!t) return;
      dragId = t.dataset.id; t.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId);
    });
    $('#view').addEventListener('dragend', e => { e.target.closest('.task')?.classList.remove('dragging'); $$('.drop-target').forEach(x => x.classList.remove('drop-target')); });
    $('#view').addEventListener('dragover', e => {
      const z = e.target.closest('[data-drop-date],[data-drop-week],[data-drop-pri]'); if (!z || !dragId) return;
      e.preventDefault();
      $$('.drop-target').forEach(x => x !== z && x.classList.remove('drop-target'));
      z.classList.add('drop-target');
    });
    $('#view').addEventListener('drop', e => {
      const z = e.target.closest('[data-drop-date],[data-drop-week],[data-drop-pri]'); if (!z || !dragId) return;
      e.preventDefault();
      if (z.dataset.dropDate) moveTask(dragId, { date: z.dataset.dropDate, week: null });
      else if (z.dataset.dropWeek) moveTask(dragId, { date: null, week: z.dataset.dropWeek });
      else if (z.dataset.dropPri) moveTask(dragId, { priority: z.dataset.dropPri });
      playPlop(); dragId = null;
    });

    // quick add
    const qa = $('#qa-input');
    const setPlaceholder = () => {
      qa.placeholder = isMobile() ? 'מה בא לך לסמן היום?' : `מה בא לך לסמן היום? (${g('נסה', 'נסי', 'נסו')}: לשלם חשבון חשמל !! מחר #בית)`;
    };
    setPlaceholder();
    matchMedia('(max-width: 640px)').addEventListener('change', setPlaceholder);
    qa.addEventListener('focus', () => {
      openQuick();
      // on a phone, lift the box to the top so the options stay above the keyboard
      if (isMobile()) setTimeout(() => $('#quick-add').scrollIntoView({ block: 'start', behavior: 'smooth' }), 300);
    });
    qa.addEventListener('input', () => { openQuick(); renderQuickOptions(); });
    qa.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); quickAdd(); } });
    $('#qa-add').addEventListener('click', quickAdd);
    $('#qa-details').addEventListener('click', openQuickDetails);
    $('#qa-options').addEventListener('click', e => {
      const b = e.target.closest('[data-qa]'); if (!b) return;
      const v = b.dataset.v, q = ui.qa;
      switch (b.dataset.qa) {
        case 'pri': q.priority = v; break;
        case 'when': q.when = v; if (v === 'date') q.date = q.date || today(); break;
        case 'rep': q.repeat = v; if (v !== 'none' && (q.when === 'week' || q.when === 'none')) q.when = 'today'; break;
        case 'cat': if (v === '__new') return; q.category = v || null; break;
        case 'remind': q.remind = v ? (qaEffective().remind || nextRoundTime()) : null; if (v) askNotifyPermission(); break;
        case 'more': openQuickDetails(); return;
        case 'close': qa.value = ''; closeQuick(); qa.blur(); return;
      }
      renderQuickOptions();
    });
    $('#qa-options').addEventListener('change', e => {
      if (e.target.id === 'qa-date') { ui.qa.when = 'date'; ui.qa.date = e.target.value || today(); renderQuickOptions(); }
      if (e.target.id === 'qa-remind') { ui.qa.remind = e.target.value || null; renderQuickOptions(); }
    });
    // tapping elsewhere closes the panel (only when nothing was typed)
    document.addEventListener('pointerdown', e => {
      if (!e.target.closest('#quick-add') && !qa.value.trim() && $('#quick-add').classList.contains('open')) closeQuick();
    });

    // editor
    $('#editor').addEventListener('click', editorClick);
    $('#ed-date').addEventListener('change', e => { draft.date = e.target.value || today(); draft.week = null; });
    $('#ed-subtasks').addEventListener('input', e => { const id = e.target.dataset.edSub; if (id) draft.subtasks.find(s => s.id === id).title = e.target.value; });
    $('#ed-sub-add').addEventListener('click', addDraftSub);
    $('#ed-sub-input').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addDraftSub(); } });
    $('#ed-title').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveEditor(); } });
    $('#ed-save').addEventListener('click', saveEditor);
    $('#ed-delete').addEventListener('click', () => { const id = draft.id; closeOverlays(); deleteTask(id); });

    // overlays close
    $$('.overlay').forEach(o => o.addEventListener('mousedown', e => { if (e.target === o && o.id !== 'focus') closeOverlays(); }));
    $$('[data-close]').forEach(b => b.addEventListener('click', closeOverlays));
    $('#cel-ok').addEventListener('click', closeOverlays);

    // focus
    $('#focus-close').addEventListener('click', endFocus);
    $('#focus-min').addEventListener('click', minimizeFocus);
    $('#focus-mini').addEventListener('click', showFocus);
    $('#focus-toggle').addEventListener('click', toggleFocus);
    $('#focus-presets').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setFocusMinutes(+b.dataset.min); });
    $('#alarm-stop').addEventListener('click', stopAlarm);
    $('#alarm-more').addEventListener('click', () => { stopAlarm(); focus.total = focus.left = 5 * 60; $$('#focus-presets button').forEach(b => b.classList.toggle('active', +b.dataset.min === 5)); toggleFocus(); });
    $('#focus-done').addEventListener('click', () => {
      const id = focus.id; endFocus();
      const t = getTask(id);
      if (t && !t.done) completeTask(id, document.querySelector(`.task[data-id="${id}"]`));
    });
    // the screen lock is dropped when the app goes to the background — take it again on return
    document.addEventListener('visibilitychange', () => { if (!document.hidden && focus.running) keepAwake(true); });

    // sidebar actions (desktop + mobile copies)
    const doTheme = () => toggleTheme();
    const doSound = () => { state.settings.sound = !state.settings.sound; save(); updateSoundBtn(); if (state.settings.sound) playTick(); };
    $('#btn-theme').addEventListener('click', doTheme);
    $('#btn-sound').addEventListener('click', doSound);
    $('#btn-settings').addEventListener('click', openSettings);
    $$('[data-act-global]').forEach(b => b.addEventListener('click', () => ({ theme: doTheme, sound: doSound, settings: openSettings })[b.dataset.actGlobal]()));

    // settings
    $('#set-name').addEventListener('input', e => { state.settings.name = e.target.value; save(); renderHero(); });
    $('#settings').addEventListener('click', e => {
      const b = e.target.closest('[data-set]'); if (!b) return;
      state.settings[b.dataset.set] = b.dataset.v;
      save(); renderSettings(); renderAll(); setPlaceholder();
      if (b.dataset.set === 'alarm') testAlarm();
    });
    $('#set-alarm-test').addEventListener('click', testAlarm);

    // reminders
    $('#ed-remind-time').addEventListener('input', e => { if (e.target.value) { draft.remind = e.target.value; renderEditor(); } });
    $('#ed-cal').addEventListener('click', () => {
      const title = $('#ed-title').value.trim() || draft.title;
      if (!title) { $('#ed-title').focus(); return; }
      addToCalendar({ title, notes: $('#ed-notes').value.trim(), date: draft.week || !draft.date ? today() : draft.date, remind: draft.remind, repeat: draft.repeat, estimate: draft.estimate });
    });
    $('#remind-ok').addEventListener('click', closeReminder);
    $('#remind-snooze').addEventListener('click', () => {
      const t = getTask(rem.current);
      if (t) { t.snooze = Date.now() + 10 * 60000; save(); }
      closeReminder();
      toast('😴', 'בסדר, אזכיר שוב בעוד 10 דקות');
    });
    $('#remind-done').addEventListener('click', () => {
      const id = rem.current;
      closeReminder();
      const el = document.querySelector(`.task[data-id="${id}"]`);
      completeTask(id, el);
      if (!el) { confetti(); renderAll(); }
    });
    setInterval(checkReminders, 10000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkReminders(); });
    // first-run welcome: name + how to address you
    $('#welcome').addEventListener('click', e => {
      const b = e.target.closest('[data-gender]'); if (!b) return;
      state.settings.gender = b.dataset.gender;
      const n = $('#wel-name').value.trim(); if (n) state.settings.name = n;
      save(); $('#welcome').hidden = true; renderAll(); setPlaceholder();
      toast('👋', g('נעים להכיר! בוא נעשה סדר.', 'נעים להכיר! בואי נעשה סדר.'));
    });
    $('#set-theme').addEventListener('click', e => { const b = e.target.closest('[data-set-theme]'); if (!b) return; state.settings.theme = b.dataset.setTheme; save(); applyTheme(); renderSettings(); });
    $('#set-cats').addEventListener('click', e => {
      const b = e.target.closest('[data-del-cat]'); if (!b) return;
      const id = b.dataset.delCat;
      state.categories = state.categories.filter(c => c.id !== id);
      state.tasks.forEach(t => { if (t.category === id) t.category = null; });
      state.templates.forEach(t => { if (t.category === id) t.category = null; });
      save(); renderSettings(); renderAll();
    });
    const addCat = () => {
      const n = $('#set-cat-name').value.trim(); if (!n) return;
      state.categories.push({ id: uid(), name: n, emoji: $('#set-cat-emoji').value.trim() || '🏷️', color: CAT_COLORS[state.categories.length % CAT_COLORS.length] });
      $('#set-cat-name').value = ''; $('#set-cat-emoji').value = '';
      save(); renderSettings(); renderAll();
    };
    $('#set-cat-add').addEventListener('click', addCat);
    $('#set-cat-name').addEventListener('keydown', e => { if (e.key === 'Enter') addCat(); });
    $('#set-export').addEventListener('click', exportData);
    $('#set-import').addEventListener('change', e => { if (e.target.files[0]) importData(e.target.files[0]); e.target.value = ''; });
    $('#set-clear-done').addEventListener('click', () => {
      const cutoff = Date.now() - 30 * 86400000;
      const before = state.tasks.length;
      state.tasks = state.tasks.filter(t => !(t.done && t.doneAt < cutoff));
      save(); renderAll();
      toast('🧹', `נוקו ${before - state.tasks.length} משימות ישנות (ההיסטוריה והנקודות נשמרו)`);
    });
    $('#set-reset').addEventListener('click', () => {
      if (!confirm('למחוק את כל המשימות, הנקודות וההישגים? אי אפשר לבטל את זה.')) return;
      state = defaultState(); state.seeded = true; save(); closeOverlays(); applyTheme(); renderAll();
      toast('✨', 'התחלה חדשה ונקייה');
    });

    // keyboard
    document.addEventListener('keydown', e => {
      const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
      if (e.key === 'Escape') { closeOverlays(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !$('#editor-overlay').hidden) { saveEditor(); return; }
      if (typing) return;
      if (e.key === 'n' || e.key === 'מ' || e.key === '/') { e.preventDefault(); if (ui.view === 'wins' || ui.view === 'stats') switchView('today'); $('#qa-input').focus(); }
      const map = { '1': 'today', '2': 'week', '3': 'all', '4': 'board', '5': 'wins', '6': 'stats' };
      if (map[e.key] && document.querySelector('.overlay:not([hidden])') == null) switchView(map[e.key]);
    });

    // day rollover + auto theme
    let lastDay = today();
    const tick = () => {
      if (state.settings.theme === 'auto') applyTheme();
      if (today() !== lastDay) {
        lastDay = today();
        ensureRecurring(today(), addDays(weekStart(today()), 13));
        renderAll();
      } else renderHero();
    };
    setInterval(tick, 60000);
    // a phone app wakes up from the background — refresh right away (a new day may have started)
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

    // unlock audio on first interaction
    document.addEventListener('pointerdown', () => ac(), { once: true });
  }

  // ---------- Init ----------
  function init() {
    if (!state.seeded) seed();
    ensureRecurring(today(), addDays(weekStart(today()), 13));
    applyTheme();
    updateSoundBtn();
    bind();
    $('#quick-add').hidden = (ui.view === 'wins' || ui.view === 'stats');
    renderAll();
    if (!state.settings.gender) { $('#wel-name').value = state.settings.name || ''; $('#welcome').hidden = false; }
    else setTimeout(checkReminders, 1200); // reminders that came due while the app was closed

    // ask the browser not to clear the saved tasks (phones may clean up unused site data)
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* ignore */ }

    // gentle backup reminder, at most once every two weeks
    const DAY14 = 14 * 86400000, now = Date.now(), s = state.settings;
    if (state.c.totalDone >= 15 && now - (s.lastBackup || 0) > DAY14 && now - (s.lastBackupNag || 0) > DAY14) {
      s.lastBackupNag = now; save();
      setTimeout(() => toast('💾', 'עבר זמן מאז הגיבוי האחרון. כדאי לשמור עותק של המשימות.', 'גיבוי', exportData), 2500);
    }
  }
  init();
})();
