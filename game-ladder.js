// سلم الكلمات 🪜 — غيّر حرفا واحدا في كل خطوة لتصل من البداية إلى الهدف.
(function () {
  const ID = 'ladder';
  const KB = [
    ['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج','د'],
    ['ش','س','ي','ب','ل','ا','ت','ن','م','ك','ط','ذ'],
    ['ئ','ء','ؤ','ر','ى','ة','و','ز','ظ']
  ];

  function puzzleFor(dateKey) {
    return Daily.pick(LADDERS, dateKey, 1);
  }

  function stateFor(dateKey) {
    const day = Store.day(dateKey);
    if (!day[ID + 'p']) day[ID + 'p'] = { words: [], status: 'playing' };
    return day[ID + 'p'];
  }

  function diff1(a, b) {
    const x = [...a], y = [...b];
    if (x.length !== y.length) return false;
    let d = 0;
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) d++;
    return d === 1;
  }

  function render(area, dateKey, isArchive) {
    const pz = puzzleFor(dateKey);
    const st = stateFor(dateKey);
    const done = Store.day(dateKey)[ID];
    if (done && st.status === 'playing') st.status = done.won ? 'won' : 'lost';
    const maxMoves = pz.n + 6;
    let cur = [...pz.s];
    let sel = 0;

    function lastWord() { return st.words.length ? st.words[st.words.length - 1] : pz.s; }

    function paint() {
      const hist = st.words.map((w, i) => {
        const prev = i === 0 ? pz.s : st.words[i - 1];
        return '<div class="ladder-row">' + [...w].map((c, k) =>
          '<span class="ladder-cell' + ([...prev][k] !== c ? ' changed' : '') + '">' + c + '</span>').join('') + '</div>';
      }).join('');
      const inputRow = st.status !== 'playing' ? '' :
        '<div class="ladder-row input">' + cur.map((c, k) =>
          '<span class="ladder-cell editable' + (k === sel ? ' sel' : '') + '" data-k="' + k + '">' + c + '</span>').join('') + '</div>';
      const kb = st.status !== 'playing' ? '' :
        '<div class="kb">' + KB.map(row =>
          '<div class="kb-row">' + row.map(l => '<button class="kb-key" data-l="' + l + '">' + l + '</button>').join('') + '</div>'
        ).join('') +
        '<div class="kb-row"><button class="kb-key wide" id="l-reset">مسح</button><button class="kb-key wide go" id="l-go">إدخال</button></div></div>';
      area.innerHTML =
        '<div class="panel">' +
          '<h2>سلم الكلمات 🪜</h2>' +
          '<div class="ladder-ends">' +
            '<div class="ladder-end"><div class="le-label">البداية</div><div class="le-word">' + pz.s + '</div></div>' +
            '<div class="ladder-arrow">↓</div>' +
            '<div class="ladder-end goal"><div class="le-label">الهدف</div><div class="le-word">' + pz.e + '</div></div>' +
          '</div>' +
          '<div class="ladder-info">غيّر <b>حرفا واحدا</b> في كل خطوة — أقل عدد: ' + AR.toArDigits(pz.n) + ' خطوات — المتبقي: ' + AR.toArDigits(Math.max(0, maxMoves - st.words.length)) + '</div>' +
          '<div id="l-hist">' + hist + inputRow + '</div>' +
          kb +
        '</div>';
      if (st.status === 'playing') {
        cur = [...lastWord()];
        paintInput();
        area.querySelectorAll('.ladder-cell.editable').forEach(cell => {
          cell.onclick = () => { sel = +cell.dataset.k; paintInput(); };
        });
        area.querySelectorAll('.kb-key[data-l]').forEach(btn => {
          btn.onclick = () => {
            cur[sel] = btn.dataset.l;
            sel = Math.min(sel + 1, cur.length - 1);
            paintInput();
            Sfx.play('tap');
          };
        });
        area.querySelector('#l-reset').onclick = () => { cur = [...lastWord()]; sel = 0; paintInput(); };
        area.querySelector('#l-go').onclick = submit;
      }
    }

    function paintInput() {
      const cells = area.querySelectorAll('.ladder-cell.editable');
      cells.forEach((c, k) => { c.textContent = cur[k]; c.classList.toggle('sel', k === sel); });
    }

    function submit() {
      const w = AR.norm(cur.join(''));
      const last = lastWord();
      if (w === last) { toast('غيّر حرفا واحدا على الأقل'); shake(); return; }
      if (!diff1(w, last)) { toast('غيّر حرفا واحدا فقط في كل خطوة'); shake(); Sfx.play('bad'); return; }
      if (!Dict.has(w)) { toast('الكلمة غير موجودة في القاموس'); shake(); Sfx.play('bad'); return; }
      st.words.push(w);
      Store.save();
      if (w === pz.e) {
        st.status = 'won';
        const score = Math.max(1, 8 - (st.words.length - pz.n));
        Sfx.play('win');
        FX.celebrate();
        recordResult(ID, dateKey, true, score, { moves: st.words.length, par: pz.n });
        endScreen(true);
        return;
      }
      if (st.words.length >= maxMoves) {
        st.status = 'lost';
        Sfx.play('lose');
        recordResult(ID, dateKey, false, 0, { moves: st.words.length, par: pz.n });
        endScreen(false);
        return;
      }
      Sfx.play('good');
      paint();
    }

    function shake() {
      const row = area.querySelector('.ladder-row.input');
      if (row) { row.classList.add('shake'); setTimeout(() => row.classList.remove('shake'), 450); }
    }

    function endScreen(won) {
      paint();
      const host = area.querySelector('#l-hist');
      const div = document.createElement('div');
      div.innerHTML =
        '<div style="text-align:center;width:100%;margin-top:10px">' +
          '<div class="result-emoji">' + (won ? '🪜🏆' : '🪜') + '</div>' +
          '<div class="result-title">' + (won
            ? AR.grade(pz.n / st.words.length) + ' وصلت في ' + AR.toArDigits(st.words.length) + ' خطوات'
            : 'انتهت المحاولات!') + '</div>' +
          '<div class="result-sub">' + (won
            ? (st.words.length === pz.n ? 'مسار مثالي! لم تخطئ خطوة 🎯' : 'الأقل الممكن: ' + AR.toArDigits(pz.n) + ' خطوات')
            : 'الكلمة الهدف كانت: ' + pz.e + ' — حظ أوفر غدا') + '</div>' +
          '<div class="btn-row">' +
            '<button class="btn" id="l-share">📤 شارك النتيجة</button>' +
            '<button class="btn ghost" id="l-next">اللعبة التالية ←</button>' +
          '</div>' +
        '</div>';
      host.appendChild(div);
      div.querySelector('#l-share').onclick = () => shareOrCopy(shareText(dateKey));
      div.querySelector('#l-next').onclick = () => App.nextGame(ID);
      App.refreshTabs();
    }

    if (done) { paint(); endScreen(done.won); return; }
    paint();
  }

  function shareText(dateKey) {
    const pz = puzzleFor(dateKey);
    const done = Store.day(dateKey)[ID];
    return 'كلمات اليوم | سلم الكلمات 🪜\n' + AR.formatDate(Daily.parse(dateKey)) + '\n' +
      'من «' + pz.s + '» إلى «' + pz.e + '»\n' +
      (done && done.won
        ? 'وصلت في ' + AR.toArDigits(done.moves) + ' خطوات (الأقل ' + AR.toArDigits(pz.n) + ') 🏆'
        : 'لم أصل هذه المرة 😅') +
      '\nhttps://mohamedelsayed16399-bit.github.io/kalemat-alyoum-ar/';
  }

  window.GameLadder = { id: ID, render, shareText };
})();
