// Room 00 • Genflick mystery kit 1.0.0
// The cut list, film development, sound desk and projection booth are independent.
// No per-frame rules or hidden answer field. Every decision uses camera snapshots.
(function () {
  "use strict";
  const K = globalThis.GenflickKit;
  const ROOMS = ["lobby", "garden", "ballroom", "lift"];
  const OBJECTS = ["bouquet", "rings", "key", "bell", "moth", "cameraCase", "fan"];
  const TITLE = "mystery";
  const COUNT = 20;

  // A key shot concludes each act. The next reel changes the cameras, spatial
  // composition and marks without changing what the act is designed to teach.
  function sequence(C, rules, seed) {
    const bounds = C.rect(0, 0, 1280, 800);
    const fixed = C.frame(bounds);
    const tight = C.frame(bounds, {y: 420, zoom: rules.zoom});
    const source = (room, items, index, cropped) =>
      C.shot(room, cropped ? tight : fixed, items, [], index);
    function prop(name, glass = false, side = 0) {
      const width = side ? 264 : 332;
      const rect = C.rect(640 + 473 * side - width / 2, 420 - width / 2, width, width);
      return {id: side === 0 ? "center" : side === 1 ? "right" : "left",
        rect, tags: [name], reflected: glass};
    }
    function setUp(prints) {
      const i = prints.length;
      let salt = (seed ^ Math.imul(i + 55, 0x7f4a7c15)) >>> 0;
      const pick = n => {
        salt = (Math.imul(salt, 22695477) + 1) >>> 0;
        return Math.floor(salt / 4294967296 * n);
      };
      const start = i ? prints[i - 1].taken : source("lobby", [prop("bouquet")], 0, false);
      const marks = [start];
      if (rules.memory === 2 && i >= 15) marks.push(prints[i - 1].cue.marks[0]);
      const names = marks.map(center);
      const older = names[1] || names[0];
      const other = OBJECTS.filter(name => !names.includes(name) && name !== "key");
      const draw = () => other.splice(pick(other.length), 1)[0];
      const edge = pick(2) ? 1 : -1;
      const cameras = ROOMS.filter(name => name !== start.feed);
      const roomA = i ? cameras.splice(pick(3), 1)[0] : "garden";
      const roomB = i ? cameras[pick(2)] : "ballroom";
      const evidence = (i + 1) % 5 === 0;
      const glass = rules.reflectionsOnly || i >= 5;
      const touch = (name, side = 0) => prop(name, glass, side);
      const target = i >= 15 && i % 2 === 1 ? older : names[0];
      let pair;
      // A, B at the opener never depend on a seed or on the rule under edit.
      if (i === 0) pair = [[prop("bouquet")], [prop("rings")]];
      else if (evidence) {
        // Protect the key in the middle. In the last two acts a mark
        // shares its frame and can only be removed through the lens.
        pair = [[prop("key", i === 9), i < 10 ? prop(draw(), false, edge) : touch(target, edge)],
                [prop(draw()), prop(draw(), i > 4, -edge)]];
      } else if ([10, 11, 13, 16, 18].includes(i)) {
        pair = [[prop(draw(), i === 13), touch(target, edge)],
                [touch(i === 16 ? older : names[0]), prop(draw(), false, -edge)]];
      } else if (i === 1) {
        pair = [[touch(names[0])], [prop(draw())]];
      } else {
        const decoy = draw();
        pair = [[touch(target), prop(decoy, false, edge)],
                [prop(draw(), glass && i !== 6), prop(i === 2 ? decoy : draw(), false, -edge)]];
        if (i >= 7 && i !== 15) {
          const shared = draw();
          pair[0].push(prop(shared, false, -edge));
          pair[1].push(prop(shared, false, edge));
        }
        // A genuine exception to the mirror rule. Same subject, one in glass.
        if (rules.reflectionsOnly && [3, 7, 12, 17].includes(i) && !marks[0].items[0].reflected) {
          pair[1][0] = prop(names[0]);
        }
      }
      if (i >= 2 && pick(2)) pair.reverse();
      const view = cropped => [source(roomA, pair[0], i + 1, cropped), source(roomB, pair[1], i + 1, cropped)];
      return {i, marks, names, evidence, view};
    }
    function develop(cue, code) {
      // 0 is the timeout. 1, 2 are wide. 3, 4 use the same feeds zoomed in.
      const cropped = code > 2;
      const position = (code - 1) % 2;
      const taken = code ? cue.view(cropped)[position] : cue.marks[0];
      const through = cue.marks.map((frame, index) =>
        C.links(frame, taken, {tags: [cue.names[index]], reflectionsOnly: rules.reflectionsOnly})
          .find(link => link.from === "center")).find(Boolean);
      const origin = through ? cue.names.indexOf(through.tag) : 0;
      const safe = code > 0 && !through;
      const reason = !code ? "timeout" : safe ? "clear" : origin ? "memory" :
        through.reflected ? "reflection" : "direct";
      return {cue, code, safe, reason, origin, taken, cropped, position,
        object: through ? through.tag : center(taken),
        reflected: code > 0 && (through ? through.reflected : taken.items[0].reflected),
        key: safe && cue.evidence && taken.items.some(item => item.visible && tag(item) === "key")};
    }
    return {setUp, develop};
  }
  const tag = item => item.tags[0];
  const center = frame => tag(frame.items.find(item => item.id === "center"));
  const keys = prints => prints.filter(row => row.key).length;
  const clean = prints => prints.filter(row => !row.miss).length;

  // A save is a bounded list of input decisions. Restore it through today's
  // actual camera, never trust a supplied answer, image, score or next state.
  function readFilm(C, config, data) {
    if (!data || data.v !== 1 || !Number.isInteger(data.seed) || (data.seed >>> 0) !== data.seed ||
        data.policy !== policy(config) || !Array.isArray(data.steps) || data.steps.length > COUNT ||
        ![0, 1, 2].includes(data.ending) || (data.ending && data.steps.length !== COUNT)) return null;
    const engine = sequence(C, config, data.seed);
    const prints = [];
    for (const pair of data.steps) {
      if (!Array.isArray(pair) || pair.length !== 2) return null;
      const [code, wrong] = pair;
      const cue = engine.setUp(prints);
      const valid = n => Number.isInteger(n) && n >= 0 && n <= (cue.i >= 10 ? 4 : 2);
      if (!valid(code) || (wrong !== null && !valid(wrong))) return null;
      const print = engine.develop(cue, code);
      print.miss = wrong === null ? null : engine.develop(cue, wrong);
      if (!print.safe || print.miss?.safe) return null;
      prints.push(print);
    }
    const current = data.current;
    let miss = null;
    if (current !== null) {
      if (prints.length === COUNT || !Number.isInteger(current) || current < 0 ||
          current > (prints.length >= 10 ? 4 : 2)) return null;
      miss = engine.develop(engine.setUp(prints), current);
      if (miss.safe) return null;
    }
    return {engine, seed:data.seed, prints, miss, ending:data.ending};
  }
  function policy(config) {
    return [config.reflectionsOnly, config.zoom, config.memory, config.timer].join("/");
  }
  function newFilm(C, config, seed) {
    return {engine:sequence(C, config, seed), seed, prints:[], miss:null, ending:0};
  }
  function writeFilm(film, config) {
    return {v:1, seed:film.seed, policy:policy(config), ending:film.ending,
      steps:film.prints.map(row => [row.code, row.miss?.code ?? null]), current:film.miss?.code ?? null};
  }

  // Original Foley made from damped noise, a single bell and mechanical clicks.
  // Nothing loops or plays before input. Each burst has a visual counterpart.
  function soundDesk() {
    let context, master, noise;
    let muted = false;
    // Device discovery can block the browser for hundreds of milliseconds.
    // Construct once during loading. Keep the silent graph suspended until
    // a real key or tap resumes it, so opening a feed never waits for hardware.
    function prepare() {
      if (muted || !window.AudioContext) return;
      try {
        if (!context) {
          context = new AudioContext({sampleRate:44100, latencyHint:"interactive"});
          if (context.state === "running") context.suspend().catch(() => {});
          master = context.createGain();
          master.gain.value = .34;
          master.connect(context.destination);
          noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
          const d = noise.getChannelData(0);
          let s = 61;
          for (let i = 0; i < d.length; i++) {
            s = Math.imul(s, 48271) >>> 0;
            d[i] = s / 2147483648 - 1;
          }
        }
      } catch { muted = true; }
    }
    function wake() {
      if (!context) prepare();
      if (!muted && context && context.state !== "running") context.resume().catch(() => {});
    }
    function play(cue, side = 0) {
      if (!context || !master || muted) return;
      function strike(hz, seconds, level, delay, ring) {
        const t = context.currentTime + delay;
        const env = context.createGain();
        const source = ring ? context.createOscillator() : context.createBufferSource();
        if (ring) {
          source.frequency.value = hz;
          source.frequency.exponentialRampToValueAtTime(hz * .95, t + seconds);
          source.connect(env);
        } else {
          const filter = context.createBiquadFilter();
          filter.type = "bandpass";
          filter.frequency.value = hz;
          filter.Q.value = 1.95;
          source.buffer = noise;
          source.connect(filter).connect(env);
        }
        env.gain.setValueAtTime(.0001, t);
        env.gain.exponentialRampToValueAtTime(level, t + .005);
        env.gain.exponentialRampToValueAtTime(.0001, t + seconds);
        if (context.createStereoPanner) {
          const pan = context.createStereoPanner();
          pan.pan.value = side * .5;
          env.connect(pan).connect(master);
        } else env.connect(master);
        source.start(t);
        source.stop(t + seconds + .01);
      }
      if (cue === "crossing") {
        strike(135, .91, 1.5, 0);
        strike(54, .91, .8, .01, true);
        strike(1800, .45, .55, .07);
      } else if (cue === "key" || cue === "mirror") {
        strike(1450, .75, .25, 0, true);
        strike(3542, .24, .1, 0, true);
        strike(520, .23, .6, 0);
      } else if (cue === "zoom") {
        for (let i = 0; i < 5; i++) strike(950 + 80 * i, .047, .6, .028 * i);
      } else {
        strike(3270, .07, 1, 0);
        strike(600, .135, .95, .052);
        if (cue === "print") strike(1420, .55, .37, .084);
      }
    }
    return {prepare, wake, play, muted: () => muted,
      mute(value) {
        muted = value;
        if (master) master.gain.setValueAtTime(value ? 0 : .34, context.currentTime);
        if (!muted) { wake(); play("click"); }
      },
      close() { if (context) context.close().catch(() => {}); }};
  }


  // Handset and large screen share one view tree and the same native controls.
  // Numbers are physical camera keys. Their order never changes in RTL.
  const paths = {
    start:"M6 3 21 12 6 21Z", pause:"M7 5V19 M16 5V19",
    sound:"M3 9H7L12 4V20L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19",
    silent:"M3 9H7L12 4V20L7 15H3Z M16 9L22 15M16 15L22 9",
    zoom:"M18 18L22 22 M19 11A8 8 0 1 1 3 11A8 8 0 0 1 19 11 M7 11H15M11 7V15",
    wide:"M18 18L22 22 M19 11A8 8 0 1 1 3 11A8 8 0 0 1 19 11 M7 11H15",
    mirror:"M4 20V10A8 8 0 0 1 20 10V20Z M8 13L14 7M10 17L16 11",
    clear:"M4 12L10 18L20 6", crossing:"M5 5L19 19M5 19L19 5",
    next:"M3 12H21 M14 5L21 12L14 19", back:"M21 12H3 M10 5L3 12L10 19",
    retry:"M4 5V11H10 M4 11A8.2 8.2 0 1 1 6 18",
    gear:"M3 7H13M17 7H21 M3 17H7M11 17H21 M17 4V10H13V4ZM11 14V20H7V14Z",
    key:"M5 6A5 5 0 1 1 12 13A5 5 0 0 1 5 6Z M12 13L21 22 M15 16L18 13 M18 19L21 16",
    film:"M2 3H22V21H2Z M6 3V21 M18 3V21 M6 12H18 M2 9H6 M18 9H22 M2 15H6 M18 15H22",
    disk:"M3 3H16L21 8V21H3Z M7 3V9H16V3 M7 21V14H17V21",
    inspect:"M2 12Q12 -2 22 12Q12 26 2 12ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12",
    clock:"M12 7V12L16 15 M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12"
  };
  function glyph(name) {
    const uri = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(uri, "svg");
    const path = document.createElementNS(uri, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", paths[name]);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", name === "pause" ? 4 : 2);
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    svg.append(path);
    return svg;
  }
  function el(type, className, ...children) {
    const node = document.createElement(type);
    if (className) node.className = className;
    for (const child of children) {
      if (child == null || child === false) continue;
      if (typeof child === "string") {
        const text = document.createTextNode("");
        text.textContent = child;
        node.append(text);
      } else node.append(child);
    }
    return node;
  }
  const div = (cls, ...children) => el("div", cls, ...children);
  const span = (cls, ...children) => el("span", cls, ...children);
  const para = text => el("p", "", text);
  const heading = text => el("h1", "", text);
  const flag = text => span("flag", text);
  const hidden = text => span("sr", text);
  const format = n => String(n).padStart(2, "0");
  function place(node, rect) {
    Object.assign(node.style, {left: rect.x+"%", top:rect.y+"%", width:rect.w+"%", height:rect.h+"%"});
    return node;
  }

  K.mount = function (ctx) {
    const {root, components:{camera:C}, config, locale, emit} = ctx;
    const w = K.mysteryText[locale] || K.mysteryText.en;
    const audio = soundDesk();
    const events = new AbortController();
    const node = el("section","room");
    node.dir = locale === "ar" ? "rtl" : "ltr";
    node.lang = locale;
    const style = el("style", "", css);
    const stage = div("stage");
    const reader = div("sr");
    reader.setAttribute("role", "status");
    reader.setAttribute("aria-atomic", "true");
    root.replaceChildren(style, node);
    node.append(stage, reader);

    let film = newFilm(C, config, ctx.seed >>> 0);
    let cue, result, mode = "title", panel = "", cropped = false, remember = false;
    let previousPanel = "", focusName = "", picked = null, reviewing = null;
    let stillEnding = false, destroyed = false;
    let stored = null, readDone = false, writing = false, accessed = false;
    let timer = 0, remaining = 0, since = 0;
    let settings = {motion: Boolean(ctx.reducedMotion || matchMedia("(prefers-reduced-motion: reduce)").matches),
      contrast:false, large:false, relaxed: config.timer === 0};
    const elapsed = () => remaining - (timer ? performance.now() - since : 0);
    const announcement = text => { reader.textContent = text; };
    const event = (name, detail = {}) => emit(name, {step:Math.min(COUNT, film.prints.length + 1), ...detail});
    function button(action, fn, cls, ...children) {
      const item = el("button", cls, ...children);
      item.type = "button";
      item.dataset.action = action;
      item.addEventListener("click", () => {
        if (!item.isConnected) return;
        audio.wake();
        fn();
      });
      return item;
    }
    function action(name, fn, text, icon, cls = "") {
      return button(name, fn, cls, icon && glyph(icon), text);
    }
    function iconButton(name, fn, text, icon) {
      const b = button(name, fn, "icon", glyph(icon));
      b.setAttribute("aria-label", text);
      b.title = text;
      return b;
    }
    const degraded = new Set();
    const images = new Map();
    function image(slot, cls = "") {
      // The same committed asset is used everywhere, also in the contact sheet.
      // Keep textual clues playable on image failure. Report the affected slot.
      if (degraded.has(slot)) return span("no-art", w[slot]);
      const picture = (images.get(slot) || new Image()).cloneNode();
      picture.className = cls;
      picture.alt = "";
      picture.draggable = false;
      picture.addEventListener("error", () => {
        if (degraded.has(slot)) return;
        degraded.add(slot);
        event("error",{reason:"asset", object:slot});
        if (!destroyed) render();
      }, {once:true});
      return picture;
    }
    for (const slot of [...OBJECTS, ...ROOMS, "guest", "mira"]) {
      const im = new Image();
      if (!ctx.assets[slot]) {
        degraded.add(slot);
        event("error", {reason:"asset", object:slot});
      } else {
        im.src = ctx.assets[slot];
        images.set(slot, im);
      }
    }
    function mute() {
      audio.mute(!audio.muted());
      const control = node.querySelector('[data-action="mute"]');
      if (control) {
        const label = audio.muted() ? w.unmute : w.mute;
        control.setAttribute("aria-label", label);
        control.setAttribute("aria-pressed", String(audio.muted()));
        control.title = label;
        control.replaceChildren(glyph(audio.muted() ? "silent" : "sound"));
      }
    }
    function header() {
      const sound = iconButton("mute", mute, audio.muted()?w.unmute:w.mute, audio.muted()?"silent":"sound");
      sound.setAttribute("aria-pressed", String(audio.muted()));
      const controls = div("tools", sound, panel ?
        iconButton("resume", close, panel === "pause" ? w.resume : w.back, "crossing") :
        iconButton("pause", pause, mode === "title"?w.settings:w.pause, mode === "title"?"gear":"pause"));
      const active = mode !== "title";
      const step = (mode === "result" && result ? result.cue.i : film.prints.length) + 1;
      const counter = active && step <= COUNT ?
        span("counter", w.cut+" ", el("bdi","",format(step)+" / "+COUNT)) : null;
      return el("header", "mast", div("brand", span("diamond"), w.title), counter,
        active && span("found", glyph("key"), hidden(w.key), el("bdi","",keys(film.prints)+" / 4")), controls);
    }
    function view(frame, className, highlight = null, viewer = false) {
      const dim = C.rect(0, 0, 100, 100);
      const position = rect => C.projectRect(frame.view, dim, rect);
      const scene = span("scene "+className);
      scene.dir = "ltr";
      scene.setAttribute("aria-hidden", "true");
      scene.append(place(image(frame.feed, "plate"), position(C.rect(0,0,1280,800))), span("glow"));
      if (frame.feed === "garden") scene.append(span("rain"));
      if (viewer) scene.append(image("guest","intruder"));
      for (const item of frame.items) {
        if (!item.visible) continue;
        const target = tag(item);
        const box = span("subject"+(item.reflected?" mirror":"")+(highlight===target?" marked":""),
          image(target,"object"), span("spark"));
        box.dataset.subject = target;
        box.dataset.reflected = String(item.reflected);
        scene.append(place(box, position(item.rect)));
      }
      scene.append(span("gate"));
      return scene;
    }
    function label(item) {
      return span("tag"+(item.reflected?" in-glass":""),
        item.reflected && glyph("mirror"), item.reflected && w.mirror+" · ", w[tag(item)]);
    }
    function contents(frame) {
      const line = span("contents");
      const items = frame.items.filter(item => item.visible).sort((a,b) => a.rect.x - b.rect.x);
      for (const item of items) line.append(label(item));
      return line;
    }
    const number = n => el("kbd", "", String(n));
    function describe(frame) {
      return w[frame.feed]+" · "+frame.items.filter(it => it.visible)
        .map(it => (it.reflected?w.mirror+" ":"")+w[tag(it)]).join(" · ");
    }
    function feed(frame, position) {
      const n = position + 1;
      const b = button("shot"+n, () => cut(n + (cropped ? 2 : 0)), "feed",
        view(frame,"preview"), span("caption", span("room-name",number(n), w[frame.feed]), contents(frame)));
      b.setAttribute("aria-label", n+" · "+describe(frame));
      return b;
    }
    function memory() {
      if (cue.marks.length < 2) return null;
      // Reveal once when this rule is introduced, then let players decide
      // whether to check the previous exposure on each later shot.
      const show = cue.i === 15 || remember;
      if (cue.i === 15) return span("last",glyph("film"),w.previous+" · ",label(cue.marks[1].items[0]));
      const recallMark = button("previous", () => {
        remember = !remember;
        render("previous");
        if (remember) announcement(w[cue.names[1]]);
      }, "last", glyph("film"), w.previous, show ? label(cue.marks[1].items[0]) : glyph("inspect"));
      recallMark.setAttribute("aria-expanded", String(show));
      return recallMark;
    }
    function live() {
      const mark = cue.marks[0].items[0];
      return div("live",
        div("current", view(cue.marks[0],"origin",tag(mark),true),
          span("red-dot", w.live+"  ·  "+w[cue.marks[0].feed])),
        div("target",flag(w.touched),el("h2","",label(mark)),
          memory(),
          para(instruction())));
    }
    function instruction() {
      if (cue.i === 0) return config.reflectionsOnly ? w.altered : w.first;
      if (cue.evidence) return cue.i >= 10 ? w.keyCrop : w.keyTip;
      if ([10,11].includes(cue.i)) return w.cropTip;
      if (cue.i >= 15 && config.memory === 2) return w.memoryTip;
      if (config.reflectionsOnly) return w.altered;
      return cue.i >= 5 ? w.glassTip : w.normal;
    }
    function reelBackdrop(ending = 0) {
      return div("backdrop shot"+ending, image(ending === 1?"garden":ending===2?"lift":"ballroom","wall"),
        div("disc"), image(ending === 1 ? "mira":"guest","portrait"),
        ending === 2 && image("mira","echo"), ending > 0 && div("doors",span("panel-left"),span("panel-right")),
        div("vignette"), div("dust"));
    }
    function cover() {
      const tap = action("start", () => begin(false), w.start,"start","gold");
      const again = action("load", restore, w.continue,"film");
      again.hidden = !stored;
      return div("hero", reelBackdrop(), div("copy",
        div("ribbon", glyph("film"), w.wedding), heading(w.title), para(w.intro),
        div("buttons", tap, again), action("progress", progress, w.saveMenu,"disk","link")));
    }
    function releaseClock() {
      remaining = Math.max(0, elapsed());
      clearInterval(timer);
      timer = 0;
    }
    function ticking() {
      if (panel || mode !== "play" || settings.relaxed || !config.timer || ctx.paused ||
          document.hidden || [0,1,4,5,10,15].includes(cue.i)) return;
      const clock = span("time", glyph("clock"));
      const amount = el("bdi", "");
      clock.append(amount);
      stage.querySelector(".mast .counter").append(clock);
      since = performance.now();
      timer = setInterval(() => {
        const ms = elapsed();
        if (ms <= 0) return cut(0);
        const t = Math.ceil(ms/1000);
        if (amount.textContent !== String(t)) amount.textContent = String(t);
        clock.classList.toggle("urgent", ms < 4000);
      }, 100);
      amount.textContent = String(Math.ceil(remaining/1000));
    }
    function begin(change) {
      const seed = change ? (Math.imul(film.seed, 1664525)+1013904223) >>> 0 : film.seed;
      if (mode !== "title" || change) event("restart", {seed});
      film = newFilm(C, config, seed);
      panel = "";
      event("start", {seed,step:1,reflectionsOnly:config.reflectionsOnly});
      next();
    }
    function next() {
      cropped = false;
      remember = false;
      result = null;
      if (film.prints.length === COUNT) {
        mode = film.ending ? "end" : "choose";
        cue = null;
      } else {
        mode = "play";
        cue = film.engine.setUp(film.prints);
        remaining = config.timer * 1000;
      }
      audio.play("click");
      render("", true);
    }
    function cut(code) {
      if (panel || mode !== "play" || ctx.paused) return;
      releaseClock();
      result = film.engine.develop(cue, code);
      mode = "result";
      if (result.safe) {
        result.miss = film.miss;
        film.prints.push(result);
        film.miss = null;
      } else film.miss = result;
      const data = {step:cue.i+1, object:result.object, reason:result.reason,
        camera:result.taken.feed, reflected:result.reflected, safe:result.safe,
        zoom:result.cropped ? config.zoom : 1, score:clean(film.prints), keys:keys(film.prints),
        source:cue.marks[result.origin].feed, marks:cue.names, choice:code};
      event("choice",data);
      // The first two cuts are safe rehearsal. A miss never erases an act.
      if (!result.safe && cue.i >= 2) event("loss",data);
      if (result.safe && cue.evidence) event("checkpoint",data);
      audio.play(result.safe ? result.key ? "key" : result.reflected ? "mirror" : "print" : "crossing",
        result.position === 0 ? -1 : 1);
      render("",true);
    }
    function zoom() {
      if (mode !== "play" || panel || cue.i < 10) return;
      cropped = !cropped;
      audio.play("zoom");
      render("zoom");
      announcement(cue.view(cropped).map(describe).join(". "));
    }
    function play() {
      const frames = cue.view(cropped);
      return div("desk", live(), div("feeds", feed(frames[0],0), feed(frames[1],1)),
        div("commands", action("inspect", inspect, w.inspect,"inspect"),
          cue.i >= 10 && button("zoom", zoom, "lens", glyph(cropped?"wide":"zoom"),
            cropped?w.wide:w.zoom, el("kbd","", "Z"))));
    }


    function reason(row) {
      if (!row.safe) {
        if (row.reason === "timeout") return w.timeout;
        const why = row.origin ? w.echoed : row.reflected ? (config.reflectionsOnly?w.altered:w.glassTip) : w.link;
        return w[row.object]+" · "+why;
      }
      if (row.cue.i === 0) return config.reflectionsOnly ? w.altered : w.broken;
      if (row.cue.evidence) return row.key ? w.found : w.missing;
      return row.cropped ? w.cropped : w.gone;
    }
    function evidenceCard(frame, mark, before, crossed) {
      return div("evidence",view(frame,"negative",mark,before || crossed),
        span("caption",span("room-name",w[frame.feed]), contents(frame)));
    }
    function pair(row) {
      const before = row.cue.marks[row.origin];
      const highlight = row.safe ? null : row.object;
      return div("pair"+(row.safe?" safe":" broken"),
        evidenceCard(before,center(before),true,false),
        div("splice",glyph(row.safe?"clear":"crossing")),
        evidenceCard(row.taken,highlight,false,!row.safe));
    }
    function detail(row, history) {
      const text = reason(row);
      const rehearsal = !row.safe && row.cue.i < 2;
      const failure = rehearsal ? w.rehearsal : w.crossing;
      const status = row.safe ? w.clear : failure;
      const key = row.safe && row.cue.evidence;
      const chapter = Math.floor(row.cue.i / 5) + 1;
      const active = div("proof",
        flag(w.cut+" "+format(row.cue.i + 1)+"  ·  "+(row.cropped?w.zoom:w.wide)),
        heading(status), pair(row), para(text),
        key && div("quote", image("mira","seal"),el("q", "", w["act"+chapter])),
        div("buttons", history ?
          action("back", close, w.back,"back","gold") :
          action("next", next, row.safe?w.next:w.retry,row.safe?"next":"retry","gold"),
          !history && action("inspect", inspect, w.inspect,"inspect")));
      active.dataset.result = row.safe ? "clear" : "crossing";
      return active;
    }
    function decide() {
      const option = (n, name, title, slot) => button(name, () => finish(n), "decision",
        image(slot,"person"), span("choice-copy",number(n), title));
      return div("final",flag(w.wedding), heading(w.choose), para(w.dilemma),
        div("decisions", option(1,"saveMira",w.saveMira,"mira"),option(2,"proof",w.proof,"guest")));
    }
    function finish(ending) {
      film.ending = ending;
      mode = "end";
      audio.play(ending === 1?"key":"crossing");
      event("win", {ending:ending===1?"rescue":"evidence", step:COUNT,
        score:clean(film.prints),keys:keys(film.prints),seed:film.seed});
      render("",true);
    }
    function end() {
      const one = film.ending === 1;
      return div("hero ending",reelBackdrop(film.ending),div("copy",flag(w.clear+"  "+clean(film.prints)+" / "+COUNT),
        heading(one?w.homecoming:w.negative),para(one?w.rescue:w.witness),
        keys(film.prints)===4 && div("reveal",glyph("key"),w.secret),
        div("buttons",action("sheet",sheet,w.sheet,"film","gold"),
          action("still",() => { stillEnding = false; openPanel("still"); },w.still,"inspect")),
        div("buttons",action("another",() => begin(true),w.newFilm,"retry"),action("home",home,w.home,"back"))));
    }
    function contact() {
      const list = div("contacts");
      film.prints.forEach(row => {
        const n = row.cue.i+1;
        const look = item => { reviewing = item; panel = "review"; render("",true); };
        list.append(div("print",
          button("print"+n, () => look(row), "positive",
            view(row.taken, "mini"),span("room-name", format(n)+" · "+w[row.object], row.key && glyph("key")),
            flag(row.cropped?w.zoom:w.wide)),
          row.miss && action("miss"+n, () => look(row.miss),w.crossing,"crossing","bad")));
      });
      return div("paper",div("line",heading(w.sheet),action("back",close,w.back,"back")),list);
    }
    function photograph() {
      return div("hero print-view",reelBackdrop(stillEnding?film.ending:0),
        div("copy",flag(w.wedding), heading(stillEnding ? film.ending===1?w.homecoming:w.negative : w.title),
          div("buttons", action("back",close,w.back,"back"),action("spoiler",() => {
            stillEnding = !stillEnding;
            render("spoiler");
          },stillEnding?w.hideEnding:w.showEnding,"film"))));
    }
    // Inspection is untimed. Selecting an object compares its actual appearance
    // with the current touch and any remembered one through the same link rule.
    function inspect() {
      picked = null;
      openPanel("inspect");
    }
    function objects() {
      const cards = div("inspection");
      const frames = cue.view(cropped);
      for (const [n,frame] of frames.entries()) {
        const col = div("findings",view(frame,"mini",picked?.frame===frame.feed?picked.name:null),
          el("h2","",number(n+1),w[frame.feed]));
        for (const item of frame.items.filter(i => i.visible)) {
          const slot = tag(item);
          const id = "look"+n+item.id;
          const b = button(id, () => {
            const link = cue.marks.some((from, index) =>
              C.links(from, frame, {tags:[cue.names[index]], reflectionsOnly:config.reflectionsOnly})
                .some(result => result.from==="center" && result.to===item.id));
            picked = {id,frame:frame.feed,name:slot,link};
            render(id);
            announcement(w[slot]+" · "+(link?w.link:w.gone));
          }, "look",image(slot,"token"),label(item));
          b.setAttribute("aria-pressed", String(picked?.id === id));
          col.append(b);
        }
        cards.append(col);
      }
      return div("paper",div("line",heading(w.inspect),action("back",close,w.back,"back","gold")),
        para(instruction()),cards,div("note",picked ?
          span("", glyph(picked.link?"crossing":"clear"), w[picked.name]+" · "+(picked.link?w.link:w.gone)) :
          span("",w.touched+" · "+cue.names.map(name=>w[name]).join(" + "))));
    }
    function pause() {
      if (panel) return close();
      openPanel("pause");
    }
    function openPanel(name) {
      previousPanel = panel;
      focusName = document.activeElement?.dataset?.action || "";
      releaseClock();
      if (!panel && mode !== "title" && mode !== "end") event("pause");
      panel = name;
      render("",true);
    }
    function close() {
      if (panel === "review") {
        panel = "sheet";
        const row = reviewing.cue.i + 1;
        render((reviewing.safe?"print":"miss")+row);
        return;
      }
      if (panel === "sheet" || panel === "progress" || panel === "confirm") {
        panel = previousPanel;
        previousPanel = "";
      } else panel = "";
      if (!panel && mode !== "title" && mode !== "end") event("resume");
      render(focusName || (panel ? "resume":""));
    }
    function prefs() {
      const option = key => {
        const ctl = button(key, () => {
          settings[key] = !settings[key];
          render(key);
        }, "toggle", w[key],span("switch",settings[key] && glyph("clear")));
        ctl.setAttribute("aria-pressed",String(settings[key]));
        return ctl;
      };
      const playing = mode !== "title";
      return div("paper prefs",
        div("line",heading(playing?w.pause:w.settings),
          action("return",close,playing?w.resume:w.back,playing?"start":"back","gold")),
        para(w.controls), div("toggles",option("contrast"),option("large"),option("motion"),config.timer>0 && option("relaxed")),
        div("buttons", action("progress",progress,w.saveMenu,"disk"),
          film.prints.length>0 && action("sheet",sheet,w.sheet,"film"),
          playing && action("reset",() => openPanel("confirm"),w.restart,"retry")));
    }
    function sheet() { openPanel("sheet"); }
    function home() {
      panel = "";
      mode = "title";
      cue = null;
      film = newFilm(C,config,ctx.seed >>> 0);
      render("",true);
    }
    function confirm() {
      return div("paper prefs",heading(w.restart),para(w.resetWarn),div("buttons",
        action("back",close,w.back,"back","gold"),
        action("resetNow",() => begin(false),w.restart,"retry"),
        action("home",home,w.home,"back")));
    }
    function saveStatus(text) {
      const msg = node.querySelector(".save-note");
      if (msg) msg.textContent = text;
      announcement(text);
    }
    function syncSaveButtons() {
      for (const b of node.querySelectorAll('[data-action="load"]')) {
        b.hidden = !stored;
        b.disabled = writing;
      }
      const b = node.querySelector('[data-action="store"]');
      if (b) b.disabled = !readDone || writing;
    }
    function progress() { openPanel("progress"); }
    function restore() {
      if (stored && !writing) load(stored);
    }
    function load(record) {
      const restored = readFilm(C,config,record);
      if (!restored) return saveStatus(w.invalid);
      film = restored;
      panel = "";
      previousPanel = "";
      event("resume",{seed:film.seed,source:"save"});
      next();
    }
    async function store() {
      if (!readDone || writing || mode === "title") return;
      const candidate = writeFilm(film,config);
      writing = true;
      syncSaveButtons();
      let ok = false;
      try { ok = await ctx.services?.save(TITLE,candidate); } catch { /* Keep export available. */ }
      if (destroyed) return;
      writing = false;
      if (ok) stored = candidate;
      syncSaveButtons();
      saveStatus(ok ? w.saved : w.unsaved);
    }
    function saves() {
      const area = el("textarea","code");
      area.maxLength = 2048;
      area.dir = "ltr";
      area.spellcheck = false;
      area.value = draft ?? JSON.stringify(mode === "title" && stored ? stored : writeFilm(film,config));
      area.setAttribute("aria-label",w.code);
      area.addEventListener("focus", () => area.select());
      area.addEventListener("input", () => { draft = area.value; });
      const apply = () => {
        let record;
        try { record = JSON.parse(area.value); } catch { return saveStatus(w.invalid); }
        load(record);
      };
      const write = action("store",store,w.save,"disk","gold");
      write.disabled = !readDone || writing;
      const read = action("load",restore,w.continue,"film");
      read.hidden = !stored;
      read.disabled = writing;
      return div("paper prefs",div("line",heading(w.saveMenu),action("back",close,w.back,"back")),
        div("buttons", mode !== "title" && write,read),
        div("save-note", accessed && !stored ? w.invalid : ""),para(w.code),
        area,div("buttons",action("apply",apply,w.import,"next")));
    }
    let draft = null;
    function render(focus = "", fresh = false) {
      if (destroyed) return;
      releaseClock();
      if (panel !== "progress") draft = null;
      node.classList.toggle("still",settings.motion);
      node.classList.toggle("bold",settings.contrast);
      node.classList.toggle("large",settings.large);
      node.dataset.screen = panel || mode;
      const scene = panel==="inspect"?objects():panel==="pause"?prefs():panel==="progress"?saves():
        panel==="sheet"?contact():panel==="review"?detail(reviewing,true):panel==="still"?photograph():
        panel==="confirm"?confirm():mode==="title"?cover():mode==="play"?play():
        mode==="result"?detail(result,false):mode==="choose"?decide():end();
      scene.tabIndex = -1;
      stage.replaceChildren(header(),scene);
      if (degraded.size) stage.append(div("notice",w.artFail+" "+Array.from(degraded,k=>w[k]).join(", ")));
      if (fresh) node.scrollTop = 0;
      const focusTarget = focus && Array.from(node.querySelectorAll("button")).find(b => b.dataset.action === focus && !b.hidden);
      if (focusTarget) focusTarget.focus();
      else if (((fresh && mode !== "title") || panel) && document.hasFocus()) scene.focus({preventScroll:true});
      ticking();
      if (fresh) announcement(scene.innerText);
    }
    function keysDown(e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || ctx.paused) return;
      if (e.target?.tagName === "TEXTAREA" && e.code !== "Escape") return;
      if (e.code === "Enter" && e.target?.tagName === "BUTTON") {
        if (e.repeat) e.preventDefault();
        return;
      }
      const keys = {KeyP:pause,Escape:pause, KeyM:mute};
      if (panel) keys.Enter = close;
      else if (mode === "title") keys.Enter = () => begin(false);
      else if (mode === "play") {
        keys.Digit1 = () => cut(1 + (cropped ? 2 : 0));
        keys.Digit2 = () => cut(2 + (cropped ? 2 : 0));
        keys.KeyZ = zoom;
        keys.KeyI = inspect;
      } else if (mode === "result") { keys.Enter = next; keys.KeyI = inspect; }
      else if (mode === "choose") { keys.Digit1 = () => finish(1); keys.Digit2 = () => finish(2); }
      else if (mode === "end") keys.Enter = sheet;
      const fn = keys[e.code];
      if (typeof fn !== "function" || !Object.hasOwn(keys,e.code)) return;
      e.preventDefault();
      if (e.repeat) return;
      audio.wake();
      fn();
    }
    const listen = (target, type, fn) => target.addEventListener(type,fn,{signal:events.signal});
    listen(window,"keydown",keysDown);
    function suspend() {
      if (mode === "play" && !panel) pause();
    }
    listen(window,"blur",suspend);
    listen(document,"visibilitychange",() => {if(document.hidden) suspend();});
    listen(window,"genflickkitpause",e => {if(e.detail?.paused) suspend();});
    listen(window,"genflickkitmotion",e => {
      if (e.detail?.reducedMotion) {settings.motion = true; node.classList.add("still");}
    });
    audio.prepare();
    render();
    event("ready",{seed:film.seed,step:0});
    async function recall() {
      try {
        const record = await ctx.services?.load(TITLE);
        if (destroyed) return;
        accessed = record != null;
        if (accessed && readFilm(C,config,record)) stored = record;
      } catch { /* Portable progress remains local and usable. */ }
      if (!destroyed) { readDone = true; syncSaveButtons(); }
    }
    recall();
    return () => {
      destroyed = true;
      releaseClock();
      events.abort();
      audio.close();
      node.remove();
      style.remove();
    };
  };

  const css = `
.room {
  --bg:#080f19;--panel:#102031;--rim:#9b794a;--line:#415061;--gem:#ffd58a;
  --ink:#fff2d7;--muted:#bdcdd1;--jade:#94efdb;--hot:#ff9883;
  --gap:clamp(8px,1.65vmin,20px);--edge:clamp(12px,3.2vmin,46px);
  position:relative;isolation:isolate;container-type:size;overflow:auto;overscroll-behavior:contain;width:100%;height:100%;
  color-scheme:dark;background:radial-gradient(ellipse at 50% 34%,#173143,transparent 72%),var(--bg);
  color:var(--ink);font:clamp(15px,1.92vmin,20px)/1.4 system-ui,sans-serif;overflow-wrap:anywhere;
  scrollbar-width:thin;scrollbar-color:var(--rim) var(--bg);touch-action:manipulation;
}
.room.bold {--bg:black;--ink:#fff;--panel:#070707;--line:#fff;--muted:#fff;--rim:#fff;--gem:#ffe873;background:#000}
.room.large {font-size:clamp(19px,2.7vmin,26px)}
.room * {box-sizing:border-box}
.room [hidden] {display:none!important}
.room .sr {position:absolute;left:0;top:0;width:1px;height:1px;white-space:nowrap;overflow:hidden;clip-path:inset(50%)}
.room :focus {outline:none}
.room :is(button, textarea):focus-visible {outline:3px solid var(--jade);outline-offset:3px;box-shadow:0 0 0 6px #000}
.room svg {width:1.25em;height:1.25em;flex:none;vertical-align:middle}
.room img {display:block;user-select:none;pointer-events:none}
.room button {
 color:inherit;background:var(--panel);border:1px solid var(--rim);border-radius:5px;display:inline-flex;
 align-items:center;justify-content:center;gap:.55em;min-height:46px;cursor:pointer;max-width:100%;
 font:inherit;font-size:.94em;font-weight:650;line-height:1.25;padding:.72em 1.1em;transition:background .18s,border .18s,transform .18s;
 -webkit-tap-highlight-color:transparent;touch-action:manipulation;overflow-wrap:anywhere;
}
.room button:disabled {cursor:default;opacity:.59}
.room button:active {transform:scale(.975)}
.room button.gold {background:linear-gradient(120deg,#ffe9b8,#efae62);color:#251410;border:1px solid #ffe2a8;box-shadow:0 6px 20px #1c0c0c56}
.room button.link {background:transparent;padding-inline:0;color:var(--muted);border-color:transparent}
.room button.icon {border:1px solid #e5ca8d80;border-radius:50%;padding:0;width:44px;height:44px;min-height:44px;background:#081422e6;color:var(--ink)}
.room button.icon svg {width:20px;height:20px}
.room button.lens {border-color:var(--jade);color:var(--jade)}
@media (hover:hover) {
 .room button:hover {border-color:var(--gem);background:#293e52}
 .room button.gold:hover {background:#fff1bc}
 .room .feed:hover,.room .decision:hover {transform:translateY(-3px);box-shadow:0 10px 30px #0005}
}
.room h1,.room h2,.room p {margin:0}
.room h1,.room h2 {font:400 clamp(29px,5.5vmin,69px)/1.05 Georgia,serif;letter-spacing:-.032em;text-wrap:balance}
.room h2 {font-size:1.7em}
.room p {font-size:1.06em;line-height:1.41;text-wrap:pretty}
.room .flag,.room .ribbon,.room .red-dot,.room .counter,.room .found {
 font-size:.77em;font-weight:740;letter-spacing:.12em;text-transform:uppercase;color:var(--gem);
}
.room[dir=rtl] :is(.flag,.ribbon,.red-dot,.counter,.found,h1,h2) {letter-spacing:normal}
.room .flag {display:inline-block}
.room kbd {display:inline-grid;place-content:center;min-width:1.65em;height:1.65em;padding-inline:.25em;background:var(--gem);border-radius:2px;color:#151725;font:700 .93em/1.2 ui-monospace,monospace;flex:none}
.room .line,.room .buttons,.room .commands,.room .tools,.room .line {display:flex;align-items:center;gap:var(--gap);flex-wrap:wrap}
.room .line {justify-content:space-between}
.room .tools {margin-inline-start:auto;gap:9px;flex-wrap:nowrap}
.room .stage {width:100%;min-height:100%;display:flex;flex-direction:column;align-items:center;gap:var(--gap);padding-bottom:var(--edge)}
.room .mast {width:100%;position:relative;display:flex;align-items:center;gap:1.4em;z-index:3;min-height:60px;
 padding:calc(env(safe-area-inset-top) + 7px) max(var(--edge),env(safe-area-inset-right)) 7px max(var(--edge),env(safe-area-inset-left));
 background:#08111bd1;border-bottom:1px solid #b6905555}
.room .brand {display:flex;gap:.65em;align-items:center;font:italic 1.2em/1.05 Georgia,serif}
.room .diamond {display:block;background:#d9453b;width:.6em;height:.6em;transform:rotate(45deg);outline:1px solid var(--gem);outline-offset:3px;margin-inline:4px}
.room .counter,.room .found,.room .time {display:inline-flex;align-items:center;gap:.5em;letter-spacing:.03em;white-space:nowrap;flex-wrap:wrap;font-variant-numeric:tabular-nums}
.room .found {color:var(--jade);gap:.3em}
.room .time {color:var(--ink)}
.room .urgent {color:var(--hot)}
.room :is(.hero,.backdrop,.portrait,.wall,.vignette,.disc,.dust,.echo) {pointer-events:none}
.room .hero {position:relative;display:flex;align-items:center;isolation:isolate;min-height:calc(100cqh - 64px);width:100%;pointer-events:auto;padding:4vh max(6vw,20px);margin-top:calc(-1 * var(--gap));overflow:hidden}
.room .backdrop,.room .wall,.room .vignette,.room .dust {position:absolute;inset:0;width:100%;height:100%}
.room .backdrop {z-index:-1;background:var(--bg);overflow:hidden;direction:ltr}
.room .wall {object-fit:cover;opacity:.62;object-position:50% 48%}
.room .portrait,.room .echo {position:absolute;height:104%;width:60%;bottom:-7%;right:-1%;object-fit:contain;object-position:center bottom;filter:drop-shadow(-8px 6px 7px #0007);animation:arrival .72s cubic-bezier(.25,.79,.2,1)}
.room .echo {right:13%;width:45%;height:95%;opacity:.53;z-index:-1;mix-blend-mode:screen;animation:vanish 3s both}
.room .backdrop.shot2 .portrait {z-index:1;width:53%;right:-3%}
.room .backdrop.shot2 .echo {z-index:0;right:17%}
.room .backdrop.shot2 .vignette {z-index:2}
.room .backdrop.shot1 .portrait {animation:daylight 1.5s both}
.room .doors {position:absolute;inset:0 0 0 35%;display:flex;overflow:hidden;z-index:1}
.room .doors span {width:50%;background:repeating-linear-gradient(90deg,#15192a 0 7%,#aa7946 7.1% 7.45%,#202839 7.6% 15%);border-inline:4px double #e8b46b}
.room .panel-left {transform:translateX(-100%);animation:part .95s ease-out both}
.room .panel-right {transform:translateX(100%);animation:part .95s ease-out both}
.room .shot2 .doors {z-index:0}
.room .shot2 .doors span {animation-direction:reverse;animation-timing-function:ease-in}
.room .shot2 .echo {z-index:1}
.room .shot2 .portrait {z-index:2}
.room .vignette {background:linear-gradient(90deg,#040a15f5 0%,#091522e3 29%,#050e1940 59%,transparent 77%),linear-gradient(0deg,#070c17a0,transparent 27%)}
.room .disc {width:min(57vw,85vh);aspect-ratio:1;position:absolute;left:71%;top:50%;transform:translate(-50%,-50%);border-radius:50%;
 border:1px solid #ffcd7a;outline:3px double #f7bd7799;outline-offset:12px;
 background:repeating-conic-gradient(#ffe6ad66 0deg .18deg,transparent .3deg 6deg),radial-gradient(#ffc3805c,transparent);
 animation:wheel 150s linear infinite}
.room .dust {opacity:.45;background:radial-gradient(ellipse at 40% 33%,#fff2a4 0px,transparent 2px) 0 0/103px 107px,radial-gradient(ellipse at 82% 62%,#ffc36e 0px,transparent 1.5px) 0 0/157px 123px;animation:mist 22s linear infinite;inset:-120px;width:calc(100% + 240px);height:calc(100% + 240px)}
.room .copy {width:min(47%,650px);display:grid;gap:1.3em;align-items:start;justify-items:start;position:relative;animation:develop .45s ease-out}
.room .copy .ribbon {display:flex;align-items:center;gap:.8em;line-height:1.5}
.room .copy h1 {font-size:clamp(51px,9.5vw,144px);line-height:.95;text-shadow:0 .05em .3em #170916;letter-spacing:-.065em}
.room .ending h1 {font-size:clamp(38px,6vw,92px)}
.room .copy p {font-size:1.2em;max-width:34ch;text-shadow:0 1px 4px black}
.room .copy .gold {font-size:1.1em;padding:.9em 1.4em}
.room .reveal {display:flex;align-items:center;gap:.6em;font:italic 1.1em/1.45 Georgia,serif;color:var(--gem)}
.room .print-view h1 {font-size:clamp(38px,6.5vw,100px)}
.room:has(.hero) .stage {padding:0}
.room[dir=rtl] .backdrop {transform:scaleX(-1)}
.room .desk,.room .proof,.room .final,.room .paper {
 display:flex;flex-direction:column;gap:var(--gap);width:min(calc(100% - 2 * var(--edge)),122vh,1320px);margin-block:auto;
}
.room .desk,.room .proof,.room .final {animation:develop .25s ease-out}
.room .live {display:grid;grid-template-columns:42% 1fr;align-items:center;gap:var(--gap);border-block:1px solid var(--rim);background:linear-gradient(95deg,#081520,#0c1927)}
.room .current {position:relative;width:100%}
.room .scene {display:block;isolation:isolate;aspect-ratio:8/5;position:relative;width:100%;overflow:hidden;background:#07111e}
.room .plate {position:absolute;opacity:.9}
.room .glow {position:absolute;inset:0;box-shadow:inset 0 0 3.5em .5em #060918a1;background:linear-gradient(0deg,#06091058,transparent 42%)}
.room .intruder {position:absolute;height:112%;width:auto;left:-15%;bottom:-12%;transform:scaleX(-1);animation:slideIn .68s ease-out}
.room .scene.origin {aspect-ratio:auto;height:clamp(136px,23vh,328px)}
.room .origin .plate {object-fit:cover}
.room .origin .subject {width:auto!important;aspect-ratio:1;height:63%!important;left:56%!important;top:22%!important}
.room .origin .subject:not(.marked) {display:none}
.room .red-dot {display:inline-flex;align-items:center;gap:.55em;line-height:1.35;padding:.45em .8em;border:1px solid #ffc9b5a3;background:#901c2c;color:white;position:absolute;top:6%;inset-inline-start:4%;border-radius:3px;font-size:.69em;letter-spacing:.06em}
.room .red-dot:before {content:"";width:.55em;height:.55em;border-radius:50%;background:#fff}
.room .target {display:flex;flex-direction:column;align-items:flex-start;padding:var(--gap);padding-inline-start:0;gap:.3em}
.room .target p {color:var(--muted);font-size:1em;max-width:49ch}
.room .target h2 {font-size:clamp(24px,4.25vmin,56px);line-height:1.12}
.room .last {display:flex;flex-wrap:wrap;align-items:center;gap:.35em;color:var(--gem);font-weight:670;font-size:.9em}
.room .last .tag {color:var(--ink)}
.room button.last {background:#08101a;min-height:44px;padding:.45em .65em}
.room .feeds,.room .pair,.room .decisions,.room .inspection,.room .toggles {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--gap)}
.room .feeds,.room .decisions,.room .pair,.room .inspection {direction:ltr}
.room[dir=rtl] :is(.feed,.decision,.evidence,.findings) {direction:rtl}
.room .feed,.room .evidence,.room .decision,.room .positive,.room .findings {
 border-radius:4px;border:1px solid var(--rim);padding:0;overflow:hidden;min-width:0;background:#0b1927;
 display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:0;color:var(--ink);font-size:1em;
}
.room .gate {position:absolute;inset:4% 3%;pointer-events:none;background:
 linear-gradient(white,white) top left,linear-gradient(white,white) top right,
 linear-gradient(white,white) bottom left,linear-gradient(white,white) bottom right;
 background-size:6% 1px;background-repeat:no-repeat;opacity:.8}
.room .gate:after {content:"";position:absolute;inset:0;background:inherit;background-size:1px 10%}
.room .rain {position:absolute;inset:-55px 0;background:repeating-linear-gradient(102deg,transparent 0 22px,#a6ebff66 22px 23px,transparent 23px 35px);mask-image:repeating-linear-gradient(162deg,#0008 0 8px,transparent 9px 51px);animation:rain 1.5s linear infinite}
.room .subject {position:absolute;display:grid;place-items:center;isolation:isolate;filter:drop-shadow(1px 5px 3px #08060fd6)}
.room .subject:before {content:"";position:absolute;inset:-4%;z-index:-1;border-radius:50%;background:radial-gradient(#060d1ae8 10%,#0b1224b8 50%,transparent 71%)}
.room .subject:after {content:"";position:absolute;z-index:-1;left:0;bottom:-5%;width:100%;height:12%;border-radius:50%;background:radial-gradient(#02020b 14%,#090619b0 50%,transparent 72%)}
.room .object {position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.room .mirror:before {inset:-6% -4% -3%;background:linear-gradient(130deg,#76bac1,#133648 32%,#102a39 77%,#396b79);border-radius:52% 52% 3px 3px;box-shadow:0 0 0 2px #b7fff6,0 0 0 5px #204558,0 0 0 6px #ce956b}
.room .mirror .object {transform:scaleX(-1);filter:saturate(.65)}
.room .mirror:after {inset:-3% 0 0;width:auto;height:auto;border-radius:52% 52% 0 0;z-index:1;background:linear-gradient(120deg,transparent 10%,#edffff73 20% 27%,transparent 27% 30%,#c7fff75c 31% 34%,transparent 34% 71%,#c7fff74f 72% 81%,transparent 81%)}
.room .spark {position:absolute;top:5%;left:24%;width:14%;height:18%;background:#fff7cb;clip-path:polygon(50% 0,61% 40%,100% 50%,61% 60%,50% 100%,40% 60%,0 50%,40% 40%);animation:twinkle 4s ease-out infinite}
.room .marked {outline:2px solid var(--gem);outline-offset:10%;box-shadow:0 0 34px #f6b36566;border-radius:6%}
.room .caption {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.4em .7em;padding:.62em .84em;text-align:start;flex:1}
.room .room-name,.room .tag,.room .contents {display:inline-flex;align-items:center;gap:.4em;flex-wrap:wrap;min-width:0;line-height:1.3}
.room .room-name {font-weight:700;gap:.65em}
.room .contents {font-size:.87em;font-weight:500;color:var(--muted);gap:.22em .64em}
.room .in-glass {color:var(--jade)}
.room .in-glass svg {width:1em;height:1em}
.room .contents .tag+.tag {padding-inline-start:.6em;border-inline-start:1px solid #788590}
.room .commands {justify-content:center}
.room .commands button {min-height:44px;padding:.55em 1.15em}
.room .proof,.room .final {align-items:center;text-align:center;width:min(calc(100% - 2 * var(--edge)),130vh,1160px)}
.room .proof p,.room .final p {max-width:52ch}
.room .proof .buttons {justify-content:center}
.room .proof[data-result=crossing] h1,.room .bad {color:var(--hot)}
.room .proof[data-result=clear] h1 {color:var(--jade)}
.room .pair {width:100%;position:relative}
.room .splice {position:absolute;left:50%;top:40%;z-index:2;transform:translate(-50%,-50%);border:2px solid var(--jade);color:var(--jade);background:#0e202e;display:grid;place-items:center;width:2.6em;height:2.6em;border-radius:50%}
.room .broken .splice {border-color:var(--hot);color:var(--hot);background:#511229}
.room .broken .marked {border-color:var(--hot);animation:trace .9s ease-out both}
.room .pair .negative {animation:develop .5s ease-out}
.room .quote {display:flex;align-items:center;text-align:start;max-width:49ch;gap:1em;font:italic 1.15em/1.4 Georgia,serif;color:var(--gem)}
.room .seal {width:3em;height:3em;border-radius:50%;object-fit:cover;background:#1f4852;border:1px solid var(--rim)}
.room .decisions {width:min(100%,940px)}
.room .decision {position:relative;isolation:isolate;background:radial-gradient(ellipse at 50% 54%,#3a717b,#081521 77%)}
.room .decision+.decision {background:radial-gradient(ellipse at 50% 54%,#873847,#140e1c 77%)}
.room .person {width:100%;height:clamp(117px,41vh,470px);object-fit:contain;object-position:center bottom}
.room .choice-copy {display:flex;gap:.7em;justify-content:center;align-items:center;padding:1em .4em;font-size:1.06em;background:#101b2e;flex:1}


.room .paper {width:min(calc(100% - 2 * var(--edge)),980px);padding:var(--edge);border:1px solid var(--rim);background:#0a1420ea;box-shadow:0 15px 60px #0004}
.room .paper h1 {font-size:clamp(26px,4.5vmin,52px)}
.room .prefs {width:min(calc(100% - 2 * var(--edge)),755px)}
.room .prefs p,.room .paper p {font-size:1em;color:var(--muted)}
.room .toggle,.room .look {justify-content:space-between;text-align:start}
.room .toggle {border-color:var(--line)}
.room .switch {flex:none;display:grid;place-items:center;width:1.4em;height:1.4em;border:1px solid var(--rim);border-radius:3px}
.room .toggle[aria-pressed=true] .switch {background:var(--gem);color:#08121b}
.room .look {justify-content:flex-start;min-height:44px;border-radius:0;border-width:1px 0 0;padding:.48em .7em}
.room .look[aria-pressed=true] {background:#285662}
.room .look:focus-visible {outline-offset:-3px}
.room .token {width:2em;height:2em;object-fit:contain}
.room .findings h2 {font:600 1em/1.2 system-ui,sans-serif;padding:.6em;display:flex;align-items:center;gap:.65em}
.room .note {display:flex;align-items:center;min-height:3em;color:var(--gem)}
.room .note svg {margin-inline-end:.5em}
.room .contacts {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(176px,100%),1fr));gap:var(--gap)}
.room .print {display:flex;flex-direction:column;gap:5px}
.room .positive {display:flex;width:100%;text-align:start}
.room .positive .room-name,.room .positive .flag {padding:.5em .7em;letter-spacing:0}
.room .positive .flag {padding-top:0}
.room .code {font:1em/1.45 ui-monospace,monospace;color:var(--ink);background:var(--bg);border:1px solid var(--line);resize:vertical;padding:1em;min-height:7em;width:100%}
.room .save-note {color:var(--jade)}
.room .notice,.room .no-art {background:var(--bg);color:var(--hot);font-size:.9em;line-height:1.4;text-align:center}
.room .notice {padding:1em}
.room .still *, .room .still *:before,.room .still *:after {animation:none!important;transition:none!important}
.room.bold :is(.target p,.contents,.flag,.copy p,.tag) {font-weight:720}
.room.bold :is(.vignette,.portrait) {filter:contrast(1.2)}
.room.bold .copy {padding:14px;background:black}
@keyframes arrival {from {opacity:.2;transform:translateX(8%) scale(.92)}}
@keyframes part {0%,15% {transform:translateX(0)}}
@keyframes rain {to {transform:translate(-9px,44px)}}
@keyframes slideIn {from {opacity:0;transform:scaleX(-1) translateX(45%)}}
@keyframes vanish {from {opacity:1;transform:translateX(18%)} to {opacity:.6;transform:translateX(-13%)}}
@keyframes daylight {from {opacity:.6;filter:sepia(1)} to {filter:brightness(1.18)}}
@keyframes wheel {to {transform:translate(-50%,-50%) rotate(360deg)}}
@keyframes mist {to {transform:translate(71px,90px)}}
@keyframes develop {from {opacity:.62;transform:translateY(4px)}}
@keyframes trace {from {box-shadow:0 0 40px 24px #ff9a7870} to {outline-color:var(--hot);box-shadow:0 0 0 2px var(--hot)}}
@keyframes twinkle {0%,80%,100% {transform:scale(.35);opacity:0} 88% {transform:scale(1.35);opacity:1}}
@media (max-width:740px) {
 .room {--edge:12px;--gap:10px}
 .room .mast {gap:.7em;justify-content:space-between}
 .room .mast:has(.counter) .brand {display:none}
 .room .mast .tools {gap:7px}
 .room .contacts {grid-template-columns:repeat(2,minmax(0,1fr))}
 .room .controls button,.room .buttons button {padding:.64em .8em}
 .room .proof .buttons {display:grid;grid-template-columns:1fr 1fr;width:100%}
 .room .hero {padding:5vw}
 .room .hero .copy {width:54%;gap:.95em}
 .room .copy p {font-size:1.05em}
 .room .copy h1 {font-size:clamp(39px,9vw,76px)}
 .room .target p {font-size:.94em}
 .room .paper .line h1 {font-size:1.4em}
 .room .caption {padding:.6em}
 .room .desk {margin-block:0}
}
@media (max-width:660px) and (orientation:portrait) {
 .room .hero {align-items:flex-end;padding:var(--edge) 6vw 5vh;min-height:calc(100cqh - 62px)}
 .room .doors {inset:0}
 .room .hero .copy {width:100%;gap:1em;margin-top:33vh}
 .room .hero .copy h1 {font-size:clamp(52px,15vw,86px)}
 .room .ending .copy h1 {font-size:clamp(35px,11vw,59px)}
 .room .portrait,.room .backdrop.shot2 .portrait {height:65%;bottom:auto;top:1%;width:103%;object-position:center top;right:-8%}
 .room .backdrop.shot2 .echo {top:5%;right:22%;width:75%;height:52%;object-position:center top}
 .room .vignette {background:linear-gradient(0deg,#070f1b 0%,#08111cf7 33%,#07101ce6 46%,transparent 74%)}
 .room .disc {left:50%;top:32%;width:89vw}
 .room .live {grid-template-columns:1fr;gap:0}
 .room .current {max-height:23vh}
 .room .scene.origin {height:clamp(100px,22vh,217px)}
 .room .origin .subject {left:55%!important}
 .room .intruder {left:0}
 .room .target {display:block;padding:10px 12px;text-align:start}
 .room .target .flag {display:inline;margin-inline-end:7px;font-size:.74em;letter-spacing:.04em}
 .room .target h2 {font-size:1.2em;display:inline}
 .room .target p {margin-top:4px}
 .room .last {margin-top:.24em;font-size:.84em}
 .room .feeds,.room .pair {grid-template-columns:1fr}
 .room .feed,.room .evidence {display:grid;grid-template-columns:60% minmax(0,1fr);font-size:.94em;align-items:center;text-align:start}
 .room .feed .caption,.room .evidence .caption {flex-direction:column;align-items:flex-start;justify-content:center;gap:.55em}
 .room .contents {flex-direction:column;align-items:flex-start;gap:.3em;font-size:.97em}
 .room .contents .tag+.tag {padding:0;border:none}
 .room .contents .tag {display:inline}
 .room .contents .tag svg {margin-inline-end:.2em}
 .room .room-name {gap:.36em}
 .room .pair .splice {top:50%;left:30%;width:2.1em;height:2.1em}
 .room[dir=rtl] .pair .splice {left:70%}
 .room .commands {display:grid;grid-template-columns:repeat(auto-fit,minmax(40%,1fr))}
 .room .commands button {padding:.55em .6em}
 .room .prefs .toggles {grid-template-columns:1fr}
 .room .paper .line {align-items:flex-start}
 .room .paper {padding:10px}
 .room .inspection .look {flex-wrap:wrap}
 .room .look .token {width:1.5em;height:1.5em}
 .room .print-view .copy h1 {font-size:clamp(32px,10vw,60px)}
 .room .quote {font-size:1.02em}
 .room .choice-copy {flex-wrap:wrap;line-height:1.35;font-size:.94em}
}
@media (max-height:675px) and (orientation:landscape) {
 .room {--edge:10px;--gap:8px;font-size:14px}
 .room .mast {min-height:46px;padding-block:3px}
 .room .hero {min-height:calc(100cqh - 51px);padding-block:16px}
 .room .hero .copy {gap:.7em;width:55%}
 .room .hero .copy h1 {font-size:clamp(34px,12vh,66px)}
 .room .hero .copy p {max-width:43ch;font-size:1em}
 .room .hero .copy button {padding:.5em .85em}
 .room .desk {width:calc(100% - 2 * var(--edge));display:grid;grid-template-columns:29% 1fr;align-items:center;max-width:193vh;margin-block:auto}
 .room .live {display:flex;flex-direction:column;gap:0;align-self:stretch}
 .room .current .origin {height:auto;aspect-ratio:1.89}
 .room .origin .subject {left:56%!important}
 .room .intruder {left:-10%}
 .room .target {gap:.3em;padding:.45em}
 .room .target h2 {font:600 1em system-ui}
 .room .target .flag {font-size:.74em}
 .room .target p {font-size:.92em;line-height:1.2}
 .room .commands {grid-column:1/-1}
 .room .commands button {min-height:40px}
 .room .feed .caption,.room .evidence .caption {padding:6px}
 .room .proof,.room .final {width:min(96%,147vh)}
 .room .proof h1,.room .final h1 {font-size:1.58em}
 .room .proof>.flag {display:none}
 .room .pair .caption {font-size:.9em}
 .room .proof {display:grid;grid-template-columns:1fr 38%;align-content:center}
 .room .proof .pair {grid-row:1/5;grid-column:1;align-self:center}
 .room .proof>*:not(.pair) {grid-column:2}
 .room .proof .buttons button {padding:.4em .7em}
 .room .proof p,.room .quote {font-size:.96em}
 .room .person {height:32vh}
 .room .decisions {width:100%}
 .room .final .choice-copy {padding:.5em}
}
@media (max-height:460px) and (orientation:landscape) {
 .room {--gap:6px;--edge:7px}
 .room .mast {padding-block:2px}
 .room .desk {grid-template-columns:31% minmax(0,1fr);max-width:220cqh;align-content:center}
 .room .desk .live {grid-area:1/1/3/2;align-self:center}
 .room .current .origin {aspect-ratio:2.15}
 .room .commands {grid-column:2}
 .room .commands button {min-height:44px;padding:.36em .75em}
 .room .feed .caption {font-size:.92em;padding:.36em;gap:.3em}
 .room .feed .contents {gap:.3em}
 .room .feed .contents .tag+.tag {padding-inline-start:.32em}
 .room .target {padding:.45em}
 .room .target p {line-height:1.18}
 .room .proof {width:min(96%,210cqh)}
 .room .proof .buttons {display:flex;width:auto}
 .room .proof .buttons button {min-height:44px}
 .room .mast .brand:has(+ .counter) {display:none}
}
@media (max-width:370px) {
 .room {--gap:7px;--edge:8px;font-size:14px}
 .room .tools {margin-inline-start:0}
 .room .scene.origin {height:19vh}
 .room .live .target {padding:6px 8px}
 .room .feed .caption,.room .evidence .caption {padding:5px}
 .room .hero .copy {gap:.7em}
}
@media (prefers-reduced-motion: reduce) {
 .room *,.room *:before,.room *:after {animation:none!important;transition:none!important}
}
  `;
})();
