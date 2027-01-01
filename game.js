"use strict";
/* ---------- مطابقة الإجابات ---------- */
const MAP = {"أ":"ا","إ":"ا","آ":"ا","ٱ":"ا","ى":"ي","ئ":"ي","ؤ":"و","ة":"ه","ڤ":"ف","پ":"ب","گ":"ج","چ":"ج","ق":"ك","غ":"ج","ک":"ك","ی":"ي","ذ":"د","ض":"د","ظ":"ز","ط":"ت","ث":"ت","ص":"س"};
const DIG = "٠١٢٣٤٥٦٧٨٩";
function canon(s) {
  return s.toLowerCase().replace(/[٠-٩]/g, d => DIG.indexOf(d)).replace(/[\u064B-\u0652\u0640ء]/g, "")
    .replace(/./g, c => MAP[c] || c).replace(/[^a-z0-9\u0620-\u064A ]/g, " ")
    .split(/\s+/).filter(Boolean).map(w => w.replace(/^(?:وال|ال)(?=..)/, "").replace(/(.)\1+/g, (m, c) => /\d/.test(c) ? m : c)).join(" ");
}
function dist(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const r = [i];
    for (let j = 1; j <= b.length; j++) r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
    p = r;
  }
  return p[b.length];
}
const name = s => s.split("|")[0];
/* كلمات أخيرة مشتركة بين أسماء كثيرة، ما تكفي لحالها كإجابة */
const COMMON = new Set(["ميلان", "مدريد", "يونايتد", "سيتي", "جونيور", "الجنوبية", "أفريقيا", "الديمقراطية", "ميونخ"].map(canon));
/* كل الكتابات المقبولة للإجابة + اسم العائلة بنقاط أقل أولوية */
function forms(s) {
  const f = s.split("|").map(canon), w = f[0].split(" "), l = w[w.length - 1];
  return { f, l: w.length > 1 && l.length > 2 && !COMMON.has(l) ? l : null };
}
function near(t, x) {
  if (t === x) return 0;
  if (/\d/.test(t + x)) return 9;
  const d = dist(t, x), n = Math.min(t.length, x.length);
  return d <= (n < 5 ? 0 : n < 8 ? 1 : 2) ? d : 9;
}
/* كل الأسماء في البنك: اللي يكتب اسماً معروفاً ما ينحسب له اسم قريب منه بالغلط (بولندا وهولندا) */
let known;
function isKnown(t) {
  if (!known) {
    known = new Set();
    const B = typeof LISTS !== "undefined" ? [LISTS, BUZZ, HARD, CAREER, STORY] : Object.values(require("./questions.js"));
    for (const x of B.flat().flatMap(q => q.a)) { const { f, l } = forms(x); f.forEach(v => known.add(v)); if (l) known.add(l); }
  }
  return known.has(t);
}
/* يرجع رقم الإجابة أو -1. الأولوية: المطابقة التامة، ثم العائلة، ثم القريبة، ثم غير المذكورة */
function find(list, text, used = {}) {
  const t = canon(text);
  if (!t) return -1;
  const strict = isKnown(t);
  let best = -1, score = 99;
  list.forEach((s, i) => {
    const { f, l } = forms(s);
    let d = Math.min(...f.map(x => near(t, x) * 2));
    if (l) d = Math.min(d, near(t, l) * 2 + 1);
    if (d > (strict ? 1 : 8)) return;
    d += used[i] !== undefined && d % 2 ? .5 : 0;
    if (d < score) { score = d; best = i; }
  });
  return best;
}
/* قبول فوري أثناء الكتابة: مطابقة تامة وما تكون بداية لإجابة ثانية */
function live(list, text, used) {
  const t = canon(text);
  if (t.length < 2) return -1;
  const i = find(list, text, used);
  if (i < 0 || used[i] !== undefined) return -1;
  const { f, l } = forms(list[i]);
  if (!f.includes(t) && l !== t) return -1;
  return list.some((s, j) => j !== i && used[j] === undefined && forms(s).f.some(x => x !== t && x.startsWith(t))) ? -1 : i;
}
if (typeof module !== "undefined") module.exports = { canon, find, live, near };

if (typeof document !== "undefined") {
/* ---------- أدوات ---------- */
const $ = id => document.getElementById(id), main = $("main");
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rnd = (a, b) => a + Math.random() * (b - a), int = (a, b) => Math.floor(rnd(a, b + 1));
const mix = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = int(0, --i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

/* ساعة وحدة لكل المؤقتات حتى يشتغل الإيقاف المؤقت صح */
let now = 0, last = performance.now(), paused = false, jobs = [], T = null, lastTick = 0;
const after = (ms, f) => jobs.push({ at: now + ms, f });
const clear = () => { jobs = []; T = null; drawT(); };
const timer = (s, f) => { T = { end: now + s * 1000, all: s * 1000, f }; lastTick = 0; drawT(); };
function drawT() {
  const left = T ? Math.max(0, T.end - now) : 0, s = Math.ceil(left / 1000);
  $("sec").textContent = T ? s : M ? "ضد" : 30;
  $("ctr").classList.toggle("vs", !T && !!M);
  $("ring").style.strokeDashoffset = T ? 100 - 100 * left / T.all : 100;
  $("ctr").classList.toggle("hot", !!T && s <= 5);
  if (T && s <= 5 && s > 0 && s !== lastTick) { lastTick = s; snd("tick"); }
}
setInterval(() => {
  const t = performance.now(), d = t - last; last = t;
  if (paused) return;
  now += d;
  const due = jobs.filter(j => j.at <= now);
  for (const j of due) { if (!jobs.includes(j)) continue; jobs.splice(jobs.indexOf(j), 1); j.f(); }
  if (T && now >= T.end) { const f = T.f; T = null; drawT(); f(); } else if (T) drawT();
}, 80);

let mute = mem.get("t30mute", false), ac;
const SND = { tick: [[900, .05, "square", .04]], yes: [[660, .1], [990, .18]], no: [[170, .35, "sawtooth", .12]], bell: [[1250, .5, "triangle", .25], [1870, .4, "sine", .12]], end: [[2100, .25, "square", .05], [2100, .5, "square", .05]], bid: [[440, .07]] };
function snd(k) {
  if (mute) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume().catch(() => {});
    let t = ac.currentTime;
    for (const [hz, len, type = "sine", vol = .15] of SND[k]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); t += k === "bell" ? 0 : len * .8;
    }
  } catch {}
}

