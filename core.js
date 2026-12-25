// core.js — التطبيع، الأرقام العشوائية اليومية، التخزين، السلاسل، المشاركة.
'use strict';
// أيقونة SVG جوه زرار وظيفي — مش معتمدة على خط الإيموجي بتاع الجهاز
function ico(name) {
  return '<svg class="ic" aria-hidden="true" focusable="false"><use href="#i-' + name + '"/></svg>';
}


const AR = {
  norm(s) {
    return (s || '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ً-ٰٟ]/g, '')
      .replace(/ـ/g, '')
      .trim();
  },
  letters(s) { return [...s]; },
  len(s) { return [...s].length; },
  toArDigits(s) { return String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]); },
  formatDate(d) {
    const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    return AR.toArDigits(d.getDate()) + ' ' + months[d.getMonth()] + ' ' + AR.toArDigits(d.getFullYear());
  }
};

const _isObjK = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const _numK = (v, d) => { const n = Number(v); return isFinite(n) ? n : d; };
function _saneStatK(s) {
  const o = _isObjK(s) ? s : {};
  return {
    played: Math.max(0, Math.floor(_numK(o.played, 0))),
    won: Math.max(0, Math.floor(_numK(o.won, 0))),
    streak: Math.max(0, Math.floor(_numK(o.streak, 0))),
    bestStreak: Math.max(0, Math.floor(_numK(o.bestStreak, 0))),
    lastWinDay: typeof o.lastWinDay === 'string' ? o.lastWinDay : null,
    totalScore: _numK(o.totalScore, 0)
  };
}
function _sanePWK(v) {
  const o = _isObjK(v) ? v : {};
  return { p: Math.max(0, Math.floor(_numK(o.p, 0))), w: Math.max(0, Math.floor(_numK(o.w, 0))) };
}
function _saneDataK(x) {
  const d = _isObjK(x) ? x : {};
  const days = {};
  if (_isObjK(d.days)) {
    Object.keys(d.days).forEach(k => {
      const day = d.days[k];
      if (!_isObjK(day)) return;
      const clean = {};
      Object.keys(day).forEach(g => { if (_isObjK(day[g])) clean[g] = day[g]; });
      days[k] = clean;
    });
  }
  const stats = {};
  if (_isObjK(d.stats)) Object.keys(d.stats).forEach(g => { stats[g] = _saneStatK(d.stats[g]); });
  const practiceGames = {};
  if (_isObjK(d.practiceGames)) Object.keys(d.practiceGames).forEach(g => { practiceGames[g] = _sanePWK(d.practiceGames[g]); });
  const badges = {};
  if (_isObjK(d.badges)) Object.keys(d.badges).forEach(k => { if (typeof d.badges[k] === 'string') badges[k] = d.badges[k]; });
  const rem = _isObjK(d.reminder) ? d.reminder : {};
  return Object.assign({}, d, {
    days,
    stats,
    badges,
    practiceGames,
    practice: _isObjK(d.practice) ? _sanePWK(d.practice) : { p: 0, w: 0 },
    reminder: {
      on: !!rem.on,
      time: (typeof rem.time === 'string' && /^\d{1,2}:\d{2}$/.test(rem.time)) ? rem.time : '20:00',
      lastShown: typeof rem.lastShown === 'string' ? rem.lastShown : null
    },
    muted: !!d.muted,
    seenHelp: !!d.seenHelp
  });
}

