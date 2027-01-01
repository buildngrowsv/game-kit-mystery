import * as T from "three";
import { Bench, both, pi, tau } from "./hotel-atelier";
import type { Surfaces } from "./chased-metal";
import { serviceRoute } from "./service";

const trail = .029;

// A turn takes the outside wheel much farther than the inside one. Measure
// each spindle track in world space and transport its heading through stops.
// Bake at simulation cadence to make a replay, a save and a normal walk agree.
function trace(u: number, v: number) {
  const cycle = 20 * 60;
  const angle = new Float32Array(cycle + 1), roll = new Float32Array(cycle + 1);
  function spindle(i: number) {
    const cart = serviceRoute(i / 60), c = Math.cos(cart.yaw), s = Math.sin(cart.yaw);
    return { x: cart.x + u * c + v * s, z: cart.z + v * c - u * s, yaw: cart.yaw };
  }
  // The tyre contact trails the vertical bearing. Only the component
  // along the tyre rolls it. Transverse travel swings the fork. Warm one
  // lap before storing the next, including the angle at the end of a stop.
  let a = spindle(0), swivel = 0, distance = 0;
  const path = new Float32Array(cycle + 1);
  for (let step = 1; step <= cycle * 2; step++) {
    const i = step > cycle ? step - cycle : step;
    const b = spindle(i), dx = b.x - a.x, dz = b.z - a.z;
    const heading = Math.atan2(-dz, dx);
    const arc = Math.hypot(dx, dz);
    let rolling = 0;
    for (let k = 0; k < 3; k++) {
      const turn = Math.sin(heading - swivel) * arc / (3 * trail);
      rolling += Math.cos(heading - swivel - .5 * turn) * arc / 3;
      swivel += turn;
    }
    if (step === cycle) angle[0] = swivel;
    if (step > cycle) {
      distance += Math.abs(rolling);
      path[i] = distance;
      angle[i] = swivel - b.yaw;
      roll[i] = roll[i - 1] - rolling / .098;
    }
    a = b;
  }
  // A ten-spoked hub repeats each tenth of a turn. Spread residual slip
  // over rolling distance only, preserving contact throughout every stop.
  const slip = roll[cycle] - Math.round(roll[cycle] * 10 / tau) * tau / 10;
  for (let i = 1; i <= cycle; i++) roll[i] -= slip * path[i] / Math.max(distance, .001);
  return (pivot: T.Group, wheel: T.Group, t: number) => {
    const sample = (t % 20) * 60, k = Math.min(cycle - 1, Math.floor(sample));
    pivot.rotation.y = T.MathUtils.lerp(angle[k], angle[k + 1], sample - k);
    wheel.rotation.z = T.MathUtils.lerp(roll[k], roll[k + 1], sample - k);
  };
}

export function castor(carriage: T.Group, s: Surfaces, u: number, v: number) {
  const pivot = new T.Group(), wheel = new T.Group();
  pivot.position.set(u, 0, v);
  pivot.name = "Castor · ball race";
  carriage.add(pivot);
  wheel.position.set(-trail, .098, 0);
  wheel.userData.worldContact = true;
  pivot.add(wheel);
  const fork = new Bench(), rim = new Bench();
  fork.lathe(s.brass, 0, 0, 0, [[.033,.176],[.042,.18],[.043,.188],[.028,.195],[.029,.212],[.051,.217]]);
  fork.ring(s.edge, 0, .187, 0, .042, .042, .004, true);
  for (const side of both) {
    const z = side * .038;
    fork.bend(s.brass, [[-trail,.103,z],[-.017,.15,z],[0,.186,z],[0,.196,0]], .014, 14, 8);
    fork.oval(s.nickel, -trail, .099, z, .021, .023, .013, 0, 12);
    rim.ring(s.edge, 0, 0, side * .012, .074, .074, .0058, false, tau, 0, 40);
    rim.ring(s.brass, 0, 0, side * .01, .063, .063, .005, false, tau, 0, 40);
  }
  rim.ring(s.black, 0, 0, 0, .083, .083, .015, false, tau, 0, 56);
  rim.ring(s.nickel, 0, 0, 0, .087, .087, .008, false, tau, 0, 56);
  for (let n = 0; n < 10; n++) {
    const a = n * pi / 5;
    rim.rod(s.brass, [0,0,0], [.066*Math.cos(a),.066*Math.sin(a),0], .008, .004);
    rim.oval(s.nickel, .055*Math.cos(a), .055*Math.sin(a), .005, .004, .004, .006, 0, 6);
  }
  rim.rod(s.edge, [0,0,-.055], [0,0,.055], .018, .018, 16);
  fork.finish(pivot, "Swivel yoke");
  rim.finish(wheel, "Vulcanised wheel");
  const guide = trace(u, v);
  return { pivot, trail, update(time: number) { guide(pivot, wheel, time); } };
}

// The lacquered box and silver share a sprung deck. A transient is driven
// by change in velocity at each spindle, with a short after-motion on the
// brass catches. The wheel centres remain fixed one radius off the floor.
export function suspension() {
  const n = 20 * 60, x = new Float32Array(n), z = new Float32Array(n);
  let dx = 0, dz = 0, roll = 0, pitch = 0, dr = 0, dp = 0;
  let previous = serviceRoute(0);
  for (let i = 1; i <= n * 2; i++) {
    const cart = serviceRoute(i / 60), c = Math.cos(cart.yaw), s = Math.sin(cart.yaw);
    const vx = 60 * (cart.x - previous.x), vz = 60 * (cart.z - previous.z);
    const ax = 60 * (vx - dx), az = 60 * (vz - dz);
    const t = i % n / 60 - 2.47;
    const latch = t >= 0 && t < .21 ? Math.sin(t * tau / .21) * 1.16 : 0;
    dr += (.31 * (ax * c - az * s) + latch - 191 * roll - 9.1 * dr) / 60;
    dp += (-.28 * (ax * s + az * c) - 226 * pitch - 10.8 * dp) / 60;
    roll += dr / 60;
    pitch += dp / 60;
    x[i % n] = .0085 * Math.tanh(pitch / .0085);
    z[i % n] = .009 * Math.tanh(roll / .009);
    previous = cart;
    dx = vx;
    dz = vz;
  }
  return (deck: T.Group, t: number) => {
    const k = (t % 20) * 60, from = Math.floor(k) % n, to = (from + 1) % n;
    deck.rotation.x = T.MathUtils.lerp(x[from], x[to], k - Math.floor(k));
    deck.rotation.z = T.MathUtils.lerp(z[from], z[to], k - Math.floor(k));
  };
}