/* ---------- رسومات ---------- */
const shirt = (c, n, dark) => `<svg viewBox="0 0 110 100" aria-hidden="true"><ellipse cx="57" cy="95" rx="34" ry="5" fill="#06261680"/><path d="M36 6 8 22 1 47l19 7 5-9v46h60V45l5 9 19-7-7-25L74 6q-19 15-38 0z" fill="${c}"/><path d="M85 45v46H66q8-38 6-83l2-2 28 16 7 25-19 7z" fill="#00000026"/><path d="M36 6q19 15 38 0l5 3q-24 20-48 0z" fill="#fff"/><path d="m1 47 19 7 2-4-20-8zM109 47l-19 7-2-4 20-8z" fill="#fff"/><text x="55" y="76" text-anchor="middle" font-family="Lalezar,Tahoma" font-size="46" fill="${dark ? "#0b2a1b" : "#fff"}">${n}</text></svg>`;
const S0 = n => shirt("#2046d8", n), S1 = n => shirt("#ff7a1a", n, 1);
const ICON = {
  know: `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="m8 14 18-5 9 36-18 5z" fill="#ffd21f"/><path d="m23 9 18 1-2 37-18-1z" fill="#ffe477"/><path d="m37 11 17 7-14 34-17-7z" fill="#d9232b"/></svg>`,
  auction: `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="m32 27 22 21-5 6-23-20z" fill="#ffb35c"/><path d="m17 25 17-17 11 11-17 17z" fill="#fff"/><path d="m14 22 5-3 15 15-3 5zM31 5l5-2 15 15-3 5z" fill="#ffd21f"/><path d="M5 50h27v6H5z" fill="#0b3a24"/></svg>`,
  bell: `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M5 46h50v8H5z" fill="#0b3a24"/><path d="M9 44a21 21 0 0 1 42 0z" fill="#ffd21f"/><path d="M36 24q11 6 11 20h4a21 21 0 0 0-15-20z" fill="#c79c00"/><path d="M25 13h10v8H25z" fill="#fff"/></svg>`,
  career: `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M12 47Q8 22 28 27t20-16" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="6 5"/><circle cx="12" cy="48" r="8" fill="#2046d8"/><circle cx="29" cy="27" r="8" fill="#ffd21f"/><circle cx="48" cy="11" r="8" fill="#ff7a1a"/></svg>`,
  story: `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M5 12q14-5 25 3v37q-11-8-25-3z" fill="#fff"/><path d="M55 12q-14-5-25 3v37q11-8 25-3z" fill="#dfeae3"/><path d="M11 21q7-2 13 1M11 29q7-2 13 1M11 37q7-2 13 1" fill="none" stroke="#1b7845" stroke-width="3"/><path d="M38 8h9v24l-4.500-5-4.500 5z" fill="#d9232b"/></svg>`,
  hard: `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M15 8h30v14q0 16-15 18-15-2-15-18z" fill="#ffd21f"/><path d="M34 8h11v14q0 16-15 18 8-12 4-32z" fill="#c79c00"/><path d="M26 39h8v8h-8zM18 47h24v7H18z" fill="#fff"/><path d="M15 12H6q0 14 11 15M45 12h9q0 14-11 15" fill="none" stroke="#ffd21f" stroke-width="4"/></svg>`
};
const ROUND = [
  { k: "know", t: "ماذا تعرف", n: [4, 2, 6], r: "كل لاعب يقول إجابة وحدة بدوره وبدون وقت. الحكم يحدد الإجابة من القائمة أو يعطي سترايك، وثلاث سترايكات تعطي النقطة للخصم. واللي يفوز بدون ولا سترايك ياخذ نقطتين." },
  { k: "auction", t: "المزاد", n: [3, 2, 5], r: "زايدوا على عدد الإجابات. اللي يرسي عليه المزاد يجيب العدد قبل ثلاث سترايكات، وإلا النقطة للخصم. وعداد الثلاثين ثانية اختياري. إذا جاب من 10 إلى 19 ياخذ نقطتين، ومن 20 إلى 29 ثلاث نقاط، و30 وفوق 4 نقاط. وإذا نقصه 10 إجابات أو أكثر، الخصم ياخذ نقطتين.", c: "زايد على عدد الإجابات. اللي يرسي عليه المزاد يجيب العدد خلال 30 ثانية، وإلا النقطة للخصم. إذا جاب من 10 إلى 19 ياخذ نقطتين، ومن 20 إلى 29 ثلاث نقاط، و30 وفوق 4 نقاط. وإذا نقصه 10 إجابات أو أكثر، الخصم ياخذ نقطتين." },
  { k: "bell", t: "الجرس", n: [10, 6, 15], r: "الحكم يضغط اسم أول واحد دق، ثم يلمس الإجابة اللي اختارها. إذا غلط، تروح الفرصة للثاني.", c: "أول واحد يضغط يجاوب. إذا غلط، تروح الفرصة للثاني. وتقدر تضغط قبل ما يكمل السؤال." },
  { k: "story", t: "القصة", n: [3, 2, 5], r: "قصة حقيقية تنحكى سطر سطر من الأصعب للأسهل. الحكم يكشف السطر التالي، واللي يعرف صاحب القصة أول يدق. من أول تلميح 3 نقاط، من الثاني نقطتين، وبعده نقطة.", c: "قصة حقيقية تظهر سطر سطر من الأصعب للأسهل. اضغط أول ما تعرف صاحبها، قبل الكمبيوتر. من أول تلميح 3 نقاط، من الثاني نقطتين، وبعده نقطة." },
  { k: "career", t: "التعويض", n: [5, 3, 8], r: "أندية اللاعب بالترتيب، واللي يعرفه أول يدق ويقول اسمه. إذا جاوب قبل ما تكمل المسيرة ياخذ نقطتين، والحكم يختار النقاط بالزر.", c: "أندية اللاعب تظهر بالترتيب، واضغط أول ما تعرفه. إذا جاوبت قبل ما تكمل المسيرة تاخذ نقطتين." },
  { k: "hard", t: "المستحيل", n: [5, 5, 5], r: "تعادل! أسئلة شبه مستحيلة، وأول واحد يجاوب صح ياخذ الفوز." }
];

const CAR = ROUND.findIndex(r => r.k === "career"), LAST = ROUND.length - 1; /* فقرة المستحيل، للتعادل فقط */

