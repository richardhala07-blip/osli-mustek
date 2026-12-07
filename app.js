'use strict';
const VERSION = '1.2.0';
const DAY = 86400000;
const INTERVALS = [0, 1, 3, 7, 16, 35]; // dny podle "krabičky" (0–5)
const KNOWN_BOX = 3;
const KEY = 'osli-mustek-v1';

const WORDS = window.WORDS.map(a => ({ w: a[0], ipa: a[1], pos: a[2], lvl: a[3], cz: a[4], s: a[5], e: a[6], mine: !!a[7] }));
const BY_W = Object.fromEntries(WORDS.map(x => [x.w, x]));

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
  s.settings = Object.assign({ newPerDay: 10, order: 'list', auto: false }, s.settings);
  s.streak = s.streak || { last: null, n: 0 };
  if (!s.today || s.today.date !== todayStr()) s.today = { date: todayStr(), newDone: 0, extra: 0 };
  if (!Array.isArray(s.shuffle) || s.shuffle.length !== WORDS.length) {
    s.shuffle = WORDS.map(x => x.w).sort(() => Math.random() - 0.5);
  }
  return s;
}
let S = load();
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

const prog = w => S.p[w];
const isKnown = w => prog(w) && prog(w).b >= KNOWN_BOX;
const isSeen = w => !!prog(w);
function status(w) { return !isSeen(w) ? 'new' : isKnown(w) ? 'known' : 'learning'; }

function dueWords() {
  const now = Date.now();
  return WORDS.filter(x => prog(x.w) && prog(x.w).due <= now)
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
const TITLES = { home: 'Oslí můstek', learn: 'Učení', done: 'Hotovo', quiz: 'Kvíz', qdone: 'Výsledek', list: 'Slovíčka', settings: 'Nastavení' };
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

// ---------- domů ----------
function renderHome() {
  const due = dueWords().length;
  const known = WORDS.filter(x => isKnown(x.w)).length;
  const unseen = WORDS.filter(x => !isSeen(x.w)).length;
  $('s-due').textContent = due;
  $('s-known').textContent = known;
  $('s-new').textContent = unseen;
  $('s-bar').style.width = Math.round(known / WORDS.length * 100) + '%';
  $('s-text').textContent = `Umíš ${known} z ${WORDS.length} slovíček · dnes ještě ${Math.min(newLeftToday(), unseen)} nových`;
  $('streak').textContent = streakAlive() && S.streak.n > 0 ? '🔥 ' + S.streak.n : '';
}
$('go-learn').onclick = () => startLearn();
$('go-quiz').onclick = () => startQuiz();
$('go-list').onclick = () => { renderList(); show('list'); };
$('go-settings').onclick = () => { renderSettings(); show('settings'); };

// ---------- učení ----------
let queue = [], sessionTotal = 0, sessionDone = 0, cur = null;
function startLearn(push = true) {
  const due = dueWords();
  const fresh = newWords(newLeftToday());
  // zamíchat opakování s novými, ať to není nuda
  queue = interleave(due, fresh);
  sessionTotal = queue.length; sessionDone = 0;
  show('learn', push);
  if (!push) history.replaceState({ view: 'learn' }, '');
  nextCard();
}
function interleave(a, b) {
  const out = []; let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length) out.push(a[i++]);
    if (i < a.length) out.push(a[i++]);
    if (j < b.length) out.push(b[j++]);
  }
  return out;
}
function nextCard() {
  if (!queue.length) return finishLearn();
  cur = queue.shift();
  const x = BY_W[cur];
  $('c-lvl').textContent = x.lvl;
  $('c-new').hidden = isSeen(cur);
  $('c-word').textContent = x.w;
  $('c-ipa').textContent = x.ipa + ' · ' + x.pos;
  $('c-cz').textContent = x.cz;
  $('c-mine').hidden = !x.mine;
  $('c-story').replaceChildren(storyBlock(x.w));
  $('c-ex').textContent = x.e;
  $('c-back').hidden = true;
  $('a-flip').hidden = false;
  $('a-rate').hidden = true;
  $('l-count').textContent = `${sessionDone} / ${sessionTotal}`;
  $('l-bar').style.width = (sessionTotal ? Math.round(sessionDone / sessionTotal * 100) : 0) + '%';
  if (S.settings.auto) say(x.w);
}
function flip() {
  $('c-back').hidden = false;
  $('a-flip').hidden = true;
  $('a-rate').hidden = false;
}
$('flip').onclick = flip;
$('card').onclick = e => { if (e.target.id !== 'c-say' && $('c-back').hidden) flip(); };
$('c-say').onclick = e => { e.stopPropagation(); say(BY_W[cur].w); };

