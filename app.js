// app.js — الهيكل: التبويبات، الأرشيف، الإحصائيات، المساعدة، المشاركة.
'use strict';

const GAMES = [
  { id: 'wordle',  name: 'كلمة اليوم',  ico: '🟩', mod: () => window.GameWordle },
  { id: 'define',  name: 'من الوصف',    ico: '📖', mod: () => window.GameDefine },
  { id: 'anagram', name: 'كوّن كلمات',  ico: '🧩', mod: () => window.GameAnagram },
  { id: 'missing', name: 'الحرف الناقص', ico: '🔍', mod: () => window.GameMissing },
  { id: 'ladder',  name: 'سلم الكلمات', ico: '🪜', mod: () => window.GameLadder }
];
const GAME_ICON = { wordle: 'grid', define: 'book', anagram: 'puzzle', missing: 'search', ladder: 'ladder' };

// الجولة ٥١ — شرح كل لعبة في مكان واحد: زرار «؟» في كل تاب + مقدمة أول مرة
const GameHelp = {
  texts: {
    wordle: 'خمّن <b>كلمة شائعة من ٥ حروف</b> في ٦ محاولات. بعد كل تخمين: <b>أخضر</b> = الحرف في مكانه، <b>أصفر</b> = موجود في الكلمة في مكان تاني، <b>رمادي</b> = مش في الكلمة. اللعبة بتقولك كام كلمة لسه ممكنة بعد كل تخمين، وعندك ٣ تلميحات متدرجة.',
    define: 'بيطلعلك <b>تعريف</b> كلمة، وانت تختار <b>الكلمة المقصودة</b> من ٤ اختيارات. ٥ أسئلة، وتنجح لو جبت ٣ صح. عندك وسيلة ٥٠/٥٠ مرة واحدة.',
    anagram: 'عندك <b>٧ حروف</b> مبعثرة. كوّن منها كلمات صحيحة (٣ حروف أو أكثر) لحد ما توصل للهدف. اللعبة بتوريك الكلمات الباقية متقسمة بالأطوال، وعندك ٣ تلميحات.',
    missing: 'كلمة ناقصها <b>حرف واحد</b> (الكلمة بين ٤ و٦ حروف). اختار الحرف الصح من <b>٤ اختيارات</b>. <b>٥ جولات</b>، وتنجح لو جبت ٣ صح.',
    ladder: 'من <b>كلمة البداية</b> لحد <b>كلمة الهدف</b>، وكل خطوة تغيّر <b>حرفا واحدا</b> وتكوّن كلمة صحيحة. الكلمة المرفوضة ما بتحسبش خطوة، وعندك تلميحين: الأول يقول أنهي حرف يتغير، والتاني يقول الكلمة الجاية.'
  },
  show(id) {
    const g = GAMES.find(x => x.id === id) || GAMES[0];
    const extra = id === 'ladder'
      ? '<div class="help-sec"><p>كل كلمة تدخلها لازم تكون <b>كلمة عربية موجودة في القاموس</b>، مش أي تركيبة حروف. مثال على خطوة: <b>بخل</b> ← <b>دخل</b>.</p></div>' +
        '<div class="help-sec"><p><b>أقل عدد</b> = أقصر طريق ممكن للهدف. <b>المتبقي</b> = المحاولات اللي فاضلة لك.</p></div>'
      : '';
    openModal('<h2>' + g.ico + ' ' + g.name + '</h2>' +
      '<div class="help-sec"><p>' + (this.texts[id] || '') + '</p></div>' + extra +
      '<div class="btn-row" style="margin-top:12px"><button class="btn" onclick="closeModal()">فهمت</button></div>' +
      '<div class="intro-more"><button class="btn ghost small" onclick="App.showHelp()">شوف الشرح الكامل</button></div>');
  }
};

