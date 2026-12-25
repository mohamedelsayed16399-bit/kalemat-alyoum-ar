// من الوصف — ٥ تعريفات يوميا، اختر الكلمة الصحيحة من ٤ خيارات.
(function () {
  const ID = 'define';
  const ROUNDS = 5;

  function poolFor(dateKey) {
    // التعريفات الإضافية تدخل من تاريخ إصلاح المنطق، فلا يتغيّر لغز يوم سبق لعبه
    if (typeof DEFS_DAILY === 'undefined' || !DEFS_DAILY.length || !Daily.isLogicFix(dateKey)) return DEFS;
    const seen = new Set(DEFS.map(q => AR.norm(q.w)));
    const add = DEFS_DAILY.filter(q => q && q.w && q.d && !seen.has(AR.norm(q.w)));
    return add.length ? DEFS.concat(add) : DEFS;
  }

  function questionsFor(dateKey) {
    const rnd = Daily.rng(dateKey, 2);
    const pool = poolFor(dateKey);
    const idx = pool.map((_, i) => i);
    // خلط فيشر-ياتس
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    const chosen = idx.slice(0, ROUNDS).map(i => pool[i]);
    const fairLen = Daily.isLogicFix(dateKey);
    return chosen.map(q => {
      const opts = new Set([q.w]);
      let guard = 0;
      while (opts.size < 4 && guard++ < 400) {
        const d = pool[Math.floor(rnd() * pool.length)].w;
        // من تاريخ الإصلاح: الخيارات بنفس طول الإجابة، فلا تُستبعد بالطول
        if (fairLen && guard < 200 && AR.len(d) !== AR.len(q.w)) continue;
        if (AR.len(d) === AR.len(q.w) || rnd() < 0.4) opts.add(d);
      }
      while (opts.size < 4) opts.add(pool[Math.floor(rnd() * pool.length)].w);
      const arr = [...opts];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return { def: q.d, answer: q.w, options: arr };
    });
  }

  function render(area, dateKey, isArchive) {
    const qs = questionsFor(dateKey);
    const day = Store.day(dateKey);
    const done = day[ID];
    let i = 0, score = 0;
    const marks = [];

    // استئناف جولة لم تكتمل: لو أغلق اللاعب التطبيق في منتصف الأسئلة يكمل من حيث توقف
    const pkey = ID + 'p';
    const saved = day[pkey];
    if (!done && saved && Array.isArray(saved.marks) && saved.marks.length > 0 && saved.marks.length < ROUNDS) {
      saved.marks.forEach(m => marks.push(!!m));
      i = marks.length;
      score = marks.filter(Boolean).length;
    }

    function dots() {
      let h = '<div class="q-progress">';
      for (let k = 0; k < ROUNDS; k++) {
        let c = 'q-dot';
        if (k < marks.length) c += marks[k] ? ' done' : ' miss';
        else if (k === i) c += ' now';
        h += '<div class="' + c + '"></div>';
      }
      return h + '</div>';
    }

    function ask() {
      const q = qs[i];
      area.innerHTML =
        '<div class="panel">' +
          '<h2>من الوصف ' + ico('book') + ' <span class="streak-pill">' + ico('flame') + ' ' + AR.toArDigits(Store.stats(ID).streak) + '</span></h2>' +
          '<div class="sub">اقرأ التعريف واختر الكلمة الصحيحة — السؤال ' + AR.toArDigits(i + 1) + ' من ' + AR.toArDigits(ROUNDS) + '</div>' +
          dots() +
          '<div class="def-text">' + q.def + '</div>' +
          '<div class="options" id="opts"></div>' +
          '<div class="practice-link">' +
            '<button class="btn ghost small" id="d-hint"' + (day[ID + 'h'] ? ' disabled' : '') + '>' + ico('bulb') + ' ٥٠/٥٠ — مرة واحدة</button> ' +
            '<button class="btn ghost small" id="d-practice">' + ico('target') + ' وضع التدريب</button>' +
          '</div>' +
        '</div>';
      area.querySelector('#d-practice').onclick = () => practice(area, dateKey);
      const box = area.querySelector('#opts');
      q.options.forEach(opt => {
        const b = document.createElement('button');
        b.className = 'opt';
        b.textContent = opt;
        b.onclick = () => answer(b, opt);
        box.appendChild(b);
      });
      // وسيلة مساعدة ٥٠/٥٠: تحذف إجابتين خاطئتين، مرة واحدة في اليوم
      const hintBtn = area.querySelector('#d-hint');
      hintBtn.onclick = () => {
        if (day[ID + 'h']) return;
        const wrong = [...box.querySelectorAll('.opt')].filter(b => b.textContent !== q.answer && !b.disabled);
        if (wrong.length < 2) return;
        day[ID + 'h'] = true;
        Store.save();
        hintBtn.disabled = true;
        for (let k = wrong.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [wrong[k], wrong[j]] = [wrong[j], wrong[k]]; }
        wrong.slice(0, 2).forEach(b => { b.disabled = true; b.classList.add('dim'); });
        toast('💡 حذفنا إجابتين خاطئتين');
        Sfx.play('good');
      };
    }

    function answer(btn, opt) {
      const q = qs[i];
      const right = opt === q.answer;
      marks.push(right);
      day[pkey] = { marks: marks.slice() };
      Store.save();
      if (right) { score++; Sfx.play('good'); } else Sfx.play('bad');
      area.querySelectorAll('.opt').forEach(b => {
        b.disabled = true;
        if (b.textContent === q.answer) b.classList.add('right');
        else if (b === btn) b.classList.add('wrong');
        else b.classList.add('dim');
      });
      setTimeout(() => {
        i++;
        if (i < ROUNDS) ask();
        else finish();
      }, right ? 700 : 1400);
    }

    function finish() {
      const won = score >= 3;
      if (!done) { Sfx.play(won ? 'win' : 'lose'); if (won) FX.celebrate(); }
      delete day[pkey];
      recordResult(ID, dateKey, won, score, { correct: score, of: ROUNDS });
      area.innerHTML =
        '<div class="panel">' +
          '<h2>من الوصف ' + ico('book') + '</h2>' +
          '<div class="result-emoji">' + ico(won ? 'trophy' : 'book') + '</div>' +
          '<div class="result-title">' + AR.toArDigits(score) + ' من ' + AR.toArDigits(ROUNDS) + ' إجابات صحيحة</div>' +
          '<div class="result-sub">' + AR.grade(score / ROUNDS) + ' — ' + (score === 5 ? 'علامة كاملة! قاموس يمشي على الأرض 🧠' : won ? 'نتيجة طيبة!' : 'راجع التعريفات وحاول غدا') + '</div>' +
          '<div style="text-align:right;margin-top:12px">' +
            qs.map((q, k) =>
              '<div style="padding:8px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;background:var(--bg2)">' +
              '<b style="color:' + (marks[k] ? 'var(--green)' : 'var(--red)') + '">' + q.answer + '</b>' +
              ' — <span style="color:var(--muted);font-size:.85rem">' + q.def + '</span></div>'
            ).join('') +
          '</div>' +
          '<div class="btn-row">' +
            '<button class="btn" id="d-share">' + ico('share') + ' شارك النتيجة</button>' +
            '<button class="btn ghost" id="d-next">اللعبة التالية ←</button>' +
            '<button class="btn ghost" id="d-practice2">' + ico('target') + ' تدريب</button>' +
          '</div>' +
        '</div>';
      area.querySelector('#d-practice2').onclick = () => practice(area, dateKey);
      area.querySelector('#d-share').onclick = () => shareOrCopy(shareText(dateKey));
      area.querySelector('#d-next').onclick = () => App.nextGame(ID);
      App.refreshTabs();
    }

    if (done) { score = done.correct; marks.length = 0; qs.forEach((q, k) => marks[k] = true); i = ROUNDS; finish(); }
    else ask();
  }

  function shareText(dateKey) {
    const done = Store.day(dateKey)[ID];
    return 'كلمات اليوم | من الوصف 📖\n' + AR.formatDate(Daily.parse(dateKey)) + '\nأجبت على ' +
      AR.toArDigits(done.correct) + '/٥ صح\nhttps://mohamedelsayed16399-bit.github.io/kalemat-alyoum-ar/';
  }

  // أسئلة التدريب: من القائمة الإضافية أولا حتى لا يرى اللاعب مقدما كلمات ألغاز الأيام القادمة
  function practiceDefs() {
    if (typeof DEFS_EXTRA === 'undefined' || !DEFS_EXTRA || !DEFS_EXTRA.length) return DEFS;
    const clean = DEFS_EXTRA.filter(q => q && q.w && q.d && !DEFS.some(x => AR.norm(x.w) === AR.norm(q.w)));
    return clean.length >= ROUNDS * 3 ? clean : DEFS;
  }

  // وضع التدريب: أسئلة عشوائية بلا حدود، لا تمس نتيجة اليوم ولا السلسلة
  function practice(area, dateKey) {
    if (!Store.data.practiceGames) Store.data.practiceGames = {};
    const pr = Store.data.practiceGames[ID] = Store.data.practiceGames[ID] || { p: 0, w: 0 };
    let qs = [], i = 0, score = 0;
    const marks = [];

    function pickQs() {
      const src = practiceDefs();
      const idx = src.map((_, k) => k);
      for (let k = idx.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [idx[k], idx[j]] = [idx[j], idx[k]];
      }
      return idx.slice(0, ROUNDS).map(di => {
        const q = src[di];
        const opts = new Set([q.w]);
        while (opts.size < 4) {
          const d = src[Math.floor(Math.random() * src.length)].w;
          if (AR.len(d) === AR.len(q.w) || Math.random() < 0.4) opts.add(d);
        }
        const arr = [...opts];
        for (let k = arr.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          [arr[k], arr[j]] = [arr[j], arr[k]];
        }
        return { def: q.d, answer: q.w, options: arr };
      });
    }

    function dots() {
      let h = '<div class="q-progress">';
      for (let k = 0; k < ROUNDS; k++) {
        let c = 'q-dot';
        if (k < marks.length) c += marks[k] ? ' done' : ' miss';
        else if (k === i) c += ' now';
        h += '<div class="' + c + '"></div>';
      }
      return h + '</div>';
    }

    function ask() {
      const q = qs[i];
      area.innerHTML =
        '<div class="panel">' +
          '<h2>التدريب: من الوصف ' + ico('target') + '</h2>' +
          '<div class="sub">أسئلة عشوائية بلا تأثير على سلسلتك — السؤال ' + AR.toArDigits(i + 1) + ' من ' + AR.toArDigits(ROUNDS) + '</div>' +
          dots() +
          '<div class="def-text">' + q.def + '</div>' +
          '<div class="options" id="opts"></div>' +
          '<div class="practice-link"><button class="btn ghost small" id="dp-back">العودة للعبة اليوم ←</button></div>' +
        '</div>';
      area.querySelector('#dp-back').onclick = () => render(area, dateKey, false);
      const box = area.querySelector('#opts');
      q.options.forEach(opt => {
        const b = document.createElement('button');
        b.className = 'opt';
        b.textContent = opt;
        b.onclick = () => answer(b, opt);
        box.appendChild(b);
      });
    }

    function answer(btn, opt) {
      const q = qs[i];
      const right = opt === q.answer;
      marks.push(right);
      if (right) { score++; Sfx.play('good'); } else Sfx.play('bad');
      area.querySelectorAll('.opt').forEach(b => {
        b.disabled = true;
        if (b.textContent === q.answer) b.classList.add('right');
        else if (b === btn) b.classList.add('wrong');
        else b.classList.add('dim');
      });
      setTimeout(() => {
        i++;
        if (i < ROUNDS) ask();
        else finish();
      }, right ? 700 : 1400);
    }

    function finish() {
      const won = score >= 3;
      pr.p++;
      if (won) pr.w++;
      Store.save();
      Sfx.play(won ? 'win' : 'lose');
      if (won) FX.celebrate();
      area.innerHTML =
        '<div class="panel">' +
          '<h2>التدريب: من الوصف ' + ico('target') + '</h2>' +
          '<div class="result-emoji">' + ico(won ? 'trophy' : 'book') + '</div>' +
          '<div class="result-title">' + AR.toArDigits(score) + ' من ' + AR.toArDigits(ROUNDS) + ' إجابات صحيحة</div>' +
          '<div class="result-sub">رصيدك في التدريب: ' + AR.toArDigits(pr.w) + ' فوز من ' + AR.toArDigits(pr.p) + ' جولة</div>' +
          '<div style="text-align:right;margin-top:12px">' +
            qs.map((q, k) =>
              '<div style="padding:8px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;background:var(--bg2)">' +
              '<b style="color:' + (marks[k] ? 'var(--green)' : 'var(--red)') + '">' + q.answer + '</b>' +
              ' — <span style="color:var(--muted);font-size:.85rem">' + q.def + '</span></div>'
            ).join('') +
          '</div>' +
          '<div class="btn-row">' +
            '<button class="btn" id="dp-again">' + ico('refresh') + ' جولة جديدة</button>' +
            '<button class="btn ghost" id="dp-back2">لعبة اليوم ←</button>' +
          '</div>' +
        '</div>';
      area.querySelector('#dp-again').onclick = () => { qs = pickQs(); i = 0; score = 0; marks.length = 0; ask(); };
      area.querySelector('#dp-back2').onclick = () => render(area, dateKey, false);
    }

    qs = pickQs();
    i = 0; score = 0; marks.length = 0;
    ask();
  }

  window.GameDefine = { id: ID, render, shareText, practice };
})();