function rate(r) {
  const wasNew = !isSeen(cur);
  const p = S.p[cur] || { b: 0, due: 0, n: 0 };
  p.n++;
  if (r === 0) {
    p.b = 0; p.due = Date.now();
    queue.splice(Math.min(3, queue.length), 0, cur); // vrátí se za chvíli
    sessionTotal++;
  } else if (r === 1) {
    p.b = Math.max(1, Math.min(p.b, 2));
    p.due = startOfToday() + DAY;
  } else {
    p.b = Math.min(p.b + 1, INTERVALS.length - 1);
    p.due = startOfToday() + INTERVALS[p.b] * DAY;
  }
  S.p[cur] = p;
  if (wasNew) S.today.newDone++;
  sessionDone++;
  touchStreak();
  save();
  nextCard();
}
document.querySelectorAll('#a-rate button').forEach(b => b.onclick = () => rate(+b.dataset.r));
document.addEventListener('keydown', e => {
  if (current !== 'learn' || ['TEXTAREA', 'INPUT'].includes(e.target.tagName)) return;
  if (e.key === ' ' || e.key === 'Enter') { if ($('c-back').hidden) { e.preventDefault(); flip(); } }
  if (!$('c-back').hidden && ['1', '2', '3'].includes(e.key)) rate(+e.key - 1);
});

function finishLearn() {
  const unseen = WORDS.filter(x => !isSeen(x.w)).length;
  $('d-text').textContent = sessionDone
    ? `Prošel jsi ${sessionDone} karet. Zítra tě čekají další opakování.`
    : 'Teď nemáš nic k opakování a dnešní nová slovíčka máš za sebou.';
  $('d-more').hidden = unseen === 0;
  history.replaceState({ view: 'done' }, '');
  show('done', false);
}
$('d-more').onclick = () => { S.today.extra += 5; save(); startLearn(false); };
$('d-quiz').onclick = () => startQuiz(false);
$('d-home').onclick = goHome;
function goHome() { history.replaceState({ view: 'home' }, ''); show('home', false); }

// ---------- kvíz ----------
const QUIZ_LEN = 10;
let quiz = [], qi = 0, score = 0;
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function startQuiz(push = true) {
  const seen = WORDS.filter(x => isSeen(x.w));
  const pool = seen.length >= 8 ? seen : WORDS;
  quiz = shuffle(pool).slice(0, QUIZ_LEN).map(x => ({ x, dir: Math.random() < 0.5 ? 'en' : 'cz' }));
  qi = 0; score = 0;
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
    b.onclick = () => answer(b, o === x);
    b.dataset.ok = o === x ? '1' : '';
    box.appendChild(b);
  });
  $('q-feedback').hidden = true;
  $('q-next').hidden = true;
  if (dir === 'en' && S.settings.auto) say(x.w);
}
function answer(btn, ok) {
  const { x } = quiz[qi];
  document.querySelectorAll('#q-opts button').forEach(b => {
    b.disabled = true;
    if (b.dataset.ok) b.classList.add('ok');
  });
  if (ok) score++;
  else {
    btn.classList.add('bad');
    if (S.p[x.w]) { S.p[x.w].due = Date.now(); S.p[x.w].b = Math.max(0, S.p[x.w].b - 1); save(); }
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
  const pct = Math.round(score / quiz.length * 100);
  $('qd-emoji').textContent = pct >= 90 ? '🏆' : pct >= 60 ? '👍' : '💪';
  $('qd-score').textContent = `${score} z ${quiz.length}`;
  $('qd-text').textContent = pct >= 90 ? 'Výborně!' : pct >= 60 ? 'Dobrá práce. Slovíčka, která ti nešla, se ti vrátí v opakování.' : 'Nevadí. Slovíčka, která ti nešla, se ti vrátí v opakování.';
  history.replaceState({ view: 'qdone' }, '');
  show('qdone', false);
};
$('qd-again').onclick = () => startQuiz(false);
$('qd-home').onclick = goHome;

// ---------- seznam ----------
let filter = 'all';
function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function renderList() {
  const q = norm($('search').value.trim());
  const ul = $('list'); ul.innerHTML = '';
  const items = WORDS.filter(x => (filter === 'all' || status(x.w) === filter) && (!q || norm(x.w).includes(q) || norm(x.cz).includes(q)));
  items.forEach(x => {
    const li = document.createElement('li');
    li.innerHTML = `<div class="head"><span class="dot ${status(x.w)}"></span><span class="en"></span><span class="cz"></span><span class="badge"></span></div>`;
    li.querySelector('.en').textContent = x.w;
    li.querySelector('.cz').textContent = x.cz;
    li.querySelector('.badge').textContent = x.lvl;
    li.onclick = () => {
      const m = li.querySelector('.more');
      if (m) return m.remove();
      const d = document.createElement('div'); d.className = 'more';
      d.innerHTML = `<div class="muted small"></div><div></div><p class="example"></p>`;
      d.children[0].textContent = x.ipa + ' · ' + x.pos;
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

history.replaceState({ view: 'home' }, '');
show('home', false);
