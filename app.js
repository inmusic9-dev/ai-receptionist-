/* ═══════════════════════════════════════════════════════════════
   미용실 AI 접수원 (가칭) — app.js
   · 헤더 / 모바일 메뉴 / 등장 애니메이션
   · 부재중 손실 계산기 (미용실 기본값, 실시간)
   · 매장 이름 맞춤형 미용실 AI 통화 데모
       - 매장 이름 입력 · 김포 샘플 매장 · ?shop=매장이름 자동 인식
       - 시나리오 4종 (신규 예약 / 당일 변경 / 가격·시간·주차 / 원장님 직접 통화)
       - 통화 타이머 · 파형 · 손님 확인 문자 · 원장님 카톡 알림 미리보기
       - Web Speech API(ko-KR) 음성 재생 (미지원 브라우저는 텍스트로 진행)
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
  var clean = function (s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  };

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

  var calc = { price: 60000, calls: 3, rate: 30, plan: 'standard' };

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

  /* ═════════════════════════ 4. 매장 정보 ═════════════════════════ */
  var DEFAULT_SHOP = {
    name: '살롱 하루',
    region: '예시 매장',
    hours: '오전 10시부터 오후 8시까지',
    hoursShort: '10:00–20:00',
    closed: '일요일',
    closedShort: '일요일 휴무',
    policy: '1인 미용실 · 예약제',
    sample: false
  };

  /* 김포 미용실 샘플 — 영업시간·휴무는 Google Maps 공개 등록정보(2026-12-16 조회) 기준.
     가격·소요시간은 공개 자료에 없어 비워 두고, 데모에서도 '확인 후 안내'로 처리합니다. */
  var SAMPLE_SHOPS = [
    { name: '헤어초연하다', region: '김포 장기동', hours: '오전 10시부터 오후 7시까지', hoursShort: '10:00–19:00', closed: '일요일', closedShort: '일요일 휴무', policy: '100% 예약제 · 원장님 직접 상담·시술', sample: true },
    { name: '살롱드블러썸', region: '김포 운양동', hours: '오전 10시 30분부터 오후 8시 30분까지', hoursShort: '10:30–20:30', closed: '화요일', closedShort: '화요일 휴무', policy: '1인 살롱', sample: true },
    { name: '모모랑헤어', region: '김포 구래동', hours: '오전 10시부터 오후 8시까지', hoursShort: '10:00–20:00', closed: '화요일', closedShort: '화요일 휴무', policy: '1인 살롱', sample: true },
    { name: '제이디헤어살롱', region: '김포 구래동', hours: '오전 10시부터 오후 7시까지', hoursShort: '10:00–19:00', closed: '월요일', closedShort: '월요일 휴무', policy: '1인 살롱', sample: true },
    { name: '오데트헤어', region: '김포 구래동', hours: '오전 10시부터 오후 8시까지', hoursShort: '10:00–20:00', closed: '화요일', closedShort: '화요일 휴무', policy: '1인 살롱', sample: true },
    { name: '구자경헤어', region: '김포 사우동', hours: null, hoursShort: '확인 필요', closed: null, closedShort: '확인 필요', policy: '원장 이름을 건 개인 살롱', sample: true },
    { name: '안녕헤어', region: '김포 사우동', hours: '오전 10시부터 오후 8시까지', hoursShort: '10:00–20:00', closed: null, closedShort: '매일 영업(지도 표기)', policy: '1인 살롱', sample: true }
  ];

  var shop = DEFAULT_SHOP;

  function findSample(name) {
    var key = clean(name).replace(/\s/g, '');
    if (!key) return null;
    for (var i = 0; i < SAMPLE_SHOPS.length; i++) {
      if (SAMPLE_SHOPS[i].name.replace(/\s/g, '') === key) return SAMPLE_SHOPS[i];
    }
    return null;
  }

  function makeShop(name) {
    var sample = findSample(name);
    if (sample) return sample;
    return {
      name: clean(name),
      region: '',
      hours: null,
      hoursShort: '원장님 확인',
      closed: null,
      closedShort: '원장님 확인',
      policy: '',
      sample: false
    };
  }

  function nowStamp() {
    var d = new Date();
    var days = ['일', '월', '화', '수', '목', '금', '토'];
    var m = d.getMonth() + 1, day = d.getDate();
    var h = d.getHours(), mi = d.getMinutes();
    var ampm = h < 12 ? '오전' : '오후';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return m + '/' + day + '(' + days[d.getDay()] + ') ' + ampm + ' ' + h12 + ':' + (mi < 10 ? '0' + mi : mi);
  }

  /* ═════════════════════════ 5. 미용실 시나리오 4종 ═════════════════════════ */
  function hoursSentence(s) {
    if (!s.hours) {
      return '영업시간과 휴무일은 제가 확인된 안내가 없어서, 원장님께 확인해서 문자로 알려드릴게요.';
    }
    if (!s.closed) {
      return '영업시간은 ' + s.hours + '이에요.';
    }
    return '영업시간은 ' + s.hours + '이고, ' + s.closed + '은 휴무예요.';
  }

  function buildScenario(index, s) {
    var n = s.name;
    var stamp = nowStamp();

    /* ① 신규 예약 — 커트·펌·염색 */
    if (index === 0) {
      return {
        phases: ['AI 인사', '시술 확인', '날짜·시간 확인', '예약 확정', '문자·원장님 알림'],
        messages: [
          { who: 'ai', phase: 0, text: '안녕하세요, ' + n + '입니다. AI 접수원이 받고 있습니다. 통화 내용은 예약 확인을 위해서만 기록돼요. 원하시면 언제든 원장님께 연결해 드릴게요. 어떤 도움이 필요하세요?' },
          { who: 'guest', phase: 1, text: '토요일 오후에 펌 되나요? 처음 가는 거예요.' },
          { who: 'ai', phase: 1, text: '네, 토요일 오후로 도와드릴게요. 처음 오시는 거면 머리 길이와 원하시는 스타일만 알려주세요. 원장님이 미리 준비해 두실 수 있어요.' },
          { who: 'guest', phase: 1, text: '어깨까지 오는 단발인데, 자연스럽게 말리는 걸로 하고 싶어요.' },
          { who: 'ai', phase: 2, text: '네, 어깨 단발에 자연스러운 웨이브로 적어 둘게요. 이번 주 토요일은 12월 19일이고, 오후 3시 30분과 4시에 자리가 있어요. 어느 쪽이 편하세요?' },
          { who: 'guest', phase: 2, text: '3시 30분이요.' },
          { who: 'ai', phase: 2, text: '네, 12월 19일 토요일 오후 3시 30분, 펌으로 접수할게요. 성함과 연락처를 여쭤볼게요.' },
          { who: 'guest', phase: 2, text: '김서연이고, 010-0000-5678이요.' },
          { who: 'ai', phase: 2, text: '김서연님, 010-0000-5678 맞으시죠? 예약 확정 문자를 보내드릴게요. 시술 전날에 한 번 더 안내 문자 드려도 괜찮을까요?' },
          { who: 'guest', phase: 3, text: '네, 보내주세요.' },
          { who: 'ai', phase: 3, text: '감사합니다. 12월 19일 토요일 오후 3시 30분, 펌 예약 접수했고 확인 문자 보내드렸어요. 시술 시간과 금액은 원장님 확인 후 문자로 함께 안내드릴게요. 주차나 오시는 길 궁금하시면 말씀해 주세요. 감사합니다.' }
        ],
        sms: {
          to: '010-0000-5678 · 발송 완료',
          body: '[' + n + '] 김서연님, 예약이 접수되었습니다.\n▸ 일시: 12월 19일(토) 오후 3:30\n▸ 시술: 펌 (어깨 단발 · 자연스러운 웨이브)\n▸ 소요·금액: 원장님 확인 후 안내\n▸ 변경·취소: 이 번호로 전화 주세요.'
        },
        owner: {
          body: '[' + n + '] 새 예약 1건\n· 김서연 / 010-0000-5678 (첫 방문)\n· 12/19(토) 15:30 · 펌 (어깨 단발, 자연스러운 웨이브)\n· ★확인 필요: 시술 시간·금액 → 손님께 문자 안내 약속\n· 통화 ' + stamp + ' · AI 접수'
        }
      };
    }

    /* ② 당일 예약 변경 — 시간 문의 */
    if (index === 1) {
      return {
        phases: ['AI 인사', '예약 확인', '변경 시간 조회', '변경 확정', '문자·원장님 알림'],
        messages: [
          { who: 'ai', phase: 0, text: '안녕하세요, ' + n + '입니다. AI 접수원이 받고 있습니다. 통화 내용은 예약 확인을 위해서만 기록돼요. 원하시면 언제든 원장님께 연결해 드릴게요. 어떤 도움이 필요하세요?' },
          { who: 'guest', phase: 1, text: '오늘 3시에 커트 예약했는데, 5시로 바꿀 수 있을까요?' },
          { who: 'ai', phase: 1, text: '네, 확인해 드릴게요. 성함과 예약하실 때 남기신 연락처 뒤 네 자리만 알려주세요.' },
          { who: 'guest', phase: 1, text: '김서연이고, 5678이요.' },
          { who: 'ai', phase: 1, text: '김서연님, 오늘 오후 3시 커트 예약 확인됐어요. 오늘 5시로 옮길 수 있는지 확인해 볼게요. 잠시만요.' },
          { who: 'ai', phase: 2, text: '네, 오늘은 5시 자리가 있어요. 5시로 바꿔 드릴까요? 6시도 가능합니다.' },
          { who: 'guest', phase: 2, text: '5시로 해 주세요.' },
          { who: 'ai', phase: 3, text: '네, 오늘 12월 17일 목요일 오후 5시, 커트로 변경했어요. 변경된 내용으로 문자 보내드렸습니다. 늦어지실 것 같으면 이 번호로 미리 전화 주세요. 감사합니다.' }
        ],
        sms: {
          to: '010-0000-5678 · 발송 완료',
          body: '[' + n + '] 김서연님, 예약이 변경되었습니다.\n▸ 기존: 12월 17일(목) 오후 3:00 · 커트\n▸ 변경: 12월 17일(목) 오후 5:00 · 커트\n▸ 늦으실 경우 이 번호로 연락 주세요.'
        },
        owner: {
          body: '[' + n + '] 예약 변경\n· 김서연 / 010-0000-5678\n· 12/17(목) 15:00 → 17:00 · 커트\n· 손님 요청으로 변경 · 변경 문자 발송 완료\n· 통화 ' + stamp + ' · AI 접수'
        }
      };
    }

    /* ③ 가격·소요시간·주차·두피/가발 문의 — 모르는 값은 확인 후 안내 */
    if (index === 2) {
      return {
        phases: ['AI 인사', '무엇이 궁금한지', '아는 것은 바로 안내', '모르는 것은 확인 후', '원장님 확인 알림'],
        messages: [
          { who: 'ai', phase: 0, text: '안녕하세요, ' + n + '입니다. AI 접수원이 받고 있습니다. 통화 내용은 예약 확인을 위해서만 기록돼요. 원하시면 언제든 원장님께 연결해 드릴게요. 어떤 도움이 필요하세요?' },
          { who: 'guest', phase: 1, text: '염색 얼마예요? 요즘 정수리 쪽이 비어 보여서 두피 상담도 받고 싶고요.' },
          { who: 'ai', phase: 1, text: '네, 염색 가격과 두피 상담, 두 가지를 여쭤보셨네요. 하나씩 확인해서 안내드릴게요.' },
          { who: 'ai', phase: 2, text: hoursSentence(s) + ' 두피 상담은 원장님이 직접 두피 상태를 보고 안내해 드려요. 탈모 진단이나 치료는 미용실에서 할 수 있는 일이 아니라서, 원장님이 상담 후에 필요한 부분만 말씀드립니다.' },
          { who: 'guest', phase: 2, text: '그럼 염색 가격이랑 걸리는 시간은요? 주차도 되나요?' },
          { who: 'ai', phase: 3, text: '염색 가격과 소요 시간, 주차는 제가 확인된 안내가 없어서 지어내면 안 될 것 같아요. 원장님께 여쭤보고 정확하게 문자로 알려드릴게요. 성함과 연락처만 남겨 주시면 돼요.' },
          { who: 'guest', phase: 3, text: '이수민, 010-0000-2233이요.' },
          { who: 'ai', phase: 3, text: '이수민님, 010-0000-2233 맞으시죠? 염색 가격과 소요 시간, 주차 안내를 원장님 확인 후 문자로 보내드릴게요. 두피 상담 예약도 함께 잡아 드릴까요?' },
          { who: 'guest', phase: 4, text: '상담은 다음에 생각해 볼게요. 문자 주세요.' },
          { who: 'ai', phase: 4, text: '네, 알겠습니다. 확인되는 대로 문자 드릴게요. 궁금한 점 있으면 다시 전화 주세요. 감사합니다.' }
        ],
        sms: {
          to: '010-0000-2233 · 발송 완료',
          body: '[' + n + '] 이수민님, 문의 접수했어요.\n▸ 문의: 염색 가격·소요 시간, 주차 가능 여부\n▸ 두피 상담: 원장님 직접 상담 안내\n▸ 원장님 확인 후 문자로 안내드립니다.'
        },
        owner: {
          body: '[' + n + '] ★확인 필요 · 문의 1건\n· 이수민 / 010-0000-2233\n· 염색 가격 → 회신 필요\n· 염색 소요 시간 → 회신 필요\n· 주차 가능 여부 → 회신 필요\n· 두피 상담 안내 (탈모 진단·치료 표현 없이)\n· 손님께 ‘확인 후 문자’ 약속함'
        }
      };
    }

    /* ④ 원장님 직접 통화 요청 — 예외 처리 */
    return {
      phases: ['AI 인사', '요청 접수', '원장님 연결 시도', '콜백 접수', '긴급 메모 전달'],
      messages: [
        { who: 'ai', phase: 0, text: '안녕하세요, ' + n + '입니다. AI 접수원이 받고 있습니다. 통화 내용은 예약 확인을 위해서만 기록돼요. 원하시면 언제든 원장님께 연결해 드릴게요. 어떤 도움이 필요하세요?' },
        { who: 'guest', phase: 1, text: 'AI 말고 원장님 좀 바꿔 주세요.' },
        { who: 'ai', phase: 1, text: '네, 알겠습니다. 원장님께 바로 연결해 드릴게요. 잠시만 기다려 주세요.' },
        { who: 'ai', phase: 2, text: '… 연결 중 … 원장님이 지금 시술 중이세요. 대신 성함과 연락처를 남겨 주시면, 확인되는 대로 원장님이 직접 전화드리게 전해드릴게요.' },
        { who: 'guest', phase: 3, text: '박지은이고, 010-0000-4321이요. 오늘 저녁에는 통화할 수 있을까요?' },
        { who: 'ai', phase: 3, text: '박지은님, 010-0000-4321 맞으시죠? 오늘 저녁 통화 희망으로 적어 둘게요. 원장님께 바로 전달드리고, 가능한 시간에 연락드리게 하겠습니다.' },
        { who: 'guest', phase: 3, text: '네, 부탁드려요.' },
        { who: 'ai', phase: 4, text: '감사합니다. 원장님 확인 후 연락드릴게요. 급하신 일이면 이 번호로 문자도 남겨 주세요. 감사합니다.' }
      ],
      sms: {
        to: '010-0000-4321 · 발송 완료',
        body: '[' + n + '] 박지은님, 원장님 직접 통화 요청을 접수했어요.\n▸ 요청: 원장님과 직접 통화\n▸ 희망: 오늘 저녁\n▸ 확인되는 대로 원장님이 직접 연락드립니다.'
      },
      owner: {
        body: '[' + n + '] ★긴급 · 직접 통화 요청\n· 박지은 / 010-0000-4321\n· “AI 말고 원장님” 요청 → 연결 시도, 시술 중 응답 없음\n· 희망: 오늘 저녁 통화\n· 확인 즉시 원장님이 직접 전화'
      }
    };
  }

  /* ═════════════════════════ 6. 데모 엔진 ═════════════════════════ */
  var demo = {
    index: 0,
    shown: 0,
    playing: false,
    token: 0,
    run: 0,
    seconds: 0,
    timerId: null,
    soundOn: false,
    waits: [],
    data: null
  };

  var demoDom = {};
  var speechSupported = ('speechSynthesis' in window) && (typeof window.SpeechSynthesisUtterance === 'function');
  var speechTimer = null;
  var typingEl = null;
  var koVoice = null;

  function cacheDemoDom() {
    demoDom = {
      phone: $('#demoPhone'),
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
      setupTitle: $('#setupTitle'),
      panel: $('#demoPanel'),
      scenarios: $$('.scenario-btn'),
      shopInput: $('#shopInput'),
      shopForm: $('#shopForm'),
      shopChips: $$('.shop-chip'),
      shopStatus: $('#shopStatus'),
      copyLink: $('#copyShopLink')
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

  /* ── 음성 합성 (브라우저 내장 한국어 음성) ── */
  function pickVoice() {
    if (!speechSupported) return null;
    var voices = [];
    try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { return null; }
    if (!voices.length) return null;
    var ko = voices.filter(function (v) { return /^ko/i.test(v.lang || ''); });
    if (!ko.length) return null;
    var prefer = ['Yuna', '유나', 'Google', 'Siri', 'Heami', 'SunHi', 'Narae', 'female'];
    for (var i = 0; i < prefer.length; i++) {
      for (var j = 0; j < ko.length; j++) {
        if ((ko[j].name || '').toLowerCase().indexOf(prefer[i].toLowerCase()) > -1) return ko[j];
      }
    }
    return ko[0];
  }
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
        u.rate = 1.12;
        u.pitch = who === 'ai' ? 1.02 : 1.12;
        u.volume = 1;
        if (!koVoice) koVoice = pickVoice();
        if (koVoice) u.voice = koVoice;
        u.onend = finish;
        u.onerror = finish;
        speechTimer = setTimeout(finish, Math.min(20000, 2200 + text.length * 190));
        window.speechSynthesis.speak(u);
      } catch (err) {
        finish();
      }
    });
  }
  if (speechSupported) {
    try {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = function () { koVoice = pickVoice(); };
    } catch (e) {}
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
    who.textContent = msg.who === 'ai' ? 'AI 접수원' : '손님';
    var txt = document.createElement('span');
    txt.textContent = msg.text;
    div.appendChild(who);
    div.appendChild(txt);
    demoDom.transcript.appendChild(div);
    scrollTranscript();
  }

  function data() {
    if (!demo.data) demo.data = buildScenario(demo.index, shop);
    return demo.data;
  }

  function setPhase(phase) {
    var phases = data().phases;
    demoDom.phaseSegs.forEach(function (seg, i) {
      seg.classList.toggle('is-done', i < phase);
      seg.classList.toggle('is-active', i === phase);
    });
    if (phase < 0) {
      demoDom.phaseCount.textContent = '0 / 5 단계';
      demoDom.phaseCaption.textContent = '재생을 누르면 통화가 시작됩니다';
    } else if (phase >= 4) {
      demoDom.phaseCount.textContent = '5 / 5 단계';
      demoDom.phaseCaption.textContent = phases[4] + ' 완료';
    } else {
      demoDom.phaseCount.textContent = (phase + 1) + ' / 5 단계';
      demoDom.phaseCaption.textContent = phases[phase];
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

    Array.prototype.slice.call(demoDom.transcript.querySelectorAll('.msg')).forEach(function (nd) { nd.remove(); });
    if (demoDom.empty) demoDom.empty.hidden = false;
    demoDom.transcript.scrollTop = 0;

    demoDom.smsCard.dataset.state = 'waiting';
    demoDom.ownerCard.dataset.state = 'waiting';
    demoDom.smsBody.textContent = '통화가 끝나면 손님께 발송되는 문자가 여기에 표시됩니다.';
    demoDom.ownerBody.textContent = '통화가 끝나면 원장님 휴대폰에 도착하는 요약 알림이 여기에 표시됩니다.';
    demoDom.smsTo.textContent = '통화가 끝나면 자동 발송';

    setPhase(-1);
    demoDom.play.textContent = '▶ 대화 재생';
    demoDom.next.disabled = false;
  }

  function renderShop() {
    if (!demoDom.store) return;
    var initial = '';
    try { initial = Array.from(shop.name)[0] || '살'; } catch (e) { initial = shop.name.charAt(0) || '살'; }
    demoDom.store.textContent = shop.name;
    demoDom.avatar.textContent = initial;

    demoDom.setup.textContent = '';
    var chips = [];
    if (shop.region) chips.push(shop.region);
    chips.push(shop.hours ? ('영업 ' + shop.hoursShort + ' · ' + shop.closedShort) : '영업시간·휴무: 원장님 확인');
    if (shop.policy) chips.push(shop.policy);
    chips.push('메뉴·가격: 원장님 확인 후 안내');
    chips.push('예약 접수 → 문자·카톡 알림');
    chips.forEach(function (item) {
      var li = document.createElement('li');
      li.textContent = item;
      demoDom.setup.appendChild(li);
    });
    if (demoDom.setupTitle) {
      demoDom.setupTitle.textContent = shop.sample ? '이 매장의 AI 세팅 예시' : '‘' + shop.name + '’ 세팅 예시';
    }
  }

  function loadScenario(i) {
    demo.index = i;
    demoDom.scenarios.forEach(function (btn) {
      var active = Number(btn.dataset.scenario) === i;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    demo.data = buildScenario(i, shop);
    resetDemoState();
  }

  function applyShop(rawName, opts) {
    opts = opts || {};
    var name = clean(rawName);
    if (!name) {
      if (demoDom.shopStatus) demoDom.shopStatus.textContent = '매장 이름을 먼저 넣어 주세요. (예: 살롱드블러썸)';
      if (demoDom.shopInput) demoDom.shopInput.focus();
      return;
    }
    if (name.length > 24) name = name.slice(0, 24);
    shop = makeShop(name);
    if (demoDom.shopInput) demoDom.shopInput.value = shop.name;
    demoDom.shopChips.forEach(function (chip) {
      chip.classList.toggle('is-active', clean(chip.dataset.shop).replace(/\s/g, '') === shop.name.replace(/\s/g, ''));
    });
    renderShop();
    demo.data = buildScenario(demo.index, shop);
    resetDemoState();

    if (demoDom.shopStatus) {
      demoDom.shopStatus.textContent = opts.fromParam
        ? '주소에 담긴 ‘' + shop.name + '’을(를) 적용했습니다. ①~④ 중 하나를 눌러 재생해 보세요.'
        : '‘' + shop.name + '’으로 바뀌었습니다. ①~④ 중 하나를 눌러 재생해 보세요.';
    }
    syncUrl(shop.name);
  }

  function syncUrl(name) {
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('shop', name);
      window.history.replaceState(null, '', url.toString());
    } catch (e) {}
  }

  function demoLink() {
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('shop', shop.name);
      url.hash = 'demo';
      return url.toString();
    } catch (e) {
      return window.location.href;
    }
  }

  function finishDemo() {
    var sc = data();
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
    var sc = data();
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

    function stillOk() {
      return demo.run === run && demo.playing && demo.token === token;
    }

    (function step() {
      var sc = data();
      if (!stillOk() || demo.shown >= sc.messages.length) {
        if (stillOk() && demo.shown >= sc.messages.length) finishDemo();
        return;
      }
      var msg = sc.messages[demo.shown];
      showTyping(msg.who);

      sleep(Math.min(1800, 520 + msg.text.length * 13)).then(function (ok) {
        if (!ok) return;
        hideTyping();
        if (!stillOk()) return;
        appendMessage(msg);
        demo.shown += 1;
        setPhase(msg.phase);

        var myRun = run;
        var next = function () {
          if (!stillOk()) return;
          if (demo.shown >= sc.messages.length) {
            sleep(300).then(function (ok2) { if (ok2 && stillOk()) finishDemo(); });
          } else {
            sleep(560).then(function (ok2) { if (ok2 && stillOk()) step(); });
          }
        };
        if (demo.soundOn) {
          speak(msg.text, msg.who).then(function () {
            if (demo.run !== myRun) return;
            next();
          });
        } else {
          next();
        }
      });
    })();
  }

  function manualNext() {
    var sc = data();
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

    demoDom.scenarios.forEach(function (btn) {
      btn.addEventListener('click', function () {
        loadScenario(Number(btn.dataset.scenario));
      });
    });

    demoDom.play.addEventListener('click', function () {
      var sc = data();
      if (demo.playing) { pauseDemo(); return; }
      if (demo.shown >= sc.messages.length) resetDemoState();
      playDemo();
    });

    demoDom.next.addEventListener('click', manualNext);

    demoDom.reset.addEventListener('click', function () {
      resetDemoState();
    });

    if (!speechSupported) {
      demoDom.sound.disabled = true;
      demoDom.sound.textContent = '음성 미지원 브라우저';
      demoDom.sound.title = '이 브라우저는 음성 재생을 지원하지 않아 대화는 텍스트로 진행됩니다.';
    } else {
      demoDom.sound.addEventListener('click', function () {
        demo.soundOn = !demo.soundOn;
        demoDom.sound.setAttribute('aria-pressed', String(demo.soundOn));
        demoDom.sound.textContent = demo.soundOn ? '🔇 음성 끄기' : '🔊 음성으로 듣기';
        if (demo.soundOn) {
          koVoice = pickVoice();
          if (demo.playing) {
            /* 재생 중에 켜면 다음 대사부터 음성으로 이어집니다. */
          }
        } else {
          stopSpeech();
        }
      });
    }

    /* 매장 이름 입력 · 샘플 칩 */
    if (demoDom.shopForm) {
      demoDom.shopForm.addEventListener('submit', function (e) {
        e.preventDefault();
        applyShop(demoDom.shopInput ? demoDom.shopInput.value : '');
      });
    }
    demoDom.shopChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        applyShop(chip.dataset.shop);
        if (demoDom.phone) {
          var y = demoDom.phone.getBoundingClientRect().top + window.scrollY - 80;
          if (window.scrollY > y || window.scrollY < y - window.innerHeight) {
            window.scrollTo({ top: y, behavior: smoothPref() });
          }
        }
      });
    });

    /* 데모 링크 복사 */
    if (demoDom.copyLink) {
      demoDom.copyLink.addEventListener('click', function () {
        var link = demoLink();
        var done = function (ok) {
          if (!demoDom.shopStatus) return;
          demoDom.shopStatus.textContent = ok
            ? '데모 링크를 복사했습니다. 원장님께 문자로 보내면 ‘' + shop.name + '’ 이름으로 열립니다.'
            : '복사가 잘 되지 않았어요. 주소창의 링크를 직접 복사해 주세요: ' + link;
        };
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(link).then(function () { done(true); }, function () { done(fallbackCopy(link)); });
        } else {
          done(fallbackCopy(link));
        }
      });
    }

    /* 시작 매장: ?shop=매장이름 → 김포 샘플 → 기본 예시 */
    var param = '';
    try {
      param = new URL(window.location.href).searchParams.get('shop') || '';
    } catch (e) {}
    if (clean(param)) {
      applyShop(param, { fromParam: true });
    } else {
      shop = DEFAULT_SHOP;
      if (demoDom.shopInput) demoDom.shopInput.value = '';
      demoDom.shopChips.forEach(function (c) { c.classList.remove('is-active'); });
      renderShop();
      demo.data = buildScenario(demo.index, shop);
      resetDemoState();
    }
  }

  /* ═════════════════════════ 7. 신청 폼 · 요약 복사 ═════════════════════════ */
  var CONTACT = {
    phone: clean(document.body.dataset.contactPhone),
    email: clean(document.body.dataset.contactEmail),
    kakao: clean(document.body.dataset.contactKakao),
    demo: clean(document.body.dataset.demoNumber)
  };

  function telDigits(s) { return String(s).replace(/[^0-9+]/g, ''); }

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
      shopType: $('#shopType'),
      manager: $('#manager'),
      memo: $('#memo')
    };
    var errorEls = {
      shopName: $('#err-shopName'),
      phone: $('#err-phone'),
      shopType: $('#err-shopType')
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
      var shopName = fields.shopName.value.trim();
      if (!shopName) {
        setError('shopName', '매장 이름을 입력해 주세요.');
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

      if (!fields.shopType.value) {
        setError('shopType', '매장 형태를 선택해 주세요.');
        firstBad = firstBad || fields.shopType;
      } else setError('shopType', '');

      return firstBad;
    }

    function buildSummary() {
      var lines = ['[미용실 AI 접수원 14일 무료 파일럿 신청]'];
      lines.push('· 매장: ' + fields.shopName.value.trim());
      lines.push('· 연락처: ' + fields.phone.value.trim());
      lines.push('· 매장 형태: ' + fields.shopType.value);
      if (fields.manager.value.trim()) lines.push('· 원장님: ' + fields.manager.value.trim());
      if (fields.memo.value.trim()) lines.push('· 요청사항: ' + fields.memo.value.trim().replace(/\s*\n\s*/g, ' '));
      return lines.join('\n');
    }

    ['shopName', 'phone'].forEach(function (name) {
      fields[name].addEventListener('input', function () { setError(name, ''); });
    });
    fields.shopType.addEventListener('change', function () { setError('shopType', ''); });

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
