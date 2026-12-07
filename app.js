'use strict';
const VERSION = '1.3.0';
const DAY = 86400000;
const INTERVALS = [0, 1, 3, 7, 16, 35]; // dny podle "krabičky" (0–5)
const KEY = 'osli-mustek-v1';

const WORDS = window.WORDS.map(a => ({ w: a[0], ipa: a[1], pos: a[2], lvl: a[3], cz: a[4], s: a[5], e: a[6], mine: !!a[7] }));
const BY_W = Object.fromEntries(WORDS.map(x => [x.w, x]));

// Úrovně znalosti (barvy jsou v CSS jako --lv0 … --lv4)
const LEVELS = [
  { key: 'new', label: 'Nová', pct: 0 },
  { key: 'seen', label: 'Seznámeno', pct: 30 },
  { key: 'sentence', label: 'Zvládnu ve větě', pct: 60 },
  { key: 'almost', label: 'Skoro umím', pct: 80 },
  { key: 'known', label: 'Umím', pct: 100 },
];
const KNOWN_BOX = 4; // od kolikáté krabičky je slovo "Umím"

// ---------- stav ----------
function todayStr(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function startOfToday() { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }

function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { s = {}; }
  s.p = s.p || {};
  s.custom = s.custom || {};
  s.daily = s.daily || {};
  s.settings = Object.assign({ newPerDay: 10, order: 'list', auto: false }, s.settings);
  s.streak = s.streak || { last: null, n: 0 };
  if (!s.today || s.today.date !== todayStr()) s.today = { date: todayStr(), newDone: 0, extra: 0 };
  if (!Array.isArray(s.shuffle) || s.shuffle.length !== WORDS.length) {
    s.shuffle = WORDS.map(x => x.w).sort(() => Math.random() - 0.5);
  }
  // převod pokroku ze starší verze (kartičky Neumím/Skoro/Umím): slovo je "seznámeno"
  for (const w in s.p) {
    const p = s.p[w];
    if (p.st === undefined) { p.st = 1; p.b = 0; p.due = 0; }
  }
  return s;
}
let S = load();
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

const prog = w => S.p[w];
function level(w) {
  const p = prog(w);
  if (!p || !p.st) return 0;
  if (p.st === 1) return 1;
  if (p.st === 2) return 2;
  return p.b >= KNOWN_BOX ? 4 : 3;
}
const isSeen = w => level(w) > 0;
function status(w) { const l = level(w); return l === 0 ? 'new' : l >= 3 ? 'known' : 'learning'; }

function dueWords() {
  const now = Date.now();
  return WORDS.filter(x => prog(x.w) && prog(x.w).st > 0 && prog(x.w).due <= now)
    .sort((a, b) => prog(a.w).due - prog(b.w).due).map(x => x.w);
}
function newWords(n) {
  if (n <= 0) return [];
  const order = S.settings.order === 'random' ? S.shuffle : WORDS.map(x => x.w);
  return order.filter(w => !isSeen(w)).slice(0, n);
}
function newLeftToday() { return Math.max(0, S.settings.newPerDay + S.today.extra - S.today.newDone); }

function touchStreak() {
  const t = todayStr();
  if (S.streak.last === t) return;
  const y = todayStr(new Date(Date.now() - DAY));
  S.streak.n = S.streak.last === y ? S.streak.n + 1 : 1;
  S.streak.last = t;
}
function streakAlive() {
  return S.streak.last === todayStr() || S.streak.last === todayStr(new Date(Date.now() - DAY));
}
// denní statistika: která slovíčka jsi procvičil a kolik jsi jich naučil
function logDay(w, learned) {
  const d = S.daily[todayStr()] || (S.daily[todayStr()] = { w: [], l: 0 });
  if (!d.w.includes(w)) d.w.push(w);
  if (learned) d.l++;
  const keys = Object.keys(S.daily).sort();
  while (keys.length > 120) delete S.daily[keys.shift()];
  touchStreak();
}