const App = {
  active: 'wordle',
  dateKey: Daily.todayKey(),

  isArchive() { return this.dateKey !== Daily.todayKey(); },

  init() {
    Dict.init();
    Store.load();
    this.renderTabs();
    this.renderDateLine();
    // الجولة ٣٥ — يرجع اللاعب لنفس اللعبة اللي كان فيها، مش دايما لكلمة اليوم
    const last = Store.data.lastGame;
    this.open(GAMES.some(g => g.id === last) ? last : 'wordle');
    StreakNudge.render();
    // الجولة ٤٩ — سبب للرجوع بكرة: إشعار مرة واحدة لما ألغاز اليوم تبقى جديدة
    const todayK = Daily.todayKey();
    if (Store.data.lastDay && Store.data.lastDay !== todayK) {
      setTimeout(() => {
        try { toast('🌅 ألغاز اليوم وصلت — ' + AR.toArDigits(GAMES.length) + ' ألعاب جديدة', 4200); } catch (_) {}
      }, 1500);
    }
    if (Store.data.lastDay !== todayK) { Store.data.lastDay = todayK; Store.save(); }

    document.getElementById('btn-stats').onclick = () => this.showStats();
    document.getElementById('btn-help').onclick = () => GameHelp.show(this.active);
    const muteBtn = document.getElementById('btn-mute');
    const paintMute = () => { muteBtn.innerHTML = Store.data.muted ? ico('mute') : ico('sound'); };
    paintMute();
    muteBtn.onclick = () => { Store.data.muted = !Store.data.muted; Store.save(); paintMute(); if (!Store.data.muted) Sfx.play('good'); };
    document.getElementById('btn-archive').onclick = () => this.showArchive();
    document.getElementById('btn-share-all').onclick = () => this.shareAll();
    document.getElementById('btn-weekly').onclick = () => this.showWeekly();
    const remindBtn = document.getElementById('btn-remind');
    if (remindBtn) remindBtn.onclick = () => Reminder.open();
    Reminder.paint();
    const installBtn = document.getElementById('btn-install');
    if (installBtn) installBtn.onclick = () => Install.run();
    Install.init();
    Reminder.boot();
    BkNotice.boot();
    document.getElementById('modal-backdrop').onclick = (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').then((reg) => {
        // نسخة جديدة جاهزة ومنتظرة: اعرض شريط التحديث بدل تفعيل صامت وسط اللعب
        if (reg.waiting && navigator.serviceWorker.controller) Update.offer(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) Update.offer(nw);
          });
        });
        // فحص التحديث لما اللاعب يرجع للتطبيق
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) reg.update().catch(() => {});
        });
      }).catch(() => {});
    }

    // تحدي صديق عبر رابط ?ch= — أو مشاركة واردة من شيت المشاركة (Web Share Target)
    const sp = new URLSearchParams(location.search);
    const chParam = sp.get('ch');
    const sharedRaw = [sp.get('text'), sp.get('url'), sp.get('title')].filter(Boolean).join(' ');
    const isShared = !!(sp.get('text') || sp.get('url') || sp.get('title'));
    let sharedCh = null;
    if (isShared) {
      const m = sharedRaw.match(/[?&]ch=([A-Za-z0-9._~-]+)/);
      if (m) { try { sharedCh = Challenge.parse(decodeURIComponent(m[1])); } catch (e) {} }
    }
    const ch = (chParam && Challenge.parse(chParam)) || sharedCh;
    if (ch && ch.d <= Daily.todayKey()) {
      history.replaceState(null, '', location.pathname);
      this.offerChallenge(ch);
    } else if (isShared) {
      history.replaceState(null, '', location.pathname);
      this.offerShare(sharedRaw);
    } else if (!Store.data.seenHelp) {
      // أول زيارة: أظهر المساعدة
      Store.data.seenHelp = true;
      this.showIntro();
      Store.save();
    }
  },

  offerShare(text) {
    const t = String(text || '').trim().slice(0, 300).replace(/</g, '&lt;');
    openModal('<h2>📥 وصلتك مشاركة</h2>' +
      '<div class="help-sec" style="text-align:center">' +
        '<p style="font-size:.95rem;color:var(--muted);word-break:break-word">' + t + '</p>' +
        '<p>تقدر تلعب تحدي اليوم وتشارك نتيجتك مع اللي بعتلك.</p>' +
      '</div>' +
      '<div class="btn-row" style="margin-top:12px">' +
        '<button class="btn" id="sh-play">العب كلمات اليوم</button>' +
        '<button class="btn ghost" id="sh-close">إغلاق</button>' +
      '</div>');
    const a = document.getElementById('sh-play'), b = document.getElementById('sh-close');
    if (a) a.onclick = () => closeModal();
    if (b) b.onclick = () => closeModal();
  },

  offerChallenge(ch) {
    openModal('<h2>⚔️ تحدٍّ وصلك!</h2>' +
      '<div class="help-sec" style="text-align:center">' +
        '<p style="font-size:1.1rem;font-weight:800">' + ch.n.replace(/</g, '&lt;') + ' تحداك في يوم ' + AR.formatDate(Daily.parse(ch.d)) + '</p>' +
        '<p>مجموعه: <b>' + AR.toArDigits(ch.t) + ' نقطة</b> — العب نفس تحدي ذلك اليوم وقارن نتيجتك به.</p>' +
      '</div>' +
      '<div class="btn-row" style="margin-top:14px">' +
        '<button class="btn" id="ch-accept">' + ico('swords') + ' اقبل التحدي</button>' +
        '<button class="btn ghost" id="ch-decline">العب تحدي اليوم</button>' +
      '</div>');
    document.getElementById('ch-accept').onclick = () => {
      Challenge.current = ch;
      this.dateKey = ch.d;
      this.renderDateLine();
      this.renderTabs();
      this.open('wordle');
      closeModal();
      toast('⚔️ قبلت تحدي ' + ch.n);
    };
    document.getElementById('ch-decline').onclick = () => closeModal();
  },

  renderDateLine() {
    const d = Daily.parse(this.dateKey);
    const days = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
    let label = days[d.getDay()] + '، ' + AR.formatDate(d) + (this.isArchive() ? ' (من الأرشيف)' : '');
    if (Challenge.current && Challenge.current.d === this.dateKey) label = '⚔️ تحدٍ من ' + Challenge.current.n + ' — ' + label;
    document.getElementById('date-line').textContent = label;
    const cd = document.getElementById('countdown');
    if (cd) {
      if (this.isArchive()) { cd.style.display = 'none'; clearInterval(this._cdT); }
      else {
        cd.style.display = '';
        const tick = () => {
          const left = nextDayCountdown();
          const g = GAMES.find(x => x.id === this.active);
          const done = (Store.day(this.dateKey) || {})[this.active];
          // الجولة ٥٦ — لو اللعبة خلصت، الشريحة بتقول للاعب ييجي بكرة بدل ما تسيبه
          const isDone = !!(done && g);
          cd.classList.toggle('done', isDone);
          cd.innerHTML = isDone
            ? '<svg class="ic" aria-hidden="true"><use href="#i-trophy"/></svg> خلصت النهاردة — بكرة ألغاز جديدة بعد ' + left
            : '<svg class="ic" aria-hidden="true"><use href="#i-clock"/></svg> تحدٍ جديد بعد ' + left;
        };
        tick();
        clearInterval(this._cdT);
        this._cdT = setInterval(() => {
          if (this.dateKey !== Daily.todayKey()) { location.reload(); return; }
          tick();
        }, 1000);
      }
    }
  },

  renderTabs() {
    const tabs = document.getElementById('tabs');
    tabs.innerHTML = '';
    const day = Store.day(this.dateKey);
    GAMES.forEach(g => {
      const b = document.createElement('button');
      b.className = 'tab' + (g.id === this.active ? ' active' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', g.id === this.active ? 'true' : 'false');
      const st = day[g.id];
      b.innerHTML = '<span class="t-ico">' + ico(GAME_ICON[g.id] || 'grid') + '</span>' + g.name +
        (st ? (st.won ? '<span class="done-badge">✓</span>' : '<span class="score-badge">✗</span>') : '');
      b.onclick = () => this.open(g.id);
      tabs.appendChild(b);
    });
  },

  refreshTabs() { this.renderTabs(); if (window.StreakNudge) StreakNudge.render(); },

  open(id) {
    this.active = id;
    if (Store.data && Store.data.lastGame !== id) { Store.data.lastGame = id; Store.save(); }
    this.renderTabs();
    const area = document.getElementById('game-area');
    // الجولة ٣٦ — دخول ناعم للعبة بدل تبديل فوري جاف
    area.classList.remove('ga-in');
    void area.offsetWidth;
    area.classList.add('ga-in');
    document.onkeydown = null;
    const g = GAMES.find(x => x.id === id);
    // لافتة الأرشيف
    const old = document.querySelector('.archive-banner');
    if (old) old.remove();
    if (this.isArchive()) {
      const banner = document.createElement('div');
      banner.className = 'archive-banner';
      banner.innerHTML = '<span><svg class="ic" aria-hidden="true"><use href="#i-calendar"/></svg> تلعب يوم ' + AR.formatDate(Daily.parse(this.dateKey)) + ' من الأرشيف — لا يؤثر على سلسلتك</span>' +
        '<button id="back-today">عودة لليوم</button>';
      area.before(banner);
      banner.querySelector('#back-today').onclick = () => {
        this.dateKey = Daily.todayKey();
        this.renderDateLine();
        banner.remove();
        this.open(this.active);
      };
    }
    g.mod().render(area, this.dateKey, this.isArchive());
  },

  nextGame(fromId) {
    const idx = GAMES.findIndex(g => g.id === fromId);
    this.open(GAMES[(idx + 1) % GAMES.length].id);
  },

  // الجولة ٥١ — أول مرة: مقدمة واحدة صغيرة بدل خمس شروح
  showIntro() {
    const rows = GAMES.map(g =>
      '<div class="intro-row"><b>' + g.ico + ' ' + g.name + '</b><span>' +
      (GameHelp.texts[g.id] || '').replace(/<\/?b>/g, '') + '</span></div>').join('');
    openModal('<h2>🎮 خمس ألعاب كلمات</h2>' +
      '<div class="result-sub">كل لعبة بتقيس مهارة مختلفة، وكل يوم ألغاز جديدة.</div>' +
      '<div class="intro-list">' + rows + '</div>' +
      '<div class="btn-row" style="margin-top:14px"><button class="btn" id="intro-start">' + ico('play') + ' ابدأ من هنا — الحرف الناقص</button></div>' +
      '<div class="intro-more"><button class="btn ghost small" id="intro-all">شوف الشرح كامل</button></div>');
    const st = document.getElementById('intro-start');
    if (st) st.onclick = () => { closeModal(); this.open('missing'); };
    const al = document.getElementById('intro-all');
    if (al) al.onclick = () => this.showHelp();
  },

  showStats() {
    let rows = '';
    GAMES.forEach(g => {
      const s = Store.stats(g.id);
      const rate = s.played ? Math.round(s.won / s.played * 100) : 0;
      let distHtml = '';
      if (g.id === 'wordle') {
        // توزيع التخمينات: كم مرة فزت في محاولة واحدة، اثنتين... ست
        const dist = [0, 0, 0, 0, 0, 0];
        let totalW = 0;
        Object.values(Store.data.days).forEach(d => {
          const w = d.wordle;
          if (w && w.won && w.tries >= 1 && w.tries <= 6) { dist[w.tries - 1]++; totalW++; }
        });
        if (totalW > 0) {
          const max = Math.max.apply(null, dist);
          distHtml = '<div class="dist">' + dist.map((n, i) =>
            '<div class="dist-row"><span class="dist-n">' + AR.toArDigits(i + 1) + '</span>' +
            '<div class="dist-bar-wrap"><div class="dist-bar' + (n === max ? ' top' : '') + '" style="width:' + Math.max(7, Math.round(n / max * 100)) + '%">' + AR.toArDigits(n) + '</div></div></div>'
          ).join('') + '</div>';
        }
      }
      rows += '<div class="help-sec"><h3>' + g.ico + ' ' + g.name + '</h3>' +
        '<div class="stat-grid">' +
          '<div class="stat-box"><div class="n">' + AR.toArDigits(s.played) + '</div><div class="l">لعبت</div></div>' +
          '<div class="stat-box"><div class="n">' + AR.toArDigits(rate) + '٪</div><div class="l">فوز</div></div>' +
          '<div class="stat-box"><div class="n">' + AR.toArDigits(s.streak) + '</div><div class="l">سلسلة 🔥</div></div>' +
          '<div class="stat-box"><div class="n">' + AR.toArDigits(s.bestStreak) + '</div><div class="l">أفضل سلسلة</div></div>' +
        '</div>' + distHtml + '</div>';
    });
    const earned = Store.data.badges || {};
    const bRows = '<div class="help-sec"><h3>🏅 الأوسمة</h3><div class="badge-grid">' +
      BADGES.map(b => {
        const got = earned[b.id];
        let prog = '';
        if (!got) {
          if (b.id === 'streak-7' || b.id === 'streak-30') {
            const need = b.id === 'streak-7' ? 7 : 30;
            const best = Math.max(0, ...GAMES.map(g => Store.stats(g.id).bestStreak || 0));
            prog = '<div class="b-prog" style="font-size:.72rem;font-weight:900;color:var(--accent);margin-top:2px">' + AR.toArDigits(Math.min(best, need)) + '/' + AR.toArDigits(need) + '</div>';
          } else if (b.id === 'anagram-10') {
            let bestFound = 0;
            Object.values(Store.data.days).forEach(d => { const a = d && d.anagram; if (a && a.found > bestFound) bestFound = a.found; });
            prog = '<div class="b-prog" style="font-size:.72rem;font-weight:900;color:var(--accent);margin-top:2px">' + AR.toArDigits(Math.min(bestFound, 10)) + '/١٠</div>';
          } else if (b.id === 'perfect-5') {
            let bestCorrect = 0;
            Object.values(Store.data.days).forEach(d => {
              ['define', 'missing'].forEach(k => { const x = d && d[k]; if (x && x.correct > bestCorrect) bestCorrect = x.correct; });
            });
            prog = '<div class="b-prog" style="font-size:.72rem;font-weight:900;color:var(--accent);margin-top:2px">' + AR.toArDigits(Math.min(bestCorrect, 5)) + '/٥</div>';
          }
        }
        return '<div class="badge ' + (got ? 'got' : 'locked') + '">' +
          '<div class="b-ico">' + (got ? b.ico : '🔒') + '</div>' +
          '<div class="b-name">' + b.name + '</div>' +
          '<div class="b-desc">' + b.desc + '</div>' + prog + '</div>';
      }).join('') + '</div></div>';
    // أرصدة التدريب الحر
    const pr = Store.data.practiceGames || {};
    const prW = Store.data.practice || null; // رصيد ووردل من الجولة 13
    let prRows = '';
    GAMES.forEach(g => {
      const rec = pr[g.id];
      const wins = (rec ? rec.w : 0) + (g.id === 'wordle' && prW ? prW.w : 0);
      const plays = (rec ? rec.p : 0) + (g.id === 'wordle' && prW ? prW.p : 0);
      if (plays > 0) {
        prRows += '<div class="stat-box"><div class="n">' + AR.toArDigits(wins) + '/' + AR.toArDigits(plays) + '</div><div class="l">' + g.ico + ' ' + g.name + '</div></div>';
      }
    });
    const prSec = prRows
      ? '<div class="help-sec"><h3>🎯 التدريب الحر (فوز/جولات)</h3><div class="stat-grid">' + prRows + '</div></div>'
      : '';
    const backupSec = '<div class="help-sec"><h3>💾 نسخة احتياطية</h3>' +
      '<p style="font-size:.85rem;color:var(--muted);margin:0 0 8px">تقدّمك محفوظ على هذا الجهاز وحده. لو غيّرت الموبايل، انسخ الكود من هنا واحفظه، وفي الجهاز الجديد الصقه في «استعادة».</p>' +
      '<div class="btn-row">' +
        '<button class="btn ghost small" id="bk-copy">انسخ كود نسختي</button>' +
        '<button class="btn ghost small" id="bk-restore">استعادة من كود</button>' +
      '</div></div>';
    // ملخص سريع: مجموع النقاط وعدد الأيام اللي لعب فيها
    let totalPoints = 0;
    GAMES.forEach(g => { totalPoints += Store.stats(g.id).totalScore || 0; });
    const playedDays = Object.keys(Store.data.days || {}).filter(k => {
      const d = Store.data.days[k];
      return d && GAMES.some(g => d[g.id]);
    }).length;
    const summarySec = '<div class="help-sec"><h3>⭐ الحصيلة</h3><div class="stat-grid">' +
      '<div class="stat-box"><div class="n">' + AR.toArDigits(totalPoints) + '</div><div class="l">مجموع النقاط</div></div>' +
      '<div class="stat-box"><div class="n">' + AR.toArDigits(playedDays) + '</div><div class="l">يوم لعبت فيه</div></div>' +
      '</div></div>';
    const saveWarn = (Store.saveOk === false)
      ? '<div class="help-sec" style="border-color:#ffb4a2"><h3>⚠️ التقدم مش محفوظ</h3><p>المتصفح رفض حفظ تقدمك على الجهاز ده (تصفح خاص أو مساحة ممتلئة). العب من نافذة عادية، وانسخ كود نسختك من تحت قبل ما تقفل الصفحة.</p></div>'
      : '';
    openModal('<h2>📊 إحصائياتك</h2>' + saveWarn + summarySec + rows + prSec + bRows + backupSec +
      '<div class="result-sub" style="text-align:center">تُحفظ النتائج على جهازك فقط</div>');
    const bkCopy = document.getElementById('bk-copy');
    if (bkCopy) {
      bkCopy.onclick = async () => {
        let code = '';
        try { code = await bkEncode(Store.data); }
        catch (e) { toast('تعذّر إنشاء النسخة'); return; }
        openModal('<h2>💾 كود نسختك</h2>' +
          '<div class="help-sec"><p style="font-size:.85rem;color:var(--muted);margin:0 0 8px">الكود ده فيه كل تقدمك (' +
            AR.toArDigits(code.length) + ' حرف). احفظه في ملاحظاتك أو ابعته لنفسك، وبعدين الصقه في الجهاز الجديد.</p>' +
          (code.indexOf('KLZ1.') === 0 ? '' :
            '<p style="font-size:.8rem;color:var(--muted);margin:0 0 8px">متصفحك مش بيدعم ضغط الكود، فطلع طويل — انسخه كله زي ما هو.</p>') +
          '<textarea id="bk-out" readonly dir="ltr" ' +
            'style="width:100%;min-height:110px;font-size:.7rem;line-height:1.5;padding:10px;border-radius:12px;' +
            'border:1px solid var(--line);background:var(--bg2);color:var(--text);font-family:monospace;word-break:break-all"></textarea>' +
          '<div class="btn-row" style="margin-top:10px">' +
            '<button class="btn" id="bk-copy2">' + ico('copy') + ' انسخ الكود</button>' +
            '<button class="btn ghost" id="bk-share">' + ico('share') + ' شاركه</button>' +
            '<button class="btn ghost" id="bk-close">إغلاق</button>' +
          '</div></div>');
        document.getElementById('bk-out').value = code;
        document.getElementById('bk-copy2').onclick = () => { copyText(code, 'نُسخ كود النسخة ✓ احفظه في مكان آمن'); BkNotice.mark(); };
        document.getElementById('bk-share').onclick = () => {
          BkNotice.mark();
          if (navigator.share) navigator.share({ title: 'كلمات اليوم — نسخة تقدمي', text: code }).catch(() => copyText(code, 'نُسخ كود النسخة ✓'));
          else copyText(code, 'نُسخ كود النسخة ✓');
        };
        document.getElementById('bk-close').onclick = () => closeModal();
      };
      document.getElementById('bk-restore').onclick = () => {
        openModal('<h2>💾 استعادة نسخة</h2>' +
          '<div class="help-sec"><p>الصق الكود اللي نسخته من جهازك القديم. الاستعادة بتحل محل التقدم الموجود على هذا الجهاز.</p>' +
          '<textarea id="bk-code" class="name-input" placeholder="الصق الكود كامل هنا" ' +
            'style="width:100%;min-height:120px;font-size:.8rem;line-height:1.6;padding:10px;border-radius:12px;' +
            'border:1px solid var(--line);background:var(--bg2);color:var(--text);font-family:inherit"></textarea>' +
          '<div class="btn-row"><button class="btn" id="bk-do">استعيد التقدم</button>' +
          '<button class="btn ghost" id="bk-cancel">إلغاء</button></div></div>');
        document.getElementById('bk-cancel').onclick = () => closeModal();
        document.getElementById('bk-do').onclick = async () => {
          const raw = (document.getElementById('bk-code').value || '').trim();
          const res = await bkDecode(raw);
          if (!res.ok) {
            const msg = res.why === 'cut'
              ? 'الكود ناقص أو اتغيّر حرف — انسخه تاني من الجهاز القديم كامل'
              : res.why === 'old'
                ? 'المتصفح ده مش بيدعم الكود المضغوط — افتح التطبيق على متصفح محدّث وجرّب تاني'
                : 'الكود غير صالح';
            toast(msg, res.why === 'old' ? 5200 : 3400);
            return;
          }
          Store.data = _saneDataK(res.data);
          Store.save();
          closeModal();
          toast('✓ استُعيدت نسختك — جاري التحديث', 2200);
          setTimeout(() => location.reload(), 1000);
        };
      };
    }
  },

  showHelp() {
    openModal('<h2>طريقة اللعب 🎮</h2>' +
      '<div class="help-sec"><h3>🟩 كلمة اليوم</h3><p>خمّن كلمة من خمسة حروف في ست محاولات. بعد كل محاولة تتلوّن الحروف: الأخضر حرف صحيح في مكانه، الأصفر حرف موجود في غير مكانه، والرمادي حرف غير موجود. الألف بكل صورها (أ إ آ) تُعامل كألف واحدة.</p></div>' +
      '<div class="help-sec"><h3>📖 من الوصف</h3><p>اقرأ تعريف الكلمة واخترها من أربعة خيارات. خمسة أسئلة يوميا، والفوز بثلاث إجابات صحيحة.</p></div>' +
      '<div class="help-sec"><h3>🧩 كوّن كلمات</h3><p>سبعة أحرف أمامك، كوّن منها أكبر عدد من الكلمات الصحيحة (ثلاثة أحرف فأكثر). كل حرف يُستخدم مرة واحدة في الكلمة الواحدة.</p></div>' +
      '<div class="help-sec"><h3>🔍 الحرف الناقص</h3><p>كلمة ينقصها حرف واحد. اختر الحرف الصحيح من أربعة خيارات. خمس جولات يوميا.</p></div>' +
      '<div class="help-sec"><h3>🪜 سلم الكلمات</h3><p>اصعد من كلمة البداية إلى كلمة الهدف: في كل خطوة غيّر حرفا واحدا فقط وكوّن كلمة صحيحة. كلما قلّت خطواتك زادت نقاطك.</p></div>' +
      '<div class="help-sec"><h3>🔥 السلسلة والأرشيف</h3><p>العب كل يوم لتحافظ على سلسلة انتصاراتك. من زر «الأرشيف» تلعب أياما فائتتك دون أن تؤثر على سلسلتك. شارك نتيجتك نصا مع أصدقائك من زر المشاركة.</p></div>' +
      '<div class="result-sub" style="text-align:center">تحدٍّ جديد كل يوم بعد منتصف الليل 🌙</div>');
  },

  showArchive() {
    const today = new Date();
    let y = today.getFullYear(), m = today.getMonth();
    const self = this;

    function draw() {
      const first = new Date(y, m, 1);
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      // الأسبوع يبدأ السبت في العرض
      const offset = (first.getDay() + 1) % 7;
      const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
      let grid = '';
      let monthPlayed = 0, monthPerfect = 0, monthScore = 0;
      ['س','ح','ن','ث','ر','خ','ج'].forEach(d => grid += '<div class="cal-day-name">' + d + '</div>');
      for (let i = 0; i < offset; i++) grid += '<div></div>';
      for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(y, m, d);
        const key = Daily.key(dt);
        const future = dt > today;
        const dayData = Store.data.days[key] || {};
        const played = GAMES.filter(g => dayData[g.id]).length;
        const wonAll = played === GAMES.length && GAMES.every(g => dayData[g.id].won);
        if (!future && played > 0) {
          monthPlayed++;
          if (wonAll) monthPerfect++;
          GAMES.forEach(g => { if (dayData[g.id]) monthScore += dayData[g.id].score || 0; });
        }
        const isToday = key === Daily.todayKey();
        let heat = '';
        if (!future && played > 0) heat = ' heat-' + Math.min(played, 5) + (wonAll ? ' perfect' : '');
        grid += '<button class="cal-day' + (isToday ? ' today' : '') + heat + '" data-key="' + key + '"' + (future ? ' disabled' : '') + '>' + AR.toArDigits(d) + (wonAll ? '<span class="perfect-star">★</span>' : '') + '</button>';
      }
      const summary = monthPlayed > 0
        ? '<div class="cal-summary">' +
          '<span>📅 لعبت <b>' + AR.toArDigits(monthPlayed) + '</b> ' + (monthPlayed === 1 ? 'يوم' : monthPlayed === 2 ? 'يومين' : monthPlayed <= 10 ? 'أيام' : 'يومًا') + '</span>' +
          '<span>★ مثالية <b>' + AR.toArDigits(monthPerfect) + '</b></span>' +
          '<span>⭐ <b>' + AR.toArDigits(monthScore) + '</b> نقطة</span>' +
          '</div>'
        : '';
      openModal(
        '<h2>🗓️ الأرشيف</h2>' +
        '<div class="cal-head">' +
          '<button id="cal-prev" aria-label="الشهر السابق">→</button>' +
          '<div class="cal-title">' + months[m] + ' ' + AR.toArDigits(y) + '</div>' +
          '<button id="cal-next" aria-label="الشهر التالي">←</button>' +
        '</div>' +
        '<div class="cal-grid">' + grid + '</div>' + summary +
        '<div class="result-sub" style="text-align:center;margin-top:8px">كلما اشتدّ خضار اليوم زاد عدد الألعاب التي لعبتها فيه — ★ فزت بها كلها</div>'
      );
      document.getElementById('cal-prev').onclick = () => { m--; if (m < 0) { m = 11; y--; } draw(); };
      const nextBtn = document.getElementById('cal-next');
      const isCur = y === today.getFullYear() && m === today.getMonth();
      if (isCur) nextBtn.disabled = true;
      nextBtn.onclick = () => { if (isCur) return; m++; if (m > 11) { m = 0; y++; } draw(); };
      document.querySelectorAll('.cal-day[data-key]').forEach(b => {
        b.onclick = () => {
          self.dateKey = b.dataset.key;
          self.renderDateLine();
          closeModal();
          self.open(self.active);
        };
      });
    }
    draw();
  },

  showWeekly() {
    // ملخص أسبوعي محلي: آخر ٧ أيام (اليوم + ٦ قبله) من نتائج الجهاز
    const rows = [];
    let totalScore = 0, totalWins = 0, totalPlayed = 0, bestDay = null;
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = Daily.key(d);
      const dayData = Store.data.days[key] || {};
      let score = 0, wins = 0, played = 0;
      GAMES.forEach(g => { const st = dayData[g.id]; if (st) { played++; score += st.score || 0; if (st.won) wins++; } });
      totalScore += score; totalWins += wins; totalPlayed += played;
      if (played > 0 && (!bestDay || score > bestDay.score)) bestDay = { key, score };
      rows.push({ key, score, wins, played, isToday: i === 0 });
    }
    const days = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
    const rowsHtml = rows.map(r => {
      const d = Daily.parse(r.key);
      const label = days[d.getDay()] + ' ' + AR.formatDate(d) + (r.isToday ? ' (اليوم)' : '');
      const val = r.played ? AR.toArDigits(r.score) + ' نقطة · ' + AR.toArDigits(r.wins) + '/' + AR.toArDigits(r.played) + ' فوز' : 'لم تلعب';
      return '<div class="stat-box"><div class="n">' + val + '</div><div class="l">' + label + '</div></div>';
    }).join('');
    openModal('<h2>🏆 ملخص الأسبوع</h2>' +
      '<div class="help-sec"><div class="stat-grid">' + rowsHtml + '</div></div>' +
      '<div class="help-sec"><div class="stat-grid">' +
        '<div class="stat-box"><div class="n">' + AR.toArDigits(totalScore) + '</div><div class="l">مجموع نقاط الأسبوع</div></div>' +
        '<div class="stat-box"><div class="n">' + AR.toArDigits(totalWins) + '/' + AR.toArDigits(totalPlayed) + '</div><div class="l">فوز/لعب</div></div>' +
        (bestDay ? '<div class="stat-box"><div class="n">' + AR.toArDigits(bestDay.score) + '</div><div class="l">أفضل يوم: ' + AR.formatDate(Daily.parse(bestDay.key)) + '</div></div>' : '') +
      '</div></div>' +
      '<div class="result-sub" style="text-align:center">تُحسب من نتائجك المحفوظة على جهازك فقط</div>');
  },

  shareAll() {
    const dateKey = this.dateKey;
    const day = Store.day(dateKey);
    const played = GAMES.filter(g => day[g.id]);
    if (played.length === 0) {
      // لاعب جديد: الزر لا يوبخه، بل يدعو صديقا للعبة
      const link = 'https://mohamedelsayed16399-bit.github.io/kalemat-alyoum-ar/';
      const inv = 'كلمات اليوم — خمس ألعاب كلمات عربية جديدة كل يوم، بلا تسجيل وتعمل بلا إنترنت.\nالعبها معايا: ' + link;
      openModal('<h2>📤 شارك اللعبة</h2>' +
        '<div class="help-sec"><p>لم تلعب اليوم بعد، فسيبعت لك رابط اللعبة بدل بطاقة النتيجة. العب لعبة واحدة وسيتحول هذا الزر إلى بطاقة نتيجتك.</p></div>' +
        '<div class="share-card">' + inv.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>') + '</div>' +
        '<div class="btn-row" style="margin-top:14px">' +
          '<button class="btn" id="sa-share">' + ico('share') + ' شارك الرابط</button>' +
          '<button class="btn ghost" id="sa-close">إغلاق</button>' +
        '</div>');
      document.getElementById('sa-share').onclick = () => shareOrCopy(inv);
      document.getElementById('sa-close').onclick = () => closeModal();
      return;
    }
    let text = 'كلمات اليوم 🌟 ' + AR.formatDate(Daily.parse(dateKey)) + '\n';
    let total = 0;
    GAMES.forEach(g => {
      const st = day[g.id];
      if (!st) { text += g.ico + ' ' + g.name + ': لم تُلعب\n'; return; }
      total += st.score || 0;
      if (g.id === 'wordle') {
        text += g.ico + ' كلمة اليوم: ' + (st.won ? AR.toArDigits(st.tries) + '/٦ ✅' : '✗/٦ ❌') + '\n';
        if (window.GameWordle && GameWordle.grid) {
          const lines = GameWordle.grid(dateKey);
          if (lines.length) text += lines.join('\n') + '\n';
        }
      }
      else if (g.id === 'define' || g.id === 'missing') text += g.ico + ' ' + g.name + ': ' + AR.toArDigits(st.correct) + '/٥ ' + AR.grade(st.correct / 5) + '\n';
      else if (g.id === 'ladder') text += g.ico + ' ' + g.name + ': ' + (st.won ? AR.toArDigits(st.moves) + ' خطوات (الأقل ' + AR.toArDigits(st.par) + ') ' + AR.grade(st.par / st.moves) : 'لم يصل ❌') + '\n';
      else text += g.ico + ' ' + g.name + ': ' + AR.toArDigits(st.found) + '/' + AR.toArDigits(st.target) + ' ' + AR.grade(st.found / st.target) + '\n';
    });
    text += '⭐ المجموع: ' + AR.toArDigits(total) + ' نقطة\n';
    if (Challenge.current && Challenge.current.d === dateKey) {
      const c = Challenge.current;
      text += '⚔️ أنا ' + AR.toArDigits(total) + ' نقطة ضد ' + c.n + ' (' + AR.toArDigits(c.t) + ') — ' +
        (total > c.t ? 'غلبته! 🏆' : total < c.t ? 'غلبني هذه المرة 😤' : 'تعادلنا! 🤝') + '\n';
    }
    const streaks = GAMES.map(g => Store.stats(g.id).streak).filter(s => s > 0);
    if (streaks.length) text += '🔥 أفضل سلسلة حالية: ' + AR.toArDigits(Math.max(...streaks)) + ' يوم\n';
    text += 'العب معي: https://mohamedelsayed16399-bit.github.io/kalemat-alyoum-ar/';
    const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    openModal('<h2>📋 بطاقة نتيجة اليوم</h2>' +
      '<div class="share-card">' + esc.replace(/\n/g, '<br>') + '</div>' +
      '<div class="btn-row" style="margin-top:14px">' +
        '<button class="btn" id="sa-share">' + ico('share') + ' شارك البطاقة</button>' +
        '<button class="btn ghost" id="sa-close">إغلاق</button>' +
      '</div>' +
      '<div class="challenge-box">' +
        '<b>⚔️ تحدَّ صديقا:</b> أرسل له رابطا يلعب فيه نفس يومك ويقارن نتيجته بك.' +
        '<div class="btn-row" style="margin-top:8px">' +
          '<input id="sa-name" class="name-input" maxlength="20" placeholder="اسمك (يظهر لصديقك)">' +
          '<button class="btn ghost" id="sa-challenge">إنشاء رابط التحدي</button>' +
        '</div>' +
      '</div>');
    document.getElementById('sa-share').onclick = () => shareOrCopy(text);
    document.getElementById('sa-close').onclick = () => closeModal();
    document.getElementById('sa-challenge').onclick = () => {
      const name = (document.getElementById('sa-name').value || '').trim() || 'صديقك';
      const link = 'https://mohamedelsayed16399-bit.github.io/kalemat-alyoum-ar/?ch=' + Challenge.make(name, total, dateKey);
      shareOrCopy('⚔️ أتحداك في كلمات اليوم!\nمجموعي ' + AR.toArDigits(total) + ' نقطة في يوم ' + AR.formatDate(Daily.parse(dateKey)) + '. هل تغلبني؟\n' + link);
    };
  }
};


