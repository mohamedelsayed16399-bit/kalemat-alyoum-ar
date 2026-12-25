// كوّن كلمات — ٧ أحرف، كوّن أكبر عدد من الكلمات الصحيحة (٣ أحرف فأكثر).
(function () {
  const ID = 'anagram';

  // الجولة ٣٩ — عدل: أى كلمة صحيحة ممكنة من الحروف لازم تُقبل.
  // ٦٣ مجموعة من ١١٠ كانت بتاخد «كلمة غير صحيحة» على كلمة موجودة فعلا في القاموس.
  // مقتصرة على الأيام القادمة، لأن زيادة الكلمات بتحرّك الهدف (نصف العدد) فيوم متلعب ما بيتغيّرش.
  function formable(w, counts) {
    const need = {};
    for (const c of AR.norm(w)) { need[c] = (need[c] || 0) + 1; if (need[c] > (counts[c] || 0)) return false; }
    return true;
  }
  function completeSet(set, dateKey) {
    if (!set || !set.l || !Array.isArray(set.words)) return set;
    if (!Daily.isLogicFix(dateKey)) return set;
    const counts = {};
    AR.letters(set.l).forEach(c => { counts[c] = (counts[c] || 0) + 1; });
    // كلمات مدرجة مستحيلة التكوين من الحروف (ة بدل ه مثلا: ٥٨ كلمة في
    // المجموعات اليومية الإضافية) كانت بترفع الهدف بكلمات لا يمكن إدخالها.
    const baseWords = set.words.map(w => AR.norm(w)).filter(w => formable(w, counts));
    const have = new Set(baseWords);
    const add = [];
    Dict.all.forEach(w => {
      const nn = AR.norm(w);
      const len = AR.len(nn);
      if (len < 3 || len > set.l.length) return;
      if (have.has(nn)) return;
      if (!formable(nn, counts)) return;
      have.add(nn);
      add.push(nn);
    });
    // الهدف يفضل محسوب على القائمة الأصلية القابلة للتكوين
    return { l: set.l, words: baseWords.concat(add), base: baseWords.length, baseWords };
  }

  function setFor(dateKey) {
    // الجولة ٣٨ — مجموعات جديدة للأيام القادمة فقط، والأيام السابقة تبقى كما هي
    const extra = (typeof ANAGRAM_DAILY === 'undefined') ? [] : ANAGRAM_DAILY;
    return completeSet(Daily.pickFuture(ANAGRAM_SETS, extra, dateKey, 3), dateKey);
  }

  function render(area, dateKey, isArchive, opts) {
    const isPractice = !!(opts && opts.practice);
    const puzzle = isPractice ? opts.puzzle : setFor(dateKey);
    const letters = AR.letters(puzzle.l);
    // من تاريخ الإصلاح الهدف ٤٠٪ من الكلمات المدرجة بدل ٥٠٪: الفوز بمنطق
    // وتجميع معقول، لا باستنزاف كل كلمة تخطر على البال.
    const logicFix = isPractice || Daily.isLogicFix(dateKey);
    const baseCount = puzzle.base || puzzle.words.length;
    const target = logicFix
      ? Math.min(baseCount, Math.max(5, Math.round(baseCount * 0.4)))
      : Math.max(6, Math.round(baseCount * 0.5));
    const day = isPractice ? {} : Store.day(dateKey);
    const done = isPractice ? null : day[ID];
    let found = done ? (done.words || []) : [];
    let cur = '';

    // مربع الكلمة: نص إرشادي واضح بدل شريط فارغ لا يقول شيئا
    function paintCur() {
      const el = area.querySelector('#ana-cur');
      if (!el) return;
      const empty = !cur;
      el.classList.toggle('empty', empty);
      el.textContent = empty ? 'اضغط الحروف فوق لتكوين كلمة' : cur;
    }

    function meter() {
      const pct = Math.min(100, Math.round(found.length / target * 100));
      // توزيع الكلمات الباقية بالأطوال: اللاعب يدور بمنطق (لسه فيه كلمتين
      // من ٤ حروف) بدل تخمين أعمى في الفراغ.
      const baseWords = puzzle.baseWords || puzzle.words;
      const byLen = {};
      baseWords.forEach(w => { if (!found.includes(w)) byLen[AR.len(w)] = (byLen[AR.len(w)] || 0) + 1; });
      const hist = Object.keys(byLen).sort().map(l =>
        AR.toArDigits(l) + ' حروف × ' + AR.toArDigits(byLen[l])).join(' · ');
      return '<div class="ana-meter"><div style="width:' + pct + '%"></div></div>' +
        '<div class="sub" style="text-align:center;margin-top:6px">وجدت ' + AR.toArDigits(found.length) +
        ' من ' + AR.toArDigits(target) + ' كلمات للفوز' + (found.length >= target ? ' 🎉' : '') +
        ' <span style="color:var(--muted)">(يوجد ' + AR.toArDigits(puzzle.words.length) + ' كلمة ممكنة)</span></div>' +
        (hist ? '<div class="sub" style="text-align:center">لسه ما اتوجدش من القائمة: ' + hist + '</div>' : '');
    }

    function paint() {
      area.innerHTML =
        '<div class="panel">' +
          (isPractice
            ? '<h2>التدريب: كوّن كلمات ' + ico('target') + '</h2>' +
              '<div class="sub">أحرف عشوائية بلا تأثير على سلسلتك — كل حرف يستخدم مرة واحدة في الكلمة</div>'
            : '<h2>كوّن كلمات ' + ico('puzzle') + ' <span class="streak-pill">' + ico('flame') + ' ' + AR.toArDigits(Store.stats(ID).streak) + '</span></h2>' +
              '<div class="sub">كوّن كلمات صحيحة من ٣ أحرف فأكثر باستخدام هذه الأحرف — كل حرف يستخدم مرة واحدة في الكلمة</div>') +
          '<div class="hive" id="hive"></div>' +
          '<div class="ana-input empty" id="ana-cur">اضغط الحروف فوق لتكوين كلمة</div>' +
          '<div class="ana-actions">' +
            '<button class="btn ana-go" id="ana-go">تحقق ✓</button>' +
            '<div class="ana-sub">' +
              '<button class="btn small ghost" id="ana-del">حذف حرف ' + ico('backspace') + '</button>' +
              '<button class="btn small ghost" id="ana-clear">مسح الكلمة</button>' +
              '<button class="btn small ghost" id="ana-shuffle">خلط ' + ico('shuffle') + '</button>' +
            '</div>' +
          '</div>' +
          '<div id="ana-meter">' + meter() + '</div>' +
          '<div class="found-list" id="found"></div>' +
          '<div class="btn-row" id="ana-end"></div>' +
          '<div class="practice-link"><button class="btn ghost small" id="ana-hint">' + ico('bulb') + ' تلميح</button>' +
          (isPractice ? '' : ' <button class="btn ghost small" id="ana-practice">' + ico('target') + ' وضع التدريب</button>') + '</div>' +
        '</div>';
      if (!isPractice) {
        const pb = area.querySelector('#ana-practice');
        if (pb) pb.onclick = () => practice(area, dateKey);
      }
      // تلميحات متدرجة: ٣ في اليوم، كل واحد يكشف أول حرف وطول أقصر كلمة
      // لسه ما اتوجدتش — يدّي اتجاه بحث، مش الإجابة نفسها.
      let practiceHints = 0;
      const hintsUsed = () => isPractice ? practiceHints
        : (typeof day[ID + 'h'] === 'number' ? day[ID + 'h'] : (day[ID + 'h'] ? 1 : 0));
      const hintBtn = area.querySelector('#ana-hint');
      function paintHintBtn() {
        if (!hintBtn) return;
        const used = hintsUsed();
        hintBtn.disabled = used >= 3;
        hintBtn.innerHTML = ico('bulb') + ' تلميح ' + AR.toArDigits(Math.min(used + 1, 3)) + '/٣';
      }
      if (hintBtn) hintBtn.onclick = () => {
        if (hintsUsed() >= 3) return;
        const baseWords = puzzle.baseWords || puzzle.words;
        const remaining = baseWords.filter(w => !found.includes(w))
          .sort((a, b) => AR.len(a) - AR.len(b));
        if (!remaining.length) { toast('وجدت كل كلمات القائمة 🎉'); return; }
        if (isPractice) practiceHints++;
        else { day[ID + 'h'] = hintsUsed() + 1; Store.save(); }
        const w = remaining[0];
        toast('💡 فيه كلمة من ' + AR.toArDigits(AR.len(w)) + ' أحرف تبدأ بـ «' + AR.letters(w)[0] + '»', 3200);
        Sfx.play('good');
        paintHintBtn();
      };
      paintHintBtn();

      const hive = area.querySelector('#hive');
      const usedBtns = [];
      function drawLetters() {
        hive.innerHTML = '';
        usedBtns.length = 0;
        letters.forEach((ch, idx) => {
          const b = document.createElement('button');
          b.className = 'hive-letter';
          b.textContent = ch;
          b.onclick = () => {
            b.disabled = true;
            b.classList.add('sel');
            usedBtns.push(b);
            Sfx.play('tap');
            cur += ch;
            paintCur();
          };
          hive.appendChild(b);
        });
      }
      drawLetters();
      paintCur();
      function freeLast() {
        const b = usedBtns.pop();
        if (b) { b.disabled = false; b.classList.remove('sel'); }
      }
      function freeAll() {
        while (usedBtns.length) freeLast();
      }

      function refreshFound() {
        const fl = area.querySelector('#found');
        fl.innerHTML = found.map(w => '<span class="found-word">' + w + '</span>').join('');
        const m = area.querySelector('#ana-meter');
        if (m) m.innerHTML = meter();
      }
      refreshFound();

      area.querySelector('#ana-go').onclick = () => {
        const w = AR.norm(cur);
        // أي رفض يحرّر الأحرف: كانت تبقى محجوزة فيضطر اللاعب للبحث عن زر المسح ليكمل
        function reject(msg) { toast(msg); Sfx.play('bad'); cur = ''; paintCur(); freeAll(); }
        if (AR.len(w) < 3) { toast('٣ أحرف على الأقل'); Sfx.play('bad'); return; }
        if (found.includes(w)) { toast('وجدتها بالفعل'); cur = ''; paintCur(); freeAll(); return; }
        if (!Dict.has(w)) { reject('الكلمة دي مش في قاموس اللعبة — جرّب غيرها'); return; }
        if (!canFormLocal(w)) { reject('الأحرف لا تكوّن هذه الكلمة'); return; }
        if (!puzzle.words.includes(w)) {
          // في القاموس لكن ليست ضمن قائمة اليوم — نقبلها كإضافة شرفية
          found.push(w);
          toast('كلمة إضافية! +' + AR.toArDigits(w.length) + ' 🌟');
        } else {
          found.push(w);
          toast('أحسنت! +' + AR.toArDigits(w.length));
        }
        Sfx.play('good');
        cur = '';
        paintCur();
        freeAll();
        refreshFound();
        if (!done && !isPractice) {
          day[ID + 'p'] = { words: found };
          Store.save();
        }
        if (found.length >= target && !done) finish(true);
      };
      area.querySelector('#ana-del').onclick = () => {
        cur = AR.letters(cur).slice(0, -1).join('');
        freeLast();
        paintCur();
      };
      area.querySelector('#ana-clear').onclick = () => { cur = ''; freeAll(); paintCur(); };
      area.querySelector('#ana-shuffle').onclick = () => {
        for (let i = letters.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [letters[i], letters[j]] = [letters[j], letters[i]];
        }
        cur = '';
        paintCur();
        drawLetters();
      };

      const end = area.querySelector('#ana-end');
      const finishBtn = document.createElement('button');
      finishBtn.className = 'btn ghost small';
      finishBtn.textContent = 'إنهاء وحساب النتيجة';
      finishBtn.onclick = () => finish(found.length >= target);
      end.appendChild(finishBtn);

      function finish(won) {
        if (!done) { Sfx.play(won ? 'win' : 'lose'); if (won) FX.celebrate(); }
        if (isPractice) {
          if (!Store.data.practiceGames) Store.data.practiceGames = {};
          const pr = Store.data.practiceGames[ID] = Store.data.practiceGames[ID] || { p: 0, w: 0 };
          pr.p++; if (won) pr.w++;
          Store.save();
        } else {
          recordResult(ID, dateKey, won, found.length, { found: found.length, target, words: found });
        }
        end.innerHTML =
          '<div style="text-align:center;width:100%">' +
            '<div class="result-emoji">' + ico(won ? 'trophy' : 'puzzle') + '</div>' +
            '<div class="result-title">' + (won ? AR.grade(found.length / target) + ' كوّنت ' + AR.toArDigits(found.length) + ' كلمة' : 'كوّنت ' + AR.toArDigits(found.length) + ' من ' + AR.toArDigits(target)) + '</div>' +
            '<details style="margin-top:10px;text-align:right"><summary style="cursor:pointer;color:var(--accent);font-weight:700">كل الكلمات الممكنة (' + AR.toArDigits(puzzle.words.length) + ')</summary>' +
              '<div class="found-list" style="margin-top:8px">' +
                puzzle.words.map(w => '<span class="found-word" style="' + (found.includes(w) ? '' : 'opacity:.45;border-color:var(--line);color:var(--muted)') + '">' + w + '</span>').join('') +
              '</div></details>' +
            '<div class="btn-row">' +
              (isPractice
                ? '<button class="btn" id="a-again">' + ico('refresh') + ' جولة جديدة</button>' +
                  '<button class="btn ghost" id="a-back">لعبة اليوم ←</button>'
                : '<button class="btn" id="a-share">' + ico('share') + ' شارك النتيجة</button>' +
                  '<button class="btn ghost" id="a-next">اللعبة التالية ←</button>' +
                  '<button class="btn ghost" id="a-practice2">' + ico('target') + ' تدريب</button>') +
            '</div>' +
          '</div>';
        if (isPractice) {
          end.querySelector('#a-again').onclick = () => practice(area, dateKey);
          end.querySelector('#a-back').onclick = () => render(area, dateKey, false);
        } else {
          end.querySelector('#a-share').onclick = () => shareOrCopy(shareText(dateKey));
          end.querySelector('#a-next').onclick = () => App.nextGame(ID);
          end.querySelector('#a-practice2').onclick = () => practice(area, dateKey);
        }
        finishBtn.remove();
        App.refreshTabs();
      }

      if (done) finish(done.won);
    }

    function canFormLocal(w) {
      const pool = {};
      for (const ch of letters) pool[ch] = (pool[ch] || 0) + 1;
      for (const ch of w) { if (!pool[ch]) return false; pool[ch]--; }
      return true;
    }

    paint();
  }

  function shareText(dateKey) {
    const done = Store.day(dateKey)[ID];
    return 'كلمات اليوم | كوّن كلمات 🧩\n' + AR.formatDate(Daily.parse(dateKey)) + '\nكوّنت ' +
      AR.toArDigits(done.found) + ' كلمة من ' + AR.toArDigits(done.target) + ' مطلوبة\nhttps://mohamedelsayed16399-bit.github.io/kalemat-alyoum-ar/';
  }

  // وضع التدريب: مجموعة أحرف عشوائية بلا حدود، لا تمس نتيجة اليوم ولا السلسلة
  function practice(area, dateKey) {
    const pool = typeof ANAGRAM_EXTRA !== 'undefined' ? ANAGRAM_SETS.concat(ANAGRAM_EXTRA) : ANAGRAM_SETS;
    const puzzle = completeSet(pool[Math.floor(Math.random() * pool.length)], Daily.LOGIC_FIX_FROM);
    render(area, dateKey, false, { practice: true, puzzle });
  }

  window.GameAnagram = { id: ID, render, shareText, practice };
})();
