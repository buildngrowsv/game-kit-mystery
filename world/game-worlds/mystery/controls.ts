import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import { createWorldControls } from "../../src/lib/game-studio/worlds/engine/controls";

export const actions = { shoot: "KeyE", zoom: "KeyZ", replay: "KeyR", rescue: "KeyF", accuse: "KeyX" };
export type Action = keyof typeof actions;

export function createInputs(ctx: WorldContext, stick: HTMLButtonElement, ball: HTMLElement) {
  const { canvas, signal } = ctx;
  const input = createWorldControls(ctx, { keys: ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp",
    "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Enter", ...Object.values(actions)] });
  const pending = new Set<Action>();
  function click(act: Action) {
    if (canvas.dataset.worldPaused === "true") return;
    pending.add(act);
    canvas.focus({ preventScroll: true });
  }
  let touch = -1, side = 0, forward = 0;
  function drag(e: PointerEvent) {
    if (e.pointerId !== touch) return;
    const rect = stick.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2, y = e.clientY - rect.top - rect.height / 2;
    const length = Math.max(30, Math.hypot(x, y));
    side = x / length;
    forward = -y / length;
    ball.style.transform = "translate(" + side * 29 + "px," + -forward * 29 + "px)";
  }
  function release() {
    touch = -1;
    side = forward = 0;
    ball.style.transform = "";
  }
  stick.addEventListener("pointerdown", e => {
    touch = e.pointerId;
    stick.setPointerCapture(touch);
    canvas.focus({ preventScroll: true });
    drag(e);
  }, { signal });
  stick.addEventListener("pointermove", drag, { signal });
  for (const type of ["lostpointercapture", "pointercancel", "pointerup"]) stick.addEventListener(type, release, { signal });
  function inputTick() {
    const axis = (plus: string, minus: string) => Number(input.down(plus)) - Number(input.down(minus));
    const delta = input.drag();
    const action = (act: Action) => {
      const pressed = input.pressed(actions[act]);
      return pending.delete(act) || pressed;
    };
    const enter = input.pressed("Enter"), space = input.pressed("Space");
    const x = side + axis("KeyD", "KeyA"), z = forward + axis("KeyW", "KeyS");
    const yaw = axis("ArrowRight", "ArrowLeft") * .026 + delta.x * .0049;
    const pitch = axis("ArrowUp", "ArrowDown") * .022 - delta.y * .0049;
    const shoot = action("shoot") || enter || space;
    const zoom = action("zoom"), replay = action("replay"), rescue = action("rescue"), accuse = action("accuse");
    return { x, z, yaw, pitch, shoot, zoom, replay, rescue, accuse,
      active: !!(x || z || yaw || pitch || shoot || zoom || replay || rescue || accuse) };
  }
  return { inputTick, click, reset() { release(); input.reset(); pending.clear(); }, dispose: input.dispose };
}