// الجولة ٣٢ — شريط «فيه تحديث»: اللاعب هو اللي يقرر وقت التحديث
const Update = {
  worker: null,
  reloading: false,
  offer(worker) {
    this.worker = worker;
    if (document.getElementById('upd-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'upd-bar';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top) + 8px);left:50%;transform:translateX(-50%);' +
      'max-width:calc(100% - 24px);z-index:9998;display:flex;align-items:center;gap:10px;justify-content:space-between;' +
      'background:var(--card2);color:var(--text);border:1px solid var(--accent);border-radius:14px;' +
      'padding:8px 12px;box-shadow:0 8px 24px rgba(0,0,0,.35);font-size:.85rem;font-weight:700;white-space:nowrap';
    const txt = document.createElement('span');
    txt.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ' +
      'style="vertical-align:-2px;margin-inline-end:6px"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>' +
      'فيه تحديث جديد';
    const btn = document.createElement('button');
    btn.id = 'upd-go';
    btn.className = 'btn small';
    btn.style.cssText = 'min-height:44px;padding:0 16px;border-radius:12px;border:0;background:var(--accent);' +
      'color:#101826;font-weight:900;font-family:inherit;font-size:.9rem;cursor:pointer';
    btn.textContent = 'تحديث';
    btn.onclick = () => this.apply(btn);
    bar.appendChild(txt);
    bar.appendChild(btn);
    document.body.appendChild(bar);
  },
  apply(btn) {
    if (this.reloading) return;
    const w = this.worker;
    if (btn) { btn.disabled = true; btn.textContent = 'جارٍ التحديث…'; }
    if (!w || !navigator.serviceWorker.controller) { location.reload(); return; }
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (this.reloading) return;
      this.reloading = true;
      location.reload();
    });
    w.postMessage('SKIP_WAITING');
    // شبكة أمان: لو الإطار ما بعتش controllerchange
    setTimeout(() => { if (!this.reloading) { this.reloading = true; location.reload(); } }, 3000);
  }
};
window.Update = Update;