/* ---------- المباراة ---------- */
let M = null, Q = null;
const cpu = () => M.mode === "cpu", host = () => M.mode !== "cpu";
const LVL = [{ know: .4, cap: 5, hit: .5, wait: [4500, 9000] }, { know: .6, cap: 8, hit: .7, wait: [2500, 6000] }, { know: .85, cap: 11, hit: .88, wait: [900, 3200] }];
const lvl = () => LVL[M.lvl];
const total = p => M.sc[p].reduce((a, b) => a + b, 0);
const items = () => [LISTS, LISTS, BUZZ, STORY, CAREER, HARD][M.r][M.set[M.r][M.q]];

function pick(key, pool, n) {
  const seen = mem.get("t30seen", {}), s = seen[key] || [];
  let fresh = mix(pool.filter(i => !s.includes(i)));
  if (fresh.length < n) { fresh = fresh.concat(mix(pool.filter(i => !fresh.includes(i)))); seen[key] = s.filter(i => !pool.includes(i)); mem.set("t30seen", seen); }
  return fresh.slice(0, n);
}
function mark() {
  const k = "LLBSCH"[M.r], seen = mem.get("t30seen", {});
  seen[k] = [...new Set([...(seen[k] || []), M.set[M.r][M.q]])]; mem.set("t30seen", seen);
}
function build(o) {
  const n = ROUND.map((r, i) => i === LAST || !o.cnt ? r.n[o.len || 0] : o.cnt[i]), ids = a => a.map((_, i) => i);
  const big = ids(LISTS).filter(i => LISTS[i].a.length >= 13), auc = pick("L", big, n[1]);
  const kn = pick("L", ids(LISTS).filter(i => !auc.includes(i)), n[0]);
  M = { ...o, r: 0, q: 0, sc: [ROUND.map(() => 0), ROUND.map(() => 0)], set: [kn, auc, pick("B", ids(BUZZ), n[2]), pick("S", ids(STORY), n[3]), pick("C", ids(CAREER), n[4]), pick("H", ids(HARD), n[5])], lead: int(0, 1) };
  M.r = M.set.findIndex(s => s.length);
}
/* عدد الأسئلة لكل فقرة يختاره الحكم قبل المباراة، وصفر يشيل الفقرة */
const MAXQ = 30, preset = i => ROUND.slice(0, LAST).map(r => r.n[i]), sum = a => a.reduce((x, y) => x + y, 0);
const qText = n => n === 1 ? "سؤال واحد" : n === 2 ? "سؤالين" : n > 2 && n < 11 ? `${n} أسئلة` : `${n} سؤال`;
const counts = () => [...document.querySelectorAll(".cnt input")].map(e => Math.min(MAXQ, Math.max(0, Math.round(+e.value) || 0)));
function setCounts(a) {
  document.querySelectorAll(".cnt input").forEach((e, i) => { e.value = a[i]; });
  const s = sum(a); $("sum").textContent = s ? `المجموع ${qText(s)}.` : "اختر سؤال واحد على الأقل.";
  $("begin").disabled = !s;
  document.querySelectorAll("[data-do=preset]").forEach(b => b.setAttribute("aria-pressed", String(preset(+b.dataset.i)) === String(a)));
}
/* المباريات المحفوظة قبل إضافة فقرة القصة ترتيبها مختلف، فما تنفتح */
const saved = () => { const m = mem.get("t30match", null); return m && m.set.length === ROUND.length ? m : null; };
const save = () => mem.set("t30match", M);

/* ---------- اللوحة ---------- */
function board(on = -1, strikes = null) {
  $("board").hidden = !M;
  if (!M) return;
  [0, 1].forEach(p => {
    const h = $("h" + p);
    h.className = "half" + (on === p ? " on" : on >= 0 ? " off" : "");
    h.innerHTML = (p ? S1 : S0)(total(p)) + `<b>${esc(M.names[p])}</b>` + (strikes ? `<div class="cards" role="img" aria-label="${strikes[p]} سترايك">${[0, 1, 2].map(i => `<i class="${i < strikes[p] ? (i < 2 ? "y" : "r") : ""}"></i>`).join("")}</div>` : "");
  });
}
const screen = (html, cls = "play") => { main.className = cls === "play" ? "play" : ""; main.innerHTML = cls === "play" ? `<div class="wrap">${html}</div>` : html; document.body.classList.remove("kb"); scrollTo(0, 0); };
const head = () => `<div class="bar"><p class="tag">${ROUND[M.r].t}، السؤال ${M.q + 1} من ${M.set[M.r].length}</p>${Q.done ? "" : `<button class="alt" data-do="swap" id="swap">تخطي السؤال</button>`}</div>`;
const msg = (t, c = "") => { const m = $("msg"); if (m) { m.textContent = t; m.className = "msg " + c; } };
const MSG = `<p class="msg" id="msg" role="status"></p>`;
const form = (ph, btn) => `<form class="ans" id="form"><input type="text" id="answer" placeholder="${ph}" aria-label="${ph}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="ok">${btn}</button></form>`;
const turnLine = (p, t) => { const e = $("turn"); e.textContent = t; e.style.setProperty("--c", `var(--p${p})`); };

