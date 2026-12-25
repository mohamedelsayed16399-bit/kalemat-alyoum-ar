// كلمة اليوم — ووردل عربي: خمّن كلمة من ٥ حروف في ٦ محاولات.
(function () {
  const ID = 'wordle';
  const KB = [
    ['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج'],
    ['ش','س','ي','ب','ل','ا','ت','ن','م','ك','ط'],
    ['ئ','ء','ؤ','ر','لا','ى','ة','و','ز','ظ','ذ','د']
  ];

  // من تاريخ إصلاح المنطق: الإجابة من كلمات شائعة ملموسة فقط (Dict.fiveCommon)،
  // وقبل ذلك تبقى القائمة القديمة حتى لا تتغير ألغاز أيام لُعبت فعلا.
  function poolFor(dateKey) {
    return Daily.isLogicFix(dateKey) ? Dict.fiveCommon() : Dict.five();
  }
  function solutionFor(dateKey) {
    return Daily.pick(poolFor(dateKey), dateKey, 1);
  }
  // كم كلمة من قائمة الإجابات لسه ممكنة بعد التخمينات؟ الرقم ده بيوري
  // اللاعب إن التخمين بيضيّق الاحتمالات بالمنطق، مش بيخمّن من مليون كلمة.
  function remainingCount(pool, guesses, solution) {
    return pool.filter(w => guesses.every(g => {
      const a = wordleFeedback(g, w), b = wordleFeedback(g, solution);
      return a.every((v, i) => v === b[i]);
    })).length;
  }

  function stateFor(dateKey) {
    const day = Store.day(dateKey);
    if (!day[ID + 'p']) day[ID + 'p'] = { guesses: [], status: 'playing' };
    return day[ID + 'p'];
  }

  function render(area, dateKey, isArchive) {
    const solution = solutionFor(dateKey);
    const st = stateFor(dateKey);
    const done = Store.day(dateKey)[ID];
    if (done && st.status === 'playing') st.status = done.won ? 'won' : 'lost';

    const pool = poolFor(dateKey);
    // ترحيل التلميح القديم (حرف واحد) لصيغة التلميحات المتدرجة
    if (!Array.isArray(st.hints)) st.hints = (st.hint != null ? [st.hint] : []);
    area.innerHTML =
      '<div class="panel">' +
        '<h2>كلمة اليوم <span class="streak-pill">' + ico('flame') + ' ' + AR.toArDigits(Store.stats(ID).streak) + '</span></h2>' +
        '<div class="sub">خمّن الكلمة من ٥ حروف — عندك ٦ محاولات. الكلمة من قائمة كلمات شائعة فيها ' + AR.toArDigits(pool.length) + ' كلمة</div>' +
        '<div class="sub logic-legend"><span class="lg correct"></span> صح في مكانه ' +
          '<span class="lg present"></span> موجود في مكان تاني ' +
          '<span class="lg absent"></span> مش موجود</div>' +
        '<div class="sub" id="w-remaining"></div>' +
        '<div class="board" id="board"></div>' +
        '<div class="kb" id="kb"></div>' +
        '<div class="btn-row" id="w-actions"></div>' +
        '<div class="practice-link">' +
          '<button class="btn ghost small" id="w-hint" title="تلميحات متدرجة: تكشف حرفا في مكانه، وتقلل نقاطك">' + ico('bulb') + ' تلميح</button>' +
          '<button class="btn ghost small" id="w-practice" title="وضع التدريب — بلا تأثير على سلسلتك">' + ico('target') + ' تدريب</button>' +
        '</div>' +
      '</div>';

    function paintRemaining() {
      const el = area.querySelector('#w-remaining');
      if (!el) return;
      if (st.status !== 'playing') { el.textContent = ''; return; }
      const n = remainingCount(pool, st.guesses, solution);
      el.textContent = st.guesses.length === 0
        ? 'ابدأ بأي كلمة شائعة — كل تخمين هيضيّق الاحتمالات'
        : 'بالمنطق ده، لسه ' + AR.toArDigits(n) + ' كلمة ممكنة من القائمة';
    }

    area.querySelector('.panel').classList.add('fit');
    area.querySelector('#w-practice').onclick = () => practice(area, dateKey);

    // تلميحات متدرجة: ٣ تلميحات، كل واحد يكشف حرفا في مكانه،
    // وتتفتح بعد المحاولات ١ و٣ و٤ — وكل تلميح ينقص نقطة من النتيجة.
    const HINT_UNLOCK = [1, 3, 4];
    const hintBtn = area.querySelector('#w-hint');
    function paintHintBtn() {
      const used = st.hints.length;
      if (st.status !== 'playing' || used >= HINT_UNLOCK.length) {
        hintBtn.disabled = true;
        hintBtn.innerHTML = ico('bulb') + ' تلميح' + (used ? ' (' + AR.toArDigits(used) + '/٣)' : '');
        return;
      }
      const need = HINT_UNLOCK[used];
      hintBtn.disabled = st.guesses.length < need;
      hintBtn.innerHTML = ico('bulb') + ' تلميح ' + AR.toArDigits(used + 1) + '/٣' +
        (st.guesses.length < need ? ' · بعد ' + AR.toArDigits(need) : '');
    }
    function revealHint() {
      const used = st.hints.length;
      if (st.status !== 'playing' || used >= HINT_UNLOCK.length) return;
      if (st.guesses.length < HINT_UNLOCK[used]) {
        toast('التلميح ده يتفتح بعد المحاولة ' + AR.toArDigits(HINT_UNLOCK[used]));
        return;
      }
      const sol = AR.letters(solution);
      const known = [false, false, false, false, false];
      st.guesses.forEach(g => wordleFeedback(g, solution).forEach((f, i) => { if (f === 'correct') known[i] = true; }));
      st.hints.forEach(i => { known[i] = true; });
      const cand = [0, 1, 2, 3, 4].filter(i => !known[i]);
      if (!cand.length) return;
      const i = cand[Math.floor(Math.random() * cand.length)];
      st.hints.push(i);
      st.hint = i; // توافق مع الحفظ القديم
      Store.save();
      const ch = sol[i];
      if (keyStates[ch] !== 'correct') { keyStates[ch] = 'correct'; paintKb(); }
      toast('💡 الحرف رقم ' + AR.toArDigits(i + 1) + ' هو «' + ch + '»');
      Sfx.play('good');
      paintHintBtn();
      clearHintOffer();
    }
    hintBtn.onclick = revealHint;
    paintHintBtn();

    // تلميح تلقائي بعد محاولتين فاشلتين: يقترح المساعدة في مكانها بدل أن يغلق اللاعب اللعبة
    function clearHintOffer() {
      const o = area.querySelector('#w-hint-offer');
      if (o) o.remove();
      const pl = area.querySelector('.practice-link');
      if (pl) pl.style.display = '';
    }
    function maybeOfferHint() {
      if (st.status !== 'playing' || st.hints.length >= 3 || st.guesses.length < 2) return;
      if (st.guesses.length < [1, 3, 4][st.hints.length]) return;
      if (area.querySelector('#w-hint-offer')) return;
      const act = area.querySelector('#w-actions');
      if (!act) return;
      const box = document.createElement('div');
      box.id = 'w-hint-offer';
      box.className = 'hint-offer';
      box.innerHTML = '<span>تعثرت مرتين — تحب تلميح؟</span>' +
        '<button class="btn ghost small" id="w-hint2">' + ico('bulb') + ' اكشف حرفا</button>';
      act.appendChild(box);
      box.querySelector('#w-hint2').onclick = revealHint;
      const pl = area.querySelector('.practice-link');
      if (pl) pl.style.display = 'none';
    }
    maybeOfferHint();

    const board = area.querySelector('#board');
    for (let r = 0; r < 6; r++) {
      const row = document.createElement('div');
      row.className = 'row';
      for (let c = 0; c < 5; c++) {
        const tile = document.createElement('div');
        tile.className = 'tile';
        row.appendChild(tile);
      }
      board.appendChild(row);
    }
    board.addEventListener('scroll', () => { try { paintFade(); } catch (_) {} });
    [40, 250, 700].forEach(ms => setTimeout(() => { try { fitBoard(); } catch (_) {} }, ms));
    window.addEventListener('resize', () => { try { fitBoard(); } catch (_) {} });

    let cur = '';
    const keyStates = {};

    // الجولة ٥٧ — اللوحة بتتزحلق على حدود الصفوف، وصف اللعب الحالي ظاهر بالكامل على طول
    function rowPitch() {
      const r0 = board.children[0], r1 = board.children[1];
      if (!r0) return 0;
      const a = r0.getBoundingClientRect();
      if (!r1) return a.height;
      return Math.round(r1.getBoundingClientRect().top - a.top);
    }
    let lastPitch = 0;
    function fitBoard() {
      const panel = area.querySelector('.panel');
      const kb = area.querySelector('.kb');
      if (!panel || !kb) return;
      const cs = getComputedStyle(panel);
      const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const gapP = parseFloat(cs.rowGap) || 0;
      const ROWGAP = parseFloat(getComputedStyle(board).rowGap) || 4;
      const TMIN = 28, TMAX = 44;
      const act = panel.querySelector('#w-actions'), pl = panel.querySelector('.practice-link');
      // مساحة اللوحة الحقيقية: بنقيس الطبيعي وبعدين قد إيه اللوحة بتفيض، من غير أي حساب هوامش يدوي
      function freeNow() {
        // بنشيل أي عنصر فاضي من الحساب (لافتة التلميح مثلًا قبل ما تظهر) عشان مايخدش مسافة
        [act, pl].forEach(el => { if (el) el.style.display = el.offsetHeight > 0 ? '' : 'none'; });
        const items = [...panel.children].filter(el => el.getClientRects().length);
        const used = items.reduce((a, el) => a + (el === board ? 0 : el.offsetHeight), 0);
        const gaps = gapP * Math.max(0, items.length - 1);
        return panel.clientHeight - pad - used - gaps;
      }
      function pick(free) {
        let n = 6, t = TMIN;
        for (; n >= 1; n--) {
          t = Math.min(TMAX, Math.floor((free - (n - 1) * ROWGAP) / n));
          if (t >= TMIN) break;
        }
        if (n < 1) { n = 1; t = Math.max(16, Math.min(TMAX, Math.floor(free))); }
        return { n, t, h: n * t + (n - 1) * ROWGAP };
      }
      function apply(r) {
        board.style.setProperty('--tile-fit', r.t + 'px');
        board.style.maxHeight = r.h + 'px';
        lastPitch = r.t + ROWGAP;
      }
      let free = freeNow();
      // شاشة قصيرة جدًا: نستغنى عن لافتة التلميح والسطر التوضيحي قبل ما نضيّع صف اللعب
      panel.classList.toggle('squeeze', free < 60);
      if (panel.classList.contains('squeeze')) free = freeNow();
      let r = pick(free);
      apply(r);
      // لو الفليكس ضغط اللوحة عن الحساب، بنعيد الضبط على المساحة الحقيقية
      const got = board.getBoundingClientRect().height;
      if (got + 1 < r.h) { r = pick(got); apply(r); }
      panel.classList.toggle('tight', r.n < 6);
      keepRowVisible();
    }
    function keepRowVisible() {
      const pitch = lastPitch || rowPitch();
      if (pitch < 10) return;
      const idx = Math.min(st.guesses.length, board.children.length - 1);
      const max = Math.max(0, board.scrollHeight - board.clientHeight);
      // صف اللعب الحالي يفضل آخر صف ظاهر، والمحاولات اللي فاتت فوقه — ومحاذاة على حدود الصفوف بالظبط
      const visible = Math.max(1, Math.round((board.clientHeight + 3) / pitch));
      const top = Math.max(0, (idx + 1 - visible) * pitch);
      board.scrollTop = Math.min(Math.round(top), max);
      paintFade();
    }
    // تلاشي رفيع فوق اللوحة لما يبقى فيه صفوف مخفية فوق
    function paintFade() {
      board.classList.toggle('scrolled', board.scrollTop > 2);
    }

    function paintRow(r, guess, fb, animate) {
      const row = board.children[r];
      AR.letters(guess).forEach((ch, i) => {
        const tile = row.children[i];
        tile.textContent = ch;
        tile.classList.add('filled');
        if (fb) {
          const apply = () => { tile.classList.add(fb[i], 'reveal'); };
          animate ? setTimeout(apply, i * 95) : apply();
        }
      });
    }

    function paintKb() {
      area.querySelectorAll('.key[data-ch]').forEach(k => {
        const stt = keyStates[k.dataset.ch];
        if (stt) k.classList.add(stt);
      });
    }

    function updateKbStates(guess, fb) {
      AR.letters(guess).forEach((ch, i) => {
        const prev = keyStates[ch];
        if (prev === 'correct') return;
        if (prev === 'present' && fb[i] !== 'correct') return;
        keyStates[ch] = fb[i];
      });
    }

    st.guesses.forEach((g, r) => {
      const fb = wordleFeedback(g, solution);
      paintRow(r, g, fb, false);
      updateKbStates(g, fb);
    });

    const kb = area.querySelector('#kb');
    KB.forEach(rowLetters => {
      const row = document.createElement('div');
      row.className = 'kb-row';
      rowLetters.forEach(ch => {
        const b = document.createElement('button');
        b.className = 'key';
        b.dataset.ch = ch;
        b.textContent = ch;
        b.onclick = () => type(ch);
        row.appendChild(b);
      });
      kb.appendChild(row);
    });
    // صف الإدخال والمسح منفصل: كانا يزحمان ١٢ حرفا في صف واحد فتصير الحروف ١٦ بكسل
    const actRow = document.createElement('div');
    actRow.className = 'kb-row kb-actions';
    const enter = document.createElement('button');
    enter.className = 'key wide enter';
    enter.textContent = 'إدخال';
    enter.onclick = submit;
    const del = document.createElement('button');
    del.className = 'key wide del';
    del.innerHTML = 'مسح ' + ico('backspace');
    del.onclick = erase;
    actRow.appendChild(enter);
    actRow.appendChild(del);
    kb.appendChild(actRow);
    paintKb();

    function curRowEl() { return board.children[st.guesses.length]; }

    function type(ch) {
      setTimeout(keepRowVisible, 0);
      if (st.status !== 'playing') return;
      if (AR.len(cur) >= 5) return;
      Sfx.play('tap');
      cur += ch;
      const row = curRowEl();
      const i = AR.len(cur) - 1;
      row.children[i].textContent = ch;
      row.children[i].classList.add('filled');
    }
    function erase() {
      if (st.status !== 'playing') return;
      if (!cur) return;
      cur = AR.letters(cur).slice(0, -1).join('');
      const row = curRowEl();
      const i = AR.len(cur);
      row.children[i].textContent = '';
      row.children[i].classList.remove('filled');
    }
    function shakeRow() {
      const row = curRowEl();
      row.classList.add('shake');
      setTimeout(() => row.classList.remove('shake'), 450);
    }

    function submit() {
      if (st.status !== 'playing') return;
      if (AR.len(cur) < 5) { toast('أكمل الخمسة حروف'); shakeRow(); return; }
      const guess = AR.norm(cur);
      if (!Dict.has(guess)) { toast('الكلمة دي مش في قاموس اللعبة — جرّب غيرها، المحاولة ما اتحسبتش', 2600); shakeRow(); Sfx.play('bad'); return; }
      const r = st.guesses.length;
      st.guesses.push(guess);
      cur = '';
      const fb = wordleFeedback(guess, solution);
      paintRow(r, guess, fb, true);
      setTimeout(() => { try { fitBoard(); } catch (_) {} }, 420);
      updateKbStates(guess, fb);
      setTimeout(paintKb, 5 * 95);
      if (guess === solution) {
        st.status = 'won';
        Sfx.play('win');
        FX.celebrate();
        // نبضة على صف الفوز بعد آخر قلبة
        setTimeout(() => {
          const row = board.children[r];
          if (row && row.animate) {
            row.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }],
              { duration: 340, easing: 'ease-out' });
          }
        }, 5 * 95 + 40);
        recordResult(ID, dateKey, true, Math.max(1, 7 - st.guesses.length - st.hints.length), { tries: st.guesses.length, hints: st.hints.length });
        setTimeout(() => endScreen(true), 6 * 95 + 300);
      } else if (st.guesses.length >= 6) {
        st.status = 'lost';
        Sfx.play('lose');
        recordResult(ID, dateKey, false, 0, { tries: 6 });
        setTimeout(() => endScreen(false), 6 * 95 + 300);
      }
      Store.save();
      paintRemaining();
      paintHintBtn();
      if (st.status === 'playing') setTimeout(maybeOfferHint, 6 * 95 + 350);
    }

    function endScreen(won) {
      const tries = st.guesses.length;
      const praise = ['','عبقري! 🏆','ممتاز! 🌟','أحسنت! 👏','جيد جدا! 👍','نجوت بصعوبة! 😅','بأعجوبة! 😮‍💨'];
      const act = area.querySelector('#w-actions');
      act.innerHTML =
        '<div style="text-align:center;width:100%">' +
          '<div class="result-emoji">' + ico(won ? 'trophy' : 'bulb') + '</div>' +
          '<div class="result-title">' + (won ? praise[tries] : 'الكلمة كانت: ' + solution) + '</div>' +
          '<div class="result-sub">' + (won ? 'حللتها في ' + AR.toArDigits(tries) + ' من ٦ محاولات' + (st.hints.length ? ' — بمساعدة ' + AR.toArDigits(st.hints.length) + ' تلميح 💡' : '') : 'حظ أوفر غدا!') + '</div>' +
          '<div class="btn-row">' +
            '<button class="btn" id="w-share">' + ico('share') + ' شارك النتيجة</button>' +
            '<button class="btn ghost" id="w-next">اللعبة التالية ←</button>' +
          '</div>' +
        '</div>';
      act.querySelector('#w-share').onclick = () => shareOrCopy(shareText(dateKey));
      act.querySelector('#w-next').onclick = () => App.nextGame(ID);
      App.refreshTabs();
    }

    if (st.status !== 'playing') {
      // أعد إظهار شاشة النهاية عند العودة للتبويب
      endScreen(st.status === 'won');
    } else if (st.guesses.length > 0) {
      // استئناف: لو فيه إدخال ناقص فهو ضائع، لا بأس
    }
    paintRemaining();
    paintHintBtn();

    document.onkeydown = (e) => {
      if (!area.isConnected) return;
      if (e.key === 'Enter') submit();
      else if (e.key === 'Backspace') erase();
      else {
        const ch = AR.norm(e.key);
        if (/^[اأإآء-ي]$/.test(e.key)) type(ch);
      }
    };
  }

  function shareText(dateKey) {
    const done = Store.day(dateKey)[ID];
    const st = stateFor(dateKey);
    const solution = solutionFor(dateKey);
    const lines = st.guesses.map(g =>
      wordleFeedback(g, solution).map(f => f === 'correct' ? '🟩' : f === 'present' ? '🟨' : '⬛').join('')
    );
    const head = 'كلمات اليوم | كلمة اليوم 🟩\n' + AR.formatDate(Daily.parse(dateKey)) + '\n' +
      (done && done.won ? AR.toArDigits(done.tries || lines.length) + '/٦' : '✗/٦');
    return head + '\n' + lines.join('\n') + '\nhttps://mohamedelsayed16399-bit.github.io/kalemat-alyoum-ar/';
  }

  function grid(dateKey) {
    const st = stateFor(dateKey);
    const solution = solutionFor(dateKey);
    return st.guesses.map(g =>
      wordleFeedback(g, solution).map(f => f === 'correct' ? '🟩' : f === 'present' ? '🟨' : '⬛').join('')
    );
  }

  // وضع التدريب: كلمات عشوائية بلا حدود، لا تمس نتيجة اليوم ولا السلسلة
  function practice(area, dateKey) {
    const todaysSolution = solutionFor(dateKey);
    if (!Store.data.practice) Store.data.practice = { p: 0, w: 0 };

    let solution = '';
    let guesses = [];
    let status = 'playing';
    let cur = '';
    let hintsUsed = [];
    const keyStates = {};

    function newWord() {
      const pool = Dict.fiveCommon();
      do { solution = pool[Math.floor(Math.random() * pool.length)]; }
      while (pool.length > 1 && solution === todaysSolution);
      guesses = [];
      status = 'playing';
      cur = '';
      hintsUsed = [];
      Object.keys(keyStates).forEach(k => delete keyStates[k]);
      draw();
    }

    function draw() {
      const pr = Store.data.practice;
      area.innerHTML =
        '<div class="panel">' +
          '<h2>وضع التدريب ' + ico('target') + '</h2>' +
          '<div class="sub">كلمات شائعة عشوائية بلا حدود — لا تؤثر على سلسلتك. رصيدك: ' + AR.toArDigits(pr.w) + ' فوز من ' + AR.toArDigits(pr.p) + '</div>' +
          '<div class="sub logic-legend"><span class="lg correct"></span> صح في مكانه ' +
            '<span class="lg present"></span> موجود في مكان تاني ' +
            '<span class="lg absent"></span> مش موجود</div>' +
          '<div class="sub" id="p-remaining"></div>' +
          '<div class="board" id="p-board"></div>' +
          '<div class="kb" id="p-kb"></div>' +
          '<div class="btn-row" id="p-actions"></div>' +
          '<div class="practice-link">' +
             '<button class="btn ghost small" id="p-hint">' + ico('bulb') + ' تلميح</button> ' +
            '<button class="btn ghost small" id="p-back">العودة لكلمة اليوم ←</button>' +
          '</div>' +
        '</div>';

      const board = area.querySelector('#p-board');
      for (let r = 0; r < 6; r++) {
        const row = document.createElement('div');
        row.className = 'row';
        for (let c = 0; c < 5; c++) {
          const tile = document.createElement('div');
          tile.className = 'tile';
          row.appendChild(tile);
        }
        board.appendChild(row);
      }

      function paintRow(r, guess, fb) {
        const row = board.children[r];
        AR.letters(guess).forEach((ch, i) => {
          const tile = row.children[i];
          tile.textContent = ch;
          tile.classList.add('filled');
          if (fb) {
            const apply = () => { tile.classList.add(fb[i], 'reveal'); };
            setTimeout(apply, i * 95);
          }
        });
      }
      function updateKbStates(guess, fb) {
        AR.letters(guess).forEach((ch, i) => {
          const prev = keyStates[ch];
          if (prev === 'correct') return;
          if (prev === 'present' && fb[i] !== 'correct') return;
          keyStates[ch] = fb[i];
        });
      }
      function paintKb() {
        area.querySelectorAll('.key[data-ch]').forEach(k => {
          const stt = keyStates[k.dataset.ch];
          if (stt) k.classList.add(stt);
        });
      }

      const kb = area.querySelector('#p-kb');
      KB.forEach(rowLetters => {
        const row = document.createElement('div');
        row.className = 'kb-row';
        rowLetters.forEach(ch => {
          const b = document.createElement('button');
          b.className = 'key';
          b.dataset.ch = ch;
          b.textContent = ch;
          b.onclick = () => type(ch);
          row.appendChild(b);
        });
        kb.appendChild(row);
      });
      const actRow = document.createElement('div');
      actRow.className = 'kb-row kb-actions';
      const enter = document.createElement('button');
      enter.className = 'key wide enter';
      enter.textContent = 'إدخال';
      enter.onclick = submit;
      const del = document.createElement('button');
      del.className = 'key wide del';
      del.innerHTML = 'مسح ' + ico('backspace');
      del.onclick = erase;
      actRow.appendChild(enter);
      actRow.appendChild(del);
      kb.appendChild(actRow);

      // إعادة رسم ما سبق من الجولة الحالية
      guesses.forEach((g, r) => {
        const fb = wordleFeedback(g, solution);
        const row = board.children[r];
        AR.letters(g).forEach((ch, i) => {
          const tile = row.children[i];
          tile.textContent = ch;
          tile.classList.add('filled', fb[i]);
        });
      });
      paintKb();

      function curRowEl() { return board.children[guesses.length]; }
      function type(ch) {
        if (status !== 'playing') return;
        if (AR.len(cur) >= 5) return;
        Sfx.play('tap');
        cur += ch;
        const i = AR.len(cur) - 1;
        curRowEl().children[i].textContent = ch;
        curRowEl().children[i].classList.add('filled');
      }
      function erase() {
        if (status !== 'playing') return;
        if (!cur) return;
        cur = AR.letters(cur).slice(0, -1).join('');
        const i = AR.len(cur);
        curRowEl().children[i].textContent = '';
        curRowEl().children[i].classList.remove('filled');
      }
      function shakeRow() {
        const row = curRowEl();
        row.classList.add('shake');
        setTimeout(() => row.classList.remove('shake'), 450);
      }
      function submit() {
        if (status !== 'playing') return;
        if (AR.len(cur) < 5) { toast('أكمل الخمسة حروف'); shakeRow(); return; }
        const guess = AR.norm(cur);
        if (!Dict.has(guess)) { toast('الكلمة دي مش في قاموس اللعبة — جرّب غيرها، المحاولة ما اتحسبتش', 2600); shakeRow(); Sfx.play('bad'); return; }
        const r = guesses.length;
        guesses.push(guess);
        cur = '';
        const fb = wordleFeedback(guess, solution);
        paintRow(r, guess, fb);
        updateKbStates(guess, fb);
        setTimeout(paintKb, 5 * 95);
        if (guess === solution) {
          status = 'won';
          Store.data.practice.p++;
          Store.data.practice.w++;
          Store.save();
          Sfx.play('win');
          FX.celebrate();
          setTimeout(() => endScreen(true), 6 * 95 + 300);
        } else if (guesses.length >= 6) {
          status = 'lost';
          Store.data.practice.p++;
          Store.save();
          Sfx.play('lose');
          setTimeout(() => endScreen(false), 6 * 95 + 300);
        }
        paintRemainingP();
        paintHintBtnP();
      }
      function paintRemainingP() {
        const el = area.querySelector('#p-remaining');
        if (!el) return;
        if (status !== 'playing') { el.textContent = ''; return; }
        const n = remainingCount(Dict.fiveCommon(), guesses, solution);
        el.textContent = guesses.length === 0
          ? 'ابدأ بأي كلمة شائعة — كل تخمين هيضيّق الاحتمالات'
          : 'بالمنطق ده، لسه ' + AR.toArDigits(n) + ' كلمة ممكنة من القائمة';
      }
      function paintHintBtnP() {
        const btn = area.querySelector('#p-hint');
        if (!btn) return;
        const used = hintsUsed.length;
        if (status !== 'playing' || used >= 3) { btn.disabled = true; btn.innerHTML = ico('bulb') + ' تلميح' + (used ? ' (' + AR.toArDigits(used) + '/٣)' : ''); return; }
        const need = [1, 3, 4][used];
        btn.disabled = guesses.length < need;
        btn.innerHTML = ico('bulb') + ' تلميح ' + AR.toArDigits(used + 1) + '/٣' + (guesses.length < need ? ' · بعد ' + AR.toArDigits(need) : '');
      }
      function endScreen(won) {
        const act = area.querySelector('#p-actions');
        act.innerHTML =
          '<div style="text-align:center;width:100%">' +
            '<div class="result-emoji">' + ico(won ? 'trophy' : 'bulb') + '</div>' +
            '<div class="result-title">' + (won ? 'أحسنت!' : 'الكلمة كانت: ' + solution) + '</div>' +
            '<div class="btn-row">' +
              '<button class="btn" id="p-again">' + ico('refresh') + ' كلمة جديدة</button>' +
              '<button class="btn ghost" id="p-back2">كلمة اليوم ←</button>' +
            '</div>' +
          '</div>';
        act.querySelector('#p-again').onclick = newWord;
        act.querySelector('#p-back2').onclick = backToDaily;
      }

      if (status !== 'playing') endScreen(status === 'won');

      // تلميحات التدريب المتدرجة: نفس قواعد اليوم (٣، بعد المحاولات ١ و٣ و٤)
      const hintBtn = area.querySelector('#p-hint');
      hintBtn.onclick = () => {
        const used = hintsUsed.length;
        if (status !== 'playing' || used >= 3) return;
        if (guesses.length < [1, 3, 4][used]) { toast('التلميح ده يتفتح بعد المحاولة ' + AR.toArDigits([1, 3, 4][used])); return; }
        const sol = AR.letters(solution);
        const known = [false, false, false, false, false];
        guesses.forEach(g => wordleFeedback(g, solution).forEach((f, i) => { if (f === 'correct') known[i] = true; }));
        hintsUsed.forEach(i => { known[i] = true; });
        const cand = [0, 1, 2, 3, 4].filter(i => !known[i]);
        if (!cand.length) return;
        const i = cand[Math.floor(Math.random() * cand.length)];
        hintsUsed.push(i);
        const ch = sol[i];
        if (keyStates[ch] !== 'correct') { keyStates[ch] = 'correct'; paintKb(); }
        toast('💡 الحرف رقم ' + AR.toArDigits(i + 1) + ' هو «' + ch + '»');
        Sfx.play('good');
        paintHintBtnP();
      };
      paintRemainingP();
      paintHintBtnP();

      area.querySelector('#p-back').onclick = backToDaily;

      document.onkeydown = (e) => {
        if (!area.isConnected) return;
        if (e.key === 'Enter') submit();
        else if (e.key === 'Backspace') erase();
        else {
          const ch = AR.norm(e.key);
          if (/^[اأإآء-ي]$/.test(e.key)) type(ch);
        }
      };
    }

    function backToDaily() { render(area, dateKey, false); }

    newWord();
  }

  window.GameWordle = { id: ID, render, shareText, grid, practice };
})();