const Store = {
  KEY: 'kalemat-save-v1',
  data: null,
  saveOk: true,
  load() {
    let parsed = null;
    try { parsed = JSON.parse(localStorage.getItem(this.KEY)); }
    catch (e) { parsed = null; }
    this.data = _saneDataK(parsed);
    return this.data;
  },
  // الجولة ٣٦ — لو المتصفح رفض الحفظ (تصفح خاص أو مساحة ممتلئة) اللاعب لازم يعرف بدل ما يخسر تقدمه بصمت
  save() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.data));
      this.saveOk = true;
      return true;
    } catch (e) {
      this.saveOk = false;
      if (!this._warned) {
        this._warned = true;
        setTimeout(() => {
          try { toast('⚠️ المتصفح مش بيحفظ تقدمك — افتح اللعبة في نافذة عادية مش تصفح خاص', 4600); } catch (_) {}
        }, 900);
      }
      return false;
    }
  },
  day(dateKey) {
    if (!_isObjK(this.data)) this.data = _saneDataK(null);
    if (!_isObjK(this.data.days)) this.data.days = {};
    if (!_isObjK(this.data.days[dateKey])) this.data.days[dateKey] = {};
    return this.data.days[dateKey];
  },
  stats(gameId) {
    if (!_isObjK(this.data)) this.data = _saneDataK(null);
    if (!_isObjK(this.data.stats)) this.data.stats = {};
    if (!_isObjK(this.data.stats[gameId])) {
      this.data.stats[gameId] = { played: 0, won: 0, streak: 0, bestStreak: 0, lastWinDay: null, totalScore: 0 };
    } else {
      this.data.stats[gameId] = _saneStatK(this.data.stats[gameId]);
    }
    return this.data.stats[gameId];
  }
};

const Daily = {
  EPOCH: Date.UTC(2026, 0, 1),
  key(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  },
  parse(key) {
    const [y, m, dd] = key.split('-').map(Number);
    return new Date(y, m - 1, dd);
  },
  todayKey() { return this.key(new Date()); },
  index(key) {
    const d = this.parse(key);
    return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - this.EPOCH) / 86400000);
  },
  rng(key, salt) {
    let a = (this.index(key) * 2654435761 + salt * 40503) >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  pick(arr, key, salt) {
    return arr[Math.floor(this.rng(key, salt)() * arr.length)];
  },
  // إصلاح المنطق (٢٠٢٦-١٢-٢٥): قواعد/قوائم جديدة من تاريخ ثابت، فألغاز
  // الأيام السابقة والحالية عند النشر تبقى كما هي بالحرف (حفظ وسلاسل سليمة)،
  // ومن هذا التاريخ تعمل القوائم الشائعة والتلميحات المتدرجة والعدل الكامل.
  // ملحوظة: الشرط القديم (key > اليوم) كان يعني أن المحتوى الإضافي لا يعمل
  // أبدا في يوم لعبه، لأنه في يومه يصبح «اليوم» فيرجع للقائمة الأساسية.
  LOGIC_FIX_FROM: '2026-12-28',
  isLogicFix(key) { return key >= this.LOGIC_FIX_FROM; },
  pickFuture(base, extra, key, salt) {
    const add = (Array.isArray(extra) && this.isLogicFix(key)) ? extra : [];
    const pool = add.length ? base.concat(add) : base;
    return pool[Math.floor(this.rng(key, salt)() * pool.length)];
  }
};

