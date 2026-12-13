// 소요 SOYO 미니 크로스백 「산책」 PDP 인터랙션
// - 헤더 스크롤 경계선
// - 모바일 구매 바 (본문 구매 버튼을 지나면 표시, 마지막 CTA 진입 시 숨김)
// - 컬러 칩 전환 (크림 / 코냑 / 블랙)
// - 콘텐츠를 숨기지 않는 모션과 컬러 전환 (prefers-reduced-motion 존중)
// - 샘플 CTA(#) 클릭 시 부드러운 안내
(function () {
  const header = document.getElementById('header');
  const mbar = document.getElementById('mbar');
  const heroCta = document.getElementById('heroCta');
  const closing = document.getElementById('closing');

  function syncChrome() {
    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    }
    if (mbar) {
      const heroPassed = heroCta
        ? heroCta.getBoundingClientRect().bottom < 0
        : window.scrollY > 420;
      const closingInView = closing
        ? closing.getBoundingClientRect().top < window.innerHeight - 24
        : false;
      mbar.classList.toggle('is-visible', heroPassed && !closingInView);
    }
  }

  let chromeFrame = 0;
  function scheduleChrome() {
    if (chromeFrame) return;
    chromeFrame = window.requestAnimationFrame(() => {
      chromeFrame = 0;
      syncChrome();
    });
  }
  window.addEventListener('scroll', scheduleChrome, { passive: true });
  window.addEventListener('resize', scheduleChrome, { passive: true });
  syncChrome();

  // 히어로 모델 영상: 768px 이상(가로 hero-wide) / 767px 이하(세로 hero) matchMedia 분기 + prefers-reduced-motion 존중
  const heroVideo = document.querySelector('[data-hero-media] video');
  if (heroVideo) {
    const wideQuery = window.matchMedia('(min-width: 768px)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let activeVariant = '';

    function applyVideoSources(variant) {
      const isWide = variant === 'wide';
      const webmSrc = isWide ? heroVideo.dataset.srcWideWebm : heroVideo.dataset.srcMobileWebm;
      const mp4Src = isWide ? heroVideo.dataset.srcWideMp4 : heroVideo.dataset.srcMobileMp4;
      const posterSrc = isWide ? heroVideo.dataset.posterWide : heroVideo.dataset.posterMobile;

      if (posterSrc) {
        heroVideo.setAttribute('poster', posterSrc);
      }

      if (activeVariant === variant && heroVideo.querySelector('source')) return;
      activeVariant = variant;

      while (heroVideo.firstChild) {
        heroVideo.removeChild(heroVideo.firstChild);
      }
      if (webmSrc) {
        const sWebm = document.createElement('source');
        sWebm.src = webmSrc;
        sWebm.type = 'video/webm';
        heroVideo.appendChild(sWebm);
      }
      if (mp4Src) {
        const sMp4 = document.createElement('source');
        sMp4.src = mp4Src;
        sMp4.type = 'video/mp4';
        heroVideo.appendChild(sMp4);
      }
      heroVideo.load();
    }

    function syncHeroVideo() {
      const variant = wideQuery.matches ? 'wide' : 'mobile';
      const posterSrc = variant === 'wide' ? heroVideo.dataset.posterWide : heroVideo.dataset.posterMobile;
      if (posterSrc) {
        heroVideo.setAttribute('poster', posterSrc);
      }

      if (motionQuery.matches) {
        heroVideo.pause();
        heroVideo.removeAttribute('autoplay');
        heroVideo.preload = 'none';
        return;
      }

      heroVideo.preload = 'metadata';
      heroVideo.setAttribute('autoplay', '');
      applyVideoSources(variant);
      heroVideo.muted = true;
      const playAttempt = heroVideo.play();
      if (playAttempt && typeof playAttempt.catch === 'function') {
        playAttempt.catch(() => {});
      }
    }

    syncHeroVideo();
    [wideQuery, motionQuery].forEach((mq) => {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', syncHeroVideo);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(syncHeroVideo);
      }
    });
  }

  // 컬러 3종 전환 (히어로 컬러 점 ↔ 컬러 섹션 칩 양방향 연동)
  const colorImage = document.getElementById('colorImage');
  const colorSection = document.getElementById('color');
  const colorChips = Array.from(document.querySelectorAll('.color-chip'));
  const heroDots = Array.from(document.querySelectorAll('.hero-dot'));
  const heroColorName = document.getElementById('heroColorName');
  let colorTimer = null;
  let colorRequest = 0;

  function syncHeroDots(colorKey) {
    heroDots.forEach((dot) => {
      const active = dot.dataset.heroColor === colorKey;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-pressed', String(active));
      if (active && heroColorName && dot.dataset.colorLabel) {
        heroColorName.textContent = dot.dataset.colorLabel;
      }
    });
  }

  // 컬러 이미지 미리 로드해 전환 지연 제거
  colorChips.forEach((chip) => {
    const src = chip.dataset.src;
    if (src) {
      const preload = new Image();
      preload.src = src;
    }
  });

  function selectColor(targetChip) {
    if (!colorImage || !targetChip) return;
    const nextSrc = targetChip.dataset.src;
    const nextAlt = targetChip.dataset.alt || colorImage.alt;
    const colorKey = targetChip.dataset.color;

    if (!nextSrc) return;
    if (colorKey) syncHeroDots(colorKey);
    const request = ++colorRequest;
    window.clearTimeout(colorTimer);
    colorImage.classList.remove('is-swapping');
    const apply = () => {
      if (request !== colorRequest) return;
      colorImage.src = nextSrc;
      colorImage.alt = nextAlt;
      colorChips.forEach((chip) => {
        const active = chip === targetChip;
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', String(active));
      });
      colorImage.classList.remove('is-swapping');
    };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      apply();
      return;
    }
    if (colorImage.getAttribute('src') === nextSrc) return;
    const nextImage = new Image();
    nextImage.onload = () => {
      if (request !== colorRequest) return;
      colorImage.classList.add('is-swapping');
      colorTimer = window.setTimeout(apply, 100);
    };
    nextImage.onerror = () => {
      if (request === colorRequest) colorImage.classList.remove('is-swapping');
    };
    nextImage.src = nextSrc;
  }

  heroDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const key = dot.dataset.heroColor;
      const chip = colorChips.find((c) => c.dataset.color === key);
      if (chip) selectColor(chip);
      else if (key) syncHeroDots(key);
      if (colorSection) {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        colorSection.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  colorChips.forEach((chip, idx) => {
    chip.addEventListener('click', () => selectColor(chip));
    chip.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = colorChips[(idx + 1) % colorChips.length];
        next.focus();
        selectColor(next);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = colorChips[(idx - 1 + colorChips.length) % colorChips.length];
        prev.focus();
        selectColor(prev);
      }
    });
  });

  // 샘플 링크(#) 클릭 안내
  const toast = document.getElementById('sampleToast');
  let toastTimer = null;

  document.querySelectorAll('[data-sample-action]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (!toast) return;
      const kind = link.getAttribute('data-sample-action');
      toast.textContent =
        kind === 'kakao'
          ? '포트폴리오 샘플입니다. 실제 제작 시 카카오톡 채널로 연결돼요.'
          : '포트폴리오 샘플입니다. 실제 제작 시 스마트스토어 구매 링크로 연결돼요.';
      toast.hidden = false;
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        toast.hidden = true;
      }, 2600);
    });
  });

})();
