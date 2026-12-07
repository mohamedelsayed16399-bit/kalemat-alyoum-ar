// كلمة اليوم — ووردل عربي: خمّن كلمة من ٥ حروف في ٦ محاولات.
(function () {
  const ID = 'wordle';
  const KB = [
    ['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج'],
    ['ش','س','ي','ب','ل','ا','ت','ن','م','ك','ط'],
    ['ئ','ء','ؤ','ر','لا','ى','ة','و','ز','ظ','ذ','د']
  ];

  function solutionFor(dateKey) {
    return Daily.pick(Dict.five(), dateKey, 1);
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

    area.innerHTML =
      '<div class="panel">' +
        '<h2>كلمة اليوم <span class="streak-pill">🔥 ' + AR.toArDigits(Store.stats(ID).streak) + '</span></h2>' +
        '<div class="sub">خمّن الكلمة من ٥ حروف — عندك ٦ محاولات</div>' +
        '<div class="board" id="board"></div>' +
        '<div class="kb" id="kb"></div>' +
        '<div class="btn-row" id="w-actions"></div>' +
        '<div class="practice-link">' +
          '<button class="btn ghost small" id="w-hint">💡 تلميح — مرة واحدة</button> ' +
          '<button class="btn ghost small" id="w-practice">🎯 وضع التدريب — بلا تأثير على سلسلتك</button>' +
        '</div>' +
      '</div>';

    area.querySelector('#w-practice').onclick = () => practice(area, dateKey);

    // تلميح اليوم: يكشف حرفًا واحدًا بموضعه، مرة واحدة في اليوم
    const hintBtn = area.querySelector('#w-hint');
    if (st.hint != null || st.status !== 'playing') hintBtn.disabled = true;

    function revealHint() {
      if (st.status !== 'playing' || st.hint != null) return;
      const sol = AR.letters(solution);
      const known = [false, false, false, false, false];
      st.guesses.forEach(g => wordleFeedback(g, solution).forEach((f, i) => { if (f === 'correct') known[i] = true; }));
      const cand = [0, 1, 2, 3, 4].filter(i => !known[i]);
      if (!cand.length) return;
      const i = cand[Math.floor(Math.random() * cand.length)];
      st.hint = i;
      Store.save();
      hintBtn.disabled = true;
      const ch = sol[i];
      if (keyStates[ch] !== 'correct') { keyStates[ch] = 'correct'; paintKb(); }
      toast('💡 الحرف رقم ' + AR.toArDigits(i + 1) + ' هو «' + ch + '»');
      Sfx.play('good');
      clearHintOffer();
    }
    hintBtn.onclick = revealHint;

    // تلميح تلقائي بعد محاولتين فاشلتين: يقترح المساعدة في مكانها بدل أن يغلق اللاعب اللعبة
    function clearHintOffer() {
      const o = area.querySelector('#w-hint-offer');
      if (o) o.remove();
      const pl = area.querySelector('.practice-link');
      if (pl) pl.style.display = '';
    }
    function maybeOfferHint() {
      if (st.status !== 'playing' || st.hint != null || st.guesses.length < 2) return;
      if (area.querySelector('#w-hint-offer')) return;
      const act = area.querySelector('#w-actions');
      if (!act) return;
      const box = document.createElement('div');
      box.id = 'w-hint-offer';
      box.className = 'hint-offer';
      box.innerHTML = '<span>تعثرت مرتين — تحب تلميحا يكشف حرفا في مكانه؟</span>' +
        '<button class="btn ghost small" id="w-hint2">💡 اكشف حرفا</button>';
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
    setTimeout(() => { try { keepRowVisible(); } catch (_) {} }, 40);

    let cur = '';
    const keyStates = {};

    // الجولة ٥٧ — على الموبايل الكيبورد ملزوق تحت، فبنخلّي صف اللعب الحالي ظاهر فوقه على طول
    function keepRowVisible() {
      const panel = area.querySelector('.panel');
      const kb = area.querySelector('.kb');
      const row = board.children[st.guesses.length];
      if (!panel || !row) return;
      const pr = panel.getBoundingClientRect();
      const rr = row.getBoundingClientRect();
      const kbH = kb ? kb.getBoundingClientRect().height : 0;
      const bottom = pr.bottom - kbH;
      if (rr.bottom > bottom || rr.top < pr.top) {
        panel.scrollTop += Math.round((rr.top - pr.top) - Math.max(0, (bottom - pr.top - rr.height) / 2));
      }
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
    del.textContent = 'مسح ⌫';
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
      if (!Dict.has(guess)) { toast('الكلمة غير موجودة في القاموس'); shakeRow(); Sfx.play('bad'); return; }
      const r = st.guesses.length;
      st.guesses.push(guess);
      cur = '';
      const fb = wordleFeedback(guess, solution);
      paintRow(r, guess, fb, true);
      setTimeout(() => { try { keepRowVisible(); } catch (_) {} }, 420);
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
        recordResult(ID, dateKey, true, 7 - st.guesses.length, { tries: st.guesses.length });
        setTimeout(() => endScreen(true), 6 * 95 + 300);
      } else if (st.guesses.length >= 6) {
        st.status = 'lost';
        Sfx.play('lose');
        recordResult(ID, dateKey, false, 0, { tries: 6 });
        setTimeout(() => endScreen(false), 6 * 95 + 300);
      }
      Store.save();
      if (st.status === 'playing') setTimeout(maybeOfferHint, 6 * 95 + 350);
    }

    function endScreen(won) {
      const tries = st.guesses.length;
      const praise = ['','عبقري! 🏆','ممتاز! 🌟','أحسنت! 👏','جيد جدا! 👍','نجوت بصعوبة! 😅','بأعجوبة! 😮‍💨'];
      const act = area.querySelector('#w-actions');
      act.innerHTML =
        '<div style="text-align:center;width:100%">' +
          '<div class="result-emoji">' + (won ? '🎉' : '💡') + '</div>' +
          '<div class="result-title">' + (won ? praise[tries] : 'الكلمة كانت: ' + solution) + '</div>' +
          '<div class="result-sub">' + (won ? 'حللتها في ' + AR.toArDigits(tries) + ' من ٦ محاولات' + (st.hint != null ? ' — بمساعدة تلميح 💡' : '') : 'حظ أوفر غدا!') + '</div>' +
          '<div class="btn-row">' +
            '<button class="btn" id="w-share">📤 شارك النتيجة</button>' +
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
    let hintUsed = false;
    const keyStates = {};

    function newWord() {
      const pool = Dict.five();
      do { solution = pool[Math.floor(Math.random() * pool.length)]; }
      while (pool.length > 1 && solution === todaysSolution);
      guesses = [];
      status = 'playing';
      cur = '';
      hintUsed = false;
      Object.keys(keyStates).forEach(k => delete keyStates[k]);
      draw();
    }

    function draw() {
      const pr = Store.data.practice;
      area.innerHTML =
        '<div class="panel">' +
          '<h2>وضع التدريب 🎯</h2>' +
          '<div class="sub">كلمات عشوائية بلا حدود — لا تؤثر على سلسلتك. رصيدك: ' + AR.toArDigits(pr.w) + ' فوز من ' + AR.toArDigits(pr.p) + '</div>' +
          '<div class="board" id="p-board"></div>' +
          '<div class="kb" id="p-kb"></div>' +
          '<div class="btn-row" id="p-actions"></div>' +
          '<div class="practice-link">' +
            '<button class="btn ghost small" id="p-hint">💡 تلميح — مرة واحدة</button> ' +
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
      del.textContent = 'مسح ⌫';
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
        if (!Dict.has(guess)) { toast('الكلمة غير موجودة في القاموس'); shakeRow(); Sfx.play('bad'); return; }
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
      }
      function endScreen(won) {
        const act = area.querySelector('#p-actions');
        act.innerHTML =
          '<div style="text-align:center;width:100%">' +
            '<div class="result-emoji">' + (won ? '🎉' : '💡') + '</div>' +
            '<div class="result-title">' + (won ? 'أحسنت!' : 'الكلمة كانت: ' + solution) + '</div>' +
            '<div class="btn-row">' +
              '<button class="btn" id="p-again">🔄 كلمة جديدة</button>' +
              '<button class="btn ghost" id="p-back2">كلمة اليوم ←</button>' +
            '</div>' +
          '</div>';
        act.querySelector('#p-again').onclick = newWord;
        act.querySelector('#p-back2').onclick = backToDaily;
      }

      if (status !== 'playing') endScreen(status === 'won');

      // تلميح التدريب: حرف واحد بموضعه، مرة واحدة في الجولة
      const hintBtn = area.querySelector('#p-hint');
      if (hintUsed || status !== 'playing') hintBtn.disabled = true;
      hintBtn.onclick = () => {
        if (status !== 'playing' || hintUsed) return;
        const sol = AR.letters(solution);
        const known = [false, false, false, false, false];
        guesses.forEach(g => wordleFeedback(g, solution).forEach((f, i) => { if (f === 'correct') known[i] = true; }));
        const cand = [0, 1, 2, 3, 4].filter(i => !known[i]);
        if (!cand.length) return;
        hintUsed = true;
        const i = cand[Math.floor(Math.random() * cand.length)];
        hintBtn.disabled = true;
        const ch = sol[i];
        if (keyStates[ch] !== 'correct') { keyStates[ch] = 'correct'; paintKb(); }
        toast('💡 الحرف رقم ' + AR.toArDigits(i + 1) + ' هو «' + ch + '»');
        Sfx.play('good');
      };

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