const Dict = {
  all: [],
  byLen: {},
  init() {
    // القوائم المنتقاة: منها تُختار ألغاز اليوم
    const raw = [...WORDS5, ...WORDS5B, ...WORDS5C, ...WORDS5D, ...WORDS5E, ...WORDS5F, ...WORDS4, ...WORDS3, ...WORDS6, ...DEFS.map(x => x.w)];
    this.answers = [...new Set(raw.map(AR.norm))].filter(w => AR.len(w) >= 2);
    this.answers.forEach(w => {
      const l = AR.len(w);
      (this.byLen[l] = this.byLen[l] || []).push(w);
    });
    // قائمة تخمين موسّعة: تُقبل في كل الألعاب ولا تغيّر ألغاز اليوم
    const extraRaw = [
      typeof W5G_A !== 'undefined' ? W5G_A : '',
      typeof W5G_B !== 'undefined' ? W5G_B : '',
      typeof W5G_C !== 'undefined' ? W5G_C : ''
    ].join('');
    const extra = (extraRaw.match(/.{5}/g) || []).map(AR.norm);
    // كلمات شائعة ناقصة من القائمة المفتوحة: تُقبل في التخمين ولا تدخل في اختيار الألغاز
    const manual = ('طيارة عربية عاوزة علشان اخويا اتنين تلاته اللهم مافيش ياريت شايفه عامله ' +
      'بتاعه رايحه بحيره جزيره حكومه وزاره جامعه مدينه عاصمه جريمه محكمه عقوبه مصريه ' +
      'سوريه طبيعه فطاير خزنه حفله رحله شجره بضاعه عايزة كنافة بامية شغالة فطيرة عروسة عيدية').split(' ').map(AR.norm).filter(w => AR.len(w) === 5);
    // إصلاح المنطق: كلمات شائعة (٣ و٤ و٥ حروف) كانت مرفوضة رغم صحتها —
    // قاموس قبول الثلاثة أحرف كان ٣٣١ كلمة فقط فخطوات سلم منطقية تُرفض.
    // تُقبل كتخمين/خطوة في كل الألعاب، ولا تغيّر اختيار ألغاز الأيام القديمة.
    const common = [
      ...(typeof COMMON3 !== 'undefined' ? COMMON3 : []),
      ...(typeof COMMON4 !== 'undefined' ? COMMON4 : []),
      ...(typeof COMMON5_ANSWERS !== 'undefined' ? COMMON5_ANSWERS : []),
      ...(typeof COMMON5_GUESSES !== 'undefined' ? COMMON5_GUESSES : [])
    ].map(AR.norm).filter(w => AR.len(w) >= 3 && AR.len(w) <= 5);
    this.all = [...new Set([...this.answers, ...extra, ...manual, ...common])].filter(w => AR.len(w) >= 2);
    this.set = new Set(this.all);
    // تهجئات بديلة مقبولة: ة/ه، ى/ي، ؤ/و، ئ/ي — يكتبها اللاعب بالشكلين
    this.loose = new Set(this.all.map(w => this.fold(w)));
    this._fiveCommon = null;
    this._neighborIndex = {};
  },
  fold(w) {
    return w.replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  },
  has(w) { return this.set.has(w) || this.loose.has(this.fold(w)); },
  five() { return this.byLen[5] || []; },
  // إجابات «كلمة اليوم» من تاريخ الإصلاح: كلمات شائعة ملموسة فقط.
  // القائمة القديمة (٦٤٩) كان ٥٥٪ منها يبدأ بـ ت/م/ا (مصادر وجمع واشتقاقات
  // مثل «ياقات، بعثات، تباشر») — كلمات لا تخطر على بال لاعب يخمّن بمنطق.
  // الجديدة: الخمسة أحرف من القوائم الملموسة الأولى + إضافات يومية،
  // بلا أفعال مصرفة ولا جمع نادر ولا مصطلحات.
  fiveCommon() {
    if (this._fiveCommon) return this._fiveCommon;
    const exclude = new Set((
      'اسلوب سياسة تكتيك عملية اجراء اتفاق وثيقة ارشيف قائمة نموذج احصاء توصية تصويت دعاية اشعار ' +
      'انذار منفعة خاصية ميثاق قناعة اصرار عزيمة حيوية براعة اتقان ابداع ادراك عداوة تضامن احسان ' +
      'معروف استمع اكتشف اخترع ابتكر اجتمع انطلق انتصر انهزم تساءل تقابل تسابق تسامح اصدار حاشية ' +
      'مصطلح دلالة سلالة كثبان قنينة بدروم ناطحة اسفلت قرميد مزلاج دراية كابوس مرحلة وسيلة محاسب ' +
      'مراقب مؤتمر دبلوم قاعدة جمهور شهادة مشروع عنوان عبارة مفهوم ظهيرة'
    ).split(' ').map(AR.norm));
    const src = [...WORDS5, ...WORDS5B, ...WORDS5C,
      ...(typeof COMMON5_ANSWERS !== 'undefined' ? COMMON5_ANSWERS : [])];
    this._fiveCommon = [...new Set(src.map(AR.norm))]
      .filter(w => AR.len(w) === 5 && !exclude.has(w));
    return this._fiveCommon;
  },
  // كلمات تختلف عن w في حرف واحد بالضبط (لسلم الكلمات وتلميحه)
  neighbors(w) {
    const len = AR.len(w);
    if (!this._neighborIndex[len]) {
      const idx = {};
      this.all.forEach(x => {
        if (AR.len(x) !== len) return;
        const L = AR.letters(x);
        for (let i = 0; i < len; i++) {
          const k = i + ':' + L.slice(0, i).join('') + '_' + L.slice(i + 1).join('');
          (idx[k] = idx[k] || []).push(x);
        }
      });
      this._neighborIndex[len] = idx;
    }
    const idx = this._neighborIndex[len];
    const L = AR.letters(w);
    const out = new Set();
    for (let i = 0; i < len; i++) {
      const k = i + ':' + L.slice(0, i).join('') + '_' + L.slice(i + 1).join('');
      (idx[k] || []).forEach(x => { if (x !== w) out.add(x); });
    }
    return [...out];
  },
  // أقصر طريق من from إلى to بخطوات حرف واحد (BFS) — يرجع مصفوفة كلمات
  // تبدأ بالخطوة التالية وتنتهي بالهدف، أو null لو لا طريق في القاموس
  ladderPath(from, to) {
    if (from === to) return [];
    const prev = new Map([[from, null]]);
    let frontier = [from];
    const diff1 = (a, b) => {
      const A = AR.letters(a), B = AR.letters(b);
      if (A.length !== B.length) return false;
      let d = 0;
      for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) d++;
      return d === 1;
    };
    while (frontier.length) {
      const next = [];
      for (const w of frontier) {
        // الهدف نفسه قد لا يكون في القاموس، لكن الوصول له خطوة مشروعة
        const nbs = this.neighbors(w);
        if (diff1(w, to) && !nbs.includes(to)) nbs.push(to);
        for (const nb of nbs) {
          if (prev.has(nb)) continue;
          prev.set(nb, w);
          if (nb === to) {
            const path = [];
            let cur = to;
            while (cur !== from) { path.unshift(cur); cur = prev.get(cur); }
            return path;
          }
          next.push(nb);
        }
      }
      frontier = next;
      if (prev.size > 60000) return null;
    }
    return null;
  }
};

