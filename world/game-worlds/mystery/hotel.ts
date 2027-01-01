import * as T from "three";
import { type Bounds, type Station } from "./hotel-atelier";
import { createFinishes } from "./hotel-finish";
import { ballroom } from "./hotel-ballroom";
import { kitchen } from "./hotel-pantry";
import { floorPolish } from "./hotel-polish";
import { air } from "./hotel-atmosphere";
import { harbour } from "./hotel-weather";
import { reception } from "./hotel-reception";

/** The hotel is an ordinary part of the shared scene. Both the player's lens
 * and the two reflection cameras traverse the same geometry and lighting. */
export function createHotel(scene: T.Scene) {
  const root = new T.Group();
  root.name = "Hôtel Pelagos";
  scene.add(root);
  const oldMap = scene.environment;
  const oldFog = scene.fog;
  const haze = new T.FogExp2(0x64574d,.0236);
  const intensity = scene.environmentIntensity;
  const finishes = createFinishes();
  scene.environment = finishes.environment;
  scene.environmentIntensity = .965;
  scene.fog = haze;
  const blockers: Bounds[] = [];
  const animate: Station[] = [];
  const freeHarbour = harbour(root, finishes, animate);
  ballroom(root, finishes, blockers, animate);
  const freePolish = floorPolish(root, finishes, animate);
  const freeSteam = kitchen(root, finishes, blockers, animate);
  const freeCandles = reception(root, finishes, blockers, animate);
  const freeAir = air(root, animate);
  function update(seconds: number, opening = 0) {
    for (const move of animate) move(seconds, opening);
  }
  update(0);
  return {
    blockers,
    update,
    dispose() {
      root.removeFromParent();
      if (scene.environment === finishes.environment) {
        scene.environment = oldMap;
        scene.environmentIntensity = intensity;
      }
      if (scene.fog === haze) scene.fog = oldFog;
      root.traverse(part => {
        if (part instanceof T.Mesh || part instanceof T.Line || part instanceof T.Points) part.geometry.dispose();
      });
      freePolish();
      freeCandles();
      freeAir();
      freeSteam();
      freeHarbour();
      finishes.dispose();
    },
  };
}
