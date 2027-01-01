import type { Guidance } from "./aisles";
import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import { language } from "./words";
import { exposureLabels } from "./exposure-labels";
import { cameraPrint } from "./print";
import { capacity, proof, verdict, type Roll } from "./case";
import { clues, type Exposure, type Pose } from "./optics";
import { actions, createInputs, type Action } from "./controls";

const symbols = {
  shoot: "M3 7h4l2-3h6l2 3h4v13H3ZM16.3 13a4.3 4.3 0 1 1-8.6 0 4.3 4.3 0 0 1 8.6 0ZM18 9h1",
  zoom: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 10h6M10 7v6",
  replay: "M3 5v5h5M3 10a9 9 0 1 1 .8 6M10 8l6 4-6 4Z",
  frame: "M2 5h20v14H2zM6 5v14M18 5v14M2 10h4m-4 4h4m12-4h4m-4 4h4",
  silk: "M6 21h12l-4-11 2-5-2-2-2 3-2-3-2 2 2 5ZM4 17 6 2l2 3M16 5l2-3 2 15",
  mirror: "M18 10a6 8 0 1 1-12 0 6 8 0 0 1 12 0ZM12 18v3m-5 0h10M10 10l3-4m-2 7 3-4",
  glove: "M7 21c-2-3-3-6-4-9 0-2 2-2 3 0l2 1V5a1.5 1.5 0 0 1 3 0V3a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v3a1.5 1.5 0 0 1 3 0v6l-3 7zM11 5v5m3-5v5m3-2v3M7 18h11",
  key: "M12 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm-1 3 10 10m-2-2 3-3m-6 0 2-2",
  arrow: "M12 21V3M5 10l7-7 7 7",
};

function write(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
}
function display(element: HTMLElement, visible: boolean) {
  const value = visible ? "flex" : "none";
  if (element.style.display !== value) element.style.display = value;
}