// ---------- vlastní příběhy ----------
function storyOf(w) { return S.custom[w] || BY_W[w].s; }
function storyBlock(w) {
  const box = document.createElement('div');
  box.className = 'story-box';
  box.onclick = e => e.stopPropagation();
  const render = () => {
    box.innerHTML = '<div class="label-row"><span class="label"></span><button class="ghost icon edit" aria-label="Upravit příběh" title="Napsat vlastní příběh">✏️</button></div><p class="story"></p>';
    box.querySelector('.label').textContent = S.custom[w] ? 'Tvůj oslí můstek' : 'Oslí můstek';
    box.querySelector('.story').textContent = storyOf(w);
    box.querySelector('.story').classList.toggle('own', !!S.custom[w]);
    box.querySelector('.edit').onclick = edit;
  };
  const edit = () => {
    const own = !!S.custom[w];
    box.innerHTML = '<p class="label">Tvůj oslí můstek</p><textarea rows="4" class="story-edit"></textarea>' +
      '<p class="err" hidden>Napiš nejdřív svůj příběh.</p>' +
      '<div class="edit-actions"><button class="primary save">Uložit</button><button class="cancel">Zrušit</button>' +
      (own ? '<button class="ghost reset">Vrátit původní</button>' : '') + '</div>';
    const ta = box.querySelector('textarea');
    ta.value = storyOf(w);
    ta.oninput = () => { box.querySelector('.err').hidden = true; };
    ta.focus();
    box.querySelector('.save').onclick = () => {
      const v = ta.value.trim();
      if (!v) { box.querySelector('.err').hidden = false; return; }
      if (v === BY_W[w].s) delete S.custom[w]; else S.custom[w] = v;
      save(); render();
    };
    box.querySelector('.cancel').onclick = render;
    if (own) box.querySelector('.reset').onclick = () => { delete S.custom[w]; save(); render(); };
  };
  render();
  return box;
}

// ---------- výslovnost ----------
let voice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  voice = vs.find(v => v.lang === 'en-GB') || vs.find(v => v.lang && v.lang.startsWith('en')) || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-GB'; if (voice) u.voice = voice; u.rate = 0.9;
  speechSynthesis.speak(u);
}

// ---------- navigace ----------
const $ = id => document.getElementById(id);
const TITLES = { home: 'Oslí můstek', learn: 'Učení', done: 'Hotovo', quiz: 'Kvíz', qdone: 'Výsledek', list: 'Slovíčka', settings: 'Nastavení', stats: 'Statistiky' };
let current = 'home';
function show(view, push = true) {
  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'v-' + view);
  current = view;
  $('title').textContent = TITLES[view];
  $('backBtn').hidden = view === 'home';
  $('logo').hidden = view !== 'home';
  if (push) history.pushState({ view }, '');
  window.scrollTo(0, 0);
  if (view === 'home') renderHome();
}
window.addEventListener('popstate', e => show((e.state && e.state.view) || 'home', false));
$('backBtn').onclick = () => history.back();
function goHome() { history.replaceState({ view: 'home' }, ''); show('home', false); }

// ---------- domů ----------
function levelCounts() {
  const c = [0, 0, 0, 0, 0];
  WORDS.forEach(x => c[level(x.w)]++);
  return c;
}
function renderHome() {
  const c = levelCounts();
  const due = dueWords().length;
  const unseen = c[0];
  $('s-due').textContent = due;
  $('s-known').textContent = c[3] + c[4];
  $('s-new').textContent = unseen;
  const bar = $('s-bar'); bar.innerHTML = '';
  [4, 3, 2, 1, 0].forEach(i => {
    if (!c[i]) return;
    const seg = document.createElement('div');
    seg.className = 'lv lv' + i; seg.style.flexGrow = c[i];
    bar.appendChild(seg);
  });
  bar.setAttribute('aria-label', LEVELS.map((l, i) => `${l.label}: ${c[i]}`).join(', '));
  $('s-text').textContent = `Umíš ${c[3] + c[4]} z ${WORDS.length} slovíček · dnes ještě ${Math.min(newLeftToday(), unseen)} nových`;
  $('streak').textContent = streakAlive() && S.streak.n > 0 ? '🔥 ' + S.streak.n : '';
}
$('go-learn').onclick = () => startLearn();
$('go-quiz').onclick = () => startQuiz();
$('go-stats').onclick = () => { show('stats'); renderStats(); };
$('go-list').onclick = () => { renderList(); show('list'); };
$('go-settings').onclick = () => { renderSettings(); show('settings'); };