// الجولة ٣٤ — كود النسخة الاحتياطية: مضغوط (gzip) + بصمة تكشف أي حرف ناقص أو متغيّر
function bkSum(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 65521;
  return h.toString(36);
}
function bkB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 4096));
  return btoa(s);
}
function bkUnb64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function bkGzip(text) {
  const cs = new CompressionStream('gzip');
  const w = cs.writable.getWriter();
  w.write(new TextEncoder().encode(text));
  w.close();
  const buf = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(buf);
}
async function bkGunzip(bytes) {
  const ds = new DecompressionStream('gzip');
  const w = ds.writable.getWriter();
  w.write(bytes);
  w.close();
  return await new Response(ds.readable).text();
}
// KLZ1 = مضغوط، KLM1 = نص عادي (لو المتصفح لا يدعم الضغط)
async function bkEncode(data) {
  const json = JSON.stringify(data);
  let code;
  if (typeof CompressionStream !== 'undefined') {
    try {
      const b64 = bkB64(await bkGzip(json));
      code = 'KLZ1.' + b64 + '.' + bkSum(b64);
    } catch (e) { code = null; }
  }
  if (!code) {
    const b64 = btoa(unescape(encodeURIComponent(json)));
    code = 'KLM1.' + b64 + '.' + bkSum(b64);
  }
  return code;
}
// يرجع {ok:true, data} أو {ok:false, why:'bad'|'cut'}
async function bkDecode(raw) {
  const txt = String(raw || '').trim().replace(/\s+/g, '');
  let body = txt, zip = false;
  if (txt.indexOf('KLZ1.') === 0) { body = txt.slice(5); zip = true; }
  else if (txt.indexOf('KLM1.') === 0) body = txt.slice(5);
  const parts = body.split('.');
  const b64 = parts[0] || '';
  const sum = parts[1] || '';
  const prefixed = zip || txt.indexOf('KLM1.') === 0;
  // الجولة ٣٦ — كود مضغوط على متصفح لا يدعم فك الضغط: رسالة واضحة، مش «الكود ناقص»
  if (zip && typeof DecompressionStream === 'undefined') return { ok: false, why: 'old' };
  if (!b64) return { ok: false, why: prefixed ? 'cut' : 'bad' };
  if (sum && sum !== bkSum(b64)) return { ok: false, why: 'cut' };
  let json = null;
  try {
    if (zip) json = await bkGunzip(bkUnb64(b64));
    else json = decodeURIComponent(escape(atob(b64)));
  } catch (e) { return { ok: false, why: prefixed ? 'cut' : 'bad' }; }
  let obj = null;
  try { obj = JSON.parse(json); } catch (e) { return { ok: false, why: prefixed ? 'cut' : 'bad' }; }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, why: prefixed ? 'cut' : 'bad' };
  return { ok: true, data: obj };
}

