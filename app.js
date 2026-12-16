/* ═══════════════════════════════════════════════════════════════
   AI 리셉션 (가칭) — app.js
   · 헤더 / 모바일 메뉴 / 등장 애니메이션
   · 부재중 손실 계산기 (실시간)
   · 업종별 AI 응대 데모 시뮬레이터 (단계별 재생 + 문자 + 사장님 알림)
   · 무료 파일럿 신청 요약 · 복사
   외부 라이브러리 없음. 서버로 아무것도 보내지 않습니다.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  /* ───────────── 공통 유틸 ───────────── */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var fmt = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };
  var reduceMotion = function () {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  var smoothPref = function () { return reduceMotion() ? 'auto' : 'smooth'; };

  /* ═════════════════════════ 1. 헤더 · 모바일 메뉴 ═════════════════════════ */
  var header = $('#siteHeader');
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var navToggle = $('#navToggle');
  var siteNav = $('#siteNav');
  function setNav(open) {
    document.body.classList.toggle('nav-open', open);
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    }
  }
  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      setNav(!document.body.classList.contains('nav-open'));
    });
    siteNav.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) setNav(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 920) setNav(false);
    });
  }

  /* ═════════════════════════ 2. 등장 애니메이션 ═════════════════════════ */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion()) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ═════════════════════════ 3. 부재중 손실 계산기 ═════════════════════════ */
  var PLANS = {
    light: { name: '라이트', fee: 39000 },
    standard: { name: '스탠다드', fee: 89000 },
    pro: { name: '프로', fee: 179000 }
  };

  var calc = { price: 50000, calls: 3, rate: 30, plan: 'standard' };

  var calcDom = {
    priceRange: $('#priceRange'),
    callsRange: $('#callsRange'),
    rateRange: $('#rateRange'),
    priceOut: $('#priceOut'),
    callsOut: $('#callsOut'),
    rateOut: $('#rateOut'),
    lossMonth: $('#lossMonth'),
    lossYear: $('#lossYear'),
    lossBookings: $('#lossBookings'),
    lossShort: $('#lossShort'),
    barLoss: $('#barLoss'),
    barFee: $('#barFee'),
    breakEven: $('#breakEven'),
    feeOut: $('#feeOut'),
    feeLabel: $('#feeLabel'),
    feeShort: $('#feeShort'),
    feeShortLabel: $('#feeShortLabel'),
    ratioOut: $('#ratioOut'),
    formulaOut: $('#formulaOut')
  };
  var presetChips = $$('.chip[data-price]');
  var planBtns = $$('.seg-btn[data-plan]');

  function manwon(n) {
    if (n >= 100000000) {
      return (n / 100000000).toFixed(1).replace(/\.0$/, '') + '억 원';
    }
    if (n >= 10000) {
      var v = n / 10000;
      var text = v >= 100 ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(1).replace(/\.0$/, '');
      return text + '만 원';
    }
    return fmt(n) + '원';
  }

  function paintRange(input) {
    if (!input) return;
    var min = Number(input.min), max = Number(input.max), val = Number(input.value);
    var pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--pct', pct.toFixed(1) + '%');
  }

  function updateCalc() {
    if (!calcDom.priceRange) return;

    var price = calc.price;
    var calls = calc.calls;
    var rate = calc.rate;
    var plan = PLANS[calc.plan];

    var monthlyBookings = calls * 30 * (rate / 100);
    var lossMonth = price * monthlyBookings;
    var lossYear = lossMonth * 12;
    var fee = plan.fee;
    var breakEven = fee / price;
    var ratio = lossMonth / fee;

    var beText = breakEven < 0.1 ? breakEven.toFixed(2) : breakEven.toFixed(1);
    var ratioText = ratio >= 100 ? fmt(ratio) : ratio.toFixed(1);

    calcDom.priceOut.textContent = fmt(price) + '원';
    calcDom.callsOut.textContent = calls + '통';
    calcDom.rateOut.textContent = rate + '%';

    calcDom.lossMonth.textContent = fmt(lossMonth);
    calcDom.lossYear.textContent = fmt(lossYear) + '원';
    calcDom.lossBookings.textContent = fmt(monthlyBookings) + '건';
    calcDom.lossShort.textContent = manwon(lossMonth);

    calcDom.feeOut.textContent = fmt(fee);
    calcDom.feeLabel.textContent = plan.name + ' 월 요금';
    calcDom.feeShort.textContent = manwon(fee);
    calcDom.feeShortLabel.textContent = plan.name + ' 요금';
    calcDom.breakEven.textContent = beText;
    calcDom.ratioOut.textContent = ratioText;
    calcDom.formulaOut.textContent =
      '하루 ' + calls + '통 × 30일 × 전환 ' + rate + '% × ' + fmt(price) + '원';

    var maxVal = Math.max(lossMonth, fee, 1);
    calcDom.barLoss.style.width = clamp((lossMonth / maxVal) * 100, 2, 100).toFixed(1) + '%';
    calcDom.barFee.style.width = clamp((fee / maxVal) * 100, 2, 100).toFixed(1) + '%';

    presetChips.forEach(function (chip) {
      chip.classList.toggle('is-active', Number(chip.dataset.price) === price);
    });
    planBtns.forEach(function (btn) {
      var active = btn.dataset.plan === calc.plan;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function bindCalc() {
    if (!calcDom.priceRange) return;

    calcDom.priceRange.addEventListener('input', function () {
      calc.price = Number(calcDom.priceRange.value);
      paintRange(calcDom.priceRange);
      updateCalc();
    });
    calcDom.callsRange.addEventListener('input', function () {
      calc.calls = Number(calcDom.callsRange.value);
      paintRange(calcDom.callsRange);
      updateCalc();
    });
    calcDom.rateRange.addEventListener('input', function () {
      calc.rate = Number(calcDom.rateRange.value);
      paintRange(calcDom.rateRange);
      updateCalc();
    });

    presetChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var value = Number(chip.dataset.price);
        calc.price = value;
        var min = Number(calcDom.priceRange.min), max = Number(calcDom.priceRange.max);
        calcDom.priceRange.value = String(clamp(value, min, max));
        paintRange(calcDom.priceRange);
        updateCalc();
      });
    });

    planBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        calc.plan = btn.dataset.plan;
        updateCalc();
      });
    });

    [calcDom.priceRange, calcDom.callsRange, calcDom.rateRange].forEach(paintRange);
    updateCalc();
  }

  /* ═════════════════════════ 4. 업종별 데모 시뮬레이터 ═════════════════════════ */
  var PHASES = ['AI 인사', '의도 파악', '날짜·시간·메뉴 확인', '예약 확정', '문자·사장님 알림'];

  var SCENARIOS = [
    {
      id: 'salon',
      store: '살롱 하루',
      initial: '살',
      setup: [
        '커트 2.5만 · 전체염색 9만 · 함께 11만',
        '소요 2시간 30분',
        '토요일 14:00 마감 · 15:30 / 16:00 가능',
        '예약금 없음 · 주차 30분 무료'
      ],
      messages: [
        { who: 'ai', phase: 0, text: '안녕하세요, 살롱 하루입니다. AI 접수원이 받고 있습니다. 통화 내용은 예약 확인을 위해서만 기록돼요. 어떤 도움이 필요하세요?' },
        { who: 'guest', phase: 1, text: '네, 토요일 오후에 커트랑 염색 되나요?' },
        { who: 'ai', phase: 1, text: '네, 토요일 오후에 가능한 시간 확인해 드릴게요. 커트와 염색을 같이 하시는 거죠?' },
        { who: 'guest', phase: 1, text: '네, 같이요. 가격은 얼마예요?' },
        { who: 'ai', phase: 2, text: '커트는 2만 5천 원, 전체 염색은 9만 원이고요. 같이 하시면 11만 원이에요. 기장이 길면 추가될 수 있어요. 토요일은 오후 2시가 마감됐고, 3시 30분이나 4시에 가능합니다. 어느 쪽이 편하세요?' },
        { who: 'guest', phase: 2, text: '3시 30분이요.' },
        { who: 'ai', phase: 2, text: '네, 12월 19일 토요일 오후 3시 30분, 커트하고 전체 염색으로 잡아드릴게요. 성함과 연락처 여쭤볼게요.' },
        { who: 'guest', phase: 2, text: '김서연이고, 010-0000-5678이요.' },
        { who: 'ai', phase: 3, text: '김서연님, 010-0000-5678 맞으시죠? 12월 19일 토요일 오후 3시 30분, 커트하고 전체 염색으로 예약 접수했어요. 두 시술 합쳐서 두 시간 반 정도 걸리고요, 예약금은 없습니다. 지금 확인 문자 보내드렸으니 확인해 주세요. 감사합니다.' }
      ],
      sms: {
        to: '010-0000-5678 · 발송 완료',
        body: '[살롱 하루] 김서연님, 예약이 접수되었습니다.\n▸ 일시: 12월 19일(토) 오후 3:30\n▸ 시술: 커트 + 전체 염색 (약 2시간 30분)\n▸ 금액: 110,000원~ (기장에 따라 변동)\n▸ 주소: 서울 ○○구 ○○로 12, 1층\n▸ 예약금 없음 · 10분 이상 늦으시면 매장으로 연락 주세요.'
      },
      owner: {
        body: '[AI 접수] 새 예약 1건\n· 김서연 / 010-0000-5678 (첫 방문)\n· 12/19(토) 15:30 · 커트+전체 염색 (약 2시간 30분)\n· 가격 문의 → 커트+전체염색 11만 원 안내\n· 매장 확인 후 확정해 주세요'
      }
    },
    {
      id: 'auto',
      store: '한길 자동차정비',
      initial: '한',
      setup: [
        '기본 점검 30분 · 수리 시 점검비 무료',
        '수리비는 견적 먼저 안내',
        '평일 09:00~18:00 · 토 09:00~13:00',
        '내일 10:00 / 모레 14:00 가능'
      ],
      messages: [
        { who: 'ai', phase: 0, text: '안녕하세요, 한길 자동차정비입니다. AI 접수원이 받고 있습니다. 통화 내용은 예약 확인을 위해서만 기록돼요. 차량에 어떤 문제가 있으세요?' },
        { who: 'guest', phase: 1, text: '출발할 때 앞쪽에서 끽끽 소리가 나요. 브레이크 쪽인가 싶어서요.' },
        { who: 'ai', phase: 1, text: '브레이크 쪽 소리라면 안전운행에 주의하셔야 해요. 차종과 연식 알려주시겠어요?' },
        { who: 'guest', phase: 1, text: '아반떼 2019년식이요.' },
        { who: 'ai', phase: 1, text: '아반떼 2019년식이시군요. 수리비가 궁금하실 텐데요, 정확한 비용은 차량을 봐야 알 수 있어요. 기본 점검은 30분 정도 걸리고, 수리하시면 점검비는 받지 않아요. 수리비는 견적 먼저 드리고 진행 여부를 정하시면 됩니다.' },
        { who: 'guest', phase: 2, text: '그럼 언제 가면 돼요?' },
        { who: 'ai', phase: 2, text: '내일 오전 10시나 모레 오후 2시에 입고 가능해요. 어느 쪽이 편하세요?' },
        { who: 'guest', phase: 2, text: '내일 10시요.' },
        { who: 'ai', phase: 2, text: '네, 내일 12월 17일 목요일 오전 10시에 점검 예약 잡아드릴게요. 성함과 연락처 부탁드립니다.' },
        { who: 'guest', phase: 2, text: '박정호, 010-0000-4821이요.' },
        { who: 'ai', phase: 3, text: '박정호님, 010-0000-4821 맞으시죠? 내일 12월 17일 오전 10시, 아반떼 2019년식 점검 예약 접수했어요. 차 키를 맡기고 가시면 되고요. 확인 문자 지금 보내드렸습니다. 감사합니다.' }
      ],
      sms: {
        to: '010-0000-4821 · 발송 완료',
        body: '[한길 자동차정비] 박정호님, 점검 예약이 접수되었습니다.\n▸ 일시: 12월 17일(목) 오전 10:00\n▸ 차량: 아반떼 2019년식\n▸ 증상: 출발 시 앞쪽에서 ‘끽끽’ 소리\n▸ 점검: 약 30분 · 수리 시 견적 먼저 안내 · 수리 시 점검비 무료\n▸ 주소: ○○시 ○○구 ○○로 45'
      },
      owner: {
        body: '[AI 접수] 새 예약 1건\n· 박정호 / 010-0000-4821\n· 12/17(목) 10:00 · 아반떼 2019년식\n· 증상: 출발 시 앞쪽 ‘끽끽’ 소리 (브레이크 의심)\n· 요청: 견적 먼저 안내 후 진행'
      }
    },
    {
      id: 'dental',
      store: '바른미소 치과',
      initial: '바',
      setup: [
        '초진 예약 · 예약금 없음',
        '진단·치료는 원장님 진료 후 안내',
        '오늘 마감 · 내일 10:30 / 16:00 가능',
        '주차 2대 · 3층'
      ],
      messages: [
        { who: 'ai', phase: 0, text: '안녕하세요, 바른미소 치과입니다. AI 접수원이 받고 있습니다. 통화 내용은 예약 확인을 위해서만 기록돼요. 어떤 점이 불편하세요?' },
        { who: 'guest', phase: 1, text: '사랑니가 아파서요. 처음 가는 건데 내일 진료 볼 수 있을까요?' },
        { who: 'ai', phase: 1, text: '네, 처음 내원이시면 초진으로 안내드릴게요. 지금 많이 아프신 건가요?' },
        { who: 'guest', phase: 1, text: '괜찮을 때도 있는데 가끔 욱신거려요.' },
        { who: 'ai', phase: 1, text: '많이 아프시면 오늘 바로 보셔야 하는데, 오늘은 예약이 마감됐어요. 내일 오전 10시 30분이나 오후 4시에 초진 예약이 가능해요. 어느 쪽이 편하세요?' },
        { who: 'guest', phase: 2, text: '내일 오전 10시 30분이요.' },
        { who: 'ai', phase: 2, text: '네, 진단과 치료는 원장님이 진료 후에 안내드리고요, 예약금은 없습니다. 성함과 연락처 부탁드립니다.' },
        { who: 'guest', phase: 2, text: '이수민, 010-0000-2233이요.' },
        { who: 'ai', phase: 3, text: '이수민님, 010-0000-2233 맞으시죠? 내일 12월 17일 오전 10시 30분, 초진 예약 접수했어요. 신분증 챙겨오시면 되고, 주차는 건물 뒤에 두 대까지 가능해요. 확인 문자 보내드렸습니다. 감사합니다.' }
      ],
      sms: {
        to: '010-0000-2233 · 발송 완료',
        body: '[바른미소 치과] 이수민님, 초진 예약이 접수되었습니다.\n▸ 일시: 12월 17일(목) 오전 10:30\n▸ 진료: 초진 (사랑니 통증)\n▸ 준비물: 신분증\n▸ 주차: 건물 뒤 2대까지 가능\n▸ 주소: ○○시 ○○구 ○○로 88, 3층'
      },
      owner: {
        body: '[AI 접수] 새 환자 1건\n· 이수민 / 010-0000-2233 (초진)\n· 12/17(목) 10:30\n· 증상: 사랑니가 가끔 욱신거림\n· 참고: 오늘 마감 · 내일 10:30 배정'
      }
    }
  ];

  var demo = {
    index: 0,
    shown: 0,
    playing: false,
    token: 0,
    run: 0,
    seconds: 0,
    timerId: null,
    soundOn: false,
    waits: []
  };

  var demoDom = {};
  var speechSupported = ('speechSynthesis' in window) && (typeof window.SpeechSynthesisUtterance === 'function');
  var speechTimer = null;
  var typingEl = null;

  function cacheDemoDom() {
    demoDom = {
      phone: $('.phone'),
      store: $('#demoStore'),
      avatar: $('#demoAvatar'),
      stateText: $('#demoCallStateText'),
      timer: $('#demoTimer'),
      transcript: $('#transcript'),
      empty: $('#transcriptEmpty'),
      phaseSegs: $$('#phaseSegs i'),
      phaseCount: $('#phaseCount'),
      phaseCaption: $('#phaseCaption'),
      play: $('#demoPlay'),
      next: $('#demoNext'),
      reset: $('#demoReset'),
      sound: $('#demoSound'),
      smsCard: $('#smsCard'),
      smsBody: $('#smsBody'),
      smsTo: $('#smsTo'),
      ownerCard: $('#ownerCard'),
      ownerBody: $('#ownerBody'),
      setup: $('#setupChips'),
      panel: $('#demoPanel'),
      tabs: $$('.demo-tab')
    };
  }

  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* 재생 예약을 취소 가능하게 만든 sleep */
  function sleep(ms) {
    return new Promise(function (resolve) {
      var w = { id: 0, resolve: resolve };
      w.id = setTimeout(function () {
        var idx = demo.waits.indexOf(w);
        if (idx > -1) demo.waits.splice(idx, 1);
        resolve(true);
      }, ms);
      demo.waits.push(w);
    });
  }
  function cancelSleeps() {
    demo.waits.forEach(function (w) { clearTimeout(w.id); w.resolve(false); });
    demo.waits = [];
  }

  /* 음성 합성(브라우저 내장 한국어 음성) — 선택 기능 */
  function stopSpeech() {
    if (!speechSupported) return;
    if (speechTimer) { clearTimeout(speechTimer); speechTimer = null; }
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  function speak(text, who) {
    if (!speechSupported || !demo.soundOn) return Promise.resolve();
    return new Promise(function (resolve) {
      var settled = false;
      function finish() {
        if (settled) return;
        settled = true;
        if (speechTimer) { clearTimeout(speechTimer); speechTimer = null; }
        resolve();
      }
      try {
        window.speechSynthesis.cancel();
        var u = new window.SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR';
        u.rate = 1.05;
        u.pitch = who === 'ai' ? 1 : 1.12;
        var voices = [];
        try { voices = window.speechSynthesis.getVoices() || []; } catch (e) {}
        var ko = voices.filter(function (v) { return (v.lang || '').toLowerCase().indexOf('ko') === 0; });
        if (ko.length) u.voice = ko[0];
        u.onend = finish;
        u.onerror = finish;
        speechTimer = setTimeout(finish, Math.min(16000, 3000 + text.length * 150));
        window.speechSynthesis.speak(u);
      } catch (err) {
        finish();
      }
    });
  }

  function scrollTranscript() {
    if (demoDom.transcript) demoDom.transcript.scrollTop = demoDom.transcript.scrollHeight;
  }
  function showTyping(who) {
    hideTyping();
    var div = document.createElement('div');
    div.className = 'msg msg--' + (who === 'ai' ? 'ai' : 'guest') + ' msg--typing';
    div.innerHTML = '<span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
    demoDom.transcript.appendChild(div);
    typingEl = div;
    scrollTranscript();
  }
  function hideTyping() {
    if (typingEl && typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
    typingEl = null;
  }
  function appendMessage(msg) {
    hideTyping();
    if (demoDom.empty) demoDom.empty.hidden = true;
    var div = document.createElement('div');
    div.className = 'msg msg--' + (msg.who === 'ai' ? 'ai' : 'guest');
    var who = document.createElement('span');
    who.className = 'msg-who';
    who.textContent = msg.who === 'ai' ? 'AI 접수원' : '고객';
    var txt = document.createElement('span');
    txt.textContent = msg.text;
    div.appendChild(who);
    div.appendChild(txt);
    demoDom.transcript.appendChild(div);
    scrollTranscript();
  }

  function setPhase(phase) {
    demoDom.phaseSegs.forEach(function (seg, i) {
      seg.classList.toggle('is-done', i < phase);
      seg.classList.toggle('is-active', i === phase);
    });
    if (phase < 0) {
      demoDom.phaseCount.textContent = '0 / 5 단계';
      demoDom.phaseCaption.textContent = '재생을 누르면 통화가 시작됩니다';
    } else if (phase >= 4) {
      demoDom.phaseCount.textContent = '5 / 5 단계';
      demoDom.phaseCaption.textContent = PHASES[4] + ' 발송 완료';
    } else {
      demoDom.phaseCount.textContent = (phase + 1) + ' / 5 단계';
      demoDom.phaseCaption.textContent = PHASES[phase];
    }
  }

  function ensureTimerRunning() {
    if (demo.timerId) return;
    demo.timerId = setInterval(function () {
      demo.seconds += 1;
      demoDom.timer.textContent = fmtTime(demo.seconds);
    }, 1000);
  }
  function stopTimer() {
    if (demo.timerId) { clearInterval(demo.timerId); demo.timerId = null; }
  }

  function resetDemoState() {
    demo.token += 1;
    demo.run += 1;
    cancelSleeps();
    stopSpeech();
    hideTyping();
    stopTimer();
    demo.playing = false;
    demo.shown = 0;
    demo.seconds = 0;

    demoDom.timer.textContent = '00:00';
    if (demoDom.phone) demoDom.phone.classList.remove('is-live');
    demoDom.stateText.textContent = '전화 대기 중';

    Array.prototype.slice.call(demoDom.transcript.querySelectorAll('.msg')).forEach(function (n) { n.remove(); });
    if (demoDom.empty) demoDom.empty.hidden = false;
    demoDom.transcript.scrollTop = 0;

    demoDom.smsCard.dataset.state = 'waiting';
    demoDom.ownerCard.dataset.state = 'waiting';
    demoDom.smsBody.textContent = '대화가 끝나면 손님에게 발송되는 예약 확정 문자가 여기에 표시됩니다.';
    demoDom.ownerBody.textContent = '통화가 끝나면 사장님께 가는 요약 알림이 여기에 표시됩니다.';
    demoDom.smsTo.textContent = '예약이 확정되면 자동 발송';

    setPhase(-1);
    demoDom.play.textContent = '▶ 대화 재생';
    demoDom.next.disabled = false;
  }

  function loadScenario(i) {
    var sc = SCENARIOS[i];
    if (!sc) return;
    demo.index = i;
    demoDom.tabs.forEach(function (btn) {
      var active = Number(btn.dataset.scenario) === i;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
      btn.tabIndex = active ? 0 : -1;
    });
    if (demoDom.panel) demoDom.panel.setAttribute('aria-labelledby', demoDom.tabs[i].id);
    demoDom.store.textContent = sc.store;
    demoDom.avatar.textContent = sc.initial;
    demoDom.setup.textContent = '';
    sc.setup.forEach(function (item) {
      var li = document.createElement('li');
      li.textContent = item;
      demoDom.setup.appendChild(li);
    });
    resetDemoState();
  }

  function finishDemo() {
    var sc = SCENARIOS[demo.index];
    demo.playing = false;
    demo.run += 1;
    stopTimer();
    if (demoDom.phone) demoDom.phone.classList.remove('is-live');
    demoDom.stateText.textContent = '통화 종료 · 문자 발송 완료';
    setPhase(4);

    demoDom.smsTo.textContent = sc.sms.to;
    demoDom.smsBody.textContent = sc.sms.body;
    demoDom.ownerBody.textContent = sc.owner.body;
    demoDom.smsCard.dataset.state = 'ready';
    demoDom.ownerCard.dataset.state = 'ready';

    demoDom.play.textContent = '↺ 다시 재생';
    demoDom.next.disabled = true;
  }

  function playDemo() {
    var sc = SCENARIOS[demo.index];
    if (!sc) return;
    if (demo.shown >= sc.messages.length) resetDemoState();

    demo.playing = true;
    demo.run += 1;
    var run = demo.run;
    demoDom.play.textContent = '⏸ 일시정지';
    demoDom.stateText.textContent = 'AI 접수원 통화 중';
    if (demoDom.phone) demoDom.phone.classList.add('is-live');
    ensureTimerRunning();
    runAuto(run);
  }

  function pauseDemo() {
    demo.playing = false;
    demo.run += 1;
    cancelSleeps();
    stopSpeech();
    hideTyping();
    demoDom.play.textContent = '▶ 이어서 재생';
    demoDom.stateText.textContent = '통화 일시정지';
    if (demoDom.phone) demoDom.phone.classList.remove('is-live');
  }

  function runAuto(run) {
    var token = demo.token;
    var sc = SCENARIOS[demo.index];

    function stillOk() {
      return demo.run === run && demo.playing && demo.token === token;
    }

    (function step() {
      if (!stillOk() || demo.shown >= sc.messages.length) {
        if (stillOk() && demo.shown >= sc.messages.length) finishDemo();
        return;
      }
      var msg = sc.messages[demo.shown];
      showTyping(msg.who);

      sleep(Math.min(1900, 600 + msg.text.length * 15)).then(function (ok) {
        if (!ok) return;
        hideTyping();
        if (!stillOk()) return;
        appendMessage(msg);
        demo.shown += 1;
        setPhase(msg.phase);

        if (demo.shown >= sc.messages.length) {
          if (demo.soundOn) {
            speak(msg.text, msg.who).then(function () {
              if (!stillOk()) return;
              sleep(280).then(function (ok2) { if (ok2 && stillOk()) finishDemo(); });
            });
          } else {
            sleep(620).then(function (ok2) { if (ok2 && stillOk()) finishDemo(); });
          }
          return;
        }

        if (demo.soundOn) {
          speak(msg.text, msg.who).then(function () {
            if (!stillOk()) return;
            sleep(280).then(function (ok2) { if (ok2 && stillOk()) step(); });
          });
        } else {
          sleep(620).then(function (ok2) { if (ok2 && stillOk()) step(); });
        }
      });
    })();
  }

  function manualNext() {
    var sc = SCENARIOS[demo.index];
    if (!sc || demo.shown >= sc.messages.length) return;

    if (demo.playing) {
      pauseDemo();
    } else {
      demo.run += 1;
      cancelSleeps();
      stopSpeech();
      hideTyping();
    }

    var msg = sc.messages[demo.shown];
    appendMessage(msg);
    demo.shown += 1;
    setPhase(msg.phase);
    demoDom.stateText.textContent = 'AI 접수원 통화 중';
    if (demoDom.phone) demoDom.phone.classList.add('is-live');
    ensureTimerRunning();

    if (demo.shown >= sc.messages.length) {
      finishDemo();
      return;
    }
    demo.playing = false;
    demoDom.play.textContent = '▶ 이어서 재생';
    if (demo.soundOn) speak(msg.text, msg.who);
  }

  function bindDemo() {
    cacheDemoDom();
    if (!demoDom.play) return;

    demoDom.tabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        loadScenario(Number(btn.dataset.scenario));
      });
      btn.addEventListener('keydown', function (e) {
        var idx = Number(btn.dataset.scenario);
        var nextIdx = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % SCENARIOS.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + SCENARIOS.length) % SCENARIOS.length;
        if (e.key === 'Home') nextIdx = 0;
        if (e.key === 'End') nextIdx = SCENARIOS.length - 1;
        if (nextIdx === null) return;
        e.preventDefault();
        loadScenario(nextIdx);
        demoDom.tabs[nextIdx].focus();
      });
    });

    demoDom.play.addEventListener('click', function () {
      var sc = SCENARIOS[demo.index];
      if (demo.playing) { pauseDemo(); return; }
      if (demo.shown >= sc.messages.length) resetDemoState();
      playDemo();
    });

    demoDom.next.addEventListener('click', manualNext);

    demoDom.reset.addEventListener('click', function () {
      resetDemoState();
    });

    if (speechSupported) {
      demoDom.sound.hidden = false;
      demoDom.sound.textContent = '🔇 소리 켜기';
      demoDom.sound.addEventListener('click', function () {
        demo.soundOn = !demo.soundOn;
        demoDom.sound.setAttribute('aria-pressed', String(demo.soundOn));
        demoDom.sound.textContent = demo.soundOn ? '🔊 소리 켜짐' : '🔇 소리 켜기';
        if (!demo.soundOn) stopSpeech();
      });
    }

    loadScenario(0);
  }

  /* ═════════════════════════ 5. 신청 폼 · 요약 복사 ═════════════════════════ */
  var CONTACT = {
    phone: (document.body.dataset.contactPhone || '').trim(),
    email: (document.body.dataset.contactEmail || '').trim(),
    kakao: (document.body.dataset.contactKakao || '').trim(),
    demo: (document.body.dataset.demoNumber || '').trim()
  };

  function telDigits(s) { return String(s).replace(/[^0-9+]/g, ''); }

  function initContact() {
    var list = $('#contactList');
    var empty = $('#contactEmpty');
    if (!list) return;

    function show(key, setup) {
      var row = list.querySelector('[data-contact-row="' + key + '"]');
      if (!row) return;
      setup(row);
      row.hidden = false;
    }

    if (CONTACT.phone) {
      show('phone', function (row) {
        var a = row.querySelector('[data-contact-link="phone"]');
        a.textContent = CONTACT.phone;
        a.href = 'tel:' + telDigits(CONTACT.phone);
      });
      show('sms', function (row) {
        var a = row.querySelector('[data-contact-link="sms"]');
        a.textContent = CONTACT.phone + '로 문자 보내기';
        a.href = 'sms:' + telDigits(CONTACT.phone);
      });
    }
    if (CONTACT.email) {
      show('email', function (row) {
        var a = row.querySelector('[data-contact-link="email"]');
        a.textContent = CONTACT.email;
        a.href = 'mailto:' + CONTACT.email;
      });
    }
    if (CONTACT.kakao) {
      show('kakao', function (row) {
        row.querySelector('[data-contact-text="kakao"]').textContent = CONTACT.kakao;
      });
    }
    if (CONTACT.demo) {
      show('demo', function (row) {
        var a = row.querySelector('[data-contact-link="demo"]');
        a.textContent = CONTACT.demo;
        a.href = 'tel:' + telDigits(CONTACT.demo);
      });
    }
    if (empty) empty.hidden = !!(CONTACT.phone || CONTACT.email || CONTACT.kakao || CONTACT.demo);
  }

  function bindApply() {
    var form = $('#applyForm');
    if (!form) return;

    var summaryBox = $('#summaryBox');
    var summaryText = $('#summaryText');
    var smsLink = $('#smsSendLink');
    var copyBtn = $('#copyBtn');
    var editBtn = $('#editBtn');
    var copyStatus = $('#copyStatus');

    var fields = {
      shopName: $('#shopName'),
      phone: $('#phone'),
      industry: $('#industry'),
      manager: $('#manager'),
      memo: $('#memo')
    };
    var errorEls = {
      shopName: $('#err-shopName'),
      phone: $('#err-phone'),
      industry: $('#err-industry')
    };
    var lastSummary = '';

    function setError(name, message) {
      var input = fields[name], p = errorEls[name];
      if (!input || !p) return;
      if (message) {
        p.textContent = message;
        p.hidden = false;
        input.setAttribute('aria-invalid', 'true');
      } else {
        p.hidden = true;
        p.textContent = '';
        input.removeAttribute('aria-invalid');
      }
    }

    function validate() {
      var firstBad = null;
      var shop = fields.shopName.value.trim();
      if (!shop) {
        setError('shopName', '상호를 입력해 주세요.');
        firstBad = firstBad || fields.shopName;
      } else setError('shopName', '');

      var phoneVal = fields.phone.value.trim();
      var onlyDigits = phoneVal.replace(/\D/g, '');
      if (!phoneVal) {
        setError('phone', '연락처를 입력해 주세요.');
        firstBad = firstBad || fields.phone;
      } else if (onlyDigits.length < 9 || onlyDigits.length > 12) {
        setError('phone', '연락처를 다시 확인해 주세요. (예: 010-0000-0000)');
        firstBad = firstBad || fields.phone;
      } else setError('phone', '');

      if (!fields.industry.value) {
        setError('industry', '희망 업종을 선택해 주세요.');
        firstBad = firstBad || fields.industry;
      } else setError('industry', '');

      return firstBad;
    }

    function buildSummary() {
      var lines = ['[AI 리셉션 14일 무료 파일럿 신청]'];
      lines.push('· 상호: ' + fields.shopName.value.trim());
      lines.push('· 연락처: ' + fields.phone.value.trim());
      lines.push('· 희망 업종: ' + fields.industry.value);
      if (fields.manager.value.trim()) lines.push('· 담당자: ' + fields.manager.value.trim());
      if (fields.memo.value.trim()) lines.push('· 요청사항: ' + fields.memo.value.trim().replace(/\s*\n\s*/g, ' '));
      return lines.join('\n');
    }

    ['shopName', 'phone'].forEach(function (name) {
      fields[name].addEventListener('input', function () { setError(name, ''); });
    });
    fields.industry.addEventListener('change', function () { setError('industry', ''); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = validate();
      if (bad) { bad.focus(); return; }

      lastSummary = buildSummary();
      summaryText.textContent = lastSummary;
      copyStatus.textContent = '';
      copyStatus.classList.remove('is-error');

      if (CONTACT.phone) {
        smsLink.hidden = false;
        smsLink.href = 'sms:' + telDigits(CONTACT.phone) + '?&body=' + encodeURIComponent(lastSummary);
      } else {
        smsLink.hidden = true;
      }

      form.hidden = true;
      summaryBox.hidden = false;
      summaryBox.scrollIntoView({ behavior: smoothPref(), block: 'center' });
      copyBtn.focus({ preventScroll: true });
    });

    editBtn.addEventListener('click', function () {
      summaryBox.hidden = true;
      form.hidden = false;
      fields.shopName.focus();
    });

    function fallbackCopy(text) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (err) {
        return false;
      }
    }

    copyBtn.addEventListener('click', function () {
      var text = lastSummary || summaryText.textContent;
      function done(ok) {
        if (ok) {
          copyStatus.classList.remove('is-error');
          copyStatus.textContent = '✅ 신청 요약을 복사했습니다. 문자나 카카오톡으로 붙여넣어 보내주세요.';
        } else {
          copyStatus.classList.add('is-error');
          copyStatus.textContent = '복사가 잘 되지 않았어요. 아래 요약 내용을 길게 눌러 직접 복사해 주세요.';
          try {
            var range = document.createRange();
            range.selectNodeContents(summaryText);
            var sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          } catch (err) {}
        }
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
      } else {
        done(fallbackCopy(text));
      }
    });
  }

  /* ═════════════════════════ Init ═════════════════════════ */
  function init() {
    bindCalc();
    bindDemo();
    initContact();
    bindApply();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