export function createFinder(ctx: WorldContext) {
  const { hud, signal, config } = ctx;
  const doc = hud.ownerDocument;
  const copy = language(ctx.locale), status = exposureLabels(ctx.locale);
  function tag<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, name: K, style: string, text = "") {
    const element = doc.createElement(name);
    element.style.cssText = style;
    if (text) element.textContent = text;
    parent.appendChild(element);
    return element;
  }
  function icon(parent: HTMLElement, name: keyof typeof symbols, size: number) {
    const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("aria-hidden", "true");
    const path = doc.createElementNS(svg.namespaceURI, "path");
    for (const [key, value] of Object.entries({ fill: "none", stroke: "currentColor",
      "stroke-width": "1.65", "stroke-linecap": "round", "stroke-linejoin": "round" })) path.setAttribute(key, value);
    path.setAttribute("d", symbols[name]);
    svg.appendChild(path);
    parent.appendChild(svg);
    return svg;
  }
  const pos = "position:absolute;";
  const row = "display:flex;align-items:center;gap:8px;";
  const gold = "#ffe0a1", ice = "#a4ffeb", salmon = "#ffae97";
  const box = "background:#081b21df;border:1px solid #ffda935e;color:#fff4d8;";
  const outer = tag(hud, "div", pos + "inset:0;user-select:none;color:#fff8e5;overflow:hidden;" +
    "font:500 14px/1.35 system-ui,sans-serif;text-shadow:0 1px 5px #000;container-type:size;" +
    "background:radial-gradient(ellipse at center,transparent 51%,#06101c3e 115%)," +
    "linear-gradient(#06101cd9 0%,transparent 24%,transparent 73%,#051019d0 100%);");
  outer.dir = "ltr";
  const header = tag(outer, "div", pos + "top:16px;left:20px;right:76px;max-width:490px;");
  const eyebrow = tag(header, "div", row + "font:600 12px/1.2 system-ui;letter-spacing:1.8px;");
  const title = tag(eyebrow, "span", "text-transform:uppercase;color:" + gold, copy.room);
  tag(eyebrow, "span", "height:1px;width:27px;background:#e6c994a1");
  const evidenceIcons = clues.map(clue => {
    const stamp = tag(eyebrow, "span", "display:flex;align-items:center;color:#efe1c171");
    icon(stamp, clue, 19);
    return stamp;
  });
  const goal = tag(header, "div", "margin-top:8px;max-width:28ch;font:normal clamp(17px,2.45cqh,25px)/1.17 Georgia,serif;text-wrap:balance;");
  goal.dir = ctx.locale === "ar" ? "rtl" : "ltr";
  goal.setAttribute("role", "status");
  const indicator = tag(outer, "div", pos + "top:16px;right:78px;" + row +
    "font:600 14px/1.3 ui-monospace,monospace;letter-spacing:1px;");
  icon(indicator, "frame", 21);
  const counter = tag(indicator, "span", "");
  const timer = tag(indicator, "span", "color:" + gold);
  const receipt = cameraPrint(ctx, outer);
  const negative = tag(outer, "div", pos + "width:90cqmin;height:90cqmin;left:50%;top:50%;transform:translate(-50%,-50%)");
  function brackets(group: HTMLElement, length: string, weight: number) {
    for (let n = 0; n < 4; n++) {
      tag(group, "div", pos + "width:" + length + ";height:" + length + ";border:solid currentColor;" +
        "filter:drop-shadow(0 1px 2px #0008);border-width:" + weight + "px 0 0 " + weight + "px;" +
        ["left:0;top:0", "right:0;top:0;transform:rotate(90deg)", "right:0;bottom:0;transform:rotate(180deg)",
          "left:0;bottom:0;transform:rotate(-90deg)"][n]);
    }
  }
  brackets(negative, "3.2%", 1.5);
  const focus = tag(negative, "div", pos + "transform:translate(-50%,-50%);width:16%;height:18%;");
  brackets(focus, "13%", 1);
  const pin = tag(negative, "span", pos + "left:50%;top:50%;transform:translate(-50%,-50%);width:3px;height:3px;" +
    "border-radius:50%;background:#ffedd299;box-shadow:0 0 4px #141915");
  const direction = tag(outer, "div", pos + "left:50%;bottom:28px;transform:translateX(-50%);" +
    "font:600 13px ui-monospace,monospace;letter-spacing:1px;text-align:center;color:" + gold);
  const needle = icon(direction, "arrow", 22);
  const meters = tag(direction, "div", "");
  const hint = tag(outer, "div", pos + "left:50%;transform:translateX(-50%);" +
    "width:max-content;max-width:min(466px,86%);text-align:center;padding:6px 13px;text-wrap:balance;" +
    "background:#09161ce8;border-inline:1px solid currentColor;letter-spacing:.12px;font-size:14px;line-height:1.3;");
  hint.setAttribute("role", "status");
  hint.dir = goal.dir;
  const playback = tag(outer, "div", pos + "bottom:26px;left:20px;" + row);
  const tools = tag(outer, "div", pos + "bottom:20px;right:20px;" + row);
  const decisions = tag(outer, "div", pos + "bottom:12%;left:50%;transform:translateX(-50%);max-width:96%;width:max-content;" + row);
  const stick = tag(outer, "button", pos + box +
    "pointer-events:auto;touch-action:none;bottom:16px;left:16px;height:104px;width:104px;border-radius:50%;" +
    "background:#0a1b2466;border-color:#fff9;");
  stick.type = "button";
  stick.setAttribute("aria-label", copy.move);
  const ball = tag(stick, "span", pos + "inset:30%;border:1px solid #ffebc6;border-radius:50%;background:#081b21ad;");
  const input = createInputs(ctx, stick, ball);
  function button(parent: HTMLElement, act: Action, label: string, glyph: keyof typeof symbols) {
    const control = tag(parent, "button", row + box + "pointer-events:auto;cursor:pointer;touch-action:manipulation;" +
      "min-width:46px;min-height:46px;justify-content:center;font:600 13px/1.2 system-ui;padding:8px 12px;border-radius:4px;");
    control.type = "button";
    control.dataset.action = act;
    control.title = actions[act].slice(-1) + " · " + label;
    control.setAttribute("aria-label", label);
    icon(control, glyph, 21);
    const caption = tag(control, "span", "", label);
    const key = tag(control, "span", "opacity:.74;font:600 12px ui-monospace,monospace;", actions[act].slice(-1));
    control.addEventListener("click", () => input.click(act), { signal });
    return { control, caption, key };
  }
  const replay = button(playback, "replay", copy.replay, "replay");
  const guide = tag(playback, "span", "font-size:12px;letter-spacing:.3px;", "WASD · " + copy.look);
  const zoom = button(tools, "zoom", copy.zoom, "zoom");
  const shoot = button(tools, "shoot", copy.shoot, "shoot");
  const rescue = button(decisions, "rescue", copy.rescue, "key");
  const accuse = button(decisions, "accuse", copy.accuse, "glove");
  const rewind = button(decisions, "shoot", copy.again, "replay");
  for (const c of [shoot, rescue, rewind]) {
    c.control.style.color = "#142020";
    c.control.style.background = gold;
  }
  const flash = tag(outer, "div", pos + "inset:0;background:#fffbea;opacity:0;");
  let compact = false;
  const coarse = doc.defaultView?.matchMedia("(pointer:coarse)").matches ?? false;
  const reduced = doc.defaultView?.matchMedia("(prefers-reduced-motion:reduce)").matches ?? false;
  function resize(width: number, height: number) {
    compact = width < 790 || height < 480;
    receipt.resize(width, height);
    const portrait = width < height * .77;
    const tiny = height < 450;
    hint.style.bottom = portrait ? "186px" : tiny ? "65px" : compact ? "78px" : "75px";
    hint.style.fontSize = tiny ? "12px" : compact ? "13px" : "14px";
    hint.style.maxWidth = tiny ? "54%" : compact && !portrait ? "62%" : "min(475px,90%)";
    stick.style.width = stick.style.height = tiny ? "75px" : "104px";
    indicator.style.top = compact ? "66px" : "20px";
    indicator.style.right = compact ? "15px" : "83px";
    header.style.maxWidth = compact ? "calc(100% - 135px)" : "490px";
    guide.hidden = compact || coarse;
    playback.style.bottom = compact || coarse ? "134px" : "23px";
    for (const c of [zoom, shoot, replay]) c.caption.hidden = compact;
    for (const c of [zoom, shoot, replay, accuse, rescue, rewind]) c.key.hidden = compact || coarse;
    tools.style.right = compact ? "12px" : "20px";
    decisions.style.bottom = compact ? "24%" : "14%";
    goal.style.fontSize = height < 450 ? "15px" : "clamp(17px,2.45cqh,25px)";

  }
  function update(roll: Roll, pose: Pose, preview: boolean, live: Exposure, last: Exposure | undefined, age: number,
    route: Guidance) {
    const choice = verdict(roll);
    const evidence = preview ? proof(roll.reel) : choice.evidence;
    const ending = !preview && roll.ending;
    const { objective, cue, bearing, distance, turn } = route;
    const warning = live.result === "burn" || live.result === "repeat";
    const next = live.subject && live.result === live.subject.clue && !evidence.includes(live.subject.clue);
    const target = next && live.subject ? live.subject.clue : objective;
    const text = ending === "rescue" ? copy.saved : ending === "accuse" ? copy.blame :
      ending === "lost" ? copy.lost : preview ? copy.reel : copy[target];
    write(goal, text);
    write(title, preview ? "◉ " + copy.room : copy.room);
    write(counter, preview ? roll.reel.length + "/2" : String(capacity - roll.film.length).padStart(2, "0") + "/20");
    write(timer, config.timer && !preview && !ending ? Math.ceil(Number(config.timer) - roll.since / 60) + "″" : "");
    evidenceIcons.forEach((stamp, i) => { stamp.style.color = evidence.includes(clues[i]) ? gold : "#efe1c19c"; });
    const recover = objective === "mirror" && !next;
    const waiting = cue === "wait" || cue === "clear" || cue === "glove";
    const cueText = cue === "look" ? copy.look : cue === "back" ? status.back
      : cue === "clear" ? copy.wait : cue === "wait" ? status.wait : cue === "glove" ? status.glove
      : recover ? status.shift : "";
    // Give the new objective and its accepted print a beat to settle.
    // Never delay a hazard or a newly available exposure.
    const newProof = !!last?.subject && last.result === last.subject.clue && age < .92;
    const liveHint = live.result === "burn" ? copy.burn
      : next ? status.ready
      : newProof && waiting ? ""
      : live.result === "repeat" && live.subject?.clue === "glove" && !pose.zoom ? copy.zoom
      : cueText;
    hint.hidden = !!ending || !liveHint || (!preview && choice.accuse);
    hint.dataset.crop = !hint.hidden ? live.result : "";
    write(hint, liveHint);
    hint.style.color = next ? ice : live.result === "burn" || (warning && !recover) ? salmon : gold;
    receipt.update(ending ? undefined : last, preview ? roll.reel.length : roll.film.length, evidence.length, age);
    negative.style.color = warning ? salmon : next ? ice : "#ffe6c390";
    focus.hidden = !live.subject;
    pin.hidden = !!live.subject;
    if (live.subject) {
      focus.style.left = (50 + 50 * live.subject.horizontal).toFixed(2) + "%";
      focus.style.top = (50 - 50 * live.subject.vertical).toFixed(2) + "%";
    }
    shoot.control.style.background = next ? ice : warning ? salmon : gold;
    shoot.control.dataset.exposure = live.result;
    zoom.control.setAttribute("aria-pressed", String(pose.zoom));
    zoom.control.style.background = pose.zoom ? "#13615e" : "#081b21df";
    write(zoom.caption, preview ? copy.zoom : pose.zoom ? String(config.zoom) + "×" : copy.zoom);
    negative.hidden = !!ending;
    direction.hidden = preview || !!ending || !!next || waiting || (cue !== "look" && distance < .12) || compact && choice.accuse;
    needle.style.transform = "rotate(" + bearing + "rad)";
    write(meters, cue === "look" ? Math.round(turn * 180 / Math.PI) + "°" : distance.toFixed(1) + " m");
    display(tools, !ending && (preview || !choice.rescue));
    display(shoot.control, !preview && roll.film.length < capacity);
    display(rescue.control, !preview && !ending && choice.rescue);
    display(accuse.control, !preview && !ending && choice.accuse);
    display(rewind.control, !!ending);
    display(stick, (coarse || compact) && !preview && !ending);
    replay.control.setAttribute("aria-pressed", String(preview));
    flash.style.opacity = !reduced && age < .155 ? String(.48 * (1 - age / .155)) : "0";
  }
  return { reduced, update, inputTick: input.inputTick, resize, reset: input.reset,
    dispose() { input.dispose(); outer.remove(); } };
}