window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());

// الجولة ٢٤ — تنبيه «سلسلتك في خطر» قبل أن تنكسر
const StreakNudge = {
  yesterday() { return Daily.key(new Date(Date.now() - 86400000)); },
  pick() {
    const yest = this.yesterday();
    const today = Store.data.days[Daily.todayKey()] || {};
    let best = null;
    GAMES.forEach(g => {
      const st = Store.stats(g.id);
      if (!st || st.streak < 2) return;      // سلسلة يوم واحد لا تستحق تنبيهًا
      if (st.lastWinDay !== yest) return;    // آخر فوز ليس أمس: السلسلة انكسرت بالفعل
      if (today[g.id]) return;               // لعب اليوم بالفعل
      if (!best || st.streak > best.streak) best = { id: g.id, name: g.name, ico: g.ico, streak: st.streak };
    });
    return best;
  },
  render() {
    const el = document.getElementById('streak-nudge');
    if (!el) return;
    const b = this.pick();
    const app = document.getElementById('app');
    if (!b) {
      el.classList.add('hidden');
      if (app) app.classList.remove('has-nudge');
      return;
    }
    el.innerHTML = '<span>' + b.ico + ' سلسلتك <b>' + AR.toArDigits(b.streak) + ' أيام</b> في ' + b.name + ' — العب اليوم قبل ما تنكسر</span>' +
      '<button class="btn small" id="nudge-go">العب الآن</button>';
    el.querySelector('#nudge-go').onclick = () => App.open(b.id);
    el.classList.remove('hidden');
    if (app) app.classList.add('has-nudge');
  }
};

