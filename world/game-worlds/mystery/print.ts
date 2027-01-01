// The host draws after the frame callback and before microtasks. Read the
// exposed square once in that turn, while the drawing buffer is present.
// The small contact print is session UI. Saves only use the optical record.
import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import type { Exposure } from "./optics";
import { exposureLabels } from "./exposure-labels";
import { language } from "./words";

export function cameraPrint(ctx: WorldContext, parent: HTMLElement) {
  const { canvas, signal } = ctx;
  const doc = canvas.ownerDocument, copy = language(ctx.locale), labels = exposureLabels(ctx.locale);
  const plate = doc.createElement("div");
  plate.style.cssText = "position:absolute;display:none;align-items:center;justify-content:flex-end;" +
    "gap:9px;padding:6px 6px 6px 12px;background:linear-gradient(90deg,#091015cb,#0c1619f0);" +
    "font:500 13px/1.26 system-ui;text-align:right;border-right:1px solid currentColor;";
  plate.dataset.photo = "";
  plate.setAttribute("role", "status");
  const legend = doc.createElement("div");
  legend.dir = ctx.locale === "ar" ? "rtl" : "ltr";
  const number = doc.createElement("div");
  number.style.cssText = "letter-spacing:.07em;font-size:11px;color:#ecdcbe;font-variant-numeric:tabular-nums;margin-bottom:2px";
  const outcome = doc.createElement("strong");
  outcome.style.cssText = "color:inherit;text-wrap:balance;font-weight:600";
  legend.appendChild(number); legend.appendChild(outcome);
  const border = doc.createElement("div");
  border.style.cssText = "position:relative;flex:none;padding:2px;background:#e6d7ba;transform:rotate(3deg);box-shadow:0 2px 6px #000b";
  const print = doc.createElement("canvas");
  print.width = print.height = 184;
  // Leave the contact print on the GPU. Encoding a JPEG synchronously here
  // forced the whole HDR and reflection chain to finish on the shutter tick.
  print.setAttribute("aria-hidden", "true");
  print.style.cssText = "display:block;width:100%;height:100%";
  const miss = doc.createElement("div");
  miss.style.cssText = "position:absolute;inset:0;background:linear-gradient(135deg,#b6482522 48%,#ffab7e 49%,#ffab7e 51%,#822c2122 52%);";
  border.appendChild(print); border.appendChild(miss);
  plate.appendChild(legend); plate.appendChild(border);
  parent.appendChild(plate);
  const pen = print.getContext("2d");
  let previous: Exposure | undefined;
  let narrow = false, available = false;
  function resize(w: number, h: number) {
    narrow = h < 540;
    const small = w < 790 || h < 480;
    plate.style.top = small ? "100px" : "74px";
    plate.style.right = small ? "13px" : "20px";
    plate.style.maxWidth = small ? "46%" : "234px";
    plate.style.fontSize = small ? "12px" : "13px";
    border.style.width = border.style.height = small ? "52px" : "74px";
    border.style.display = narrow || !available ? "none" : "block";
  }
  function update(frame: Exposure | undefined, index: number, count: number, age: number) {
    if (!frame || age >= 3.4) {
      if (!previous) return;
      plate.style.display = "none";
      plate.dataset.photo = "";
      previous = undefined;
      return;
    }
    if (frame === previous) return;
    previous = frame;
    const result = frame.result;
    const rejected = result === "burn" || result === "repeat" || result === "empty" || result === "timeout";
    const text = rejected ? labels[result] : "✓ " + copy.evidence + " " + count + "/4";
    plate.style.color = rejected ? "#ffb69e" : "#a7f8de";
    plate.style.display = "flex";
    plate.dataset.photo = result;
    number.textContent = labels.received + " " + String(index).padStart(2, "0");
    outcome.textContent = text;
    print.style.filter = rejected ? "sepia(.52) saturate(.42)" : "none";
    miss.hidden = !rejected;
    available = false;
    border.style.display = "none";
    if (!pen) return;
    queueMicrotask(() => {
      if (previous !== frame || signal.aborted || !canvas.width || !canvas.height) return;
      const size = Math.min(canvas.width, canvas.height) * .9;
      pen.drawImage(canvas, (canvas.width - size) * .5, (canvas.height - size) * .5, size, size,
        0, 0, print.width, print.height);
      available = true;
      border.style.display = narrow ? "none" : "block";
    });
  }
  return { resize, update };
}
