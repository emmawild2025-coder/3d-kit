// film.act: pose everything for time t (a pure function of t). Timed off the 18 narration lines (0..17).
//  0 "Swallowed gum?"                       1 "This man just swallowed a piece by accident."
//  2 "Good news: ... seven years."          3 "It slides down his throat ..."
//  4 "Acid and churning muscle ..."         5 "But the rubbery gum base?"
//  6 "His body cannot break it down."       7 "No enzyme in his gut can digest it."
//  8 "So his stomach pushes it along ..."   9 "Into the small intestine, then the large intestine."
// 10 "Water gets pulled out ..."           11 "The whole trip ... a few days."
// 12 "The only real danger ..."            13 "In rare cases ... block the gut."
// 14 "But one piece by accident?"          15 "His body handles it easily."
// 16 "It comes out mostly unchanged."      17 "Seven years? Not even close."
import { manPose, HAND, HPn, rel } from '../cast.js';
import { V } from './util.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;

export function buildAct(bundle, api) {
  const { man, esoph, stomach, acid, small, large, drops, bend, stomachG, gutG, bendG, gum, gumCoat, pile, enzymes, sugar } = bundle;
  const { at } = api;

  const kOf = (i, t, a = 0, b = 1) => seg(t, at(i, a), at(i, b));
  const esoC = esoph.userData.curve, smC = small.userData.curve, lgC = large.userData.curve, bdC = bend.userData.curve;
  const stomachCentre = () => stomachG.localToWorld(V(0, -0.52, 0.18));

  return function act(t) {
    // ---------- stages
    const onMan = t < at(3) || t >= at(17);
    const stStomach = t >= at(3) - 0.35 && t < at(8);       // throat + stomach: lines 3..7
    const stEnz = t >= at(5) - 0.2 && t < at(8);            // enzyme beat: lines 5..7
    const stGut = t >= at(8) - 0.3 && t < at(12);           // intestines: lines 8..11
    const stBend = t >= at(12) - 0.3 && t < at(14);         // blockage: lines 12..13
    const stExit = t >= at(14) - 0.3 && t < at(17);         // ride out: lines 14..16

    // ---------- the man: surprised gulp (0-1), belly zoom (2), relaxed shrug + smile (17)
    if (man) {
      man.root.visible = onMan;
      if (onMan) {
        const end = t >= at(17);
        let P;
        if (!end) {
        const gulp = kOf(0, t, 0.45, 0.8);
        const worry = kOf(1, t, 0, 0.5);
        P = {
          sit: 0, at: [0, 0], lean: lerp(0.02, 0.10, worry), headPitch: lerp(0.05, 0.28, worry),
          mouth: lerp(lerp(0.30, 0.06, smooth(gulp)), 0.10, worry * 0.5),
          gaze: [0, lerp(-0.05, 0.32, worry)],
        };
        const handUp = smooth(gulp) * (1 - smooth(seg(t, at(0, 0.85), at(1, 0.35))));
        P.hands = () => [
          HPn({ p: rel(P, lerp(-0.25, -0.10, handUp), lerp(-0.13, 0.10, handUp), lerp(0.03, 0.16, handUp)), r: [lerp(0.9, -0.5, handUp), 0, lerp(-0.2, 0.3, handUp)], ...HAND.relaxed }, 0),
          HPn({ p: rel(P, 0.25, -0.13, 0.03), r: [0.9, 0, 0.2], ...HAND.relaxed }, 1),
        ];
        } else {
        const k = smooth(seg(t, at(17), at(17, 0.5)));
        P = {
          sit: 0, at: [0, 0], lean: -0.02 * k, headPitch: lerp(0.05, -0.06, k),
          headYaw: 0.08 * Math.sin(t * 1.2), gaze: [0.05, 0.1], mouth: lerp(0.05, 0.22, k),
        };
        P.hands = () => [
          HPn({ p: rel(P, -0.34, -0.02 + 0.02 * Math.sin(t * 3), 0.10), r: [-0.5, 0, 1.15], ...HAND.open, spread: 0.25 }, 0),
          HPn({ p: rel(P, 0.34, -0.02 + 0.02 * Math.cos(t * 3), 0.10), r: [-0.5, 0, -1.15], ...HAND.open, spread: 0.25 }, 1),
        ];
        }
        manPose(man, t, P);
      }
    }

    // ---------- throat + stomach (lines 3-4): gum slides down, splashes into the acid, walls churn, sugar melts
    stomachG.visible = stStomach;
    gumCoat.scale.setScalar(1);
    sugar.visible = false;
    if (stStomach) {
      const slide = smooth(kOf(3, t, 0.1, 0.75));
      const landed = t >= at(3, 0.78);
      if (!landed) {
        const p = esoC.getPointAt(Math.min(0.999, slide));
        const w = stomachG.localToWorld(p.clone());
        gum.position.set(w.x, w.y, w.z);
        gum.rotation.set(slide * 4, slide * 5, slide * 2);
      } else {
        const gp = stomachCentre();
        gum.position.set(gp.x + 0.03 * Math.sin(t * 5.1), gp.y + 0.02 * Math.abs(Math.sin(t * 4.2)), gp.z + 0.02 * Math.cos(t * 3.7));
        gum.rotation.set(t * 2.1, t * 1.6, t * 1.2);
      }
      // splash ring when it lands
      const splash = kOf(3, t, 0.78, 0.95) * (1 - kOf(4, t, 0, 0.2));
      acid.scale.set(1.15 + splash * 0.25, 0.55 + splash * 0.18, 0.8 + splash * 0.2);
      // line 4: churning walls, bubbling acid, sugar coating dissolves
      const churn = kOf(4, t, 0.05, 1);
      stomach.scale.setScalar(1 + 0.04 * Math.sin(t * 9) * churn);
      stomach.rotation.z = 0.03 * Math.sin(t * 6.5) * churn;
      acid.position.y = -0.05 + 0.012 * Math.sin(t * 7.3);
      gumCoat.scale.setScalar(Math.max(0.08, 1 - churn * 0.92));
      if (churn > 0.02 && churn < 0.95) {
        sugar.visible = true;
        const gp = stomachCentre();
        sugar.position.set(gp.x + 0.05 * Math.sin(churn * 9 + 1), gp.y + 0.03 + 0.06 * churn, gp.z + 0.04 * Math.cos(churn * 7));
        sugar.material.opacity = 0.7 * (1 - churn);
      }
    }

    // ---------- enzyme beat (lines 5-7): intact rubbery gum bounces off the glowing particles
    enzymes.group.visible = stEnz;
    if (stEnz) {
      const gp = stomachCentre();
      const bounce = Math.abs(Math.sin((t - at(5)) * 3.2));
      gum.position.set(gp.x, gp.y - 0.02 + bounce * 0.035, gp.z);
      gum.rotation.set(t * 1.8, t * 1.3, t * 0.9);
      gumCoat.scale.setScalar(0.08);
      enzymes.update(t);
      enzymeShake(gum, t);
    }

    // ---------- peristalsis (lines 8-9): wave after wave through small intestine, then large
    gutG.visible = stGut || stExit;
    if (stGut) {
      const push = smooth(seg(t, at(8, 0.15), at(9, 0.55)));
      const p = smC.getPointAt(Math.min(0.999, push));
      const w = gutG.localToWorld(p.clone());
      gum.position.set(w.x, w.y, w.z);
      gum.rotation.set(t * 2.4, t * 1.9, t * 1.1);
      gutG.scale.setScalar(1 + 0.015 * Math.sin(t * 5.5));
      const intoLg = smooth(seg(t, at(9, 0.6), at(10, 0.3)));
      if (intoLg > 0.001) {
        const p2 = lgC.getPointAt(Math.min(0.999, intoLg * 0.4));
        const w2 = gutG.localToWorld(p2.clone());
        gum.position.set(w2.x, w2.y, w2.z);
      }
      drops.userData.setFlow(t, 0.12);
    }

    // ---------- water pulled out, packed with waste (lines 10-11)
    if (t >= at(10) - 0.3 && t < at(12)) {
      const pack = smooth(seg(t, at(10, 0.3), at(11, 0.6)));
      const p2 = lgC.getPointAt(Math.min(0.999, 0.4 + pack * 0.3));
      const w2 = gutG.localToWorld(p2.clone());
      gum.position.set(w2.x, w2.y - 0.01, w2.z);
      gum.rotation.set(t * 1.2, t, t * 0.6);
      drops.userData.setFlow(t, 0.22);
    }

    // ---------- blockage bend (lines 12-13): 6 pieces pile up and clump
    bendG.visible = stBend;
    if (stBend) {
      pile.children.forEach((g, i) => {
        const arrive = smooth(seg(t, at(12, 0.1 + i * 0.08), at(12, 0.5 + i * 0.08)));
        const start = bdC.getPointAt(0.15);
        const mid = bdC.getPointAt(0.5);
        const j = 0.03;
        const tx = mid.x + Math.sin(i * 2.4) * j, ty = mid.y + Math.cos(i * 1.9) * j * 0.7, tz = mid.z + Math.sin(i * 3.3) * j;
        g.position.set(lerp(start.x, tx, arrive), lerp(start.y, ty, arrive), lerp(start.z, tz, arrive));
        g.rotation.set(t * (0.8 + i * 0.1), t * (0.6 + i * 0.13), i);
        g.visible = arrive > 0.01;
      });
      const clump = smooth(seg(t, at(13, 0.2), at(13, 0.7)));
      bend.scale.set(1 - 0.08 * clump, 1, 1 - 0.08 * clump);
    }

    // ---------- single piece rides out intact (lines 14-16)
    if (stExit) {
      const ride = smooth(seg(t, at(14, 0.1), at(16, 0.7)));
      const p2 = lgC.getPointAt(Math.min(0.999, 0.45 + ride * 0.5));
      const w2 = gutG.localToWorld(p2.clone());
      gum.position.set(w2.x, w2.y, w2.z);
      gum.rotation.set(t * 1.4, t * 1.1, t * 0.5);
      gumCoat.scale.setScalar(0.08);
      drops.userData.setFlow(t, 0.15);
    }

    // ---------- gum visibility: only while we are inside the body
    const inBody = stStomach || stGut || stBend || stExit;
    gum.visible = inBody;
    pile.visible = stBend;
    if (!stEnz) enzymes.group.visible = false;
  };
}

// the rubbery gum is untouched: a tiny resilient shudder when enzyme particles hit it
function enzymeShake(gum, t) {
  gum.position.x += 0.002 * Math.sin(t * 21);
  gum.position.z += 0.002 * Math.cos(t * 17);
}
