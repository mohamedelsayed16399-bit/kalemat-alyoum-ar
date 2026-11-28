// من الوصف — ٥ تعريفات يوميا، اختر الكلمة الصحيحة من ٤ خيارات.
(function () {
  const ID = 'define';
  const ROUNDS = 5;

  function questionsFor(dateKey) {
    const rnd = Daily.rng(dateKey, 2);
    const idx = DEFS.map((_, i) => i);
    // خلط فيشر-ياتس
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    const chosen = idx.slice(0, ROUNDS).map(i => DEFS[i]);
    return chosen.map(q => {
      const opts = new Set([q.w]);
      while (opts.size < 4) {
        const d = DEFS[Math.floor(rnd() * DEFS.length)].w;
        if (AR.len(d) === AR.len(q.w) || rnd() < 0.4) opts.add(d);
      }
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
          '<h2>من الوصف 📖 <span class="streak-pill">🔥 ' + AR.toArDigits(Store.stats(ID).streak) + '</span></h2>' +
          '<div class="sub">اقرأ التعريف واختر الكلمة الصحيحة — السؤال ' + AR.toArDigits(i + 1) + ' من ' + AR.toArDigits(ROUNDS) + '</div>' +
          dots() +
          '<div class="def-text">' + q.def + '</div>' +
          '<div class="options" id="opts"></div>' +
        '</div>';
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
      if (!done) { Sfx.play(won ? 'win' : 'lose'); if (won) FX.celebrate(); }
      recordResult(ID, dateKey, won, score, { correct: score, of: ROUNDS });
      area.innerHTML =
        '<div class="panel">' +
          '<h2>من الوصف 📖</h2>' +
          '<div class="result-emoji">' + (score === 5 ? '🏆' : won ? '🎉' : '📚') + '</div>' +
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
            '<button class="btn" id="d-share">📤 شارك النتيجة</button>' +
            '<button class="btn ghost" id="d-next">اللعبة التالية ←</button>' +
          '</div>' +
        '</div>';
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

  window.GameDefine = { id: ID, render, shareText };
})();