// الجولة ٦٢ — نسخة احتياطية أسبوعية تلقائية + تنبيه لو النسخة عدّت ٧ أيام
const BkNotice = {
  KEY: 'kalemat-autobk-v1',
  WEEK: 7 * 24 * 60 * 60 * 1000,
  last() { return Number(Store.data.lastBk || 0); },
  mark() { Store.data.lastBk = Date.now(); Store.save(); try { this.render(); } catch (e) {} },
  hasData() {
    const days = Store.data.days || {};
    return Object.keys(days).some(k => { const d = days[k]; return d && GAMES.some(g => d[g.id]); });
  },
  due() { return this.hasData() && (Date.now() - this.last() > this.WEEK); },
  render() {
    const el = document.getElementById('bk-nudge');
    if (!el) return;
    const app = document.getElementById('app');
    if (!this.due()) {
      el.classList.add('hidden');
      try { window.dispatchEvent(new Event('resize')); } catch (e) {}
      return;
    }
    const days = Math.floor((Date.now() - this.last()) / 86400000);
    el.innerHTML = '<span><svg class="ic" aria-hidden="true"><use href="#i-download"/></svg> ' + (this.last() ? 'مرّ ' + AR.toArDigits(days) + ' يوم' : 'لسه') +
      ' من غير نسخة احتياطية — تقدّمك على الجهاز ده وحده</span>' +
      '<button class="btn small" id="bk-go">انسخ نسختي</button>';
    el.querySelector('#bk-go').onclick = () => App.showStats();
    el.classList.remove('hidden');
    // إعادة ضبط مقاس اللوحة بعد ما الشريط ظهر
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
  },
  boot() {
    try {
      const raw = localStorage.getItem(this.KEY);
      const prev = raw ? JSON.parse(raw) : null;
      if (!prev || Date.now() - (prev.at || 0) > this.WEEK) {
        setTimeout(() => {
          bkEncode(Store.data).then(code => {
            try { localStorage.setItem(this.KEY, JSON.stringify({ at: Date.now(), code: code })); } catch (e) {}
          }).catch(() => {});
        }, 4000);
      }
    } catch (e) {}
    setTimeout(() => { try { this.render(); } catch (e) {} }, 1200);
  }
};

