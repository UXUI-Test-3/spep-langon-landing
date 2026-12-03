/* =========================================================
   SPEP LangON — GSAP motion
   참고: toss.im 의 인터랙션 패턴
   - 줄 단위 마스크 리빌(아래에서 위로 올라오는 헤드라인)
   - 스크롤에 따라 화면을 채우며 커지는 이미지
   - 고정(sticky) 상태에서 스크롤로 넘기는 기능 단계
   - 요소마다 다른 속도의 패럴랙스
   ========================================================= */
(() => {
  'use strict';

  const DESIGN_W = 1920;
  const DESIGN_H = 1080;
  const EASE = 'power4.out';
  const root = document.documentElement;

  /* ---------- 1. 1920 캔버스를 뷰포트에 맞춤 ---------- */
  const metrics = { z: 1, vhd: DESIGN_H };
  function fitCanvas() {
    const z = window.innerWidth / DESIGN_W;
    const vhd = window.innerHeight / z;
    metrics.z = z;
    metrics.vhd = vhd;
    root.style.setProperty('--z', z);
    root.style.setProperty('--vhd', `${vhd}px`);
    root.style.setProperty('--fit', Math.min(1, vhd / DESIGN_H));
  }
  fitCanvas();

  if (typeof window.gsap === 'undefined') {
    console.error('[motion] GSAP 로드 실패 — 정적 레이아웃으로 표시해요.');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { fitCanvas(); ScrollTrigger.refresh(); }, 120);
  });

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- 2. 헤더 / 인디케이터 (모든 환경) ---------- */
  function setupChrome() {
    const gnb = $('#gnb');
    const bars = $$('#indicator i');
    const indicator = $('#indicator');

    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate(self) {
        const y = self.scroll();
        gnb.classList.toggle('is-scrolled', y > 40);
        gnb.classList.toggle('is-hidden', self.direction === 1 && y > 400);
      },
    });

    const applyIndicator = (ind, theme) => {
      const idx = Number(ind) - 1;
      bars.forEach((b, i) => b.classList.toggle('is-on', i === idx));
      indicator.classList.toggle('is-dark', theme === 'dark');
      indicator.classList.remove('is-off');
    };
    const setIndicator = (sec) => applyIndicator(sec.dataset.ind, sec.dataset.theme);
    $$('section[data-ind]').forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => setIndicator(sec),
        onEnterBack: () => setIndicator(sec),
      });
      // 한 섹션 안에서 여러 단계로 바뀌는 경우: data-steps="퍼센트:번호:테마,..."
      const steps = (sec.dataset.steps || '').split(',').filter(Boolean).map((t) => {
        const [pct, ind, theme] = t.split(':');
        return { pct, ind, theme };
      });
      steps.forEach((st, i) => {
        const prev = i === 0 ? { ind: sec.dataset.ind, theme: sec.dataset.theme } : steps[i - 1];
        ScrollTrigger.create({
          trigger: sec,
          start: `${st.pct}% top`,
          end: 'bottom center',
          onEnter: () => applyIndicator(st.ind, st.theme),
          onEnterBack: () => applyIndicator(st.ind, st.theme),
          onLeaveBack: () => applyIndicator(prev.ind, prev.theme),
        });
      });
    });
    ScrollTrigger.create({
      trigger: '.footer',
      start: 'top 70%',
      onEnter: () => indicator.classList.add('is-off'),
      onLeaveBack: () => indicator.classList.remove('is-off'),
    });
    setIndicator($('.s1'));
  }

  /* ---------- 3. 공통 리빌 ---------- */
  function lineReveal(el, opts = {}) {
    const lines = $$('.ln > span', el);
    return gsap.from(lines, {
      yPercent: 110,
      duration: 1.1,
      ease: EASE,
      stagger: 0.1,
      ...opts,
    });
  }

  function setupReveals() {
    // 헤드라인: 줄 단위 마스크 리빌 (S1 제외)
    $$('[data-lines]').forEach((el) => {
      if (el.closest('.s1') || el.closest('.s5')) return;
      lineReveal(el, { scrollTrigger: { trigger: el, start: 'top 82%' } });
    });

    // 본문: 페이드 업
    $$('[data-reveal]').forEach((el) => {
      if (el.closest('.s5')) return;
      gsap.from(el, {
        autoAlpha: 0,
        y: 40,
        duration: 1,
        ease: 'power3.out',
        delay: 0.15,
        scrollTrigger: { trigger: el, start: 'top 85%' },
      });
    });
  }

  /* ---------- 4. 섹션별 모션 ---------- */
  function heroIntro() {
    const tl = gsap.timeline({ defaults: { ease: EASE } });
    tl.from('.s1__glow-blue, .s1__glow-mint', { autoAlpha: 0, yPercent: 8, duration: 1.8, ease: 'power2.out' }, 0)
      .from('.s1__badge', { autoAlpha: 0, y: 16, duration: 0.8 }, 0.1)
      .add(lineReveal($('.s1__title'), { duration: 1.2, stagger: 0.12 }), 0.2)
      .from('.s1__sub .ln > span', { yPercent: 110, duration: 1, stagger: 0.08 }, 0.5)
      .from('.s1__cta', { autoAlpha: 0, y: 24, scale: 0.96, duration: 0.9, stagger: 0.08 }, 0.8)
      // 카드: 오른쪽 그리드가 한 장씩 아래에서 떠오르며 자리 잡음 (토스 히어로 카드 등장 방식)
      .from('.s1__card', { autoAlpha: 0, y: 160, scale: 0.94, duration: 1.4, stagger: { each: 0.12, from: 'start' }, ease: 'expo.out' }, 0.35);

    // 떠 있는 카드: 서로 다른 속도의 패럴랙스
    $$('.s1__card').forEach((card) => {
      const speed = Number(card.dataset.speed) || 0;
      gsap.to(card, {
        y: speed * 600,
        ease: 'none',
        scrollTrigger: { trigger: '.s1', start: 'top top', end: 'bottom top', scrub: true },
      });
    });

    // 스크롤하면 카피가 살짝 올라가며 흐려짐
    gsap.to('.s1__copy', {
      y: -240,
      autoAlpha: 0.15,
      ease: 'none',
      scrollTrigger: { trigger: '.s1', start: 'top top', end: 'bottom top', scrub: true },
    });

    // 배경 빛 번짐이 천천히 움직임
    gsap.to('.s1__glow-blue', { xPercent: 3, yPercent: -3, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.s1__glow-mint', { xPercent: 8, yPercent: -4, duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  // Knowing ⇄ Speaking — 두 원이 가운데로 모이며 이어지고, 심벌이 다리 역할로 등장
  function bridgeSection() {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '#bridge', start: 'top 85%', end: 'center 55%', scrub: 0.8 },
    });
    tl.fromTo('#bridgeBlob', { scaleX: 0.72, scaleY: 0.9, autoAlpha: 0 }, { scaleX: 1, scaleY: 1, autoAlpha: 1, duration: 1, ease: 'power2.out' }, 0)
      .fromTo('#bridgeL', { x: -160, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out' }, 0.1)
      .fromTo('#bridgeR', { x: 160, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out' }, 0.1)
      .fromTo('.bridge__glow', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0.5)
      .fromTo('#bridgeSym', { scale: 0.4, rotation: -30, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 0.6, ease: 'back.out(2)' }, 0.6)
      .fromTo('#bridgeCap', { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, 0.8);
  }

  function problemSection() {
    const panels = $$('.s2 .panel');
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.s2__grid', start: 'top 78%' } });
    tl.from(panels, {
      clipPath: 'inset(100% 0% 0% 0%)',
      duration: 1.2,
      ease: 'expo.out',
      stagger: 0.14,
      clearProps: 'clipPath',
    })
      .from('.s2 .bubble', {
        autoAlpha: 0,
        scale: 0.7,
        y: 30,
        duration: 0.8,
        ease: 'back.out(1.8)',
        stagger: 0.09,
      }, 0.45)
      .from('.s2__dots', { autoAlpha: 0, x: -40, duration: 0.8, ease: 'power3.out' }, 0.7)
      .from('.clock', { autoAlpha: 0, scale: 0.85, duration: 1, ease: 'power3.out' }, 0.5)
      .from('.s2__shape', { autoAlpha: 0, y: 80, duration: 1.1, ease: 'power3.out', stagger: 0.12 }, 0.6)
      .from('.s2__captions p', { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out', stagger: 0.12 }, 0.6)
      .call(startProblemIdle);

    // 시계: 시간이 흘러가는 느낌 (타이밍을 놓친다) — 등장과 무관하게 계속 돈다
    gsap.to('.clock__hand--min', { rotation: '+=360', duration: 10, ease: 'none', repeat: -1 });
    gsap.to('.clock__hand--hour', { rotation: '+=30', duration: 10, ease: 'none', repeat: -1 });
  }

  // 등장 모션이 끝난 뒤 시작하는 대기 모션 (등장 값과 겹치지 않도록)
  let problemIdleStarted = false;
  function startProblemIdle() {
    if (problemIdleStarted) return;
    problemIdleStarted = true;
    $$('.s2 .bubble').forEach((b, i) => {
      gsap.to(b, { y: i % 2 ? 8 : -8, duration: 2.2 + (i % 3) * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.15 });
    });
    gsap.fromTo('.s2__dots', { autoAlpha: 1 }, { autoAlpha: 0.45, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.s2__shape--1', { y: -14, rotation: -1.5, duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.s2__shape--2', { y: 12, rotation: 3, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  // S3(1872×1032) → S4(1600×600) 축소 전환
  // 카드 박스는 S3 기준으로 두고 clip-path 로 잘라 S4 카드를 만든다 (중심 동일).
  const S34_FULL = 'inset(0px 0px 0px 0px round 40px)';
  const S34_ENTER = 'inset(147.84px 286.08px 147.84px 286.08px round 40px)'; // 카드 12%/14% + 카드 여백 24 (프레임 기준)
  const S34_SHRUNK = 'inset(216px 136px 216px 136px round 40px)';            // → 1600×600

  // 카메라 최종값: S3 사진 속 폰 화면(카드 좌표 중심 949.5, 530.5)을
  // S4 사진 속 폰 화면(1373.8, 510.7) 위치·크기에 맞춤. 화면 크기 비 ≈ 2.65
  // p' = k·p + (x, y), transform-origin 0 0
  const CAM = { k: 2.65, x: 1373.8 - 2.65 * 949.5, y: 510.7 - 2.65 * 530.5 };
  function placePhoto4() {
    // S4 사진에는 카메라 최종값의 역변환을 걸어, 카메라가 끝나면 Figma 좌표 그대로 놓이게 한다
    gsap.set('.s34__photo4', { transformOrigin: '0 0', x: -CAM.x / CAM.k, y: -CAM.y / CAM.k, scale: 1 / CAM.k });
    gsap.set('#s34Cam', { transformOrigin: '0 0', x: 0, y: 0, scale: 1 });
  }

  function shrinkTransitionSection() {
    placePhoto4();
    // ① 진입: 작게 시작한 카드가 화면을 채움 (기존 S3 모션 유지)
    gsap.fromTo('#s34Enter', { clipPath: S34_ENTER }, {
      clipPath: 'inset(0px 0px 0px 0px round 0px)',
      ease: 'none',
      scrollTrigger: { trigger: '#s34', start: 'top bottom', end: 'top top', scrub: 0.6 },
    });
    gsap.fromTo('#s34 .s3__photo img', { scale: 1.18 }, {
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: '#s34', start: 'top bottom', end: 'top top', scrub: 0.6 },
    });
    lineReveal($('.s34__copy--3'), { scrollTrigger: { trigger: '#s34', start: 'top 40%' } });
    gsap.from('.s34__copy--3 .p18', {
      autoAlpha: 0, y: 30, duration: 1, ease: 'power3.out', delay: 0.2,
      scrollTrigger: { trigger: '#s34', start: 'top 40%' },
    });

    // ② 고정 상태에서 스크롤 — 단위: 스크롤 px (섹션 높이 5400 - 프레임 1080 = 4320)
    //   0~1944    S3 문구 퇴장 → 카드 축소 + 사진 교체 → S4 문구 → 폰 페이드인
    //   1944~2808 S4 카드·문구 퇴장, 폰은 그대로 → S5 왼쪽 요소·폰 위 네모 등장
    //   2808~4320 가이드챗 → AI 대화 → 릴레이 (504px 씩)
    const TOTAL = 4320;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '#s34', start: 'top top', end: 'bottom bottom', scrub: 0.8 },
    });
    tl.to('.s34__copy--3', { autoAlpha: 0, y: -40, duration: 302, ease: 'power1.in' }, 216)
      .to('#s34 .s3__label', { autoAlpha: 0, duration: 216 }, 216)
      .fromTo('#s34Card', { clipPath: S34_FULL }, { clipPath: S34_SHRUNK, duration: 929, ease: 'power2.inOut', immediateRender: false }, 259)
      // 카드가 줄어드는 동안 사진은 폰 쪽으로 확대·이동 (카메라 푸시인)
      .to('#s34Cam', { scale: CAM.k, x: CAM.x, y: CAM.y, duration: 929, ease: 'power2.inOut' }, 259)
      .to('.s34__photo4', { opacity: 1, duration: 432, ease: 'power1.inOut' }, 475)
      .fromTo('.s34__copy--4', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 346, ease: 'power2.out' }, 907)
      .fromTo('.s34__copy--4 .ln > span', { yPercent: 110 }, { yPercent: 0, duration: 346, stagger: 65, ease: 'power3.out' }, 907)
      // 폰(311:6309)은 제자리에서 불투명도만 올라옴. 화면 위 "UI 화면" 라벨도 폰과 함께 페이드
      .fromTo('#s34 .s4__phone, #s34 .s4__label', { autoAlpha: 0 }, { autoAlpha: 1, duration: 540, ease: 'power1.out' }, 1188)

      // ③ S4 카드·문구 퇴장 (폰은 그대로)
      .to('#s34Enter', { autoAlpha: 0, duration: 324, ease: 'power1.in' }, 1944)
      .to('#s34 .s4__label', { autoAlpha: 0, duration: 324, ease: 'power1.in' }, 1944)

      // ④ S5 왼쪽 요소 + 폰 위 네모 등장
      .fromTo('.s5__glow', { autoAlpha: 0 }, { autoAlpha: 1, duration: 540 }, 2160)
      .fromTo('.s5__symbol', { autoAlpha: 0, scale: 0.92, xPercent: 6 }, { autoAlpha: 1, scale: 1, xPercent: 0, duration: 648, ease: 'power3.out' }, 2106)
      .fromTo('.s5__head .ln > span', { yPercent: 110 }, { yPercent: 0, duration: 324, stagger: 54, ease: 'power3.out' }, 2268)
      .fromTo('.s5__lead', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 324, ease: 'power2.out' }, 2376)
      .fromTo('#feat', { autoAlpha: 0 }, { autoAlpha: 1, duration: 324 }, 2430)
      .fromTo('#feat > li', { y: 30 }, { y: 0, duration: 324, stagger: 40, ease: 'power2.out' }, 2430)
      .fromTo('#s34 .s5__label', { autoAlpha: 0 }, { autoAlpha: 1, duration: 324 }, 2268)
      .fromTo('.s5__float',
        { autoAlpha: 0, y: -90, x: 60, rotation: 10 },
        { autoAlpha: 1, y: 0, x: 0, rotation: 0, duration: 432, ease: 'power3.out' }, 2376)
      .to({}, { duration: TOTAL - 2808 }, 2808); // 단계 전환 구간 (타임라인 길이를 스크롤 길이에 맞춤)

    featureSteps(TOTAL);
  }

  // S5 단계 전환: 스크롤 위치에 따라 활성 항목(설명 열림)이 바뀐다
  const STEP_START = 2808;
  const STEP_LEN = 504;
  function featureSteps(total) {
    const items = $$('#feat .feat__item');
    const card = $('#s5Card');
    let current = 0;
    gsap.set(card, { rotation: 17, skewX: -5 });
    // 폰 위 네모가 천천히 떠 있음 (등장 모션과 겹치지 않도록 안쪽 래퍼에 적용)
    gsap.to('.s5__float-bob', { y: 14, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    const activate = (idx) => {
      if (idx === current) return;
      current = idx;
      items.forEach((it, i) => it.classList.toggle('is-active', i === idx));
      // 단계가 바뀔 때 떠 있는 카드가 한 번 튀어 오름
      gsap.fromTo(card, { y: 0 }, { y: -22, duration: 0.28, ease: 'power2.out', yoyo: true, repeat: 1 });
    };

    ScrollTrigger.create({
      trigger: '#s34',
      start: 'top top',
      end: 'bottom bottom',
      onUpdate(self) {
        const px = self.progress * total;
        const idx = px < STEP_START + STEP_LEN ? 0 : px < STEP_START + STEP_LEN * 2 ? 1 : 2;
        activate(idx);
      },
    });
  }

  // 모션 줄이기 환경: 스크롤 위치에 따라 상태만 바꿈 (0: S3, 1: S4, 2: S5)
  function setS34State(stage) {
    placePhoto4();
    const isS4 = stage >= 1;
    gsap.set('#s34Cam', isS4 ? { scale: CAM.k, x: CAM.x, y: CAM.y } : { scale: 1, x: 0, y: 0 });
    gsap.set('#s34Card', { clipPath: isS4 ? S34_SHRUNK : S34_FULL });
    gsap.set('.s34__photo4', { opacity: isS4 ? 1 : 0 });
    gsap.set('.s34__copy--3, #s34 .s3__label', { autoAlpha: isS4 ? 0 : 1 });
    gsap.set('.s34__copy--4', { autoAlpha: isS4 ? 1 : 0 });
    gsap.set('#s34 .s4__phone', { autoAlpha: isS4 ? 1 : 0 });
    gsap.set('#s34Enter', { autoAlpha: stage === 2 ? 0 : 1 });
    gsap.set('#s34 .s4__label', { autoAlpha: stage === 1 ? 1 : 0 });
    gsap.set('.s5__glow, .s5__symbol, #s5Content, #s34 .s5__label, .s5__float', { autoAlpha: stage === 2 ? 1 : 0 });
  }

  // S6 → S7 한 화면 전환 (고정 + scrub) — 단위: 스크롤 px (섹션 3240 - 프레임 1080 = 2160)
  const S67_TOTAL = 2160;
  function questionAnswerSection() {
    // 진입: 물음표가 회전하며 등장 (기존 S6 모션), 이후 안쪽 이미지가 천천히 떠 있음
    gsap.from('.s6__q', {
      autoAlpha: 0, scale: 0.6, rotation: -24, y: 120, duration: 1.6, ease: 'expo.out',
      scrollTrigger: { trigger: '#s67', start: 'top 60%' },
      onComplete: () => gsap.to('.s6__q', { y: -18, rotation: 4, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
    });
    // 진입 연출은 y(px)로, 스크럽 전환은 yPercent 로 — 서로 다른 값이라 중간 진입 시에도 겹치지 않음
    gsap.from('.s6__title .ln > span', {
      y: 90, duration: 1.1, ease: EASE,
      scrollTrigger: { trigger: '#s67', start: 'top 70%' },
    });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '#s67', start: 'top top', end: 'bottom bottom', scrub: 0.8 },
    });
    // S7 요소 초기 상태 — 섹션에 들어오기 전부터 S6 만 보이도록 즉시 적용
    gsap.set('.s7__title .ln > span', { yPercent: 110 });
    gsap.set('.s7__sub, #s7Bubble, .s67 .s7__glow, .s67 .pill', { autoAlpha: 0 });
    gsap.set('#s7Bg', { opacity: 0 });
    // 배경: 네이비 → 블루 (+ 민트 빛)
    tl.fromTo('#s7Bg', { opacity: 0 }, { opacity: 1, duration: 600, ease: 'power1.inOut', immediateRender: false }, 300)
      .fromTo('.s67 .s7__glow', { autoAlpha: 0 }, { autoAlpha: 1, duration: 700, ease: 'power1.inOut', immediateRender: false }, 400)
      // 제목 교체: 위로 빠지고(줄 클립 여백까지 완전히), 아래에서 올라옴
      .fromTo('.s6__title .ln > span', { yPercent: 0 }, { yPercent: -130, duration: 360, ease: 'power2.in', immediateRender: false }, 300)
      .fromTo('.s7__title .ln > span', { yPercent: 110 }, { yPercent: 0, duration: 360, ease: 'power3.out', immediateRender: false }, 720)
      .fromTo('.s7__sub', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 360, ease: 'power2.out' }, 860)
      // 아이콘 교체: 물음표가 돌며 작아지고, S 말풍선이 돌며 커짐
      .to('#s6Q', { scale: 0.45, rotation: 70, autoAlpha: 0, duration: 600, ease: 'power2.in' }, 350)
      .fromTo('#s7Bubble', { scale: 0.55, rotation: -30, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 650, ease: 'power3.out' }, 650)
      .to({}, { duration: S67_TOTAL - 1300 }, 1300);

    // 배경 알약: 블루로 바뀔 때 나타나 각자 다른 방향으로 흐름
    $$('.s67 .pill').forEach((pill) => {
      const px = Number(pill.dataset.px) || 0;
      tl.fromTo(pill, { autoAlpha: 0 }, { autoAlpha: 0.3, duration: 500, ease: 'power1.out' }, 600)
        .fromTo(pill, { x: -px, y: Math.abs(px) * 0.6 }, { x: px, y: -Math.abs(px) * 0.6, duration: S67_TOTAL - 300 }, 300);
    });
  }

  // 모션 줄이기 환경: 단계 상태만 바꿈 (0: S6, 1: S7)
  function setS67State(stage) {
    const s7 = stage === 1;
    gsap.set('#s7Bg', { opacity: s7 ? 1 : 0 });
    gsap.set('.s6__title, #s6Q', { autoAlpha: s7 ? 0 : 1 });
    gsap.set('.s7__title, .s7__sub, #s7Bubble, .s67 .s7__glow', { autoAlpha: s7 ? 1 : 0 });
    gsap.set('.s67 .pill', { autoAlpha: s7 ? 0.3 : 0 });
  }

  function categorySection() {
    const cards = $$('.s8 .cat');
    gsap.from(cards, {
      autoAlpha: 0,
      y: 140,
      duration: 1.3,
      ease: 'expo.out',
      stagger: 0.14,
      scrollTrigger: { trigger: '.s8 .cat--1', start: 'top 88%' },
    });
    gsap.from('.s8 .cat__img img', {
      scale: 1.25,
      duration: 1.6,
      ease: 'expo.out',
      stagger: 0.14,
      clearProps: 'scale',
      scrollTrigger: { trigger: '.s8 .cat--1', start: 'top 88%' },
    });
    cards.forEach((card) => {
      gsap.from($$('.tag', card), {
        autoAlpha: 0,
        y: 10,
        duration: 0.5,
        ease: 'power2.out',
        stagger: 0.025,
        scrollTrigger: { trigger: card, start: 'top 60%' },
      });
    });
  }

  // S8 → S9 → S10 연속 전환 (S8 프레임 고정 + scrub) — 단위: 스크롤 px (디자인 기준)
  const XP_TOTAL = 3000; // S10 에 600 머무름
  const XP_START_CLIP = () => {
    const v = (metrics.vhd / 2 - 157).toFixed(2);
    return `inset(${v}px 722px ${v}px 723px round 30px)`;
  };
  const XP_COVER = () => Math.max(1, metrics.vhd / 1277);

  function expandSection() {
    gsap.set('#xpImg', { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0.278 });
    // S10 제목·부제는 겹쳐 나타나기 전부터 숨겨 둔다 (페이드인 도중 미리 보이지 않게)
    gsap.set('#s10Over .s10__title .ln > span', { yPercent: 110 });
    gsap.set('#s10Over .s10__sub', { autoAlpha: 0 });
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '#s8',
        // 프레임이 고정되는 시점 = 이미지 중심(943)이 화면 중앙
        start: () => `top+=${(943 - metrics.vhd / 2) * metrics.z} top`,
        end: () => `+=${XP_TOTAL * metrics.z}`,
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });
    // ① 카드 이미지 위에 같은 모양의 확대 레이어를 올리고, 나머지를 걷어내 S9 화면으로
    tl.fromTo('#xpLayer', { autoAlpha: 0, clipPath: XP_START_CLIP }, { autoAlpha: 1, duration: 1, immediateRender: false }, 0)
      .fromTo('#s8Content', { autoAlpha: 1 }, { autoAlpha: 0, duration: 540, ease: 'power1.inOut', immediateRender: false }, 1)
      .fromTo('#s8Frame', { backgroundColor: '#f5f5f5' }, { backgroundColor: '#1c2238', duration: 540, ease: 'power1.inOut', immediateRender: false }, 1)
      // ② 잠깐 머문 뒤 이미지가 화면 전체로 확대
      .fromTo('#xpLayer', { clipPath: XP_START_CLIP }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 900, ease: 'power2.inOut', immediateRender: false }, 800)
      .fromTo('#xpImg', { scale: 0.278 }, { scale: XP_COVER, duration: 900, ease: 'power2.inOut', immediateRender: false }, 800)
      // ③ S10 화면이 겹쳐 나타남
      //    배경 도형·빛은 제자리에서 페이드만 (위로 올라오면 스크롤되는 것처럼 보임)
      .fromTo('#s10Over', { autoAlpha: 0 }, { autoAlpha: 1, duration: 420, ease: 'power1.inOut', immediateRender: false }, 1600)
      .fromTo('#s10Over .s10__title .ln > span', { yPercent: 110 }, { yPercent: 0, duration: 360, stagger: 70, ease: 'power3.out', immediateRender: false }, 1880)
      .fromTo('#s10Over .s10__sub', { autoAlpha: 0 }, { autoAlpha: 1, duration: 360, ease: 'power1.out', immediateRender: false }, 2040)
      .to({}, { duration: XP_TOTAL - 2400 }, 2400); // S10 상태로 머무름
  }

  // 모션 줄이기 환경: 단계 상태만 바꿈 (0: S8, 1: S9, 2: S10)
  function setXpState(stage) {
    gsap.set('#xpImg', { xPercent: -50, yPercent: -50, scale: stage === 2 ? XP_COVER() : 0.278 });
    gsap.set('#xpLayer', { autoAlpha: stage >= 1 ? 1 : 0, clipPath: stage === 2 ? 'inset(0px 0px 0px 0px round 0px)' : XP_START_CLIP() });
    gsap.set('#s8Content', { autoAlpha: stage === 0 ? 1 : 0 });
    gsap.set('#s8Frame', { backgroundColor: stage === 0 ? '#f5f5f5' : '#1c2238' });
    gsap.set('#s10Over', { autoAlpha: stage === 2 ? 1 : 0 });
  }

  function footerSection() {
    $$('.footer [data-stagger]').forEach((col) => {
      gsap.from(col.children, {
        autoAlpha: 0,
        y: 40,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.1,
        scrollTrigger: { trigger: '.footer', start: 'top 80%' },
      });
    });
  }

  /* ---------- 5. 실행 ---------- */
  setupChrome();

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    heroIntro();
    setupReveals();
    bridgeSection();
    problemSection();
    shrinkTransitionSection();
    questionAnswerSection();
    categorySection();
    expandSection();
    footerSection();
  });

  mm.add('(prefers-reduced-motion: reduce)', () => {
    // 모션을 줄인 환경: 움직임 없이 스크롤 위치에 따라 상태만 바꿈
    const items = $$('#feat .feat__item');
    const TOTAL = 4320;
    let stage = -1;
    ScrollTrigger.create({
      trigger: '#s34', start: 'top top', end: 'bottom bottom',
      onUpdate(self) {
        const px = self.progress * TOTAL;
        const next = px < 720 ? 0 : px < 2160 ? 1 : 2;
        if (next !== stage) { stage = next; setS34State(stage); }
        const idx = px < STEP_START + STEP_LEN ? 0 : px < STEP_START + STEP_LEN * 2 ? 1 : 2;
        items.forEach((it, i) => it.classList.toggle('is-active', i === idx));
      },
    });
    setS34State(0);
    let xpStage = -1;
    ScrollTrigger.create({
      trigger: '#s8',
      start: () => `top+=${(943 - metrics.vhd / 2) * metrics.z} top`,
      end: () => `+=${XP_TOTAL * metrics.z}`,
      invalidateOnRefresh: true,
      onUpdate(self) {
        const px = self.progress * XP_TOTAL;
        const next = px < 300 ? 0 : px < 1600 ? 1 : 2;
        if (next !== xpStage) { xpStage = next; setXpState(next); }
      },
    });
    setXpState(0);
    let s67Stage = -1;
    ScrollTrigger.create({
      trigger: '#s67', start: 'top top', end: 'bottom bottom',
      onUpdate(self) {
        const next = self.progress * S67_TOTAL < 650 ? 0 : 1;
        if (next !== s67Stage) { s67Stage = next; setS67State(next); }
      },
    });
    setS67State(0);
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