// ---------- učení ve třech krocích ----------
// krok 0 = seznámení (kartička), krok 1 = doplň do věty, krok 2 = napiš anglicky
const STEP_TASK = ['', 'Doplň slovíčko do věty', 'Jak se to řekne anglicky?'];
let sess = null, cur = null, answered = false;

function startLearn(push = true) {
  const fresh = newWords(newLeftToday());
  const due = dueWords();
  sess = {
    q: [fresh.slice(), due.filter(w => prog(w).st === 1), due.filter(w => prog(w).st >= 2)],
    step: 0, tries: {}, doneInStep: 0, cards: 0,
  };
  show('learn', push);
  if (!push) history.replaceState({ view: 'learn' }, '');
  nextItem();
}

function nextItem() {
  while (sess.step < 3 && !sess.q[sess.step].length) { sess.step++; sess.doneInStep = 0; }
  if (sess.step >= 3) return finishLearn();
  cur = sess.q[sess.step].shift();
  answered = false;
  const x = BY_W[cur];
  document.querySelectorAll('#l-steps span').forEach(s => {
    const i = +s.dataset.s;
    s.className = i < sess.step ? 'past' : i === sess.step ? 'now' : '';
  });
  const total = sess.doneInStep + sess.q[sess.step].length + 1;
  $('l-count').textContent = `${sess.doneInStep + 1} / ${total}`;
  $('l-bar').style.width = Math.round(sess.doneInStep / total * 100) + '%';
  $('c-lvl').textContent = x.lvl;
  $('c-new').hidden = sess.step !== 0;
  $('c-mine').hidden = !x.mine;

  if (sess.step === 0) {
    $('k1').hidden = false; $('kt').hidden = true;
    $('a-next').hidden = false; $('a-check').hidden = true; $('a-tnext').hidden = true;
    $('c-word').textContent = x.w;
    $('c-ipa').textContent = x.ipa + ' · ' + x.pos;
    $('c-cz').textContent = x.cz;
    $('c-story').replaceChildren(storyBlock(cur));
    $('c-ex').textContent = x.e;
    $('next1').focus({ preventScroll: true });
    if (S.settings.auto) say(x.w);
  } else {
    $('k1').hidden = true; $('kt').hidden = false;
    $('a-next').hidden = true; $('a-check').hidden = false; $('a-tnext').hidden = true;
    $('t-task').textContent = STEP_TASK[sess.step];
    $('t-result').hidden = true; $('t-err').hidden = true;
    const inp = $('t-input');
    inp.value = ''; inp.disabled = false; inp.className = '';
    if (sess.step === 1) {
      const b = blankFor(x);
      cur_answer = b ? b.answer : x.w;
      const sent = $('t-sentence'); sent.hidden = false; sent.innerHTML = '';
      sent.append(document.createTextNode(b ? b.before : ''));
      const gap = document.createElement('span'); gap.className = 'gap';
      gap.textContent = cur_answer[0] + ' ' + '_ '.repeat(cur_answer.length - 1).trim();
      sent.append(gap, document.createTextNode(b ? b.after : ''));
      $('t-cz').textContent = x.cz;
      $('t-hint').textContent = 'Nápověda: první písmeno a počet písmen';
    } else {
      cur_answer = x.w;
      $('t-sentence').hidden = true;
      $('t-cz').textContent = x.cz;
      $('t-hint').textContent = x.pos + ' · ' + x.w.length + ' písmen';
    }
    setTimeout(() => inp.focus(), 50);
  }
}
let cur_answer = '';

$('next1').onclick = () => {
  // krok 1 hotový: slovo je "seznámeno" a jde do kroku 2
  const wasNew = !isSeen(cur);
  const p = S.p[cur] || { st: 0, b: 0, due: 0, n: 0 };
  p.st = Math.max(p.st, 1); p.n++; p.due = Date.now();
  S.p[cur] = p;
  if (wasNew) S.today.newDone++;
  logDay(cur, false); save();
  sess.q[1].push(cur);
  sess.doneInStep++;
  nextItem();
};
$('c-say').onclick = e => { e.stopPropagation(); say(BY_W[cur].w); };