// أصوات خفيفة عبر WebAudio — بلا ملفات
const Sfx = {
  ctx: null,
  play(kind) {
    if (Store.data && Store.data.muted) return;
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx;
      if (c.state === 'suspended') c.resume();
      const seq = {
        tap: [[520, 0, .05]],
        good: [[660, 0, .08], [880, .08, .12]],
        bad: [[220, 0, .15]],
        win: [[523, 0, .1], [659, .1, .1], [784, .2, .1], [1047, .3, .2]],
        lose: [[392, 0, .15], [330, .15, .2], [262, .35, .25]]
      }[kind] || [];
      try {
        if (navigator.vibrate) navigator.vibrate({ tap: 6, good: 12, bad: [25, 40, 25], win: [20, 40, 20, 40, 60], lose: 80 }[kind] || 0);
      } catch (e) {}
      seq.forEach(([f, d, len]) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.001, c.currentTime + d);
        g.gain.exponentialRampToValueAtTime(0.12, c.currentTime + d + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + d + len);
        o.connect(g); g.connect(c.destination);
        o.start(c.currentTime + d); o.stop(c.currentTime + d + len + 0.05);
      });
    } catch (e) {}
  }
};

// مشاركة نظامية على الموبايل، ونسخ احتياطي
function shareOrCopy(text) {
  if (navigator.share) {
    navigator.share({ text }).catch(() => {});
  } else {
    copyText(text);
  }
}

// التغذية الراجعة على نمط ووردل مع معالجة الحروف المكررة
function wordleFeedback(guess, solution) {
  const g = AR.letters(guess), s = AR.letters(solution);
  const res = new Array(g.length).fill('absent');
  const pool = {};
  s.forEach((ch, i) => {
    if (g[i] === ch) res[i] = 'correct';
    else pool[ch] = (pool[ch] || 0) + 1;
  });
  g.forEach((ch, i) => {
    if (res[i] === 'correct') return;
    if (pool[ch] > 0) { res[i] = 'present'; pool[ch]--; }
  });
  return res;
}

