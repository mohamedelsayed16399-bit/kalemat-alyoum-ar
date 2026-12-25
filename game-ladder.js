// سلم الكلمات 🪜 — غيّر حرفا واحدا في كل خطوة لتصل من البداية إلى الهدف.
(function () {
  const ID = 'ladder';
  const KB = [
    ['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج','د'],
    ['ش','س','ي','ب','ل','ا','ت','ن','م','ك','ط','ذ'],
    ['ئ','ء','ؤ','ر','ى','ة','و','ز','ظ']
  ];

  function puzzleFor(dateKey) {
    // الجولة ٣٧ — سلالم جديدة للأيام القادمة فقط
    const extra = (typeof LADDERS_DAILY === 'undefined') ? [] : LADDERS_DAILY;
    return Daily.pickFuture(LADDERS, extra, dateKey, 1);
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

  function render(area, dateKey, isArchive, opts) {
    const isPractice = !!(opts && opts.practice);
    const pz = isPractice ? opts.puzzle : puzzleFor(dateKey);
    const st = isPractice ? { words: [], status: 'playing' } : stateFor(dateKey);
    const done = isPractice ? null : Store.day(dateKey)[ID];
    if (done && st.status === 'playing') st.status = done.won ? 'won' : 'lost';
    function bumpPractice(won) {
      if (!isPractice) return;
      if (!Store.data.practiceGames) Store.data.practiceGames = {};
      const pr = Store.data.practiceGames[ID] = Store.data.practiceGames[ID] || { p: 0, w: 0 };
      pr.p++; if (won) pr.w++;
      Store.save();
    }
    // الجولة ٤٦ — سماحية نسبية: max(ceil(n*1.5), n+3) للأيام الجديدة فقط.
    // الأيام اللي عدّت تفضل بقاعدتها القديمة (n+6)، والسلالم اللي بتتحفظ بقيمتها mm تفضل عليها.
    const relativeMoves = Math.max(Math.ceil(pz.n * 1.5), pz.n + 3);
    const maxMoves = pz.mm || (isPractice ? relativeMoves : (dateKey > '2026-12-07' ? relativeMoves : pz.n + 6));
    let cur = [...pz.s];
    let sel = 0;
    // تلميحات متدرجة: الأول يقول أنهي حرف يتغير، والتاني يقول الكلمة الجاية
    // في أقصر طريق. العدد محفوظ لليوم، وفي التدريب محلي للجولة.
    let practiceHints = 0;
    function hintsUsed() { return isPractice ? practiceHints : (Store.day(dateKey)[ID + 'h'] || 0); }
    function bumpHints() {
      if (isPractice) { practiceHints++; return; }
      const day = Store.day(dateKey);
      day[ID + 'h'] = (day[ID + 'h'] || 0) + 1;
      Store.save();
    }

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
          '<div class="kb-row">' + row.map(l => '<button class="key" data-l="' + l + '">' + l + '</button>').join('') + '</div>'
        ).join('') +
        '<div class="kb-row"><button class="key wide" id="l-reset">مسح</button><button class="key wide go" id="l-go">إدخال</button></div></div>';
      area.innerHTML =
        '<div class="panel">' +
          (isPractice ? '<h2>التدريب: سلم الكلمات ' + ico('target') + '</h2>' : '<h2>سلم الكلمات ' + ico('ladder') + '</h2>') +
          '<div class="ladder-ends">' +
            '<div class="ladder-end"><div class="le-label">البداية</div><div class="le-word">' + pz.s + '</div></div>' +
            '<div class="ladder-arrow">↓</div>' +
            '<div class="ladder-end goal"><div class="le-label">الهدف</div><div class="le-word">' + pz.e + '</div></div>' +
          '</div>' +
          '<div class="ladder-info">غيّر <b>حرفا واحدا</b> في كل خطوة — أقل عدد: ' + AR.toArDigits(pz.n) + ' خطوات — المتبقي: ' + AR.toArDigits(Math.max(0, maxMoves - st.words.length)) + '</div>' +
          (st.status === 'playing'
            ? '<div class="sub">من «' + lastWord() + '» تقدر توصل لـ ' + AR.toArDigits(Dict.neighbors(AR.norm(lastWord())).length) + ' كلمة بخطوة واحدة — والكلمة المرفوضة ما بتحسبش خطوة</div>'
            : '') +
          '<div id="l-hist">' + hist + inputRow + '</div>' +
          kb +
          '<div class="practice-link">' +
            (st.status === 'playing'
              ? '<button class="btn ghost small" id="l-hint">' + ico('bulb') + ' تلميح ' + AR.toArDigits(Math.min(hintsUsed() + 1, 2)) + '/٢</button> '
              : '') +
            (isPractice ? '' : '<button class="btn ghost small" id="l-practice">' + ico('target') + ' وضع التدريب</button>') +
          '</div>' +
        '</div>';
      if (!isPractice) {
        const pb = area.querySelector('#l-practice');
        if (pb) pb.onclick = () => practice(area, dateKey);
      }
      const hb = area.querySelector('#l-hint');
      if (hb) {
        if (hintsUsed() >= 2) hb.disabled = true;
        hb.onclick = () => {
          if (st.status !== 'playing' || hintsUsed() >= 2) return;
          const from = AR.norm(lastWord());
          const path = Dict.ladderPath(from, AR.norm(pz.e));
          if (!path || !path.length) { toast('مش لاقي طريق من هنا — جرّب ترجع خطوة بكلمة تانية', 3000); return; }
          const nextWord = path[0];
          const pos = AR.letters(from).findIndex((c, i) => c !== AR.letters(nextWord)[i]);
          bumpHints();
          if (hintsUsed() === 1) {
            toast('💡 الخطوة الجاية: غيّر الحرف رقم ' + AR.toArDigits(pos + 1) + ' من «' + from + '»', 3600);
          } else {
            toast('💡 الخطوة الجاية في أقصر طريق: «' + nextWord + '» وبعدها ' + AR.toArDigits(path.length - 1) + ' خطوة للهدف', 4200);
          }
          Sfx.play('good');
          paint();
        };
      }
      if (st.status === 'playing') {
        cur = [...lastWord()];
        paintInput();
        area.querySelectorAll('.ladder-cell.editable').forEach(cell => {
          cell.onclick = () => { sel = +cell.dataset.k; paintInput(); };
        });
        area.querySelectorAll('.key[data-l]').forEach(btn => {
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
      if (w !== AR.norm(pz.e) && !Dict.has(w)) { toast('الكلمة دي مش في قاموس اللعبة — جرّب غيرها، الخطوة ما اتحسبتش', 2600); shake(); Sfx.play('bad'); return; }
      st.words.push(w);
      if (!isPractice) Store.save();
      if (w === pz.e) {
        st.status = 'won';
        const score = Math.max(1, 8 - (st.words.length - pz.n));
        Sfx.play('win');
        FX.celebrate();
        bumpPractice(true);
        if (!isPractice) recordResult(ID, dateKey, true, score, { moves: st.words.length, par: pz.n });
        endScreen(true);
        return;
      }
      if (st.words.length >= maxMoves) {
        st.status = 'lost';
        Sfx.play('lose');
        bumpPractice(false);
        if (!isPractice) recordResult(ID, dateKey, false, 0, { moves: st.words.length, par: pz.n });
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
          '<div class="result-emoji">' + ico(won ? 'trophy' : 'ladder') + '</div>' +
          '<div class="result-title">' + (won
            ? AR.grade(pz.n / st.words.length) + ' وصلت في ' + AR.toArDigits(st.words.length) + ' خطوات'
            : 'انتهت المحاولات!') + '</div>' +
          '<div class="result-sub">' + (won
            ? (st.words.length === pz.n ? 'مسار مثالي! لم تخطئ خطوة 🎯' : 'الأقل الممكن: ' + AR.toArDigits(pz.n) + ' خطوات')
            : 'الكلمة الهدف كانت: ' + pz.e + ' — حظ أوفر غدا') + '</div>' +
          '<div class="btn-row">' +
            (isPractice
              ? '<button class="btn" id="l-again">' + ico('refresh') + ' لغز جديد</button>' +
                '<button class="btn ghost" id="l-back">لعبة اليوم ←</button>'
              : '<button class="btn" id="l-share">' + ico('share') + ' شارك النتيجة</button>' +
                '<button class="btn ghost" id="l-next">اللعبة التالية ←</button>' +
                '<button class="btn ghost" id="l-practice2">' + ico('target') + ' تدريب</button>') +
          '</div>' +
        '</div>';
      host.appendChild(div);
      if (isPractice) {
        div.querySelector('#l-again').onclick = () => practice(area, dateKey);
        div.querySelector('#l-back').onclick = () => render(area, dateKey, false);
      } else {
        div.querySelector('#l-share').onclick = () => shareOrCopy(shareText(dateKey));
        div.querySelector('#l-next').onclick = () => App.nextGame(ID);
        div.querySelector('#l-practice2').onclick = () => practice(area, dateKey);
      }
      App.refreshTabs();
    }

    // الجولة ٤٩ — أول مرة يفتح سلم الكلمات: شرح قصير بدل ما يخمّن القواعد
    if (!isPractice && !Store.data.ladderIntro) { Store.data.ladderIntro = 1; Store.save(); showHow(); }
    if (done) { paint(); endScreen(done.won); return; }
    paint();
  }

  function showHow() {
    openModal('<h2>🪜 سلم الكلمات — إزاي تلعب</h2>' +
      '<div class="help-sec"><p>عندك <b>كلمة بداية</b> وكلمة <b>هدف</b>، والمطلوب توصل من البداية للهدف.</p></div>' +
      '<div class="help-sec"><p>كل خطوة تغيّر <b>حرفا واحدا بس</b> في الكلمة اللي قبلها. مثال على خطوة: <b>بخل</b> ← <b>دخل</b> (الباء بقت دال، وباقي الحروف زي ما هي).</p></div>' +
      '<div class="help-sec"><p>كل كلمة تدخلها لازم تكون <b>كلمة عربية موجودة في القاموس</b>، مش أي تركيبة حروف.</p></div>' +
      '<div class="help-sec"><p><b>أقل عدد</b> = أقصر طريق ممكن للهدف. <b>المتبقي</b> = المحاولات اللي فاضلة لك؛ لو خلصت قبل ما توصل، اللغز يخسر.</p></div>' +
      '<div class="btn-row" style="margin-top:12px"><button class="btn" id="how-ok">فهمت — يلا نلعب</button></div>');
    const ok = document.getElementById('how-ok');
    if (ok) ok.onclick = () => closeModal();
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

  // وضع التدريب: لغز عشوائي بلا حدود، لا يمس نتيجة اليوم ولا السلسلة
  function practice(area, dateKey) {
    const pool = typeof LADDERS_EXTRA !== 'undefined' ? LADDERS.concat(LADDERS_EXTRA) : LADDERS;
    const puzzle = pool[Math.floor(Math.random() * pool.length)];
    render(area, dateKey, false, { practice: true, puzzle });
  }

  window.GameLadder = { id: ID, render, shareText, practice };
})();
