// الحرف الناقص — كلمة ينقصها حرف واحد، اختر الحرف الصحيح من ٤ خيارات. ٥ جولات.
(function () {
  const ID = 'missing';
  const ROUNDS = 5;
  const POOL = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';

  function questionsFor(dateKey) {
    const rnd = Daily.rng(dateKey, 4);
    const words = (Dict.byLen[4] || []).concat(Dict.byLen[5] || [], Dict.byLen[6] || []);
    const picked = new Set();
    const qs = [];
    let guard = 0;
    while (qs.length < ROUNDS && guard++ < 500) {
      const w = words[Math.floor(rnd() * words.length)];
      if (picked.has(w)) continue;
      picked.add(w);
      const letters = AR.letters(w);
      const pos = Math.floor(rnd() * letters.length);
      const missing = letters[pos];
      const opts = new Set([missing]);
      let g2 = 0;
      // عدل حقيقي: ما ينفعش يكون فيه حرف تانى بيكوّن كلمة صحيحة، وإلا
      // اللاعب يختار إجابة صح ويتحسب غلط (كان بيحصل في ٤٪ من الأسئلة).
      // من تاريخ إصلاح المنطق، حتى لا يتغيّر لغز يوم سبق لعبه.
      const fair = Daily.isLogicFix(dateKey);
      while (opts.size < 4 && g2++ < 100) {
        const c = POOL[Math.floor(rnd() * POOL.length)];
        if (c === missing) continue;
        if (fair) {
          const alt = letters.slice(0, pos).join('') + c + letters.slice(pos + 1).join('');
          if (Dict.has(AR.norm(alt))) continue;
        }
        opts.add(c);
      }
      const arr = [...opts].sort(() => rnd() - 0.5);
      qs.push({ word: w, pos, missing, options: arr });
    }
    return qs;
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
      const letters = AR.letters(q.word);
      area.innerHTML =
        '<div class="panel">' +
          '<h2>الحرف الناقص ' + ico('search') + ' <span class="streak-pill">' + ico('flame') + ' ' + AR.toArDigits(Store.stats(ID).streak) + '</span></h2>' +
          '<div class="sub">أكمل الكلمة بالحرف المناسب — الجولة ' + AR.toArDigits(i + 1) + ' من ' + AR.toArDigits(ROUNDS) + '</div>' +
          dots() +
          '<div class="missing-word">' +
            letters.map((ch, k) =>
              '<div class="m-letter' + (k === q.pos ? ' blank' : '') + '">' + (k === q.pos ? '؟' : ch) + '</div>'
            ).join('') +
          '</div>' +
          '<div class="options" id="opts"></div>' +
          '<div class="practice-link">' +
            '<button class="btn ghost small" id="m-hint"' + (day[ID + 'h'] ? ' disabled' : '') + '>' + ico('bulb') + ' ٥٠/٥٠ — مرة واحدة</button> ' +
            '<button class="btn ghost small" id="m-practice">' + ico('target') + ' وضع التدريب</button>' +
          '</div>' +
        '</div>';
      area.querySelector('#m-practice').onclick = () => practice(area, dateKey);
      const box = area.querySelector('#opts');
      q.options.forEach(opt => {
        const b = document.createElement('button');
        b.className = 'opt';
        b.textContent = opt;
        b.style.fontSize = '1.5rem';
        b.onclick = () => answer(b, opt);
        box.appendChild(b);
      });
      // وسيلة مساعدة ٥٠/٥٠: تحذف حرفين خاطئين، مرة واحدة في اليوم
      const hintBtn = area.querySelector('#m-hint');
      hintBtn.onclick = () => {
        if (day[ID + 'h']) return;
        const wrong = [...box.querySelectorAll('.opt')].filter(b => b.textContent !== q.missing && !b.disabled);
        if (wrong.length < 2) return;
        day[ID + 'h'] = true;
        Store.save();
        hintBtn.disabled = true;
        for (let k = wrong.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [wrong[k], wrong[j]] = [wrong[j], wrong[k]]; }
        wrong.slice(0, 2).forEach(b => { b.disabled = true; b.classList.add('dim'); });
        toast('💡 حذفنا حرفين خاطئين');
        Sfx.play('good');
      };
    }

    function answer(btn, opt) {
      const q = qs[i];
      const right = opt === q.missing;
      marks.push(right);
      day[pkey] = { marks: marks.slice() };
      Store.save();
      if (right) { score++; Sfx.play('good'); } else Sfx.play('bad');
      // اكشف الكلمة كاملة
      const tiles = area.querySelectorAll('.m-letter');
      tiles[q.pos].textContent = q.missing;
      tiles[q.pos].classList.remove('blank');
      tiles[q.pos].classList.add(right ? 'fixed-correct' : 'fixed-correct');
      tiles[q.pos].style.background = right ? 'var(--green)' : 'var(--red)';
      tiles[q.pos].style.borderColor = right ? 'var(--green)' : 'var(--red)';
      area.querySelectorAll('.opt').forEach(b => {
        b.disabled = true;
        if (b.textContent === q.missing) b.classList.add('right');
        else if (b === btn) b.classList.add('wrong');
        else b.classList.add('dim');
      });
      setTimeout(() => {
        i++;
        if (i < ROUNDS) ask();
        else finish();
      }, right ? 750 : 1500);
    }

    function finish() {
      const won = score >= 3;
      if (!done) { Sfx.play(won ? 'win' : 'lose'); if (won) FX.celebrate(); }
      delete day[pkey];
      recordResult(ID, dateKey, won, score, { correct: score, of: ROUNDS });
      area.innerHTML =
        '<div class="panel">' +
          '<h2>الحرف الناقص 🔍</h2>' +
          '<div class="result-emoji">' + ico(won ? 'trophy' : 'search') + '</div>' +
          '<div class="result-title">' + AR.toArDigits(score) + ' من ' + AR.toArDigits(ROUNDS) + ' صحيحة</div>' +
          '<div class="result-sub">' + AR.grade(score / ROUNDS) + ' — ' + (score === 5 ? 'عين صقر! ما فاتك حرف 🦅' : won ? 'أداء قوي!' : 'تدرّب أكثر وستتحسن') + '</div>' +
          '<div style="margin-top:12px;text-align:center;font-size:1.15rem;font-weight:800;line-height:2.2">' +
            qs.map((q, k) =>
              '<span style="color:' + (marks[k] ? 'var(--green)' : 'var(--red)') + ';margin:0 8px">' + q.word + '</span>'
            ).join('') +
          '</div>' +
          '<div class="btn-row">' +
            '<button class="btn" id="m-share">' + ico('share') + ' شارك النتيجة</button>' +
            '<button class="btn ghost" id="m-next">اللعبة التالية ←</button>' +
            '<button class="btn ghost" id="m-practice2">' + ico('target') + ' تدريب</button>' +
          '</div>' +
        '</div>';
      area.querySelector('#m-practice2').onclick = () => practice(area, dateKey);
      area.querySelector('#m-share').onclick = () => shareOrCopy(shareText(dateKey));
      area.querySelector('#m-next').onclick = () => App.nextGame(ID);
      App.refreshTabs();
    }

    if (done) { score = done.correct; marks.length = 0; qs.forEach((q, k) => marks[k] = true); i = ROUNDS; finish(); }
    else ask();
  }

  function shareText(dateKey) {
    const done = Store.day(dateKey)[ID];
    return 'كلمات اليوم | الحرف الناقص 🔍\n' + AR.formatDate(Daily.parse(dateKey)) + '\n' +
      AR.toArDigits(done.correct) + '/٥ صحيحة\nhttps://mohamedelsayed16399-bit.github.io/kalemat-alyoum-ar/';
  }

  // كلمات التدريب: من القائمة الإضافية أولا حتى لا يرى اللاعب مقدما كلمات ألغاز الأيام القادمة
  function practiceWords() {
    const base = (Dict.byLen[4] || []).concat(Dict.byLen[5] || [], Dict.byLen[6] || []);
    if (typeof MISSING_EXTRA === 'undefined' || !MISSING_EXTRA || !MISSING_EXTRA.length) return base;
    const clean = MISSING_EXTRA.map(AR.norm).filter(w => {
      const l = AR.len(w);
      return l >= 4 && l <= 6 && !(Dict.byLen[l] || []).includes(w);
    });
    return clean.length >= ROUNDS * 4 ? clean : base;
  }

  // وضع التدريب: كلمات عشوائية بلا حدود، لا تمس نتيجة اليوم ولا السلسلة
  function practice(area, dateKey) {
    if (!Store.data.practiceGames) Store.data.practiceGames = {};
    const pr = Store.data.practiceGames[ID] = Store.data.practiceGames[ID] || { p: 0, w: 0 };
    const words = practiceWords();
    let qs = [], i = 0, score = 0;
    const marks = [];

    function pickQs() {
      const picked = new Set();
      const out = [];
      let guard = 0;
      while (out.length < ROUNDS && guard++ < 500) {
        const w = words[Math.floor(Math.random() * words.length)];
        if (picked.has(w)) continue;
        picked.add(w);
        const letters = AR.letters(w);
        const pos = Math.floor(Math.random() * letters.length);
        const missing = letters[pos];
        const opts = new Set([missing]);
        let g2 = 0;
        while (opts.size < 4 && g2++ < 100) {
          const c = POOL[Math.floor(Math.random() * POOL.length)];
          if (c === missing) continue;
          const alt = letters.slice(0, pos).join('') + c + letters.slice(pos + 1).join('');
          if (Dict.has(AR.norm(alt))) continue;
          opts.add(c);
        }
        out.push({ word: w, pos, missing, options: [...opts].sort(() => Math.random() - 0.5) });
      }
      return out;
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
      const letters = AR.letters(q.word);
      area.innerHTML =
        '<div class="panel">' +
          '<h2>التدريب: الحرف الناقص ' + ico('target') + '</h2>' +
          '<div class="sub">كلمات عشوائية بلا تأثير على سلسلتك — الجولة ' + AR.toArDigits(i + 1) + ' من ' + AR.toArDigits(ROUNDS) + '</div>' +
          dots() +
          '<div class="missing-word">' +
            letters.map((ch, k) =>
              '<div class="m-letter' + (k === q.pos ? ' blank' : '') + '">' + (k === q.pos ? '؟' : ch) + '</div>'
            ).join('') +
          '</div>' +
          '<div class="options" id="opts"></div>' +
          '<div class="practice-link"><button class="btn ghost small" id="mp-back">العودة للعبة اليوم ←</button></div>' +
        '</div>';
      area.querySelector('#mp-back').onclick = () => render(area, dateKey, false);
      const box = area.querySelector('#opts');
      q.options.forEach(opt => {
        const b = document.createElement('button');
        b.className = 'opt';
        b.textContent = opt;
        b.style.fontSize = '1.5rem';
        b.onclick = () => answer(b, opt);
        box.appendChild(b);
      });
    }

    function answer(btn, opt) {
      const q = qs[i];
      const right = opt === q.missing;
      marks.push(right);
      if (right) { score++; Sfx.play('good'); } else Sfx.play('bad');
      const tiles = area.querySelectorAll('.m-letter');
      tiles[q.pos].textContent = q.missing;
      tiles[q.pos].classList.remove('blank');
      tiles[q.pos].style.background = right ? 'var(--green)' : 'var(--red)';
      tiles[q.pos].style.borderColor = right ? 'var(--green)' : 'var(--red)';
      area.querySelectorAll('.opt').forEach(b => {
        b.disabled = true;
        if (b.textContent === q.missing) b.classList.add('right');
        else if (b === btn) b.classList.add('wrong');
        else b.classList.add('dim');
      });
      setTimeout(() => {
        i++;
        if (i < ROUNDS) ask();
        else finish();
      }, right ? 750 : 1500);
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
          '<h2>التدريب: الحرف الناقص ' + ico('target') + '</h2>' +
          '<div class="result-emoji">' + ico(won ? 'trophy' : 'search') + '</div>' +
          '<div class="result-title">' + AR.toArDigits(score) + ' من ' + AR.toArDigits(ROUNDS) + ' صحيحة</div>' +
          '<div class="result-sub">رصيدك في التدريب: ' + AR.toArDigits(pr.w) + ' فوز من ' + AR.toArDigits(pr.p) + ' جولة</div>' +
          '<div style="margin-top:12px;text-align:center;font-size:1.15rem;font-weight:800;line-height:2.2">' +
            qs.map((q, k) =>
              '<span style="color:' + (marks[k] ? 'var(--green)' : 'var(--red)') + ';margin:0 8px">' + q.word + '</span>'
            ).join('') +
          '</div>' +
          '<div class="btn-row">' +
            '<button class="btn" id="mp-again">' + ico('refresh') + ' جولة جديدة</button>' +
            '<button class="btn ghost" id="mp-back2">لعبة اليوم ←</button>' +
          '</div>' +
        '</div>';
      area.querySelector('#mp-again').onclick = () => { qs = pickQs(); i = 0; score = 0; marks.length = 0; ask(); };
      area.querySelector('#mp-back2').onclick = () => render(area, dateKey, false);
    }

    qs = pickQs();
    i = 0; score = 0; marks.length = 0;
    ask();
  }

  window.GameMissing = { id: ID, render, shareText, practice };
})();