// الجولة ٢٣ — تذكير يومي بوقت يختاره اللاعب
const Reminder = {
  get() {
    if (!Store.data.reminder) Store.data.reminder = { on: false, time: '20:00', lastShown: null };
    return Store.data.reminder;
  },
  save() { Store.save(); },
  supported() { return typeof Notification !== 'undefined'; },
  perm() { return this.supported() ? Notification.permission : 'unsupported'; },
  mins(t) {
    const p = String(t || '20:00').split(':');
    return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
  },
  nowMins() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); },
  paint() {
    const b = document.getElementById('btn-remind');
    if (!b) return;
    const on = this.get().on;
    b.innerHTML = on ? ico('bell') : ico('clock');
    b.title = on ? 'التذكير اليومي مفعّل — ' + this.get().time : 'تذكير يومي';
    b.classList.toggle('on', !!on);
  },
  due() {
    const r = this.get();
    return !!r.on && r.lastShown !== Daily.todayKey() && this.nowMins() >= this.mins(r.time);
  },
  async notify(title, body) {
    try {
      if (this.supported() && Notification.permission === 'granted') {
        const reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null;
        if (reg && reg.showNotification) {
          await reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'kalemat-daily' });
          return 'system';
        }
        new Notification(title, { body, icon: 'icon-192.png' });
        return 'system';
      }
    } catch (e) {}
    toast('⏰ ' + body, 5000);
    return 'inapp';
  },
  async fire() {
    const r = this.get();
    r.lastShown = Daily.todayKey();
    this.save();
    await this.notify('كلمات اليوم', 'وقت لعبتك اليومية — حافظ على سلسلتك 🔥');
  },
  boot() {
    const r = this.get();
    if (!r.on) return;
    if (this.due()) { setTimeout(() => this.fire(), 1600); return; }
    const left = this.mins(r.time) - this.nowMins();
    if (left > 0 && left < 24 * 60) setTimeout(() => this.fire(), left * 60000);
  },
  open() {
    const r = this.get();
    const perm = this.perm();
    const permTxt = perm === 'granted' ? 'مسموح ✓' : (perm === 'denied' ? 'مرفوض من إعدادات المتصفح' : (perm === 'unsupported' ? 'هذا المتصفح لا يدعم الإشعارات' : 'لم يُطلب بعد'));
    openModal(
      '<h2>⏰ تذكير يومي</h2>' +
      '<div class="help-sec">' +
        '<p>اختر الوقت الذي تحب أن نذكّرك فيه بلعبة اليوم.</p>' +
        '<div class="rem-row"><label for="rm-time">الوقت</label>' +
        '<input type="time" id="rm-time" value="' + r.time + '"></div>' +
        '<div class="btn-row">' +
          '<button class="btn" id="rm-save">' + (r.on ? 'حدّث التذكير' : 'فعّل التذكير') + '</button>' +
          (r.on ? '<button class="btn ghost small" id="rm-off">إيقاف</button>' : '') +
        '</div>' +
        '<div class="result-sub" style="margin-top:10px">حالة الإذن: ' + permTxt + '</div>' +
      '</div>' +
      '<div class="rem-note">التنبيه يوصلك والتطبيق مفتوح أو مستخدم حديثا على هذا الجهاز. لو قفلت المتصفح تماما مش هيوصلك تنبيه — الموقع مش قادر يصحّي متصفحا مقفولا. لو حابب تذكيرا مضمونا، ثبّت اللعبة على شاشتك وافتحها في وقتك.</div>'
    );
    document.getElementById('rm-save').onclick = () => {
      const t = document.getElementById('rm-time').value || '20:00';
      const rec = this.get();
      rec.time = t;
      rec.on = true;
      // الجولة ٥٠ — الحفظ قبل طلب الإذن: لو المتصفح ما ردّش على نافذة الإذن، التذكير يفضل محفوظ
      this.save();
      this.paint();
      closeModal();
      toast(this.perm() === 'granted' ? '✓ التذكير مضبوط على ' + t : '✓ حُفظ الوقت — التنبيه يظهر داخل الصفحة', 2800);
      this.boot();
      if (this.supported() && Notification.permission === 'default') {
        try { Notification.requestPermission().then(() => this.paint()).catch(() => {}); } catch (e) {}
      }
    };
    const off = document.getElementById('rm-off');
    if (off) off.onclick = () => { this.get().on = false; this.save(); this.paint(); closeModal(); toast('أُوقف التذكير'); };
  }
};

