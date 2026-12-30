// Genflick Camera 1.0.0. A feed owns world units. Its renderer owns screen units.
// All time is supplied by the caller. See authoring.html for a cut-by-cut example.
(function () {
  'use strict';

  const finite = Number.isFinite;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  const point = p => !!p && finite(p.x) && finite(p.y);
  const right = r => r.x + r.w;
  const bottom = r => r.y + r.h;
  const center = r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  const valid = r => point(r) && finite(r.w) && finite(r.h) &&
    r.w > 0 && r.h > 0 && finite(r.w * r.h) && r.w * r.h > 0 &&
    finite(right(r)) && finite(bottom(r)) && right(r) > r.x && bottom(r) > r.y;

  function rect(x, y, w, h) {
    const r = { x, y, w, h };
    return valid(r) ? r : null;
  }
  function copy(r) {
    return valid(r) ? rect(r.x, r.y, r.w, r.h) : null;
  }
  function intersect(a, b) {
    if (!valid(a) || !valid(b)) return null;
    // A fully framed decimal subject must still meet an exact 100% rule.
    // Subtracting (x + w) - x needlessly loses precision on small props.
    if (a.x >= b.x && a.y >= b.y && right(a) <= right(b) && bottom(a) <= bottom(b)) return copy(a);
    if (b.x >= a.x && b.y >= a.y && right(b) <= right(a) && bottom(b) <= bottom(a)) return copy(b);
    const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
    return rect(x, y, Math.min(right(a), right(b)) - x, Math.min(bottom(a), bottom(b)) - y);
  }
  function contains(r, p) {
    return valid(r) && point(p) && p.x >= r.x && p.x <= right(r) && p.y >= r.y && p.y <= bottom(r);
  }
  function area(r) {
    return valid(r) ? r.w * r.h : 0;
  }

  function frame(bounds, options = {}) {
    if (!valid(bounds) || !options) return null;
    const mid = center(bounds);
    const { x = mid.x, y = mid.y, zoom = 1, aspect = bounds.w / bounds.h } = options;
    if (!finite(x) || !finite(y) || !finite(zoom) || !finite(aspect) || aspect <= 0) return null;
    const z = clamp(zoom, 1, 64);
    const w = Math.min(bounds.w, bounds.h * aspect) / z;
    const h = Math.min(bounds.h, bounds.w / aspect) / z;
    return rect(clamp(x - w / 2, bounds.x, right(bounds) - w),
      clamp(y - h / 2, bounds.y, bottom(bounds) - h), w, h);
  }
  function fit(world, screen) {
    return valid(world) ? frame(screen, { aspect: world.w / world.h }) : null;
  }
  function project(view, screen, p) {
    if (!valid(view) || !valid(screen) || !point(p)) return null;
    const out = {
      x: screen.x + (p.x - view.x) / view.w * screen.w,
      y: screen.y + (p.y - view.y) / view.h * screen.h
    };
    return point(out) ? out : null;
  }
  function unproject(view, screen, p, constrain = false) {
    if (!point(p) || !valid(screen) || (!constrain && !contains(screen, p))) return null;
    return project(screen, view, {
      x: clamp(p.x, screen.x, right(screen)),
      y: clamp(p.y, screen.y, bottom(screen))
    });
  }
  function projectRect(view, screen, r) {
    const origin = project(view, screen, r);
    return origin && valid(r) ? rect(origin.x, origin.y, r.w / view.w * screen.w, r.h / view.h * screen.h) : null;
  }
  function guides(view) {
    if (!valid(view)) return null;
    return {
      x: [view.x + view.w / 3, view.x + 2 * view.w / 3],
      y: [view.y + view.h / 3, view.y + 2 * view.h / 3], center: center(view)
    };
  }
  function transition(a, b, t) {
    if (!valid(a) || !valid(b) || !finite(t)) return null;
    if (t <= 0) return copy(a);
    if (t >= 1) return copy(b);
    const u = t * t * (3 - 2 * t);
    const mix = key => a[key] * (1 - u) + b[key] * u;
    return rect(mix('x'), mix('y'), mix('w'), mix('h'));
  }
  function reflect(r, mirror, axis = 'x') {
    if (!valid(r) || !valid(mirror)) return null;
    if (axis === 'x') return rect(mirror.x + (right(mirror) - right(r)), r.y, r.w, r.h);
    if (axis === 'y') return rect(r.x, mirror.y + (bottom(mirror) - bottom(r)), r.w, r.h);
    return null;
  }

  // Before subtracting a foreground, intersect it with each remaining part.
  // These four strips are disjoint even when several screens overlap.
  function subtract(part, cut, out) {
    function add(x, y, w, h) {
      const strip = rect(x, y, w, h);
      if (strip) out.push(strip);
    }
    add(part.x, part.y, part.w, cut.y - part.y);
    add(part.x, bottom(cut), part.w, bottom(part) - bottom(cut));
    add(part.x, cut.y, cut.x - part.x, cut.h);
    add(right(cut), cut.y, right(part) - right(cut), cut.h);
  }
  const box = item => item && item.rect !== undefined ? item.rect : item;
  const depth = (item, fallback) => finite(item?.z) ? item.z : fallback;
  const identity = (item, i) => typeof item?.id === 'string' || finite(item?.id) ? item.id : i;
  const empty = reason => ({
    ratio: 0, area: 0, visible: false, clipped: null, parts: [], occluded: 0, reason, blockedBy: []
  });

  function visibility(view, subject, blockers = []) {
    const r = box(subject);
    if (!valid(r) || !valid(view) || !Array.isArray(blockers) || blockers.length > 64) return empty('invalid');
    if (subject.hidden) return empty('hidden');
    let clipped = intersect(r, view);
    if (subject.clip != null) {
      if (!valid(subject.clip)) return empty('invalid');
      clipped = intersect(clipped, subject.clip);
    }
    if (!clipped) return empty('outside');
    let parts = [clipped];
    const blockedBy = [];
    for (let i = 0; i < blockers.length && parts.length; i++) {
      const mask = blockers[i];
      if (mask?.hidden || mask === subject || depth(mask, Infinity) <= depth(subject, 0)) continue;
      if (!valid(box(mask))) return empty('invalid');
      if (!intersect(box(mask), clipped)) continue;
      const next = [];
      let hit = false;
      for (const part of parts) {
        const cut = intersect(part, box(mask));
        if (cut) {
          subtract(part, cut, next);
          hit = true;
        } else next.push(part);
      }
      if (hit) blockedBy.push(identity(mask, i));
      parts = next;
    }
    const full = area(r);
    const visibleArea = Math.min(full, parts.reduce((sum, part) => sum + area(part), 0));
    const ratio = visibleArea / full;
    const occluded = clamp((area(clipped) - visibleArea) / full, 0, 1);
    return {
      ratio, visible: visibleArea > 0, area: visibleArea, clipped, parts, occluded, blockedBy,
      reason: blockedBy.length ? 'occluded' : ratio < 1 - 1e-12 ? 'clipped' : 'visible'
    };
  }

  function inspect(view, subjects, blockers = []) {
    if (!Array.isArray(subjects) || subjects.length > 256) return [];
    return subjects.map((s, i) => ({
      id: identity(s, i), rect: copy(box(s)), reflected: s?.reflected === true,
      tags: Array.isArray(s?.tags) ? [...new Set(s.tags.filter(tag => typeof tag === 'string' && tag.length))] : [],
      ...visibility(view, s, blockers)
    }));
  }

  function pick(view, subjects, p, blockers = []) {
    if (!contains(view, p)) return null;
    let top = null, z = -Infinity;
    inspect(view, subjects, blockers).forEach((item, i) => {
      const d = depth(subjects[i], 0);
      if (d >= z && item.parts.some(part => contains(part, p))) {
        top = item;
        z = d;
      }
    });
    return top;
  }

  // Clip a finite sight segment to the open interior of a rectangle.
  // A single tangent point is clear. Looking along a wall is also clear.
  function crosses(eye, target, r) {
    let near = 0, far = 1;
    for (const axis of ['x', 'y']) {
      const start = eye[axis], delta = target[axis] - start;
      const lo = r[axis], hi = axis === 'x' ? right(r) : bottom(r);
      if (delta === 0) {
        if (start <= lo || start >= hi) return false;
      } else {
        const a = (lo - start) / delta, b = (hi - start) / delta;
        near = Math.max(near, Math.min(a, b));
        far = Math.min(far, Math.max(a, b));
        if (near >= far) return false;
      }
    }
    return true;
  }
  function sight(eye, target, blockers = [], options = {}) {
    const result = (reason, blockedBy = []) => ({ visible: reason === 'visible', reason, blockedBy });
    if (!point(eye) || !point(target) || !options || !Array.isArray(blockers) || blockers.length > 64) {
      return result('invalid');
    }
    const { angle = 0, fov = 2 * Math.PI, range = Infinity } = options;
    const dx = target.x - eye.x, dy = target.y - eye.y;
    const distance = Math.hypot(dx, dy);
    if (!finite(distance) || !finite(angle) || !finite(fov) || fov < 0 ||
        !(finite(range) || range === Infinity) || range < 0) return result('invalid');
    const turn = Math.atan2(dy, dx) - angle;
    if (distance > range || (distance > 0 && Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > fov / 2 + 1e-12)) {
      return result('outside');
    }
    const ids = [];
    for (let i = 0; i < blockers.length; i++) {
      const mask = blockers[i];
      if (mask?.hidden) continue;
      if (!valid(box(mask))) return result('invalid');
      if (crosses(eye, target, box(mask))) ids.push(identity(mask, i));
    }
    return ids.length ? result('occluded', ids) : result('visible');
  }

  // A shot contains evidence only. Rules can change after capture without
  // resampling actors or taking today's positions for yesterday's subjects.
  function shot(feed, view, subjects, blockers = [], tick = 0) {
    if (!valid(view) || !finite(tick) || (typeof feed !== 'string' && !finite(feed)) ||
        !Array.isArray(subjects) || subjects.length > 256 || !Array.isArray(blockers) || blockers.length > 64) return null;
    return { feed, view: copy(view), tick, items: inspect(view, subjects, blockers) };
  }
  function links(before, after, rules = {}) {
    const { minRatio = 0, reflectionsOnly = false, tags } = rules || {};
    if (!finite(minRatio) || minRatio < 0 || minRatio > 1 || !Array.isArray(before?.items) || !Array.isArray(after?.items) ||
        before.items.length > 256 || after.items.length > 256) return [];
    const allow = Array.isArray(tags) ? new Set(tags) : null;
    const eligible = item => item?.visible && item.ratio >= minRatio && Array.isArray(item.tags);
    const sources = new Map();
    const matches = [];
    for (const a of before.items) {
      if (!eligible(a)) continue;
      for (const tag of a.tags) {
        if (allow && !allow.has(tag)) continue;
        if (!sources.has(tag)) sources.set(tag, []);
        sources.get(tag).push(a);
      }
    }
    for (const b of after.items) {
      if (!eligible(b)) continue;
      for (const tag of b.tags) {
        for (const a of sources.get(tag) || []) {
          const reflected = !!(a.reflected || b.reflected);
          if (!reflectionsOnly || reflected) matches.push({ tag, from: a.id, to: b.id, reflected });
        }
      }
    }
    return matches;
  }
  function replay(shots, rules = {}) {
    const cuts = [];
    if (!Array.isArray(shots)) return cuts;
    for (let index = 1; index < shots.length; index++) {
      const a = shots[index - 1], b = shots[index];
      cuts.push({ index, from: a?.feed, to: b?.feed, links: links(a, b, rules) });
    }
    return cuts;
  }
  function compare(shots, beforeRules, afterRules) {
    const before = replay(shots, beforeRules), after = replay(shots, afterRules);
    const changed = [];
    before.forEach((cut, i) => {
      const next = after[i].links;
      if (cut.links.length !== next.length || cut.links.some((link, j) =>
        link.tag !== next[j].tag || link.from !== next[j].from || link.to !== next[j].to ||
        link.reflected !== next[j].reflected)) changed.push(cut.index);
    });
    return { before, after, changed };
  }

  function create(options) {
    if (!Array.isArray(options?.feeds) || !options.feeds.length || options.feeds.length > 128) return null;
    const feeds = new Map();
    for (const feed of options.feeds) {
      if (!feed || (!finite(feed.id) && typeof feed.id !== 'string') || feeds.has(feed.id) ||
          !valid(feed.bounds) || (feed.to !== undefined && !Array.isArray(feed.to))) return null;
      feeds.set(feed.id, { ...feed, bounds: copy(feed.bounds), to: feed.to && new Set(feed.to) });
    }
    const initial = options.initial ?? options.feeds[0].id;
    if (!feeds.has(initial)) return null;
    const limit = finite(options.history) ? clamp(Math.trunc(options.history), 2, 128) : 32;
    const views = new Map(), history = [];
    let current;
    function reset() {
      current = initial;
      history.length = 0;
      for (const [id, feed] of feeds) {
        views.set(id, { ...center(feed.bounds), zoom: 1, aspect: feed.bounds.w / feed.bounds.h });
      }
    }
    function view(id = current) {
      return frame(feeds.get(id)?.bounds, views.get(id));
    }
    function focus(patch, id = current) {
      if (!feeds.has(id) || !patch) return null;
      const lens = views.get(id);
      const { x = lens.x, y = lens.y, zoom = lens.zoom, aspect = lens.aspect } = patch;
      const next = frame(feeds.get(id).bounds, { x, y, zoom, aspect });
      if (next) views.set(id, { ...center(next), zoom: clamp(zoom, 1, 64), aspect });
      return next;
    }
    function read(id, tick, subjects, blockers) {
      const feed = feeds.get(id);
      return feed ? shot(id, view(id), subjects ?? feed.subjects ?? [], blockers ?? feed.blockers ?? [], tick) : null;
    }
    function record(s) {
      if (!s) return null;
      current = s.feed;
      history.push(s);
      if (history.length > limit) history.shift();
      return structuredClone(s);
    }
    function cut(id, tick = 0, subjects, blockers) {
      const to = feeds.get(current).to;
      return to && !to.has(id) ? null : record(read(id, tick, subjects, blockers));
    }
    reset();
    return Object.freeze({
      current: () => current, view, focus, reset, cut,
      sample: (tick = 0, subjects, blockers) => read(current, tick, subjects, blockers),
      capture: (tick = 0, subjects, blockers) => record(read(current, tick, subjects, blockers)),
      history: () => structuredClone(history)
    });
  }

  globalThis.GenflickKit.components.camera = Object.freeze({
    version: '1.0.0', rect, intersect, contains, area, frame, fit, project, unproject, projectRect,
    guides, transition, reflect, visibility, inspect, pick, sight, shot, links, replay, compare, create
  });
})();
