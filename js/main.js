/* =========================================================
   Vaishnav B — Portfolio interactions
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  if (!hasGSAP || reduced) root.classList.add('no-motion');
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  /* ---------- small utilities ---------- */
  $('#year').textContent = new Date().getFullYear();

  const clock = $('#clock');
  const tick = () => {
    clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());
  };
  tick(); setInterval(tick, 15000);

  const toast = $('#toast');
  let toastT;
  const showToast = (msg) => {
    toast.textContent = msg; toast.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('is-on'), 2200);
  };

  $('#copyEmail').addEventListener('click', async (e) => {
    const email = e.currentTarget.dataset.email;
    try { await navigator.clipboard.writeText(email); showToast('Email copied — talk soon ✦'); }
    catch { window.location.href = 'mailto:' + email; }
  });

  /* ---------- split hero title into characters ---------- */
  $$('.split').forEach((el) => {
    const nodes = [...el.childNodes];
    el.textContent = '';
    nodes.forEach((n) => {
      if (n.nodeType === 3) {
        [...n.textContent].forEach((c) => {
          const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; el.appendChild(s);
        });
      } else { n.classList.add('ch'); el.appendChild(n); }
    });
  });

  /* ---------- about statement: wrap words ---------- */
  const statement = $('[data-words]');
  if (statement) {
    const wrap = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrap(n);
      });
    };
    wrap(statement);
    if (!hasGSAP || reduced) $$('.w', statement).forEach((w) => w.classList.add('is-lit'));
  }

  /* ---------- rotating words ---------- */
  const words = $$('.rotator__word');
  if (words.length && !reduced) {
    let i = 0;
    setInterval(() => {
      const cur = words[i]; i = (i + 1) % words.length; const nxt = words[i];
      cur.classList.remove('is-active'); cur.classList.add('is-out');
      nxt.classList.remove('is-out'); nxt.classList.add('is-active');
      setTimeout(() => cur.classList.remove('is-out'), 800);
    }, 2600);
  }

  /* ---------- nav & menu ---------- */
  const nav = $('#nav');
  let lastY = 0;
  const onScrollNav = (y) => {
    nav.classList.toggle('is-scrolled', y > 40);
    const menuOpen = root.classList.contains('menu-open');
    nav.classList.toggle('is-hidden', !menuOpen && y > lastY && y > 500);
    lastY = y;
  };

  const burger = $('#burger');
  const menu = $('#menu');
  const setMenu = (open) => {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  $$('.menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // active section link
  const navLinks = $$('.nav__links a');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['about', 'work', 'research', 'experience', 'leadership', 'skills'].forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });

  /* ---------- smooth scroll (Lenis) ---------- */
  let lenis = null;
  if (typeof window.Lenis !== 'undefined' && !reduced) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    }
    lenis.on('scroll', ({ scroll }) => onScrollNav(scroll));
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2 && id !== '#') return;
      const target = id === '#top' || id === '#' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      lenis.start();
      lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    }));
  } else {
    window.addEventListener('scroll', () => onScrollNav(window.scrollY), { passive: true });
  }

  /* ---------- custom cursor + magnetic ---------- */
  const cursor = $('.cursor');
  if (finePointer && !reduced) {
    document.body.classList.add('has-cursor');
    const dot = $('.cursor__dot'), ring = $('.cursor__ring'), label = $('.cursor__label');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px, ${my}px)`; }, { passive: true });
    const loop = () => { rx = lerp(rx, mx, .18); ry = lerp(ry, my, .18); ring.style.transform = `translate(${rx}px, ${ry}px)`; requestAnimationFrame(loop); };
    loop();
    const updateTarget = (target) => {
      if (!target || !target.closest) return;
      const lab = target.closest('[data-cursor]');
      const link = target.closest('a, button, .skill-row__chips span, .logo-chip');
      cursor.classList.toggle('is-label', !!lab);
      label.textContent = lab ? lab.dataset.cursor : '';
      cursor.classList.toggle('is-link', !lab && !!link);
    };
    document.addEventListener('pointerover', (e) => updateTarget(e.target));
    let scrollCheck = 0;
    window.addEventListener('scroll', () => {
      if (scrollCheck) return;
      scrollCheck = requestAnimationFrame(() => { scrollCheck = 0; updateTarget(document.elementFromPoint(mx, my)); });
    }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.style.opacity = 0);
    document.addEventListener('pointerenter', () => cursor.style.opacity = 1);

    $$('.magnetic').forEach((el) => {
      const strength = el.classList.contains('contact__email') ? 0.18 : 0.32;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * strength, y = (e.clientY - r.top - r.height / 2) * strength;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transition = 'transform .7s cubic-bezier(.22,1,.36,1)'; el.style.transform = '';
        setTimeout(() => el.style.transition = '', 700);
      });
    });
  }

  // spotlight vars for cards
  $$('.build, .case').forEach((el) => el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  /* ---------- HERO: dot field + vision tracker ---------- */
  const hero = $('#hero');
  const canvas = $('#heroCanvas');
  const ctx = canvas.getContext('2d');
  const tracker = $('#tracker');
  const trkFps = $('#trkFps'), trkMs = $('#trkMs'), trkConf = $('#trkConf');
  let W = 0, H = 0, DPR = 1, heroVisible = true;
  const pointer = { x: 0, y: 0, active: false };
  const trk = { x: 0, y: 0, w: 150, h: 190 };

  const resizeHero = () => {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!pointer.active) { trk.x = W * .68; trk.y = H * .42; }
  };
  resizeHero();
  window.addEventListener('resize', resizeHero);

  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.active = true;
  });
  hero.addEventListener('pointerleave', () => { pointer.active = false; });
  new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; }, { threshold: 0 }).observe(hero);

  let lastStat = 0;
  const drawHero = (t) => {
    requestAnimationFrame(drawHero);
    if (!heroVisible) return;
    const time = t / 1000;
    let tx, ty;
    if (pointer.active) { tx = pointer.x; ty = pointer.y; }
    else { tx = W * (.62 + Math.sin(time * .35) * .16); ty = H * (.42 + Math.sin(time * .53 + 1) * .14); }
    trk.x = lerp(trk.x, tx, .085); trk.y = lerp(trk.y, ty, .085);
    const tw = 150 + Math.sin(time * 1.7) * 10, th = 190 + Math.cos(time * 1.3) * 12;
    trk.w = lerp(trk.w, tw, .1); trk.h = lerp(trk.h, th, .1);
    tracker.style.width = trk.w + 'px'; tracker.style.height = trk.h + 'px';
    tracker.style.transform = `translate(${trk.x - trk.w / 2}px, ${trk.y - trk.h / 2}px)`;

    if (t - lastStat > 350) {
      lastStat = t;
      trkFps.textContent = (50 + Math.random() * 4).toFixed(0);
      trkMs.textContent = (17.6 + Math.random() * 2.2).toFixed(1);
      trkConf.textContent = (0.94 + Math.random() * .05).toFixed(2);
    }

    ctx.clearRect(0, 0, W, H);
    const gap = W < 720 ? 24 : 30;
    const R = 220;
    for (let y = gap / 2; y < H; y += gap) {
      for (let x = gap / 2; x < W; x += gap) {
        const dx = x - trk.x, dy = y - trk.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        const f = d < R ? 1 - d / R : 0;
        const wave = (Math.sin(x * .012 + time * .9) + Math.cos(y * .014 - time * .7)) * .5;
        let a = .08 + wave * .035 + f * .75;
        let s = 1 + f * 1.6;
        let px = x - (f ? dx / d * f * 8 : 0), py = y - (f ? dy / d * f * 8 : 0);
        if (f > .02) ctx.fillStyle = `rgba(255,${Math.round(91 + (1 - f) * 140)},${Math.round(46 + (1 - f) * 180)},${a})`;
        else ctx.fillStyle = `rgba(237,233,226,${a})`;
        ctx.fillRect(px - s / 2, py - s / 2, s, s);
      }
    }
    // scanline through the tracker
    const sy = trk.y - trk.h / 2 + ((time * 120) % trk.h);
    const g = ctx.createLinearGradient(trk.x - trk.w / 2, 0, trk.x + trk.w / 2, 0);
    g.addColorStop(0, 'rgba(255,91,46,0)'); g.addColorStop(.5, 'rgba(255,91,46,.55)'); g.addColorStop(1, 'rgba(255,91,46,0)');
    ctx.fillStyle = g; ctx.fillRect(trk.x - trk.w / 2, sy, trk.w, 1);
  };
  if (!reduced) { tracker.classList.add('is-on'); requestAnimationFrame(drawHero); }
  else { requestAnimationFrame((t) => { heroVisible = true; drawHero(t); }); }

  /* ---------- SENTINEL pose canvas ---------- */
  const pc = $('#poseCanvas');
  if (pc) {
    const px = pc.getContext('2d');
    const snFps = $('#snFps'), snMs = $('#snMs');
    let pw = 0, ph = 0, pVisible = false, pLast = 0;
    const sizePose = () => {
      const r = pc.getBoundingClientRect(); const d = Math.min(devicePixelRatio || 1, 2);
      pw = r.width; ph = r.height; pc.width = pw * d; pc.height = ph * d; px.setTransform(d, 0, 0, d, 0, 0);
    };
    sizePose(); window.addEventListener('resize', sizePose);
    new IntersectionObserver(([en]) => { pVisible = en.isIntersecting; if (pVisible) sizePose(); }, { threshold: 0 }).observe(pc);

    const EDGES = [[0,1],[0,2],[1,3],[2,4],[5,6],[5,7],[7,9],[6,8],[8,10],[5,11],[6,12],[11,12],[11,13],[13,15],[12,14],[14,16]];
    const pose = (t) => {
      const s = Math.sin(t * 1.6), c = Math.cos(t * 1.6), b = Math.sin(t * 3.2) * .004;
      const sh = [-.07, .19 + b], shR = [.07, .19 + b];
      const elL = [-.12 + s * .02, .32], elR = [.14, .29 - s * .03];
      const wrL = [-.08 + s * .05, .43 + c * .02], wrR = [.2 + c * .04, .19 + s * .07];
      return [
        [0, .07 + b], [-.018, .055 + b], [.018, .055 + b], [-.038, .065 + b], [.038, .065 + b],
        sh, shR, elL, elR, wrL, wrR,
        [-.05, .47], [.05, .47], [-.06 + s * .006, .65], [.065, .65], [-.065, .83], [.07, .83]
      ];
    };
    const drawPose = (t) => {
      requestAnimationFrame(drawPose);
      if (!pVisible || !pw) return;
      const time = t / 1000;
      px.clearRect(0, 0, pw, ph);
      const scale = Math.min(pw * 1.1, ph * .82);
      const ox = pw / 2 + Math.sin(time * .4) * pw * .04, oy = ph * .12;
      const kp = pose(time).map(([x, y]) => [ox + x * scale, oy + y * scale]);

      // person bbox
      const xs = kp.map((k) => k[0]), ys = kp.map((k) => k[1]);
      const bx = Math.min(...xs) - 26, by = Math.min(...ys) - 34, bw = Math.max(...xs) - bx + 26, bh = Math.max(...ys) - by + 14;
      px.strokeStyle = 'rgba(255,91,46,.9)'; px.lineWidth = 1.2; px.setLineDash([]);
      px.strokeRect(bx, by, bw, bh);
      px.fillStyle = '#ff5b2e'; px.fillRect(bx - .6, by - 18, 118, 18);
      px.fillStyle = '#0a0a0b'; px.font = '500 11px "Geist Mono", monospace'; px.fillText('person#07 0.96', bx + 6, by - 5);

      // face blur (privacy)
      const [fx, fy] = kp[0];
      const fr = scale * .055;
      const grd = px.createRadialGradient(fx, fy, 0, fx, fy, fr * 1.6);
      grd.addColorStop(0, 'rgba(160,156,150,.85)'); grd.addColorStop(.6, 'rgba(120,116,110,.5)'); grd.addColorStop(1, 'rgba(120,116,110,0)');
      px.fillStyle = grd; px.beginPath(); px.ellipse(fx, fy, fr * 1.25, fr * 1.6, 0, 0, Math.PI * 2); px.fill();
      px.font = '500 9px "Geist Mono", monospace'; px.fillStyle = 'rgba(237,233,226,.8)'; px.fillText('BLURRED · RAM', fx + fr * 1.5, fy + 3);

      // tool bbox near right wrist
      const [wx, wy] = kp[10];
      px.strokeStyle = 'rgba(237,233,226,.75)'; px.setLineDash([4, 3]);
      px.strokeRect(wx - 18, wy - 30, 52, 40); px.setLineDash([]);
      px.fillStyle = 'rgba(237,233,226,.9)'; px.font = '500 10px "Geist Mono", monospace'; px.fillText('tool 0.91', wx - 18, wy - 36);
      px.strokeStyle = 'rgba(237,233,226,.9)'; px.lineWidth = 3; px.beginPath(); px.moveTo(wx + 2, wy - 4); px.lineTo(wx + 22, wy - 22); px.stroke();

      // skeleton
      px.lineWidth = 2; px.strokeStyle = 'rgba(237,233,226,.55)';
      EDGES.forEach(([a, b2]) => { if (a < 5 && b2 < 5) return; px.beginPath(); px.moveTo(...kp[a]); px.lineTo(...kp[b2]); px.stroke(); });
      kp.forEach(([x, y], i) => {
        if (i > 0 && i < 5) return;
        px.fillStyle = i % 2 ? '#ff5b2e' : '#ede9e2';
        px.beginPath(); px.arc(x, y, 3.4, 0, Math.PI * 2); px.fill();
      });

      // optical-flow tracks
      px.strokeStyle = 'rgba(255,91,46,.35)'; px.lineWidth = 1;
      for (let k = 0; k < 14; k++) {
        const a = k * 0.45 + time * .2;
        const x0 = pw * (.15 + (k * .061) % .7), y0 = ph * (.2 + ((k * .137) % .6));
        px.beginPath(); px.moveTo(x0, y0); px.lineTo(x0 + Math.cos(a) * 10, y0 + Math.sin(a) * 10); px.stroke();
        px.fillStyle = 'rgba(255,91,46,.6)'; px.fillRect(x0 - 1, y0 - 1, 2, 2);
      }

      if (t - pLast > 400) { pLast = t; snFps.textContent = (50.4 + Math.random() * 3.2).toFixed(1) + ' FPS'; snMs.textContent = (17.8 + Math.random() * 1.9).toFixed(1) + ' ms'; }
    };
    requestAnimationFrame(drawPose);
  }

  /* ---------- marquee (velocity-aware) ---------- */
  $$('.marquee').forEach((m) => {
    const track = $('.marquee__track', m);
    track.innerHTML += track.innerHTML; // duplicate for seamless loop
    $$('img', track).forEach((img, i) => { if (i >= $$('img', track).length / 2) img.alt = ''; });
    const base = parseFloat(m.dataset.speed) || 40;
    let x = 0, boost = 0, half = 0, last = performance.now(), visible = true;
    const measure = () => { half = track.scrollWidth / 2; };
    measure(); window.addEventListener('resize', measure); window.addEventListener('load', measure);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(m);
    let hover = false;
    m.addEventListener('pointerenter', () => hover = true); m.addEventListener('pointerleave', () => hover = false);
    if (lenis) lenis.on('scroll', ({ velocity }) => { boost = clamp(Math.abs(velocity) * 6, 0, 260); });
    const step = (now) => {
      const dt = Math.min((now - last) / 1000, .05); last = now;
      requestAnimationFrame(step);
      if (!visible || reduced) return;
      boost = lerp(boost, 0, .05);
      x -= (hover ? base * .25 : base + boost) * dt;
      if (half && -x >= half) x += half;
      track.style.transform = `translate3d(${x}px,0,0)`;
    };
    requestAnimationFrame(step);
  });

  /* ---------- gallery: filters + lightbox ---------- */
  const shots = $$('.shot');
  const albums = $$('.album');
  $$('.filters button').forEach((b) => b.addEventListener('click', () => {
    $$('.filters button').forEach((x) => x.classList.toggle('is-on', x === b));
    const f = b.dataset.filter;
    albums.forEach((a) => a.classList.toggle('is-hidden', f !== 'all' && a.dataset.cat !== f));
    if (hasGSAP) {
      gsap.fromTo(albums.filter((a) => !a.classList.contains('is-hidden')), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .7, stagger: .06, ease: 'expo.out' });
      ScrollTrigger.refresh();
    }
  }));
  const lb = $('#lightbox');
  if (lb) {
    const lbImg = $('img', lb), lbT = $('.lightbox__cap b', lb), lbD = $('.lightbox__cap span', lb);
    let idx = 0, lastFocus = null;
    const visible = () => shots.filter((s) => !s.closest('.album').classList.contains('is-hidden'));
    const show = (i) => {
      const list = visible(); idx = (i + list.length) % list.length;
      const s = list[idx], img = $('img', s);
      lbImg.src = img.src; lbImg.alt = img.alt;
      lbT.textContent = $('figcaption b', s).textContent; lbD.textContent = $('figcaption span', s).textContent;
    };
    const open = (s) => {
      lastFocus = document.activeElement; show(visible().indexOf(s));
      lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); if (lenis) lenis.stop();
      $('.lightbox__close', lb).focus();
    };
    const close = () => {
      lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); if (lenis) lenis.start();
      if (lastFocus) lastFocus.focus();
    };
    shots.forEach((s) => $('button', s).addEventListener('click', () => open(s)));
    $('.lightbox__close', lb).addEventListener('click', close);
    $('.lightbox__prev', lb).addEventListener('click', () => show(idx - 1));
    $('.lightbox__next', lb).addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    window.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* ---------- counters ---------- */
  const fmt = (el, v) => {
    const dec = parseInt(el.dataset.decimals || 0, 10);
    el.textContent = v.toFixed(dec) + (el.dataset.suffix || '');
  };
  const runCount = (el) => {
    const end = parseFloat(el.dataset.count);
    if (reduced || !hasGSAP) { fmt(el, end); return; }
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 2, ease: 'power3.out', onUpdate: () => fmt(el, o.v) });
  };
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { runCount(en.target); countIO.unobserve(en.target); } });
  }, { threshold: .6 });
  $$('[data-count]').forEach((el) => { fmt(el, 0); countIO.observe(el); });

  // QC meters
  const caseIO = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) en.target.classList.add('is-seen'); }), { threshold: .35 });
  $$('.case').forEach((c) => caseIO.observe(c));

  /* ---------- GSAP scroll choreography ---------- */
  const intro = () => {
    if (!hasGSAP || reduced) return;
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.hero__title .ch', { yPercent: 110, rotate: 6, duration: 1.4, stagger: .045 })
      .to('.hero .reveal-up', { opacity: 1, y: 0, duration: 1.2, stagger: .08 }, '-=1.1')
      .from('.nav', { yPercent: -100, opacity: 0, duration: 1 }, '-=1.2');
  };

  const setupScroll = () => {
    if (!hasGSAP || reduced) return;

    // generic reveals (excluding hero)
    ScrollTrigger.batch($$('.reveal-up').filter((el) => !el.closest('.hero')), {
      start: 'top 88%',
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: .08, overwrite: true })
    });

    // hero parallax out
    gsap.to('.hero__title', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__canvas', { opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    // word-by-word lighting
    const ws = $$('.about__statement .w');
    if (ws.length) {
      ScrollTrigger.create({
        trigger: '.about__statement', start: 'top 80%', end: 'bottom 45%', scrub: true,
        onUpdate: (self) => {
          const n = Math.round(self.progress * ws.length);
          ws.forEach((w, i) => w.classList.toggle('is-lit', i < n));
        }
      });
    }

    // section displays: subtle skew-in
    $$('.display').forEach((d) => gsap.fromTo(d, { letterSpacing: '-0.02em' }, { letterSpacing: '-0.045em', ease: 'none', scrollTrigger: { trigger: d, start: 'top 95%', end: 'top 40%', scrub: true } }));

    // horizontal case studies (desktop only)
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (min-height: 680px)', () => {
      const track = $('#hscrollTrack');
      const wrap = $('#hscroll');
      document.body.classList.add('is-pinned');
      const dist = () => track.scrollWidth - window.innerWidth;
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: wrap, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: (self) => gsap.set('#hscrollBar', { scaleX: self.progress })
        }
      });
      $$('.case').forEach((c) => {
        gsap.from($$('.case__title, .case__sub', c), {
          y: 60, opacity: 0, stagger: .08, ease: 'expo.out', duration: 1,
          scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left 75%', toggleActions: 'play none none reverse' }
        });
      });
      return () => { document.body.classList.remove('is-pinned'); };
    });

    // experience line
    gsap.to('#xpLine', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.xp', start: 'top 70%', end: 'bottom 70%', scrub: true } });

    // leadership panel zoom in
    gsap.fromTo('.leadership', { scale: .94, borderRadius: '80px' }, { scale: 1, borderRadius: '48px', ease: 'none', scrollTrigger: { trigger: '.leadership', start: 'top bottom', end: 'top 30%', scrub: true } });
    gsap.to('#yearsFill', { scaleX: 1, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: '.years', start: 'top 80%' } });

    // footer name rise
    gsap.from('.footer__big', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    window.addEventListener('load', () => ScrollTrigger.refresh());
  };

  /* ---------- preloader ---------- */
  const loader = $('#loader');
  const finish = () => {
    if (!hasGSAP || reduced) { loader.remove(); setupScroll(); return; }
    gsap.to(loader, {
      yPercent: -100, duration: 1.1, ease: 'expo.inOut',
      onStart: () => setTimeout(intro, 350),
      onComplete: () => { loader.remove(); }
    });
    setupScroll();
  };

  if (!hasGSAP || reduced) {
    $$('.reveal-up').forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; });
    finish();
  } else {
    gsap.set('.hero .reveal-up', { opacity: 0, y: 30 });
    if (lenis) lenis.stop();
    const count = $('#loaderCount'), bar = $('#loaderBar');
    const o = { v: 0 };
    let loaded = document.readyState === 'complete';
    window.addEventListener('load', () => loaded = true);
    const start = performance.now();
    gsap.to(o, {
      v: 100, duration: 1.6, ease: 'power2.inOut',
      onUpdate: () => { count.textContent = String(Math.round(o.v)).padStart(3, '0'); bar.style.transform = `scaleX(${o.v / 100})`; },
      onComplete: () => {
        const wait = () => (loaded || performance.now() - start > 3500) ? (lenis && lenis.start(), finish()) : setTimeout(wait, 80);
        wait();
      }
    });
  }
})();