function toast(msg, ms = 1800) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  // الجولة ٤٨ — التوست يحل محل عنوان اللعبة لحظة ظهوره: لا نص مقطوع، ولا زر في الهيدر مغطى
  document.body.classList.add('toasting');
  const brand = document.querySelector('.brand');
  const iconsBottom = [...document.querySelectorAll('.topbar .icon-btn')]
    .reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), 0);
  const th = t.offsetHeight || 40;
  let top = 4;
  if (brand) {
    const br = brand.getBoundingClientRect();
    top = Math.round(br.top + br.height / 2 - th / 2);
  }
  top = Math.max(top, Math.round(iconsBottom + 2));
  top = Math.min(top, Math.max(4, innerHeight - th - 8));
  t.style.top = top + 'px';
  clearTimeout(t._h);
  t._h = setTimeout(() => {
    t.classList.add('hidden');
    document.body.classList.remove('toasting');
  }, ms);
}

function openModal(html) {
  document.getElementById('modal').innerHTML =
    '<button class="close-x" onclick="closeModal()" aria-label="إغلاق">' + ico('close') + '</button>' + html;
  document.getElementById('modal-backdrop').classList.remove('hidden');
}
function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
}

function copyText(text, okMsg) {
  const done = () => toast(okMsg || 'نُسخت النتيجة ✓');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => legacyCopy(text, done));
  } else legacyCopy(text, done);
}
function legacyCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); done(); }
  catch (e) { toast('تعذّر النسخ — انسخ يدويا'); }
  document.body.removeChild(ta);
}

// يسجّل نتيجة لعبة في يوم معيّن ويحدّث السلسلة. لليوم الحالي فقط تُحتسب السلسلة.
function recordResult(gameId, dateKey, won, score, extra) {
  const day = Store.day(dateKey);
  day[gameId] = Object.assign({ won: !!won, score: score || 0 }, extra || {});
  Store.save();
  if (window.onGameResult) window.onGameResult(gameId, dateKey, won, extra);
  if (dateKey !== Daily.todayKey()) return;
  const st = Store.stats(gameId);
  st.played++;
  if (won) {
    st.won++;
    const yest = Daily.key(new Date(Date.now() - 86400000));
    const yDay = Store.data.days[yest];
    const wonYesterday = yDay && yDay[gameId] && yDay[gameId].won;
    st.streak = (st.lastWinDay === yest || wonYesterday) ? st.streak + 1 : 1;
    st.lastWinDay = dateKey;
    if (st.streak > st.bestStreak) st.bestStreak = st.streak;
    st.totalScore += score || 0;
  } else {
    st.streak = 0;
  }
  Store.save();
  // تنبيه السلسلة بعد الفوز: رقم واضح اللاعب يشوفه من غير ما يفتح الإحصائيات
  if (won && st.streak >= 2) {
    const g = (typeof GAMES !== 'undefined' && GAMES.find) ? (GAMES.find(x => x.id === gameId) || null) : null;
    setTimeout(() => toast('🔥 سلسلة ' + AR.toArDigits(st.streak) + ' أيام' + (g ? ' في ' + g.name : '') + ' — كمّل بكرة', 2600), 1200);
  }
}

function nextDayCountdown() {
  const now = new Date();
  const mid = new Date(now); mid.setHours(24, 0, 0, 0);
  let s = Math.floor((mid - now) / 1000);
  const h = Math.floor(s / 3600); s %= 3600;
  const m = Math.floor(s / 60); const sec = s % 60;
  return AR.toArDigits(String(h).padStart(2, '0')) + ':' + AR.toArDigits(String(m).padStart(2, '0')) + ':' + AR.toArDigits(String(sec).padStart(2, '0'));
}

function gamesDoneOn(dateKey) {
  const day = Store.data.days[dateKey] || {};
  return GAMES.filter(g => day[g.id]).length;
}

