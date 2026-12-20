const VIDEO_PATH = "assets/video/give-me-time-mv-final.mp4";
const loadVideo = (v) => {
  const hls = window.HLS_SRC;
  if (v.dataset.loaded) return;
  v.dataset.loaded = "1";
  if (!hls) { v.setAttribute("src", VIDEO_PATH); return; }
  if (window.Hls && window.Hls.isSupported()) {
    const h = new window.Hls({ startLevel: -1, capLevelToPlayerSize: false });
    h.loadSource(hls);
    h.attachMedia(v);
    return;
  }
  if (v.canPlayType("application/vnd.apple.mpegurl")) { v.setAttribute("src", hls); return; }
  v.setAttribute("src", VIDEO_PATH);
};
const SONG_PATH = "assets/audio/give-me-time-v30.mp3";
const SONG_SECONDS = 139;

(function () {
  "use strict";

  const doc = document.documentElement;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const G = window.gsap;
  const ST = window.ScrollTrigger;
  const motion = Boolean(G && ST) && !reduced;
  const NARROW = "(max-width: 900px)";
  const WIDE = "(min-width: 901px)";
  let lenis = null;
  const dlP = (window.claude && window.claude.use) ? window.claude.use("downloads").catch(() => null) : Promise.resolve(null);
  let dlApi = null;
  dlP.then((d) => { dlApi = d; });
  const DL_LABEL = /descargar|guardar|download/i;

  const present = (t) => {
    if (!t) return false;
    if (typeof t === "string") return document.querySelector(t) !== null;
    if (Array.isArray(t) || t instanceof NodeList) return t.length > 0;
    return true;
  };
  const tween = (method, target, a, b) => {
    if (!G) return null;
    const vars = b || a;
    const st = vars && vars.scrollTrigger;
    if (!present(target)) return null;
    if (st && st.trigger && !present(st.trigger)) return null;
    return b ? G[method](target, a, b) : G[method](target, a);
  };
  const tlAdd = (tl, method, target, vars, pos) => {
    if (present(target)) tl[method](target, vars, pos);
    return tl;
  };

  const fmt = (t) => {
    const s = Math.max(0, Math.floor(t || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };
  const fmt2 = (t) => "0" + fmt(t);

  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove("is-on"), 1800);
  }

  function scrollToEl(el) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }

  function lockScroll(on) {
    if (lenis) {
      if (on) lenis.stop();
      else lenis.start();
    }
    document.body.style.setProperty("overflow", on ? "hidden" : "");
  }

  function applyPaths() {
    const v = $("#mvVideo");
    if (v) loadVideo(v);
    const a = $("#song");
    if (a && a.getAttribute("src") !== SONG_PATH) a.setAttribute("src", SONG_PATH);
    const d = $("#songDl");
    if (d) d.setAttribute("href", SONG_PATH);
  }

  function useFallback(img) {
    const fb = img.dataset.fallback;
    if (!fb || img.dataset.fellBack) return;
    img.dataset.fellBack = "1";
    if (fb === "none") img.classList.add("is-missing");
    else img.src = fb;
  }

  function initFallbacks() {
    $$("img[data-fallback]").forEach((img) => {
      img.addEventListener("error", () => useFallback(img));
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) useFallback(img);
    });
    $$(".post-card").forEach((c) => {
      c.dataset.resolved = c.dataset.main || c.dataset.fallback;
    });
  }

  function dlName(a) {
    const url = a.getAttribute("href") || "";
    const base = decodeURIComponent(url.split("#")[0].split("?")[0].split("/").pop() || "give-me-time");
    const ext = base.includes(".") ? base.split(".").pop() : "";
    const attr = (a.getAttribute("download") || "").trim();
    if (!attr) return base;
    if (ext && !/\.[a-z0-9]{2,5}$/i.test(attr)) return attr + "." + ext;
    return attr;
  }

  function isDownload(a) {
    if (!a || !a.getAttribute("href")) return false;
    if (a.hasAttribute("download")) return true;
    const label = (a.textContent || "") + " " + (a.getAttribute("aria-label") || "");
    return DL_LABEL.test(label) && /\.[a-z0-9]{2,5}([?#].*)?$/i.test(a.getAttribute("href"));
  }

  async function dlFetch(a) {
    const r = await fetch(a.href);
    if (r.ok) return r.blob();
    const fb = a.dataset.fallback;
    if (!fb) throw new Error("fetch");
    const r2 = await fetch(new URL(fb, document.baseURI).href);
    if (!r2.ok) throw new Error("fetch");
    return r2.blob();
  }

  async function dlSave(a, dl) {
    try {
      const blob = await dlFetch(a);
      await dl.save({ filename: dlName(a), data: blob });
    } catch (err) {
      const code = String((err && (err.code || err.name || err.message)) || "");
      if (/declined/i.test(code)) return;
      window.open(a.href, "_blank", "noopener");
    }
  }

  function initDownloads() {
    document.addEventListener("click", (e) => {
      const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!isDownload(a)) return;
      const dl = dlApi;
      if (!dl) return;
      e.preventDefault();
      dlSave(a, dl);
    }, true);
  }

  function clickSound() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const len = Math.floor(ctx.sampleRate * 0.05);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 900;
      gain.gain.value = 0.35;
      src.buffer = buf;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      setTimeout(() => ctx.close(), 400);
    } catch (e) {
      return;
    }
  }

  const TRAILER_LG = "assets/video/hero-trailer-1080.mp4";
  const TRAILER_SM = "assets/video/hero-trailer-720.mp4";
  const AMBIENT_DELAY_MS = 2200;
  const AMBIENT_PAD_S = 0.5;
  const AMBIENT_LOOP_S = 15;
  const AMBIENT_FADE_IN_S = 2.4;
  const AMBIENT_FADE_OUT_S = 0.7;

  function ambientElement(a, live) {
    const fade = (to, d) => {
      if (G) {
        G.to(a, { volume: to, duration: d, ease: "sine.inOut", overwrite: true, onComplete: () => { if (to === 0) a.pause(); } });
        return;
      }
      a.volume = to;
      if (to === 0) a.pause();
    };
    a.addEventListener("playing", () => live(true));
    a.addEventListener("pause", () => live(false));
    a.addEventListener("timeupdate", () => {
      if (a.currentTime >= AMBIENT_PAD_S + AMBIENT_LOOP_S) a.currentTime -= AMBIENT_LOOP_S;
    });
    return {
      name: "element",
      failed: () => false,
      unlock() { return null; },
      play(level) {
        if (a.paused) {
          a.volume = 0;
          if (a.currentTime < AMBIENT_PAD_S) a.currentTime = AMBIENT_PAD_S;
          a.play().catch(() => null);
        }
        fade(level, AMBIENT_FADE_IN_S);
      },
      stop() {
        if (!a.paused) fade(0, AMBIENT_FADE_OUT_S);
      },
    };
  }

  function ambientWeb(url, live, onSettled) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || !window.fetch || !url || location.protocol === "file:") return null;
    const st = { ctx: null, gain: null, buf: null, src: null, failed: false, on: false, token: 0 };
    const fail = () => {
      st.failed = true;
      if (st.ctx && st.ctx.close) st.ctx.close().catch(() => null);
      onSettled();
    };
    const decode = (ab) => new Promise((res, rej) => {
      const p = st.ctx.decodeAudioData(ab, res, rej);
      if (p && p.catch) p.catch(rej);
    });
    const load = () => fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error("ambient " + r.status);
        return r.arrayBuffer();
      })
      .then(decode)
      .then((b) => {
        if (b.duration < AMBIENT_PAD_S + AMBIENT_LOOP_S) throw new Error("ambient short");
        st.buf = b;
        onSettled();
      })
      .catch(fail);
    const ramp = (to, d) => {
      const g = st.gain.gain;
      const t = st.ctx.currentTime;
      if (g.cancelAndHoldAtTime) {
        g.cancelAndHoldAtTime(t);
      } else {
        const v = g.value;
        g.cancelScheduledValues(t);
        g.setValueAtTime(v, t);
      }
      g.linearRampToValueAtTime(to, t + d);
    };
    const begin = () => {
      const s = st.ctx.createBufferSource();
      s.buffer = st.buf;
      s.loop = true;
      s.loopStart = AMBIENT_PAD_S;
      s.loopEnd = AMBIENT_PAD_S + AMBIENT_LOOP_S;
      s.connect(st.gain);
      s.start(0, AMBIENT_PAD_S);
      st.src = s;
    };
    return {
      name: "web",
      failed: () => st.failed,
      unlock() {
        if (st.failed) return;
        if (!st.ctx) {
          try {
            st.ctx = new Ctx();
            st.gain = st.ctx.createGain();
            st.gain.gain.value = 0;
            st.gain.connect(st.ctx.destination);
          } catch (e) {
            fail();
            return;
          }
          load();
        }
        if (st.ctx.state !== "running") st.ctx.resume().catch(() => null);
      },
      play(level) {
        st.on = true;
        if (!st.ctx || !st.buf || st.failed) return;
        st.token += 1;
        if (!st.src) begin();
        ramp(level, AMBIENT_FADE_IN_S);
        st.ctx.resume().then(() => {
          if (st.on) live(st.ctx.state === "running");
        }).catch(() => null);
      },
      stop() {
        st.on = false;
        if (!st.ctx || st.failed) return;
        st.token += 1;
        const tk = st.token;
        ramp(0, AMBIENT_FADE_OUT_S);
        setTimeout(() => {
          if (tk !== st.token || st.on) return;
          live(false);
          st.ctx.suspend().catch(() => null);
        }, AMBIENT_FADE_OUT_S * 1000 + 80);
      },
    };
  }

  function initAmbient() {
    const a = $("#ambient");
    const btn = $("#soundToggle");
    const noop = { duck() { return null; } };
    if (!a || !btn) return noop;
    let want = true;
    try { want = localStorage.getItem("gmt-sound") !== "0"; } catch (e) { want = true; }
    let ducked = false;
    let started = false;
    const LEVEL = 0.34;
    const live = (on) => btn.classList.toggle("is-live", on);
    const el = ambientElement(a, live);
    const web = ambientWeb(a.getAttribute("src"), live, () => sync());
    const engine = () => (web && !web.failed() ? web : el);
    const sync = () => {
      const e = engine();
      btn.dataset.engine = e.name;
      btn.setAttribute("aria-pressed", String(want));
      if (want && started && !ducked) e.play(LEVEL);
      else e.stop();
    };
    const unlock = () => engine().unlock();
    btn.addEventListener("click", () => {
      unlock();
      started = true;
      want = !want;
      try { localStorage.setItem("gmt-sound", want ? "1" : "0"); } catch (e) { btn.dataset.unsaved = "1"; }
      sync();
    });
    const kick = () => {
      unlock();
      if (started) return;
      setTimeout(() => {
        started = true;
        sync();
      }, AMBIENT_DELAY_MS);
    };
    document.addEventListener("pointerdown", kick, { once: true, passive: true });
    document.addEventListener("keydown", kick, { once: true });
    ["pointerup", "touchend", "click"].forEach((n) => document.addEventListener(n, unlock, { passive: true }));
    return { duck(on) { ducked = on; sync(); } };
  }

  const inView = new Set();
  const loopVideos = () => $$("video[loop]");
  const primeVideo = (v) => {
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
  };
  const playLoop = (v) => {
    if (v.dataset.hold === "1" || !v.getAttribute("src")) return Promise.resolve();
    primeVideo(v);
    if (v.preload !== "auto") v.preload = "auto";
    const p = v.play();
    return p && p.catch ? p.catch(() => null) : Promise.resolve();
  };
  const unlockLoops = () => {
    loopVideos().forEach((v) => {
      playLoop(v).then(() => {
        if (!inView.has(v)) v.pause();
      });
    });
  };

  function initLoops() {
    const vids = loopVideos();
    if (!vids.length) return;
    vids.forEach(primeVideo);
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            inView.add(en.target);
            playLoop(en.target);
          } else {
            inView.delete(en.target);
            en.target.pause();
          }
        });
      }, { threshold: 0.15 });
      vids.forEach((v) => io.observe(v));
    } else {
      vids.forEach((v) => {
        inView.add(v);
        playLoop(v);
      });
    }
    const evs = ["touchstart", "touchend", "pointerdown", "click", "keydown"];
    const unlock = (e) => {
      unlockLoops();
      if (e.type === "touchend" || e.type === "click" || e.type === "keydown") {
        evs.forEach((n) => document.removeEventListener(n, unlock, true));
      }
    };
    evs.forEach((n) => document.addEventListener(n, unlock, { capture: true, passive: true }));
    const resume = () => {
      if (document.hidden) return;
      vids.forEach((v) => {
        if (inView.has(v)) playLoop(v);
      });
    };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
  }

  function initTrailer() {
    const t = $("#heroTrailer");
    if (!t) return;
    primeVideo(t);
    const want = window.matchMedia("(max-width: 900px)").matches ? TRAILER_SM : TRAILER_LG;
    if (t.getAttribute("src") !== want) {
      t.setAttribute("src", want);
      t.load();
    }
    playLoop(t);
    const mv = $("#mvVideo");
    if (!mv) return;
    mv.addEventListener("play", () => {
      t.dataset.hold = "1";
      t.pause();
    });
    ["pause", "ended"].forEach((ev) => mv.addEventListener(ev, () => {
      t.dataset.hold = "0";
      if (inView.has(t)) playLoop(t);
    }));
  }

  function initDuck(ambient) {
    const media = [$("#song"), $("#mvVideo")].filter(Boolean);
    const update = () => ambient.duck(media.some((m) => !m.paused && !m.ended));
    media.forEach((m) => ["play", "pause", "ended"].forEach((ev) => m.addEventListener(ev, update)));
  }

  function initIntro(onDone) {
    const intro = $("#intro");
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      doc.classList.add("intro-done");
      lockScroll(false);
      try { sessionStorage.setItem("gmt-intro", "1"); } catch (e) { finished = true; }
      onDone();
    };
    let seen = false;
    try { seen = sessionStorage.getItem("gmt-intro") === "1"; } catch (e) { seen = false; }
    if (!intro || reduced || seen) {
      finish();
      return;
    }
    lockScroll(true);
    let lit = false;
    let autoT = 0;
    const exit = (delay) => {
      if (G) {
        tween("to", intro, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut", delay: delay, onComplete: finish });
      } else {
        setTimeout(finish, delay * 1000);
      }
    };
    const clip = $("#introClip");
    const turnOn = (withSound) => {
      if (lit) return;
      lit = true;
      clearTimeout(autoT);
      if (withSound) clickSound();
      intro.classList.add("is-on");
      if (withSound) unlockLoops();
      if (clip) {
        clip.muted = true;
        clip.defaultMuted = true;
        clip.playsInline = true;
        clip.currentTime = 0;
        clip.play().catch(() => null);
      }
      if (G) {
        tween("to", "#introHint", { opacity: 0, duration: 0.3 });
        tween("to", "#introFill", { width: "100%", duration: 0.9, ease: "power2.inOut", overwrite: true });
        if (clip) tween("fromTo", clip, { scale: 1 }, { scale: 1.1, duration: 3.2, ease: "power1.out" });
        tween("fromTo", "#introTitle", { opacity: 0, y: 18, letterSpacing: "0.34em", filter: "blur(10px)" }, { opacity: 1, y: 0, letterSpacing: "0.06em", filter: "blur(0px)", duration: 1.3, ease: "expo.out", delay: 0.7 });
      }
      exit(2.4);
    };
    if (G) {
      G.set(intro, { clipPath: "inset(0 0 0% 0)" });
      if (clip) tween("from", clip, { opacity: 0, duration: 1.2, ease: "power2.out" });
      tween("from", "#introHint", { opacity: 0, y: 10, duration: 0.8, ease: "power2.out", delay: 0.4 });
      tween("to", "#introFill", { width: "40%", duration: 2.6, ease: "power2.inOut", delay: 0.2 });
    }
    const lamp = $("#introLamp");
    const skip = $("#introSkip");
    if (lamp) lamp.addEventListener("click", () => turnOn(true));
    if (skip) skip.addEventListener("click", () => {
      unlockLoops();
      clearTimeout(autoT);
      lit = true;
      exit(0);
    });
    autoT = setTimeout(() => turnOn(false), 4200);
  }

  function initLenis() {
    if (reduced || typeof window.Lenis !== "function") return;
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    if (G && ST) {
      lenis.on("scroll", ST.update);
      G.ticker.add((t) => lenis.raf(t * 1000));
      G.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => {
        lenis.raf(t);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  function initNav() {
    const toggle = $("#navToggle");
    const overlay = $("#navOverlay");
    const nav = $("#nav");
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Cerrar índice" : "Abrir índice");
      overlay.classList.toggle("is-open", open);
      overlay.setAttribute("aria-hidden", String(!open));
      lockScroll(open);
      if (open && G && !reduced) {
        tween("fromTo", $$(".nav-link", overlay), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.04, ease: "expo.out" });
      }
    };
    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    $$("a[href^='#']").forEach((a) => {
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        const target = id === "#top" ? $("#top") : $(id);
        if (!target) return;
        e.preventDefault();
        if (overlay.classList.contains("is-open")) setOpen(false);
        scrollToEl(target);
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay.classList.contains("is-open")) setOpen(false);
    });

    const navTime = $("#navTime");
    const fill = $("#progFill");
    const dot = $("#progDot");
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, y / max));
      navTime.textContent = fmt2(p * SONG_SECONDS);
      if (fill) fill.style.setProperty("transform", "scaleY(" + p + ")");
      if (dot) dot.style.setProperty("top", p * 100 + "%");
      const down = y > lastY + 4;
      const up = y < lastY - 4;
      if (down && y > 200 && !overlay.classList.contains("is-open")) nav.classList.add("is-hidden");
      else if (up || y < 200) nav.classList.remove("is-hidden");
      lastY = y;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  const player = { audio: null, dur: SONG_SECONDS, raf: 0 };

  function initHero() {
    const hero = $("#mv");
    const video = $("#mvVideo");
    const play = $("#mvPlay");
    const start = (t) => {
      loadVideo(video);
      video.controls = true;
      hero.classList.add("is-playing");
      if (typeof t === "number") {
        const seek = () => { video.currentTime = t; };
        if (video.readyState >= 1) seek();
        else video.addEventListener("loadedmetadata", seek, { once: true });
      }
      const p = video.play();
      if (p && p.catch) p.catch(() => { video.controls = true; });
      if (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 900) goFull();
    };
    const goFull = () => {
      const lock = () => {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => null);
      };
      if (video.requestFullscreen) video.requestFullscreen({ navigationUI: "hide" }).then(lock).catch(() => {
        if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      });
      else if (video.webkitRequestFullscreen) { video.webkitRequestFullscreen(); lock(); }
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    };
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    });
    play.addEventListener("click", () => start());
    video.addEventListener("play", () => {
      if (player.audio && !player.audio.paused) player.audio.pause();
    });
    video.addEventListener("ended", () => {
      hero.classList.remove("is-playing");
      video.controls = false;
    });
    $("#mvFull").addEventListener("click", () => {
      if (video.paused) start();
      goFull();
    });
    $$("#chapters button, .scene[data-t]").forEach((b) => {
      b.addEventListener("click", () => {
        scrollToEl(hero);
        start(Number(b.dataset.t));
      });
    });
  }

  function buildTicks() {
    const g = $("#clockTicks");
    if (!g) return;
    const ns = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      const r1 = major ? 78 : 82;
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", String(100 + Math.cos(a) * r1));
      line.setAttribute("y1", String(100 + Math.sin(a) * r1));
      line.setAttribute("x2", String(100 + Math.cos(a) * 86));
      line.setAttribute("y2", String(100 + Math.sin(a) * 86));
      if (major) line.setAttribute("class", "is-major");
      g.appendChild(line);
    }
  }

  function initSong() {
    const audio = $("#song");
    player.audio = audio;
    const ring = $("#songRing");
    const C = 2 * Math.PI * 92;
    const seek = $("#songSeek");
    const cur = $("#songCur");
    const dockTime = $("#dockTime");
    const phoneCur = $("#phoneCur");
    const phoneFill = $("#phoneFill");
    const buttons = [$("#songPlay"), $("#dockPlay")];
    let dragging = false;

    const paint = () => {
      const t = audio.currentTime || 0;
      const d = player.dur || SONG_SECONDS;
      const p = Math.min(1, t / d);
      ring.style.setProperty("stroke-dashoffset", String(C * (1 - p)));
      if (!dragging) {
        seek.value = String(t);
        seek.style.setProperty("--p", p * 100 + "%");
      }
      cur.textContent = fmt(t);
      dockTime.textContent = fmt(t);
      phoneCur.textContent = fmt(t);
      phoneFill.style.setProperty("transform", "scaleX(" + Math.max(0.02, p) + ")");
    };
    const loop = () => {
      paint();
      if (!audio.paused) player.raf = requestAnimationFrame(loop);
    };
    const setPlaying = (on) => {
      buttons.forEach((b) => {
        if (!b) return;
        b.classList.toggle("is-playing", on);
        b.setAttribute("aria-label", on ? "Pausar la canción" : "Reproducir la canción");
      });
      $("#cancion").classList.toggle("is-playing", on);
      updateDock();
    };
    const toggle = () => {
      if (audio.getAttribute("src") !== SONG_PATH) audio.setAttribute("src", SONG_PATH);
      if (audio.paused) {
        const v = $("#mvVideo");
        if (v && !v.paused) v.pause();
        audio.play().catch(() => toast("Toca de nuevo para escuchar"));
      } else audio.pause();
    };
    buttons.forEach((b) => b && b.addEventListener("click", toggle));
    audio.addEventListener("loadedmetadata", () => {
      if (isFinite(audio.duration) && audio.duration > 0) {
        player.dur = audio.duration;
        seek.max = String(audio.duration);
        $("#songDur").textContent = fmt(audio.duration);
      }
    });
    audio.addEventListener("play", () => {
      setPlaying(true);
      cancelAnimationFrame(player.raf);
      loop();
    });
    audio.addEventListener("pause", () => {
      setPlaying(false);
      paint();
    });
    audio.addEventListener("ended", () => {
      setPlaying(false);
      audio.currentTime = 0;
      paint();
    });
    audio.addEventListener("seeked", paint);
    seek.addEventListener("input", () => {
      dragging = true;
      const d = player.dur || SONG_SECONDS;
      seek.style.setProperty("--p", (Number(seek.value) / d) * 100 + "%");
      cur.textContent = fmt(Number(seek.value));
    });
    seek.addEventListener("change", () => {
      dragging = false;
      audio.currentTime = Number(seek.value);
      paint();
    });

    const dock = $("#dock");
    const inView = { cancion: false };
    function updateDock() {
      const show = !audio.paused && !inView.cancion;
      dock.classList.toggle("is-on", show);
      dock.setAttribute("aria-hidden", String(!show));
      $("#dockPlay").tabIndex = show ? 0 : -1;
    }
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { inView[en.target.id] = en.isIntersecting; });
        updateDock();
      }, { threshold: 0.15 });
      io.observe($("#cancion"));
    }
  }

  function initSheet() {
    const sheet = $("#sheet");
    const img = $("#sheetImg");
    const save = $("#sheetSave");
    const share = $("#sheetShare");
    let card = null;
    let lastFocus = null;
    const file = () => card.dataset.resolved || card.dataset.main || card.dataset.fallback;
    const render = () => {
      const url = file();
      const shown = $(".post-card__img", card);
      img.src = shown && shown.currentSrc ? shown.currentSrc : card.dataset.preview || url;
      img.alt = shown ? shown.alt : card.dataset.title;
      save.setAttribute("href", url);
      const ext = url.split(".").pop();
      save.setAttribute("download", card.dataset.name + "-4x5." + ext);
    };
    const open = (c) => {
      card = c;
      lastFocus = document.activeElement;
      $("#sheetTitle").textContent = c.dataset.title;
      render();
      sheet.classList.add("is-open");
      sheet.setAttribute("aria-hidden", "false");
      lockScroll(true);
      setTimeout(() => save.focus(), 60);
    };
    const close = () => {
      sheet.classList.remove("is-open");
      sheet.setAttribute("aria-hidden", "true");
      lockScroll(false);
      if (lastFocus) lastFocus.focus();
    };
    $$(".post-card").forEach((c) => c.addEventListener("click", () => open(c)));
    $$("[data-close]", sheet).forEach((b) => b.addEventListener("click", close));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && sheet.classList.contains("is-open")) close();
    });
    share.addEventListener("click", () => {
      const url = file();
      const fallback = () => {
        save.click();
        toast("Guardando imagen");
      };
      if (!navigator.share || !window.fetch) {
        fallback();
        return;
      }
      fetch(url)
        .then((r) => r.blob())
        .then((blob) => {
          const f = new File([blob], save.getAttribute("download") || "give-me-time.png", { type: blob.type || "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: "Give Me Time" });
          fallback();
          return null;
        })
        .catch(() => null);
    });
  }

  function initCopy() {
    const copyText = (text) => {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
      return new Promise((resolve, reject) => {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.className = "sr-only";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        if (ok) resolve();
        else reject(new Error("copy"));
      });
    };
    $$(".copy-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const src = document.getElementById(b.dataset.copy);
        if (!src) return;
        copyText(src.textContent.trim())
          .then(() => {
            b.classList.add("is-done");
            b.querySelector("span").textContent = "Copiado";
            toast("Copiado");
            setTimeout(() => {
              b.classList.remove("is-done");
              b.querySelector("span").textContent = "Copiar";
            }, 1800);
          })
          .catch(() => toast("Mantén presionado el texto para copiarlo"));
      });
    });
  }

  function initParallax() {
    const sky = $(".outro__sky-img");
    if (reduced || !sky || typeof window.SimpleParallax !== "function") return;
    try {
      new window.SimpleParallax(sky, { scale: 1.35, orientation: "up", delay: 0.4, transition: "cubic-bezier(0,0,0,1)" });
    } catch (e) {
      return;
    }
  }

  function heroEntrance() {
    if (!motion) return;
    const narrow = window.matchMedia(NARROW).matches;
    const tl = G.timeline({ defaults: { ease: "expo.out" } });
    if (narrow) tlAdd(tl, "from", ".hero__trailer", { filter: "blur(4px) brightness(0.6)", duration: 0.6, ease: "power2.out", clearProps: "filter" }, 0);
    else tlAdd(tl, "from", ".hero__trailer", { scale: 1.12, duration: 2.2, ease: "power2.out" }, 0);
    tlAdd(tl, "from", ".hero__title .line > span", { yPercent: 105, duration: 1.2, stagger: 0.12 }, 0.1);
    tlAdd(tl, "from", ".hero__eyebrow", { opacity: 0, letterSpacing: "0.5em", duration: 1.2 }, 0.3);
    tlAdd(tl, "from", ".play-orb", { scale: 0.4, rotate: -90, opacity: 0, duration: 1, ease: "back.out(1.6)" }, 0.5);
    tlAdd(tl, "from", ".hero__meta span", { opacity: 0, y: 10, stagger: 0.08, duration: 0.8 }, 0.6);
    tlAdd(tl, "from", ".nav > *", { y: -28, opacity: 0, duration: 0.9, stagger: 0.07, clearProps: "transform,opacity" }, 0.4);
  }

  function initMotion() {
    if (!motion) {
      $$(".count").forEach((c) => { c.textContent = c.dataset.pad ? String(c.dataset.to).padStart(Number(c.dataset.pad), "0") : c.dataset.to; });
      return;
    }
    G.registerPlugin(ST);

    tween("to", ".hero__media", { yPercent: 18, ease: "none", scrollTrigger: { trigger: "#mv", start: "top top", end: "bottom top", scrub: true } });
    tween("to", ".hero__copy", { yPercent: -30, opacity: 0, ease: "none", scrollTrigger: { trigger: "#mv", start: "40% top", end: "bottom top", scrub: true } });

    $$(".h2").forEach((h) => {
      tween("fromTo", h, { clipPath: "inset(0 0 100% 0)", y: 40 }, { clipPath: "inset(0 0 0% 0)", y: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 88%", once: true } });
    });
    $$(".sec-head .lede, .canvas__copy .lede").forEach((p) => {
      tween("from", p, { opacity: 0, filter: "blur(8px)", duration: 1, ease: "power2.out", scrollTrigger: { trigger: p, start: "top 92%", once: true } });
    });

    tween("from", ".clock", { rotate: -40, scale: 0.85, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: ".clock", start: "top 85%", once: true } });
    tween("from", "#songRing", { strokeDashoffset: 0, duration: 1.6, ease: "power3.inOut", scrollTrigger: { trigger: ".clock", start: "top 85%", once: true } });
    $$(".count").forEach((c) => {
      const to = Number(c.dataset.to);
      const pad = Number(c.dataset.pad || 0);
      const o = { v: 0 };
      tween("to", o, {
        v: to, duration: 1.6, ease: "power2.out",
        scrollTrigger: { trigger: ".stats", start: "top 92%", once: true },
        onUpdate: () => { c.textContent = pad ? String(Math.round(o.v)).padStart(pad, "0") : String(Math.round(o.v)); }
      });
    });
    tween("from", ".stats > div", { y: 30, opacity: 0, stagger: 0.08, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: ".stats", start: "top 92%", once: true } });

    tween("from", ".post-card", { y: 80, rotate: (i) => (i % 2 ? 4 : -4), scale: 0.92, opacity: 0, stagger: 0.09, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: "#postStrip", start: "top 88%", once: true } });

    $$(".wall").forEach((card, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      G.timeline({ scrollTrigger: { trigger: card, start: "top 92%", end: "bottom 8%", scrub: 1.4 } })
        .fromTo(card, { rotateY: 28 * dir, rotateZ: 6 * dir, x: 30 * dir, opacity: 0.55 }, { rotateY: 0, rotateZ: 0, x: 0, opacity: 1, duration: 0.5, ease: "none" })
        .to(card, { rotateY: -12 * dir, rotateZ: -3 * dir, x: -16 * dir, opacity: 0.75, duration: 0.5, ease: "none" });
    });

    tween("from", ".phone", { y: 120, rotateX: 24, opacity: 0, transformPerspective: 900, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: ".phone", start: "top 90%", once: true } });

    $$(".yt-channel, .yt-watch").forEach((m, i) => {
      tween("fromTo", m, { clipPath: i ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0%)", duration: 1.2, ease: "expo.inOut", scrollTrigger: { trigger: m, start: "top 86%", once: true } });
    });
    tween("from", ".copy-field, .file", { y: 36, opacity: 0, stagger: 0.07, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: ".copy-pack", start: "top 88%", once: true } });

    initNight();

    tween("from", ".credits li", { y: 50, opacity: 0, stagger: 0.12, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: ".credits", start: "top 85%", once: true } });
    $$(".letter > *").forEach((p) => {
      tween("from", p, { opacity: 0, filter: "blur(10px)", y: 16, duration: 1.3, ease: "power2.out", scrollTrigger: { trigger: p, start: "top 90%", once: true } });
    });
    tween("from", ".outro__crane", { x: -80, y: 40, rotate: -30, opacity: 0, duration: 1.8, ease: "power3.out", scrollTrigger: { trigger: ".outro__crane", start: "top 95%", once: true } });

    if (canHover) {
      $$(".magnetic, .play-orb, .clock__btn").forEach((el) => {
        const xTo = G.quickTo(el, "x", { duration: 0.5, ease: "power3" });
        const yTo = G.quickTo(el, "y", { duration: 0.5, ease: "power3" });
        el.addEventListener("mousemove", (e) => {
          const r = el.getBoundingClientRect();
          xTo((e.clientX - r.left - r.width / 2) * 0.3);
          yTo((e.clientY - r.top - r.height / 2) * 0.3);
        });
        el.addEventListener("mouseleave", () => { xTo(0); yTo(0); });
      });
    }

    window.addEventListener("load", () => ST.refresh());
  }

  function revealScenes(wide) {
    $$(".scenes__item").forEach((li) => {
      const st = { trigger: li, start: wide ? "top 85%" : "top 92%", once: true };
      tween("fromTo", $(".scene__media", li), { clipPath: "inset(10% 8% 10% 8%)", scale: 0.94 }, { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 1.1, ease: "expo.out", clearProps: "clipPath,transform", scrollTrigger: st });
      tween("fromTo", $(".scene__media img", li), { scale: 1.16 }, { scale: 1, duration: 1.6, ease: "power3.out", clearProps: "transform", scrollTrigger: st });
      tween("from", $$(".scene__body > *", li), { opacity: 0, x: wide ? 24 : 0, y: wide ? 0 : 16, stagger: 0.07, duration: 0.9, delay: 0.15, ease: "power2.out", clearProps: "opacity,transform", scrollTrigger: st });
    });
  }

  function initNight() {
    if (!present(".scenes")) return;
    if (G.matchMedia) {
      const mm = G.matchMedia();
      mm.add(WIDE, () => {
        revealScenes(true);
        tween("from", ".night__now", { opacity: 0, y: 30, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: "#noche", start: "top 70%", once: true } });
      });
      mm.add(NARROW, () => revealScenes(false));
      return;
    }
    revealScenes(window.matchMedia(WIDE).matches);
  }

  const MV_SECONDS = 134;

  function initNightTimeline() {
    const night = $("#noche");
    const items = $$(".scenes__item");
    if (!night || !items.length) return;
    const rail = $("#nightRail");
    const nowT = $("#nightNowT");
    const nowL = $("#nightNowL");
    const pct = (t) => ((t / MV_SECONDS) * 100).toFixed(2) + "%";
    const times = items.map((li) => Number($(".scene", li).dataset.t));
    const ticks = times.map((t) => {
      if (!rail) return null;
      const s = document.createElement("span");
      s.className = "night__tick";
      s.style.setProperty("--x", pct(t));
      rail.appendChild(s);
      return s;
    });
    let cur = -1;
    const setActive = (k) => {
      if (k < 0 || k === cur) return;
      cur = k;
      items.forEach((li, i) => {
        li.classList.toggle("is-active", i === k);
        if (ticks[i]) {
          ticks[i].classList.toggle("is-active", i === k);
          ticks[i].classList.toggle("is-past", i < k);
        }
      });
      if (rail) rail.style.setProperty("--p", pct(times[k]));
      if (nowT) nowT.textContent = fmt(times[k]);
      if (nowL) nowL.textContent = $(".scene__lyric", items[k]).textContent;
      if (motion && nowL && nowT) G.fromTo([nowT, nowL], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: "power2.out", overwrite: true });
    };
    setActive(0);
    if (!("IntersectionObserver" in window)) return;
    night.classList.add("is-live");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) setActive(items.indexOf(en.target));
      });
    }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
    items.forEach((li) => io.observe(li));
  }

  const MV_NAME = "Why Don't Now - Give Me Time (Video Oficial).mp4";

  async function hlsBlob(src, onPart) {
    const base = new URL(src, document.baseURI);
    const r = await fetch(base.href);
    if (!r.ok) throw new Error("fetch");
    const urls = [];
    (await r.text()).split(/\r?\n/).forEach((raw) => {
      const l = raw.trim();
      const m = /^#EXT-X-MAP:.*URI="([^"]+)"/.exec(l);
      const u = m ? m[1] : (l && l[0] !== "#" ? l : "");
      if (u && !urls.includes(u)) urls.push(u);
    });
    if (urls.length < 2) throw new Error("playlist");
    const parts = [];
    for (let i = 0; i < urls.length; i++) {
      const s = await fetch(new URL(urls[i], base).href);
      if (!s.ok) throw new Error("fetch");
      parts.push(await s.arrayBuffer());
      onPart(Math.round(((i + 1) / urls.length) * 100));
    }
    return new Blob(parts, { type: "video/mp4" });
  }

  function initVideoDownload() {
    const a = $("#mvDl");
    if (!a) return;
    if (!(window.claude && window.claude.use) && window.MV_DL_SRC) {
      a.setAttribute("href", window.MV_DL_SRC);
      a.setAttribute("download", MV_NAME);
    }
    const label = $(".btn__label", a);
    const idle = label ? label.textContent : "";
    let busy = false;
    const show = (p) => {
      a.style.setProperty("--p", p + "%");
      if (label) label.textContent = "Preparando " + p + "%";
    };
    const reset = () => {
      busy = false;
      a.classList.remove("is-busy");
      a.removeAttribute("aria-busy");
      a.style.setProperty("--p", "0%");
      if (label) label.textContent = idle;
    };
    window.addEventListener("click", (e) => {
      const hit = e.target && e.target.closest ? e.target.closest("#mvDl") : null;
      if (!hit) return;
      const dl = dlApi;
      const src = window.HLS_SRC;
      if (!dl || !src) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (busy) return;
      busy = true;
      a.classList.add("is-busy");
      a.setAttribute("aria-busy", "true");
      show(0);
      hlsBlob(src, show)
        .then((blob) => dl.save({ filename: MV_NAME, data: blob }))
        .then(reset)
        .catch((err) => {
          const code = String((err && (err.code || err.name || err.message)) || "");
          reset();
          if (/declined/i.test(code)) return;
          dlSave(a, dl);
        });
    }, true);
  }

  function boot() {
    applyPaths();
    initFallbacks();
    initDownloads();
    initVideoDownload();
    initLenis();
    initNav();
    initHero();
    buildTicks();
    initSong();
    initSheet();
    initCopy();
    initLoops();
    initParallax();
    initMotion();
    initNightTimeline();
    initTrailer();
    initDuck(initAmbient());
    initIntro(heroEntrance);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