/* ---------- البداية ---------- */
function home() {
  clear(); paused = false; $("pause").hidden = true; M = Q = null; board();
  const s = mem.get("t30set", { mode: "host", names: ["", ""], lvl: 1, len: 0 }), old = saved();
  const opt = (n, v, cur, t, d) => `<label><input type="radio" name="${n}" id="${n}-${v}" value="${v}" ${String(cur) === String(v) ? "checked" : ""}><b>${t}</b><span>${d}</span></label>`;
  const stripe = [...Array(12)].map((_, i) => `<path fill="${i % 2 ? "#218550" : "#1b7845"}" d="M${i * 100} 0h100v520h-100z"/>`).join("");
  screen(`<section class="hero"><div class="wrap"><h1>تحدي الثلاثين</h1><p>مسابقة كرة قدم بأسئلة متوسطة إلى صعبة: خمس فقرات، لاعبين اثنين، وأنت الحكم.</p></div>
  <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${stripe}<g fill="none" stroke="#fff" stroke-width="7" stroke-opacity=".9"><path d="M600 0V520M0 90H190V430H0M1200 90H1010V430H1200M0 180H75V340H0M1200 180H1125V340H1200M190 200q55 60 0 120M1010 200q-55 60 0 120"/><circle cx="600" cy="260" r="165"/></g>
  <circle cx="600" cy="260" r="122" fill="#0b3a24"/><circle cx="600" cy="260" r="108" fill="none" stroke="#ffffff40" stroke-width="12"/><path d="M600 152a108 108 0 1 1-93.5 162" fill="none" stroke="#ffd21f" stroke-width="12" stroke-linecap="round"/><text x="600" y="312" text-anchor="middle" font-family="Lalezar,Tahoma" font-size="150" fill="#fff">30</text>
  <svg x="775" y="150" width="230" height="210">${S0(10)}</svg><svg x="195" y="150" width="230" height="210">${S1(7)}</svg>
  <ellipse cx="684" cy="447" rx="44" ry="10" fill="#0b3a2480"/><circle cx="676" cy="408" r="40" fill="#fff"/><path d="M676 392l16 12-6 18h-20l-6-18z" fill="#0b2a1b"/><path d="M676 392v-22M692 404l22-7M686 422l13 18M666 422l-13 18M660 404l-22-7" stroke="#0b2a1b" stroke-width="4"/><path d="M700 377a40 40 0 0 1-48 63q42-8 48-63z" fill="#0b2a1b" fill-opacity=".16"/></svg></section>
  <form class="setup" id="setup"><div class="wrap"><h2>جهّز المباراة</h2>
  <fieldset><legend>طريقة اللعب</legend><div class="opts">${opt("mode", "host", s.mode === "cpu" ? "cpu" : "host", "لاعبين وأنت الحكم", "تحدد الإجابات وتعطي السترايكات بيدك في كل الفقرات، وبدون وقت.")}${opt("mode", "cpu", s.mode, "ضد الكمبيوتر", "تلعب لحالك وتختار قوة الخصم.")}</div></fieldset>
  <fieldset class="names"><legend>الأسماء</legend><label>الأزرق<input type="text" id="n0" maxlength="14" placeholder="اللاعب الأول" value="${esc(s.names[0])}"></label><label id="n1box">البرتقالي<input type="text" id="n1" maxlength="14" placeholder="اللاعب الثاني" value="${esc(s.names[1])}"></label></fieldset>
  <fieldset id="lvlbox"><legend>مستوى الكمبيوتر</legend><div class="opts">${opt("lvl", 0, s.lvl, "مشجع", "يغلط كثير ويتأخر بالجرس.")}${opt("lvl", 1, s.lvl, "محلل", "يعرف أغلب الإجابات.")}${opt("lvl", 2, s.lvl, "موسوعة", "سريع ونادراً يغلط.")}</div></fieldset>
  <fieldset><legend>عدد الأسئلة لكل فقرة</legend><div class="fix"><span>جاهزة:</span>${[[1, "سريعة"], [0, "كاملة"], [2, "طويلة"]].map(([i, n]) => `<button type="button" data-do="preset" data-i="${i}">${n}، ${sum(preset(i))}</button>`).join("")}</div>
  <div class="cnts">${ROUND.slice(0, LAST).map((r, i) => `<div class="cnt"><label for="c${i}">${r.t}</label><button type="button" class="alt" data-do="cnt" data-i="${i}" data-d="-1" aria-label="نقّص ${r.t}">−</button><input type="number" inputmode="numeric" id="c${i}" min="0" max="${MAXQ}"><button type="button" class="alt" data-do="cnt" data-i="${i}" data-d="1" aria-label="زوّد ${r.t}">+</button></div>`).join("")}</div>
  <p class="tag"><b id="sum" role="status"></b> إذا خليتها 0 تنشال الفقرة، وأقصى عدد ${MAXQ}.</p></fieldset>
  <div class="acts"><button class="go" id="begin">ابدأ المباراة</button>${old ? `<button type="button" class="alt" data-do="load">كمّل ${esc(old.names[0])} ضد ${esc(old.names[1])}</button>` : ""}</div></div></form>
  <section class="rules"><div class="wrap"><h2>الفقرات</h2><ol>${ROUND.slice(0, LAST).map(r => `<li>${ICON[r.k]}<b>${r.t}</b>${r.r}</li>`).join("")}</ol></div></section>
  <footer><div class="wrap">لعبة معجبين غير رسمية، مستوحاة من فقرات برنامج «تحدي الثلاثين» لمساعد الفوزان. بعض الفقرات فيها نقاط إضافية، والتعادل تحسمه أسئلة المستحيل.</div></footer>`, "home");
  const sync = () => { const m = $("setup").mode.value; $("lvlbox").hidden = m !== "cpu"; $("n1box").hidden = m === "cpu"; };
  $("setup").onchange = e => { sync(); if (e.target.type === "number") setCounts(counts()); }; sync();
  setCounts(Array.isArray(s.cnt) && s.cnt.length === LAST ? s.cnt : preset(s.len || 0));
  $("setup").onsubmit = e => {
    e.preventDefault();
    const f = e.target, mode = f.mode.value, a = $("n0").value.trim(), b = $("n1").value.trim();
    const o = { mode, lvl: +f.lvl.value, cnt: counts() };
    if (!sum(o.cnt)) return setCounts(o.cnt);
    mem.set("t30set", { ...o, names: [a, b] });
    build({ ...o, names: [a || "الأزرق", mode === "cpu" ? "الكمبيوتر" : b || "البرتقالي"] });
    save(); snd("end"); intro();
  };
}