// الجولة 4 — لقب الأداء وقصاصات الاحتفال
AR.grade = function (ratio) {
  if (ratio >= 1) return 'أسطوري! 🏆';
  if (ratio >= 0.8) return 'ممتاز! 🌟';
  if (ratio >= 0.6) return 'أحسنت! 👏';
  if (ratio >= 0.4) return 'جيد 👍';
  return 'حاول مجددا 💪';
};

const FX = {
  celebrate() {
    const colors = ['#16a34a', '#eab308', '#0ea5e9', '#ef4444', '#a855f7', '#f97316'];
    const wrap = document.createElement('div');
    wrap.className = 'fx-confetti';
    for (let i = 0; i < 48; i++) {
      const p = document.createElement('i');
      p.style.right = (Math.random() * 100) + '%';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.6) + 's';
      p.style.animationDuration = (1.6 + Math.random() * 1.2) + 's';
      if (i % 3 === 0) p.style.borderRadius = '50%';
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 3400);
  }
};

// الجولة 6 — تحدي صديق برابط
const Challenge = {
  make(name, total, dateKey) {
    const payload = JSON.stringify({ n: String(name || 'صديقك').slice(0, 20), t: total | 0, d: dateKey });
    return btoa(unescape(encodeURIComponent(payload))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  parse(s) {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')))));
      if (!o || typeof o.n !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.d || '')) return null;
      return { n: o.n.slice(0, 20), t: o.t | 0, d: o.d };
    } catch (e) { return null; }
  },
  current: null
};

// الجولة 7 — الأوسمة والإنجازات
const BADGES = [
  { id: 'first-win',  ico: '🎉', name: 'أول انتصار',      desc: 'افز بأي لعبة',                    chk: c => c.won },
  { id: 'wordle-1',   ico: '🎯', name: 'من أول محاولة',   desc: 'احزر كلمة اليوم من المحاولة الأولى', chk: c => c.gameId === 'wordle' && c.won && c.extra.tries === 1 },
  { id: 'perfect-5',  ico: '🧠', name: 'علامة كاملة',     desc: '٥/٥ في من الوصف أو الحرف الناقص',   chk: c => (c.gameId === 'define' || c.gameId === 'missing') && c.extra.correct === 5 },
  { id: 'anagram-10', ico: '🧩', name: 'محرك الكلمات',    desc: 'كوّن ١٠ كلمات أو أكثر في كوّن كلمات', chk: c => c.gameId === 'anagram' && c.extra.found >= 10 },
  { id: 'all-4',      ico: '🌟', name: 'الباقة الكاملة', desc: 'افز بكل ألعاب اليوم في يوم واحد',    chk: c => GAMES.every(g => { const d = Store.day(c.dateKey)[g.id]; return d && d.won; }) },
  { id: 'day-20',     ico: '⭐', name: 'جامع النقاط',     desc: 'اجمع ٢٠ نقطة في يوم واحد',          chk: c => GAMES.reduce((s, g) => { const d = Store.day(c.dateKey)[g.id]; return s + (d ? d.score || 0 : 0); }, 0) >= 20 },
  { id: 'streak-7',   ico: '🔥', name: 'أسبوع كامل',      desc: 'سلسلة ٧ أيام في أي لعبة',            chk: c => GAMES.some(g => Store.stats(g.id).streak >= 7) },
  { id: 'streak-30',  ico: '👑', name: 'شهر كامل',        desc: 'سلسلة ٣٠ يوما في أي لعبة',           chk: c => GAMES.some(g => Store.stats(g.id).streak >= 30) }
];

function checkNewBadges(gameId, dateKey, won, extra) {
  if (!_isObjK(Store.data)) Store.data = _saneDataK(null);
  if (!_isObjK(Store.data.badges)) Store.data.badges = {};
  const ctx = { gameId, dateKey, won, extra: extra || {} };
  const fresh = [];
  BADGES.forEach(b => {
    if (!Store.data.badges[b.id] && b.chk(ctx)) {
      Store.data.badges[b.id] = dateKey;
      fresh.push(b);
    }
  });
  if (fresh.length) Store.save();
  return fresh;
}