// الجولة ٢٣ — زر تثبيت التطبيق على الجهاز
const Install = {
  deferred: null,
  standalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  },
  ios() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  },
  init() {
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.deferred = e; });
    window.addEventListener('appinstalled', () => { this.deferred = null; toast('✓ التطبيق مثبّت على جهازك'); });
    const b = document.getElementById('btn-install');
    if (b && this.standalone()) b.style.display = 'none';
  },
  async run() {
    if (this.standalone()) {
      openModal('<h2>📥 التطبيق مثبّت</h2><div class="help-sec"><p>كلمات اليوم مثبّت بالفعل على جهازك، ويعمل بلا إنترنت.</p></div>');
      return;
    }
    if (this.deferred) {
      const ev = this.deferred;
      this.deferred = null;
      ev.prompt();
      if (ev.userChoice && ev.userChoice.then) ev.userChoice.then(() => {}).catch(() => {});
      return;
    }
    if (this.ios()) {
      openModal('<h2>📥 ثبّت كلمات اليوم</h2><div class="help-sec"><p>على سفاري: اضغط زر المشاركة <b>⤴️</b> أسفل الشاشة، ثم اختر <b>«إضافة إلى الشاشة الرئيسية»</b>.</p><p>بعدها تفتح اللعبة من أيقونة على شاشتك وتعمل بلا إنترنت.</p></div>');
      return;
    }
    openModal('<h2>📥 ثبّت كلمات اليوم</h2><div class="help-sec"><p>من قائمة المتصفح <b>⋮</b> اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.</p><p>بعدها تفتح اللعبة من أيقونة على شاشتك وتعمل بلا إنترنت.</p></div>');
  }
};

// الجولة 7 — إظهار الأوسمة الجديدة
window.onGameResult = function (gameId, dateKey, won, extra) {
  const fresh = checkNewBadges(gameId, dateKey, won, extra || {});
  if (!fresh.length) return;
  setTimeout(() => {
    FX.celebrate();
    openModal('<h2>🏅 إنجاز جديد!</h2>' +
      fresh.map(b =>
        '<div class="badge-unlock">' +
          '<div class="b-ico">' + b.ico + '</div>' +
          '<div><div class="b-name">' + b.name + '</div>' +
          '<div class="b-desc">' + b.desc + '</div></div>' +
        '</div>').join('') +
      '<div class="btn-row" style="margin-top:14px"><button class="btn" id="bd-ok">رائع!</button></div>');
    document.getElementById('bd-ok').onclick = () => closeModal();
  }, 1600);
};
