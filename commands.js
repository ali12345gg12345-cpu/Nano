/* Arabic voice commands and image search, shared by index.html and live/index.html. */
const VoiceCommands = (() => {
/* ---------- Understanding speech ---------- */
const norm = w => w.toLowerCase()
  .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/٪/g, '%')
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[^\p{L}\p{N}%.]/gu, '').replace(/^\.+|\.+$/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const set = s => new Set(s.split(' '));
const SHOW = set('اعرض اعرضي اعرضلي اعرضلنا طلع طلعي طلعلي طلعلنا وريني ورينا وريهم شوفني شوفنا شوفهم راويني راوينا راويهم ظهر اظهر اظهري اظهرلي جيب جيبي جيبلي جيبلنا هات هاتي show display');
const STRONG = set('اعرض اعرضي اعرضلي اعرضلنا طلعلي طلعلنا وريني ورينا شوفني شوفنا راويني راوينا اظهرلي show display');
const WANT = set('اريد نريد اطلب محتاج نحتاج ممكن اشوف نشوف شوف شوفوا شوفو خلي حط حطلي حطي افتح افتحلي نزل نزلي دزلي انطيني عرض');
const HEARD = set('سوره سور سورت صوره'); // "صورة" is often heard as "سورة"
const THE = set('الصوره الصور السوره');
const IMG = set('صوره صور صورت صورتين صورتي picture pictures photo photos image images');
const FILL = set('لي لنا الهم me us a an the some of عن مال ل');
const HIDE = set('اخفي اخفيها اخفيه اخفيهم اخفيهه اخفها اخفه اخفاها اخفائها خفيها خفيه خفها خفي اختفي شيلها شيله شيلهم شيليها ضمها ضمه ضميها امسحها امسحه وخرها وخره بطلها سدها hide');
const HIDE_IMG = set('شيل شيلي ضم ضمي امسح امسحي وخر سد ازل احذف remove') // only with "الصورة";
const ALL = set('الكل كل كلها كلهم كلشي everything all');
const BACK = set('رجعها رجعه رجعيها رجعلي رجعهم ارجعها');
const DRAW = set('ارسم ارسمي ارسملي ارسملنا ارسملي ارسمها draw');
const CHART = set('بياني مخطط chart');
const PCT = set('بالميه بالمئه بالمايه بالمائه بلميه بالمية المئه percent %');
const STOP = set('هسه هسا الان بعدين وبعدين وهو وهي وهذا وهذه وهاي هذا هذه هاي اللي الي التي الذي لان حتي حته واحنا ونشوف لو سمحت رجاء من فضلك and then now because which please');
const NUM = {عشره:10,عشرين:20,ثلاثين:30,تلاثين:30,اربعين:40,خمسين:50,ستين:60,سبعين:70,ثمانين:80,تمانين:80,تسعين:90,ميه:100,مئه:100};
const UNIT = {واحد:1,اثنين:2,ثنين:2,ثلاثه:3,تلاته:3,اربعه:4,خمسه:5,سته:6,سبعه:7,ثمانيه:8,ثمنيه:8,تسعه:9};
const num = w => { const n = w.replace(/^و(?=\d)/, '').replace('%', ''); return /^\d+(\.\d+)?$/.test(n) ? +n : NUM[w] ?? NUM[w.replace(/^و/, '')]; };
const bare = w => w.replace(/^[وف](?=.{3})/, '');
const has = (s, w) => s.has(w) || s.has(bare(w));

/* Line drawings, 64x64 */
const ICONS = [
  ['قلب قلبي حب الحب heart love', 'M32 54C8 38 8 14 22 14c6 0 9 5 10 8 1-3 4-8 10-8 14 0 14 24-10 40z'],
  ['شمس الشمس sun', 'M32 20a12 12 0 1 0 .1 0zM32 5v7M32 52v7M5 32h7M52 32h7M13 13l5 5M46 46l5 5M13 51l5-5M46 18l5-5'],
  ['قمر القمر moon', 'M42 8A25 25 0 1 0 56 42 21 21 0 0 1 42 8z'],
  ['نجمه نجوم star stars', 'M32 6l8 17 18 2-13 13 3 19-16-9-16 9 3-19L6 25l18-2z'],
  ['بيت منزل house home', 'M6 31L32 9l26 22M13 26v29h38V26M26 55V39h12v16'],
  ['شجره اشجار tree', 'M32 58V36M32 40C14 44 10 26 21 21 20 6 44 6 43 21c11 5 7 23-11 19z'],
  ['فكره افكار idea ideas', 'M24 44c0-6-8-9-8-20a16 16 0 0 1 32 0c0 11-8 14-8 20zM25 51h14M28 58h8'],
  ['صاروخ فضاء rocket space', 'M32 5c10 9 11 24 7 37H25C21 29 22 14 32 5zM25 32l-9 11v8l10-9M39 32l9 11v8l-10-9M32 47v12M32 18a4 4 0 1 0 .1 0z'],
  ['فلوس مال مبيعات ارباح money sales', 'M32 8a24 24 0 1 0 .1 0zM40 23c-3-4-15-4-15 3 0 8 15 4 15 12 0 7-13 7-16 2M32 16v32'],
  ['وقت ساعه زمن time clock', 'M32 7a25 25 0 1 0 .1 0zM32 17v15l11 7'],
  ['كتاب كتب دراسه book books', 'M32 16C24 10 14 10 6 12v40c8-2 18-2 26 4 8-6 18-6 26-4V12c-8-2-18-2-26 4zM32 16v40'],
  ['سياره سيارات car cars', 'M6 43V31l8-3 7-12h22l9 12 6 3v12H6zM18 38a6 6 0 1 0 .1 0zM46 38a6 6 0 1 0 .1 0zM15 28h36'],
  ['عالم ارض كوكب world earth', 'M32 7a25 25 0 1 0 .1 0zM7 32h50M32 7c-14 14-14 36 0 50M32 7c14 14 14 36 0 50'],
  ['حاسوب كمبيوتر لابتوب برمجه computer code', 'M12 12h40v29H12zM4 51h56l-6-10H10zM27 21l-6 6 6 6M37 21l6 6-6 6'],
  ['ناس فريق شخص people team', 'M22 10a8 8 0 1 0 .1 0zM43 14a7 7 0 1 0 .1 0zM6 54c0-30 32-30 32 0zM40 34c10-3 18 5 18 20H45'],
  ['نمو زياده تطور growth', 'M7 7v50h50M14 46l13-14 10 8 18-24M43 15h12v12'],
  ['ذره ذرات غرافين جرافين كيمياء atom atoms', 'M32 29a3 3 0 1 0 .1 0zM6 32c0-13 52-13 52 0s-52 13-52 0zM19 9.500c11-6 37 39 26 45s-37-39-26-45zM45 9.500c-11-6-37 39-26 45s37-39 26-45z'],
  ['موسيقي اغنيه music song', 'M23 48V13l28-6v35M16 41a7 7 0 1 0 .1 0zM44 35a7 7 0 1 0 .1 0z'],
];
const DICT = new Map(ICONS.flatMap(([words, d]) => words.split(' ').map(w => [w, d])));
const icon = w => DICT.get(w) || DICT.get(w.replace(/^(وال|بال|فال|ال|لل)/, ''));

/* Turn a sentence into ordered commands. open = the speaker may not have finished it. */
function parse(text) {
  const raw = text.trim().split(/\s+/).filter(Boolean);
  if (IMG.has(norm(raw[0] || '')) && raw.length > 1) { const p = parse(`اعرض ${text}`); return { raw, out: p.out, hot: new Set([...p.hot].map(i => i - 1)) }; }
  const t = raw.map(norm), out = [], hot = new Set();
  const isImg = w => IMG.has(w) || HEARD.has(w);
  // The image word may come a little after the verb: "اعرض على الشاشة صورة القمر"
  const imgAfter = i => {
    for (let j = i + 1; j < Math.min(i + 4, t.length); j++) {
      if (isImg(t[j]) || THE.has(t[j])) return j;
      if (STOP.has(t[j]) || has(HIDE, t[j]) || has(DRAW, t[j])) break;
    }
    return -1;
  };
  const not = i => t[i - 1] === 'لا' || t[i - 1] === 'ما';
  const hides = i => !not(i) && (has(HIDE, t[i]) || (has(HIDE_IMG, t[i]) && (isImg(t[i + 1]) || THE.has(t[i + 1]))));
  const shows = i => !not(i) && (has(STRONG, t[i]) || ((has(SHOW, t[i]) || has(WANT, t[i])) && imgAfter(i) > 0));
  const isCmd = i => hides(i) || has(DRAW, t[i]) || has(BACK, t[i]) || shows(i);
  for (let i = 0; i < t.length; i++) {
    const w = t[i], n = num(w);
    if (hides(i)) {
      const named = isImg(t[i + 1]) || THE.has(t[i + 1]), q = [];
      let j = i + (named ? 2 : 1);
      if (ALL.has(t[i + 1]) || (named && ALL.has(t[j]))) out.push({ kind: 'hide', arg: 'all' });
      else {
        if (named) while (j < t.length && q.length < 2 && !STOP.has(t[j]) && !isCmd(j)) q.push(t[j++]);
        // A bare "اخفي" may still be followed by "الكل" or a name; "اخفيها" is complete.
        out.push({ kind: 'hide', arg: q.join(' ') || 'last', open: j >= t.length && (named || /(في|hide)$/.test(w)) });
      }
      i = Math.max(i, j - 1);
    } else if (shows(i)) {
      let j = imgAfter(i), the = false;
      if (j < 0) { j = i + 1; while (FILL.has(t[j])) j++; }
      else { the = THE.has(t[j]); j++; }
      while (FILL.has(t[j])) j++;
      const q = [];
      while (j < t.length && q.length < 3 && !STOP.has(t[j]) && !isCmd(j)) { q.push(raw[j].replace(/[.,،؟?!؛]/g, '').replace(/^لل/, 'ال')); hot.add(j++); }
      if (q.length) out.push({ kind: 'show', arg: q.join(' '), open: j >= t.length && q.length < 3 });
      else if (the) out.push({ kind: 'back', arg: '', open: j >= t.length });
      i = j - 1;
    } else if (has(BACK, w)) {
      out.push({ kind: 'back', arg: '' });
    } else if (has(DRAW, w)) {
      let j = i + 1;
      while (FILL.has(t[j]) || t[j] === 'رسم') j++;
      if (CHART.has(t[j])) {
        const v = [];
        for (j++; j < t.length && !isCmd(j); j++) if (num(t[j]) !== undefined) { v.push(num(t[j])); hot.add(j); }
        if (v.length > 1) out.push({ kind: 'bars', arg: v.slice(0, 8).join(' '), open: j >= t.length });
        i = j - 1;
      } else if (j < t.length) {
        out.push({ kind: 'draw', arg: t[j] }); hot.add(j); i = j;
      }
    } else if (n !== undefined && n <= 100 && (w.includes('%') || PCT.has(t[i + 1]))) {
      out.push({ kind: 'pct', arg: String(Math.min(100, n + (/^و\D/.test(w) && UNIT[t[i - 1]] || 0))) }); hot.add(i);
    } else if (icon(w)) {
      out.push({ kind: 'aside', arg: w }); hot.add(i);
    }
  }
  return { raw, out, hot };
}

const plain = s => s.split(/[\s_-]+/).map(w => norm(w).replace(/^ال/, '')).filter(Boolean).join(' ');
async function wiki(q) {
  const arabic = /[\u0600-\u06FF]/.test(q), words = q.split(' ');
  for (let n = words.length; n; n--) {
    const u = new URL(`https://${arabic ? 'ar' : 'en'}.wikipedia.org/w/api.php`);
    u.search = new URLSearchParams({ action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: words.slice(0, n).join(' '), gsrlimit: 8, prop: 'pageimages|info', inprop: 'url', piprop: 'thumbnail', pithumbsize: 1000, pilimit: 8 });
    const r = await fetch(u, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw Error(r.status);
    const pages = Object.values((await r.json()).query?.pages || {}).sort((a, b) => a.index - b.index);
    const hit = pages.find(p => p.thumbnail);
    if (hit) return { url: hit.thumbnail.source, title: hit.title, link: hit.fullurl };
  }
}
/* Speech results are revised while talking: run each command once, replace it if its wording grew. */
const handler = (run, accept = () => true) => function handle(seg, text, final, paused) {
  clearTimeout(seg.timer);
  const out = parse(text).out.filter(c => accept(c, text)), count = {};
  let waiting = false;
  for (const c of out) {
    const slot = c.kind + (count[c.kind] = (count[c.kind] || 0) + 1), old = seg.done[slot];
    if (old?.arg === c.arg) continue;
    // Safari keeps one long result: talk after a pause must not change a picture already shown.
    if (old?.locked && c.arg.startsWith(old.arg)) continue;
    if (c.open && !final) { waiting = true; break; }
    if (old?.handle) old.handle.remove();
    seg.done[slot] = { arg: c.arg, locked: paused && c.kind === 'show', handle: run(c) };
  }
  if (waiting) seg.timer = setTimeout(() => handle(seg, text, true, true), 800);
};

/* The recogniser offers several guesses: take the first one that contains a command. */
function best(result) {
  const all = Array.from(result, a => a.transcript).filter(Boolean);
  return all.find(x => parse(x).out.some(c => c.kind !== 'aside')) || all[0] || '';
}

return { parse, norm, plain, wiki, icon, handler, best };
})();