/* ---------- تدفق المباراة ---------- */
function intro() {
  clear(); Q = null; board();
  const r = ROUND[M.r];
  screen(`<section class="intro"><div class="wrap">${ICON[r.k]}<h2>${r.t}</h2><p>${cpu() && r.c || r.r}</p><button class="go" data-do="start">${M.q ? "كمّل الفقرة" : "ابدأ الفقرة"}</button></div></section>`, "intro");
}
function ask() {
  clear(); mark(); save();
  Q = { it: items(), first: (M.lead + M.q + M.r) % 2, out: -1, got: 0, pts: 1, done: false };
  [know, auction, bell, bell, bell, bell][M.r]();
}
/* تخطي: سؤال جديد من نفس الفقرة بدال الحالي، بدون نقطة ونفس رقم السؤال */
function swap() {
  if (!Q || Q.done) return;
  const used = M.r < 2 ? [...M.set[0], ...M.set[1]] : M.set[M.r], bank = [LISTS, LISTS, BUZZ, STORY, CAREER, HARD][M.r];
  const pool = bank.map((_, i) => i).filter(i => !used.includes(i) && (M.r !== 1 || bank[i].a.length >= 13));
  M.set[M.r][M.q] = pick("LLBSCH"[M.r], pool, 1)[0];
  ask();
}
/* كم نقطة يستاهل اللاعب p على السؤال الحالي */
const tier = n => n >= 30 ? 4 : n >= 20 ? 3 : n >= 10 ? 2 : 1;
function worth(p) {
  const k = ROUND[M.r].k;
  if (k === "know") return Q.str[p] ? 1 : 2;
  if (k === "auction") return p === Q.by ? tier(Q.bid) : Q.bid - Object.keys(Q.said).length >= 10 ? 2 : 1; /* نقصه 10 أو أكثر: نقطتين للخصم */
  if (k === "story") return Math.max(1, 4 - Math.max(1, Q.shown));
  if (k === "career") return host() ? Q.pts : Q.shown < Q.parts.length ? 2 : 1;
  return 1;
}
const ptsText = n => ["", "نقطة", "نقطتين", "3 نقاط", "4 نقاط"][n];
const byPts = n => (n > 2 ? "بـ" : "ب") + ptsText(n);
const ptsBtns = () => `<div class="fix"><span>كم ياخذ اللي يجاوب؟</span>${[1, 2].map(n => `<button data-do="pts" data-n="${n}" aria-pressed="${Q.pts === n}">${ptsText(n)}</button>`).join("")}</div>`;
function award(p) { if (Q.out >= 0) M.sc[Q.out][M.r] -= Q.got; Q.out = p; Q.got = p < 0 ? 0 : worth(p); if (p >= 0) M.sc[p][M.r] += Q.got; }
/* نهاية السؤال: p = الفائز أو -1 */
function finish(p, why) {
  clear(); Q.done = true; award(p);
  stepOn(); snd(p < 0 ? "no" : "yes"); board(p);
  const list = Q.it.a instanceof Array;
  const body = list
    ? `<p class="tag">كل الإجابات، والملوّن هو اللي انقال</p><ul class="chips">${Q.it.a.map((s, i) => `<li class="${Q.said[i] !== undefined ? "s" + Q.said[i] : ""}">${esc(name(s))}</li>`).join("")}</ul>`
    : `<p class="tag">الإجابة</p><p class="qq" style="min-height:0">${esc(name(Q.it.a))}</p>${Q.it.x ? `<p>${esc(Q.it.x)}</p>` : ""}${Q.it.c ? `<ol class="path">${Q.it.c.map(c => `<li>${esc(c)}</li>`).join("")}</ol>` : ""}${Q.it.s ? `<ol class="story">${Q.it.s.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}`;
  screen(`${head()}<div class="res ${p < 0 ? "" : "w" + p}" id="res"></div><button class="go" data-do="next" id="next">التالي</button>${Q.it.q ? `<p><b>${esc(Q.it.q)}</b></p>` : ""}${body}
  <div class="fix"><span>مو راضين عن التحكيم؟ النقطة لصالح</span>${[0, -1, 1].map(i => `<button data-do="fix" data-p="${i}">${i < 0 ? "ولا أحد" : esc(M.names[i])}</button>`).join("")}</div>${M.r === CAR && host() ? ptsBtns() : ""}`);
  Q.why = why.trim(); showRes(); $("next").focus({ preventScroll: true });
}
function showRes() {
  const p = Q.out;
  $("res").className = "res" + (p < 0 ? "" : " w" + p);
  $("res").innerHTML = `<h2>${p < 0 ? "ما أحد أخذ النقطة" : (Q.got > 1 ? ptsText(Q.got) : "النقطة") + " لصالح " + esc(M.names[p])}</h2><p>${esc(Q.why)}</p>`;
  document.querySelectorAll("[data-do=fix]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.p === p));
}
/* نحفظ المؤشر على السؤال التالي حتى لو انقفلت الصفحة هنا */
function stepOn() { const n = { ...M, q: M.q + 1 }; mem.set("t30match", n); }
function next() {
  const sudden = M.r === LAST && total(0) !== total(1);
  if (!sudden && M.q + 1 < M.set[M.r].length) { M.q++; return ask(); }
  advance();
}
function advance() {
  const r = M.set.findIndex((s, i) => i > M.r && s.length);
  if (r > 0 && (r < LAST || total(0) === total(1))) { M.r = r; M.q = 0; save(); return intro(); }
  end();
}
function end() {
  clear(); mem.set("t30match", null); snd("end");
  const a = total(0), b = total(1), w = a === b ? -1 : a > b ? 0 : 1;
  board(w);
  const rows = ROUND.map((r, i) => i < LAST ? M.set[i].length : M.r === LAST).map((on, i) => on ? `<tr><th>${ROUND[i].t}</th><td>${M.sc[0][i]}</td><td>${M.sc[1][i]}</td></tr>` : "").join("");
  screen(`<div class="res ${w < 0 ? "" : "w" + w} end"><h2>${w < 0 ? "تعادل!" : esc(M.names[w]) + " بطل التحدي"}</h2><p>${w < 0 ? "حتى المستحيل ما فرّق بينكم." : `الفارق ${Math.abs(a - b) === 1 ? "نقطة وحدة" : Math.abs(a - b) === 2 ? "نقطتين" : Math.abs(a - b) + (Math.abs(a - b) < 11 ? " نقاط" : " نقطة")}.`}</p></div>
  <table><thead><tr><th>الفقرة</th><th>${esc(M.names[0])}</th><th>${esc(M.names[1])}</th></tr></thead><tbody>${rows}<tr><th>المجموع</th><td>${a}</td><td>${b}</td></tr></tbody></table>
  <div class="acts"><button class="go" data-do="again">مباراة جديدة بنفس الأسماء</button><button class="alt" data-do="home">غيّر عدد الأسئلة والإعدادات</button></div>`);
}

/* ---------- ماذا تعرف ---------- */
function know() {
  Object.assign(Q, { type: "know", said: {}, str: [0, 0], turn: Q.first, prev: null });
  if (cpu()) Q.brain = mix(Q.it.a.map((_, i) => i)).slice(0, Math.round(Q.it.a.length * lvl().know));
  const top = `${head()}<h2 class="qq" style="min-height:0;font-family:inherit">${esc(Q.it.q)}</h2><p class="turn" id="turn"></p>`;
  if (cpu()) {
    screen(`${top}${form("اكتب إجابة وحدة", "أجاوب")}${MSG}<ul class="chips" id="chips"></ul><button class="bad" data-do="strike" data-p="0" id="give">✗ ما أعرف، سترايك علي</button>`);
    typing(t => {
      if (Q.turn === 1) return false;
      const i = find(Q.it.a, t, Q.said);
      if (i >= 0 && Q.said[i] !== undefined) { msg(`«${name(Q.it.a[i])}» انقالت قبل. جرّب غيرها.`, "no"); return true; }
      i >= 0 ? say(i) : strike(0, `«${t}» مو موجودة في القائمة.`); return true;
    });
  } else {
    /* الحكم بيد المستخدم: يحدد الإجابة أو يعطي السترايك */
    screen(`${top}<div class="two">${[0, 1].map(p => `<button class="bad x" data-do="strike" data-p="${p}"><span aria-hidden="true">✗</span> سترايك على ${esc(M.names[p])}</button>`).join("")}</div>${MSG}${UNDO}${bar()}`);
    peek();
  }
  knowTurn();
}
/* أدوات الحكم المشتركة: شريط الإجابات المقترحة والسترايك */
const bar = (extra = "") => `<div class="bar"><b>الإجابات المقترحة</b><span>${extra}<button class="alt" data-do="peek" id="peek"></button></span></div><div class="chips" id="chips"></div>`;
const UNDO = `<button class="alt" data-do="undo" id="undo" hidden></button>`;
function undoBtn() { const u = $("undo"); if (u) { u.hidden = Q.prev === null; if (!u.hidden) u.textContent = `تراجع عن سترايك ${M.names[Q.prev]}`; } }
function peek() {
  const on = mem.get("t30peek", true);
  $("chips").hidden = !on; $("peek").textContent = on ? "أخفها" : "أظهرها";
}
function chips() {
  const e = $("chips"); if (!e) return;
  e.innerHTML = host()
    ? Q.it.a.map((s, i) => `<button data-do="chip" data-i="${i}" class="${Q.said[i] !== undefined ? "s" + Q.said[i] : ""}">${esc(name(s))}</button>`).join("")
    : Object.keys(Q.said).map(i => `<li class="s${Q.said[i]}">${esc(name(Q.it.a[i]))}</li>`).join("");
}
function knowTurn() {
  clear(); board(Q.turn, Q.str); chips();
  turnLine(Q.turn, `الدور على ${M.names[Q.turn]}`);
  undoBtn();
  const a = $("answer"); if (a) { a.value = ""; a.readOnly = $("give").disabled = Q.turn === 1; if (!a.readOnly) a.focus({ preventScroll: true }); }
  if (cpu() && Q.turn === 1) after(rnd(1800, 5200), () => {
    const left = Q.brain.filter(i => Q.said[i] === undefined);
    left.length ? say(left[0]) : strike(1, "الكمبيوتر ما عنده إجابة.");
  });
}
function say(i) {
  Q.said[i] = Q.turn; snd("yes"); msg(`«${name(Q.it.a[i])}» صحيحة.`, "yes");
  if (Object.keys(Q.said).length === Q.it.a.length) {
    const [x, y] = Q.str; return finish(x === y ? -1 : x < y ? 0 : 1, x === y ? "خلصت كل الإجابات بنفس عدد السترايكات." : "خلصت كل الإجابات، والأقل سترايكات ياخذ النقطة.");
  }
  Q.turn ^= 1; knowTurn();
}
function strike(p, why) {
  Q.str[p]++; snd("no");
  if (Q.str[p] === 3) return finish(p ^ 1, `${why} ثالث سترايك على ${M.names[p]}.`);
  msg(`${why} سترايك على ${M.names[p]}.`.trim(), "no"); Q.prev = p;
  if (Q.type === "auction") { board(p, Q.str); return undoBtn(); }
  Q.turn = p ^ 1; knowTurn();
}
/* ربط خانة الكتابة: done ترجع true لمسح الخانة */
function typing(done, on) {
  $("form").onsubmit = e => { e.preventDefault(); const a = $("answer"), t = a.value.trim(); if (t && done(t) && $("answer")) $("answer").value = ""; };
  if (on) $("answer").oninput = e => { if (!e.isComposing && on(e.target.value)) e.target.value = ""; };
}

/* ---------- المزاد ---------- */
function auction() {
  Object.assign(Q, { type: "auction", said: {}, str: [0, 0], prev: null, bid: 0, by: -1, turn: Q.first, n: 1, run: false });
  if (cpu()) { Q.brain = mix(Q.it.a.map((_, i) => i)); Q.cap = Math.max(2, Math.min(Math.round(Q.it.a.length * lvl().know), lvl().cap + int(-1, 2))); }
  screen(`${head()}<h2 class="qq" style="min-height:0;font-family:inherit">${esc(Q.it.q)}</h2><p class="turn" id="turn"></p>${MSG}<div id="bids"><div class="bidrow"><button class="alt" data-do="less" aria-label="نقّص">−</button><span class="big" id="num">1</span><button class="alt" data-do="more" aria-label="زوّد">+</button></div><div class="two" style="margin-top:14px"><button class="go" data-do="bid" id="bid"></button><button class="alt" data-do="pass" id="pass">سوّيها، أنا منسحب</button></div></div>`);
  msg(cpu() ? "كم إجابة تقدر تجيب في 30 ثانية؟" : "كم إجابة تقدر تجيب؟"); bidTurn();
}
function bidTurn() {
  clear(); board(Q.turn); Q.n = Q.bid + 1;
  const bot = cpu() && Q.turn === 1;
  turnLine(Q.turn, `${M.names[Q.turn]}، زايد${Q.bid ? " أو انسحب" : ""}`);
  $("pass").disabled = !Q.bid || bot; $("bid").disabled = bot; num();
  if (bot) after(rnd(1400, 3200), () => {
    if (Q.bid + 1 > Q.cap) return Q.bid ? pass() : bid(1);
    bid(Math.min(Q.cap, Q.bid + (Q.bid ? int(1, 2) : int(2, 4))));
  });
}
function num() { $("num").textContent = Q.n; $("bid").textContent = `أجيب ${Q.n}` + (tier(Q.n) > 1 ? `، ${byPts(tier(Q.n))}` : ""); }
function bid(n) {
  Q.bid = n; Q.by = Q.turn; snd("bid");
  msg(`${M.names[Q.by]} يقول: أجيب ${n}.`);
  if (n >= Q.it.a.length) return run();
  Q.turn ^= 1; bidTurn();
}
function pass() { run(); }
function run() {
  clear(); Q.run = true; Q.turn = Q.by; board(Q.by, host() ? Q.str : null); snd("end");
  const bot = cpu() && Q.by === 1;
  const top = `${head()}<h2 class="qq" style="min-height:0;font-family:inherit">${esc(Q.it.q)}</h2><p class="turn" id="turn"></p>`;
  if (host()) {
    screen(`${top}<div class="two"><button class="bad x" data-do="strike" data-p="${Q.by}"><span aria-hidden="true">✗</span> سترايك</button><button class="alt x" data-do="giveup">ما كمّل، النقطة للخصم</button></div>${MSG}${UNDO}<button class="alt" data-do="t30" id="t30">شغّل عداد 30 ثانية</button>${bar()}`);
    peek(); chips(); return count();
  }
  screen(`${top}${bot ? "" : form("اكتب الأسماء ورا بعض", "أضف")}${MSG}<ul class="chips" id="chips"></ul>${bot ? "" : `<button class="bad" data-do="giveup">✗ ما أقدر أكمّل</button>`}`);
  chips(); count();
  timer(30, short);
  if (!bot) {
    typing(t => { const i = find(Q.it.a, t, Q.said); if (i < 0) msg(`«${t}» مو موجودة.`, "no"); else if (Q.said[i] !== undefined) msg("انقالت قبل.", "no"); else add(i); return true; },
      t => { const i = live(Q.it.a, t, Q.said); if (i < 0) return false; add(i); return true; });
    $("answer").focus({ preventScroll: true });
  }
  if (bot) {
    const win = Math.random() < (Q.cap >= Q.bid ? .85 : .3), n = win ? Q.bid : Math.max(0, Q.bid - int(1, 3)), step = (win ? 26000 : 28000) / Math.max(n, 1);
    for (let j = 0; j < n; j++) after(Math.min(step, 3200) * (j + rnd(.6, 1)), () => add(Q.brain[j]));
  }
}
const short = () => finish(Q.by ^ 1, `${M.names[Q.by]} جاب ${Object.keys(Q.said).length} من ${Q.bid}.`);
const count = () => turnLine(Q.by, `${M.names[Q.by]}: ${Object.keys(Q.said).length} من ${Q.bid}`);
function add(i) {
  Q.said[i] = Q.by; snd("yes"); msg(`«${name(Q.it.a[i])}» صحيحة.`, "yes"); chips(); count();
  if (Object.keys(Q.said).length >= Q.bid) finish(Q.by, `جاب ${Q.bid} ${host() ? "مثل ما وعد" : "قبل نهاية الوقت"}.`);
}

/* ---------- الجرس والتعويض والمستحيل ---------- */
function bell() {
  const parts = Q.it.c || Q.it.s || Q.it.q.split(" ");
  Object.assign(Q, { type: "bell", parts, shown: host() ? (Q.it.s ? 1 : parts.length) : 0, who: -1, tried: [false, false], need: parts.length - (Q.it.c || Q.it.s ? int(0, M.lvl) : 0), set: false });
  if (host()) Q.opts = mix([name(Q.it.a), ...(Q.it.o || rivals())]);
  Q.miss = []; Q.reveal = false;
  bellView(); msg(""); go();
}
/* خيارات التعويض: لاعبين مروا بأكبر عدد من نفس الأندية */
function rivals() {
  const c = new Set(Q.it.c);
  return mix(CAREER.filter(x => x !== Q.it)).map(x => ({ n: name(x.a), s: new Set(x.c.filter(t => c.has(t))).size })).sort((a, b) => b.s - a.s).slice(0, 7).sort(() => Math.random() - .5).slice(0, 3).map(x => x.n);
}
function worthLine() { const e = $("worth"); if (e) e.textContent = `الجواب الحين ${byPts(worth(0))}`; }
function lineBtn() { worthLine(); const b = $("line"); if (b) b.hidden = Q.shown >= Q.parts.length; }
function opts() {
  $("chips").innerHTML = Q.opts.map((o, i) => `<button data-do="opt" data-i="${i}" class="${Q.miss.includes(i) ? "miss" : Q.reveal && o === name(Q.it.a) ? "hit" : ""}" ${Q.miss.includes(i) ? "disabled" : ""}>${esc(o)}</button>`).join("");
  $("show").textContent = Q.reveal ? "خبّي الجواب" : "شوف الجواب";
}
function bellView() {
  const c = Q.it.c, hid = i => i >= Q.shown ? "h" : "";
  const keys = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const q = c ? `<h2 class="qq" style="min-height:0;font-family:inherit">مين اللاعب؟</h2><ol class="path" id="parts">${c.map((s, i) => `<li class="${hid(i)}">${esc(s)}</li>`).join("")}</ol>`
    : Q.it.s ? `<h2 class="qq" style="min-height:0;font-family:inherit">${esc(Q.it.q)}</h2><ol class="story" id="parts">${Q.it.s.map((s, i) => `<li class="${hid(i)}">${esc(s)}</li>`).join("")}</ol><p class="tag" id="worth"></p>${host() ? `<button class="alt" data-do="line" id="line">كمّل القصة</button>` : ""}`
    : `<h2 class="qq" id="parts" style="font-family:inherit">${Q.parts.map((w, i) => `<i class="${hid(i)}">${esc(w)}</i>`).join(" ")}</h2>`;
  const btn = p => `<button class="buzz b${p}" data-do="buzz" data-p="${p}" ${Q.tried[p] ? "disabled" : ""}>${esc(M.names[p])}${keys ? `<small>${cpu() ? "زر المسافة" : p ? "حرف A" : "حرف L"}</small>` : ""}</button>`;
  screen(`${head()}${q}${MSG}<div id="ctl">${`<div class="two ${cpu() ? "solo" : "ref"}">${btn(0)}${cpu() ? "" : btn(1)}</div>`}</div>${c && host() ? ptsBtns() : ""}${host() ? `${bar(`<button class="alt" data-do="show" id="show"></button> `)}<button class="alt" data-do="none">ما أحد عرفها</button>` : `<button class="alt" data-do="skip" ${Q.tried[0] ? "hidden" : ""}>✗ ما أعرفها</button>`}`);
  worthLine();
  if (host()) { peek(); opts(); lineBtn(); }
}
function go() {
  clear(); Q.who = -1; board();
  if (host()) return;
  (function more() {
    if (Q.shown < Q.parts.length) {
      $("parts").children[Q.shown].className = ""; Q.shown++; worthLine(); bot();
      after(Q.it.c ? 1500 : Q.it.s ? 5000 : 210, more);
    } else { bot(); }
  })();
  function bot() {
    if (!cpu() || Q.tried[1] || Q.set || Q.shown < Q.need) return;
    Q.set = true; after(rnd(...lvl().wait), () => buzz(1));
  }
}
function buzz(p, quiet) {
  if (!Q || Q.type !== "bell" || Q.done || Q.who >= 0 || Q.tried[p] || paused) return;
  clear(); Q.who = p; if (!quiet) snd("bell"); board(p); msg(`${M.names[p]} ضغط الجرس.`);
  const ctl = $("ctl");
  if (host()) {
    ctl.innerHTML = `<p class="turn" id="turn"></p><button class="bad x" style="width:100%;margin-top:12px" data-do="wrong"><span aria-hidden="true">✗</span> إجابة ${esc(M.names[p])} غلط</button>`;
    turnLine(p, `الجواب عند ${M.names[p]}`);
  }
  else if (cpu() && p === 1) {
    ctl.innerHTML = "";
    after(rnd(1300, 2600), () => Math.random() < lvl().hit * (M.r === LAST ? .5 : 1) ? finish(1, `الكمبيوتر جاوب: ${name(Q.it.a)}.`) : wrong("جواب الكمبيوتر غلط."));
  } else {
    ctl.innerHTML = form("اكتب الإجابة", "أجاوب") + `<button class="bad" style="width:100%;margin-top:12px" data-do="wrong">✗ ما أعرف</button>`;
    document.querySelector("[data-do=skip]").hidden = true;
    typing(t => { find([Q.it.a], t) === 0 ? finish(p, `${M.names[p]} جاوبها صح.`) : wrong(`«${t}» غلط.`); return false; });
    $("answer").focus({ preventScroll: true });
  }
}
function wrong(why) {
  const p = Q.who; Q.tried[p] = true; snd("no");
  if (Q.tried[p ^ 1]) return finish(-1, `${why} والاثنين ما عرفوها.`);
  Q.set = false; bellView(); msg(`${why} الفرصة عند ${M.names[p ^ 1]}.`, "no"); go();
  /* الفرصة تنتقل للثاني مباشرة بدون ما يضغط */
  if (host()) { const t = $("msg").textContent; buzz(p ^ 1, true); msg(t, "no"); }
}

/* ---------- الأحداث ---------- */
function pause(v) {
  if (!M || v === paused) return;
  paused = v; $("pause").hidden = !v; main.style.visibility = v ? "hidden" : "";
  $("mute").textContent = mute ? "شغّل الصوت" : "طفّي الصوت";
  if (v) document.querySelector("#pause .go").focus();
}
const ACT = {
  cnt(b) { const a = counts(), i = +b.dataset.i; a[i] = Math.min(MAXQ, Math.max(0, a[i] + +b.dataset.d)); setCounts(a); },
  preset(b) { setCounts(preset(+b.dataset.i)); },
  start: ask, next, swap, home() { main.style.visibility = ""; home(); },
  load() {
    M = saved(); if (!M) return home();
    if (M.q >= M.set[M.r].length || (M.r === LAST && total(0) !== total(1))) return advance();
    intro();
  },
  again() { const { mode, lvl, len, cnt, names } = M; build({ mode, lvl, len, cnt, names }); save(); intro(); },
  pause() { pause(true); }, resume() { pause(false); },
  mute() { mute = !mute; mem.set("t30mute", mute); $("mute").textContent = mute ? "شغّل الصوت" : "طفّي الصوت"; },
  pts(b) {
    Q.pts = +b.dataset.n;
    document.querySelectorAll("[data-do=pts]").forEach(x => x.setAttribute("aria-pressed", +x.dataset.n === Q.pts));
    if (Q.done) { award(Q.out); stepOn(); board(Q.out); showRes(); }
  },
  fix(b) { award(+b.dataset.p); stepOn(); board(Q.out); showRes(); },
  strike(b) { strike(+b.dataset.p, ""); },
  peek() { mem.set("t30peek", !mem.get("t30peek", true)); peek(); },
  undo() { if (Q.prev === null) return; Q.str[Q.prev]--; msg(`انشال السترايك عن ${M.names[Q.prev]}.`); const p = Q.prev; Q.prev = null; if (Q.type === "auction") { board(p, Q.str); undoBtn(); } else { Q.turn = p; knowTurn(); } },
  chip(b) {
    const i = +b.dataset.i;
    if (Q.said[i] !== undefined) { const p = Q.said[i]; delete Q.said[i]; if (Q.type === "auction") { chips(); count(); } else { Q.turn = p; msg(`انشالت «${name(Q.it.a[i])}» ورجع الدور.`); knowTurn(); } return; }
    Q.type === "auction" ? add(i) : say(i);
  },
  more() { if (cpu() && Q.turn === 1) return; Q.n = Math.min(Q.it.a.length, Q.n + 1); num(); },
  less() { if (cpu() && Q.turn === 1) return; Q.n = Math.max(Q.bid + 1, Q.n - 1); num(); },
  bid() { bid(Q.n); }, pass,
  buzz(b) { buzz(+b.dataset.p); },
  opt(b) {
    if (Q.who < 0) return msg("أول اضغط اسم اللي دق الجرس، بعدها المس إجابته.", "no");
    const i = +b.dataset.i;
    if (Q.opts[i] === name(Q.it.a)) return finish(Q.who, `${M.names[Q.who]} جاوبها صح.`);
    Q.miss.push(i); wrong(`«${Q.opts[i]}» غلط.`);
  },
  line() { $("parts").children[Q.shown].className = ""; Q.shown++; lineBtn(); },
  show() { Q.reveal = !Q.reveal; opts(); },
  skip() { if (Q.who >= 0 || Q.tried[0]) return; Q.who = 0; wrong("تركت السؤال."); },
  giveup() { short(); },
  t30(b) {
    if (T) { T = null; drawT(); b.textContent = "شغّل عداد 30 ثانية"; return; }
    b.textContent = "أوقف العداد";
    timer(30, () => { snd("end"); msg("انتهت الثلاثين ثانية. القرار لك.", "no"); b.textContent = "شغّل عداد 30 ثانية"; });
  },
  wrong() { wrong("إجابة غلط."); },
  none() { finish(-1, "ما أحد عرفها."); }
};
document.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b && !b.disabled) ACT[b.dataset.do](b); });
document.addEventListener("keydown", e => {
  if (e.repeat || !M || e.target.matches("input") || Q?.type !== "bell" || Q.done || Q.who >= 0) return;
  const p = cpu() ? (e.code === "Space" ? 0 : -1) : e.code === "KeyL" ? 0 : e.code === "KeyA" ? 1 : -1;
  if (p >= 0) { e.preventDefault(); buzz(p); }
});
/* اللوحة تصغر مع لوحة المفاتيح وتبقى صغيرة حتى تتغير الشاشة، والزر ما يسحب التركيز من خانة الكتابة */
document.addEventListener("focusin", e => { if (e.target.id === "answer") document.body.classList.add("kb"); });
document.addEventListener("mousedown", e => { if (e.target.closest("form.ans button")) e.preventDefault(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && (T || jobs.length)) pause(true); });
home();
}