// --- kontrola odpovědi ---
function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function clean(s) { return norm(s).replace(/[’']/g, "'").replace(/[-\s]+/g, ' ').trim(); }
function lev(a, b) {
  const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
// vrací 'ok' | 'typo' | 'form' | 'bad'
function grade(input, answer, base) {
  const a = clean(input), t = clean(answer), b = clean(base);
  if (!a) return 'empty';
  if (a === t) return 'ok';
  if (a === b) return 'form';
  if (t.length >= 5 && lev(a, t) === 1) return 'typo';
  return 'bad';
}

function check(dunno) {
  if (answered) return;
  const inp = $('t-input');
  const x = BY_W[cur];
  const g = dunno ? 'bad' : grade(inp.value, cur_answer, x.w);
  if (g === 'empty') { $('t-err').hidden = false; inp.focus(); return; }
  answered = true;
  const ok = g !== 'bad';
  inp.disabled = true;
  inp.className = ok ? 'ok' : 'bad';
  const verdicts = {
    ok: '✓ Správně!',
    typo: '✓ Skoro – malý překlep. Správně se to píše:',
    form: '✓ Správně – jen ve větě je to v jiném tvaru:',
    bad: dunno ? 'Správná odpověď:' : '✗ Tentokrát ne. Správně je:',
  };
  $('t-verdict').textContent = verdicts[g];
  $('t-verdict').className = 'verdict ' + (ok ? 'good' : 'wrong');
  $('t-answer').textContent = cur_answer;
  $('t-ipa').textContent = x.ipa;
  $('t-story').replaceChildren(storyBlock(cur));
  if (sess.step === 1) {
    // doplň mezeru ve větě správným slovem
    const gap = document.querySelector('#t-sentence .gap');
    if (gap) { gap.textContent = cur_answer; gap.classList.add(ok ? 'filled' : 'missed'); }
  }
  $('t-result').hidden = false;
  $('a-check').hidden = true; $('a-tnext').hidden = false;
  $('t-next').focus({ preventScroll: true });
  say(x.w);
  score(ok);
}

function score(ok) {
  const p = S.p[cur];
  const step = sess.step;
  let learned = false;
  if (ok) {
    if (step === 1) {
      p.st = Math.max(p.st, 2); p.due = Date.now();
      sess.q[2].push(cur);
    } else if (p.st < 3) {
      p.st = 3; p.b = 1; p.due = startOfToday() + DAY; learned = true;
    } else {
      p.b = Math.min(p.b + 1, INTERVALS.length - 1);
      p.due = startOfToday() + INTERVALS[p.b] * DAY;
    }
  } else {
    if (step === 2 && p.st === 3) { p.st = 2; p.b = 0; } // zapomenuté slovo spadne o úroveň
    p.due = Date.now();
    const k = step + ':' + cur;
    sess.tries[k] = (sess.tries[k] || 0) + 1;
    if (sess.tries[k] < 2) sess.q[step].push(cur); // ještě jeden pokus na konci kroku
  }
  p.n++;
  logDay(cur, learned);
  save();
  sess.doneInStep++;
}

$('t-check').onclick = () => check(false);
$('t-dunno').onclick = () => check(true);
$('t-next').onclick = nextItem;
$('t-input').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check(false); } });
$('t-input').addEventListener('input', () => { $('t-err').hidden = true; });

// najde ve větě tvar slovíčka a nahradí ho mezerou
function formsOf(w) {
  w = w.toLowerCase();
  const f = new Set([w, w + 's', w + 'es', w + 'ed', w + 'd', w + 'ing', w + 'ly', w + 'er', w + 'est']);
  const last = w.slice(-1);
  if (last === 'e') { f.add(w.slice(0, -1) + 'ing'); f.add(w.slice(0, -1) + 'ly'); }
  if (last === 'y') { const s = w.slice(0, -1); ['ied', 'ies', 'ier', 'iest', 'ily'].forEach(e => f.add(s + e)); }
  if (/[^aeiou][aeiou][bdglmnprt]$/.test(w)) { f.add(w + last + 'ed'); f.add(w + last + 'ing'); }
  if (w.endsWith('ie')) f.add(w.slice(0, -2) + 'ying');
  if (w.endsWith('le')) f.add(w.slice(0, -1) + 'y');
  return f;
}
const IRREGULAR = { flee: ['fled'], swell: ['swollen', 'swelled'], shatter: ['shattered'] };
function blankFor(x) {
  const forms = formsOf(x.w);
  (IRREGULAR[x.w] || []).forEach(f => forms.add(f));
  const parts = x.e.split(' / ');
  for (const part of parts) {
    const re = /[A-Za-z][A-Za-z'-]*/g; let m;
    while ((m = re.exec(part))) {
      if (forms.has(m[0].toLowerCase())) {
        return { before: part.slice(0, m.index), answer: m[0], after: part.slice(m.index + m[0].length) };
      }
    }
  }
  return null;
}

function finishLearn() {
  const unseen = WORDS.filter(x => !isSeen(x.w)).length;
  const today = S.daily[todayStr()];
  $('d-text').textContent = today && today.w.length
    ? `Dnes jsi procvičil ${today.w.length} slovíček a ${today.l} z nich jsi zvládl ve všech třech krocích. Zítra tě čekají další opakování.`
    : 'Teď nemáš nic k procvičení a dnešní nová slovíčka máš za sebou.';
  $('d-more').hidden = unseen === 0;
  history.replaceState({ view: 'done' }, '');
  show('done', false);
}
$('d-more').onclick = () => { S.today.extra += 5; save(); startLearn(false); };
$('d-quiz').onclick = () => startQuiz(false);
$('d-home').onclick = goHome;

// ---------- kvíz ----------
const QUIZ_LEN = 10;
let quiz = [], qi = 0, qscore = 0;
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function startQuiz(push = true) {
  const seen = WORDS.filter(x => isSeen(x.w));
  const pool = seen.length >= 8 ? seen : WORDS;
  quiz = shuffle(pool).slice(0, QUIZ_LEN).map(x => ({ x, dir: Math.random() < 0.5 ? 'en' : 'cz' }));
  qi = 0; qscore = 0;
  show('quiz', push);
  if (!push) history.replaceState({ view: 'quiz' }, '');
  renderQ();
}
function renderQ() {
  const { x, dir } = quiz[qi];
  $('q-count').textContent = `${qi + 1} / ${quiz.length}`;
  $('q-bar').style.width = Math.round(qi / quiz.length * 100) + '%';
  $('q-dir').textContent = dir === 'en' ? 'Co znamená' : 'Jak se řekne anglicky';
  $('q-word').textContent = dir === 'en' ? x.w : x.cz;
  const wrong = shuffle(WORDS.filter(y => y.w !== x.w)).slice(0, 3);
  const opts = shuffle([x, ...wrong]);
  const box = $('q-opts'); box.innerHTML = '';
  opts.forEach(o => {
    const b = document.createElement('button');
    b.textContent = dir === 'en' ? o.cz : o.w;
    b.onclick = () => answerQ(b, o === x);
    b.dataset.ok = o === x ? '1' : '';
    box.appendChild(b);
  });
  $('q-feedback').hidden = true;
  $('q-next').hidden = true;
  if (dir === 'en' && S.settings.auto) say(x.w);
}
function answerQ(btn, ok) {
  const { x } = quiz[qi];
  document.querySelectorAll('#q-opts button').forEach(b => {
    b.disabled = true;
    if (b.dataset.ok) b.classList.add('ok');
  });
  if (ok) qscore++;
  else {
    btn.classList.add('bad');
    const p = S.p[x.w];
    if (p && p.st > 0) { p.due = Date.now(); if (p.st === 3) { p.st = 2; p.b = 0; } save(); }
  }
  $('q-story').textContent = `${x.w} = ${x.cz}. ${storyOf(x.w)}`;
  $('q-feedback').hidden = false;
  $('q-next').hidden = false;
  $('q-next').textContent = qi + 1 < quiz.length ? 'Další' : 'Výsledek';
}
$('q-next').onclick = () => {
  qi++;
  if (qi < quiz.length) return renderQ();
  touchStreak(); save();
  const pct = Math.round(qscore / quiz.length * 100);
  $('qd-emoji').textContent = pct >= 90 ? '🏆' : pct >= 60 ? '👍' : '💪';
  $('qd-score').textContent = `${qscore} z ${quiz.length}`;
  $('qd-text').textContent = pct >= 90 ? 'Výborně!' : pct >= 60 ? 'Dobrá práce. Slovíčka, která ti nešla, se ti vrátí k procvičení.' : 'Nevadí. Slovíčka, která ti nešla, se ti vrátí k procvičení.';
  history.replaceState({ view: 'qdone' }, '');
  show('qdone', false);
};
$('qd-again').onclick = () => startQuiz(false);
$('qd-home').onclick = goHome;

// ---------- statistiky ----------
const SVGNS = 'http://www.w3.org/2000/svg';
function el(name, attrs, parent) {
  const e = document.createElementNS(SVGNS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function renderStats() {
  const c = levelCounts();
  const total = WORDS.length;
  // koláč (donut)
  const svg = $('donut'); svg.innerHTML = '';
  const R = 80, CX = 100, CY = 100, W = 28, C = 2 * Math.PI * R;
  el('circle', { cx: CX, cy: CY, r: R, fill: 'none', class: 'donut-track', 'stroke-width': W }, svg);
  let off = 0;
  const order = [4, 3, 2, 1, 0];
  const nonzero = order.filter(i => c[i] > 0).length;
  order.forEach(i => {
    if (!c[i]) return;
    const len = c[i] / total * C;
    const gap = nonzero > 1 ? 2 : 0;
    const seg = el('circle', {
      cx: CX, cy: CY, r: R, fill: 'none', 'stroke-width': W, class: 'lvs' + i,
      'stroke-dasharray': `${Math.max(len - gap, 0.5)} ${C}`, 'stroke-dashoffset': -off,
      transform: `rotate(-90 ${CX} ${CY})`,
    }, svg);
    el('title', {}, seg).textContent = `${LEVELS[i].label}: ${c[i]} slovíček (${Math.round(c[i] / total * 100)} %)`;
    off += len;
  });
  const avg = WORDS.reduce((s, x) => s + LEVELS[level(x.w)].pct, 0) / total;
  $('donut-pct').textContent = Math.round(avg) + ' %';
  const lg = $('legend'); lg.innerHTML = '';
  order.forEach(i => {
    const li = document.createElement('li');
    li.innerHTML = '<i class="sw"></i><span class="lname"></span><span class="lpct muted"></span><span class="lcount"></span>';
    li.querySelector('.sw').classList.add('lv' + i);
    li.querySelector('.lname').textContent = LEVELS[i].label;
    li.querySelector('.lpct').textContent = LEVELS[i].pct + ' %';
    li.querySelector('.lcount').textContent = c[i];
    lg.appendChild(li);
  });

  // sloupcový graf: posledních 14 dní
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * DAY);
    const k = todayStr(d), v = S.daily[k] || { w: [], l: 0 };
    days.push({ d, p: v.w.length, l: v.l });
  }
  const bs = $('bars'); bs.innerHTML = '';
  const Wd = 340, H = 180, L = 26, B = 22, T = 8, plotW = Wd - L - 4, plotH = H - B - T;
  const max = Math.max(5, ...days.map(d => d.p));
  const step = max <= 10 ? 2 : max <= 25 ? 5 : max <= 60 ? 10 : 20;
  const top = Math.ceil(max / step) * step;
  for (let v = 0; v <= top; v += step) {
    const y = T + plotH - v / top * plotH;
    el('line', { x1: L, x2: Wd - 4, y1: y, y2: y, class: v ? 'grid' : 'axis' }, bs);
    el('text', { x: L - 5, y: y + 3.5, class: 'tick', 'text-anchor': 'end' }, bs).textContent = v;
  }
  const gw = plotW / days.length, bw = Math.min(7, (gw - 6) / 2);
  days.forEach((d, i) => {
    const x0 = L + i * gw + (gw - (bw * 2 + 2)) / 2;
    const bar = (val, x, cls) => {
      if (!val) return;
      const h = Math.max(2, val / top * plotH);
      const y = T + plotH - h, r = Math.min(3, bw / 2, h);
      el('path', { d: `M${x},${T + plotH} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${T + plotH} Z`, class: cls }, bs);
    };
    bar(d.p, x0, 'bar-p');
    bar(d.l, x0 + bw + 2, 'bar-l');
    if (i % 2 === (days.length - 1) % 2) {
      el('text', { x: L + i * gw + gw / 2, y: H - 6, class: 'tick', 'text-anchor': 'middle' }, bs).textContent = `${d.d.getDate()}.${d.d.getMonth() + 1}.`;
    }
    const hit = el('rect', { x: L + i * gw, y: T, width: gw, height: plotH, class: 'hit' }, bs);
    const label = `${d.d.getDate()}. ${d.d.getMonth() + 1}.: procvičeno ${d.p}, naučeno ${d.l}`;
    el('title', {}, hit).textContent = label;
    const pick = () => {
      $('bar-tip').textContent = label;
      bs.querySelectorAll('.hit').forEach(h => h.classList.toggle('on', h === hit));
    };
    hit.addEventListener('click', pick);
    hit.addEventListener('mouseenter', pick);
  });

  $('st-streak').textContent = streakAlive() ? S.streak.n : 0;
  $('st-learned').textContent = c[3] + c[4];
  $('st-days').textContent = Object.values(S.daily).filter(v => v.w.length).length;
}

// ---------- seznam ----------
let filter = 'all';
function renderList() {
  const q = norm($('search').value.trim());
  const ul = $('list'); ul.innerHTML = '';
  const items = WORDS.filter(x => (filter === 'all' || (filter === 'mine' ? x.mine : status(x.w) === filter)) && (!q || norm(x.w).includes(q) || norm(x.cz).includes(q)));
  items.forEach(x => {
    const li = document.createElement('li');
    li.innerHTML = `<div class="head"><span class="dot"></span><span class="en"></span><span class="cz"></span><span class="badge"></span></div>`;
    const lv = level(x.w);
    li.querySelector('.dot').classList.add('lv' + lv);
    li.querySelector('.dot').title = LEVELS[lv].label;
    li.querySelector('.en').textContent = x.w;
    li.querySelector('.cz').textContent = x.cz;
    li.querySelector('.badge').textContent = x.lvl;
    li.onclick = () => {
      const m = li.querySelector('.more');
      if (m) return m.remove();
      const d = document.createElement('div'); d.className = 'more';
      d.innerHTML = `<div class="muted small"></div><div></div><p class="example"></p>`;
      d.children[0].textContent = `${x.ipa} · ${x.pos} · ${LEVELS[lv].label} (${LEVELS[lv].pct} %)`;
      d.children[1].replaceWith(storyBlock(x.w));
      d.children[2].textContent = x.e;
      li.appendChild(d);
      say(x.w);
    };
    ul.appendChild(li);
  });
  if (!items.length) ul.innerHTML = '<li class="muted">Nic jsem nenašel.</li>';
}
$('search').oninput = renderList;
document.querySelectorAll('#filters .chip').forEach(c => c.onclick = () => {
  document.querySelectorAll('#filters .chip').forEach(x => x.classList.toggle('on', x === c));
  filter = c.dataset.f; renderList();
});

// ---------- nastavení ----------
function renderSettings() {
  $('set-new').value = String(S.settings.newPerDay);
  $('set-order').value = S.settings.order;
  $('set-auto').checked = S.settings.auto;
  $('ver').textContent = `Verze ${VERSION} · ${WORDS.length} slovíček`;
}
$('set-new').onchange = e => { S.settings.newPerDay = +e.target.value; save(); };
$('set-order').onchange = e => { S.settings.order = e.target.value; save(); };
$('set-auto').onchange = e => { S.settings.auto = e.target.checked; save(); };
$('exp').onclick = () => {
  const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `osli-mustek-zaloha-${todayStr()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('imp').onclick = () => $('imp-file').click();
$('imp-file').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || typeof data.p !== 'object') throw new Error();
    localStorage.setItem(KEY, JSON.stringify(data));
    S = load(); save();
    alert('Záloha nahrána.');
    goHome();
  } catch (err) { alert('Tenhle soubor není platná záloha.'); }
  e.target.value = '';
};
$('reset').onclick = () => {
  if (!confirm('Opravdu smazat celý pokrok? Tohle nejde vrátit.')) return;
  localStorage.removeItem(KEY); S = load(); save(); goHome();
};

// ---------- instalace (PWA) ----------
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installEvt = e;
  const h = $('install-hint'); h.innerHTML = '';
  const b = document.createElement('button'); b.textContent = 'Nainstalovat aplikaci';
  b.onclick = async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; h.innerHTML = ''; };
  h.appendChild(b);
});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js');
}

save();
history.replaceState({ view: 'home' }, '');
show('home', false);
