// Shots (camera from/to in world space) + word-highlighted captions.
// Each shot's {line} can be fractional (e.g. 3.5 = halfway through line 3); main.js resolves them to audio times.
// Line map (0..17) is in act.js.

export const CAPTIONS = [
  { line: 0, text: 'Swallowed gum?' },
  { line: 0.5, text: 'This man just swallowed a piece by accident.' },
  { line: 2, text: 'Good news: it does not' },
  { line: 2.5, text: 'stay inside him for seven years.' },
  { line: 3, text: 'It slides down his throat' },
  { line: 3.6, text: 'and drops into his stomach.' },
  { line: 4, text: 'Acid and churning muscle' },
  { line: 4.4, text: 'melt the sugar and flavor in minutes.' },
  { line: 5, text: 'But the rubbery gum base?' },
  { line: 6, text: 'His body cannot break it down.' },
  { line: 7, text: 'No enzyme in his gut can digest it.' },
  { line: 8, text: 'So his stomach pushes it along,' },
  { line: 8.5, text: 'wave after wave.' },
  { line: 9, text: 'Into the small intestine,' },
  { line: 9.6, text: 'then the large intestine.' },
  { line: 10, text: 'Water gets pulled out,' },
  { line: 10.6, text: 'and the gum is packed in with waste.' },
  { line: 11, text: 'The whole trip usually takes' },
  { line: 11.6, text: 'just a few days.' },
  { line: 12, text: 'The only real danger:' },
  { line: 12.5, text: 'swallowing lots of gum, again and again.' },
  { line: 13, text: 'In rare cases, it can clump' },
  { line: 13.6, text: 'together and block the gut.' },
  { line: 14, text: 'But one piece by accident?' },
  { line: 14.5, text: 'His body handles it easily.' },
  { line: 16, text: 'It comes out mostly unchanged.' },
  { line: 17, text: 'Seven years?' },
  { line: 17.5, text: 'Not even close.' },
];

export const LABELS = [
  { line: 5, text: 'NO ENZYMES', until: 8 },
  { line: 11, text: 'FEW DAYS', until: 12 },
  { line: 13, text: 'RARE BLOCKAGE', until: 14 },
  { line: 17.5, text: 'NOT EVEN CLOSE', until: 99 },
];

export const SHOTS = [
  // 0-1: close-up on the man gulping
  { line: 0, from: { pos: [0.35, 1.62, 1.05], look: [0, 1.5, 0.1] }, to: { pos: [0.30, 1.55, 0.92], look: [0, 1.48, 0.1] } },
  { line: 1, from: { pos: [0.42, 1.50, 0.85], look: [0, 1.42, 0.15] }, to: { pos: [0.10, 1.30, 0.95], look: [0, 1.15, 0.2] } },
  // 2: zoom toward his belly (cutaway comes on line 3)
  { line: 2, from: { pos: [0.55, 1.30, 0.80], look: [0, 1.15, 0.2] }, to: { pos: [0.25, 1.10, 0.70], look: [0, 1.08, 0.2] } },
  // 3-7: throat/stomach station (x=40)
  { line: 3, from: { pos: [40, 30.35, 0.75], look: [40, 30, 0] }, to: { pos: [40.2, 29.95, 0.55], look: [40, 29.9, 0] } },
  { line: 4, from: { pos: [40.3, 29.9, 0.5], look: [40, 29.85, 0] }, to: { pos: [40.15, 29.9, 0.62], look: [40, 29.9, 0] } },
  { line: 5, from: { pos: [40.15, 29.9, 0.62], look: [40, 29.9, 0] }, to: { pos: [40.35, 29.85, 0.5], look: [40, 29.85, 0] } },
  { line: 6, from: { pos: [40.35, 29.85, 0.5], look: [40, 29.85, 0] }, to: { pos: [40.1, 29.95, 0.6], look: [40, 29.9, 0] } },
  { line: 7, from: { pos: [40.1, 29.95, 0.6], look: [40, 29.9, 0] }, to: { pos: [40.25, 29.9, 0.55], look: [40, 29.9, 0] } },
  // 8-11: gut station (x=80)
  { line: 8, from: { pos: [80, 30.3, 0.8], look: [80, 30, 0] }, to: { pos: [80.2, 30.05, 0.6], look: [80, 30, 0] } },
  { line: 9, from: { pos: [80.2, 30.05, 0.6], look: [80, 30, 0] }, to: { pos: [80.35, 30.1, 0.5], look: [80, 30.05, 0] } },
  { line: 10, from: { pos: [80.35, 30.1, 0.5], look: [80, 30.05, 0] }, to: { pos: [80.15, 29.95, 0.65], look: [80, 30, 0] } },
  { line: 11, from: { pos: [80.15, 29.95, 0.65], look: [80, 30, 0] }, to: { pos: [80.3, 30.0, 0.55], look: [80, 30, 0] } },
  // 12-13: blockage bend station (x=120)
  { line: 12, from: { pos: [120, 30.3, 0.8], look: [120, 30, 0] }, to: { pos: [120.2, 30.05, 0.55], look: [120, 30, 0] } },
  { line: 13, from: { pos: [120.2, 30.05, 0.55], look: [120, 30, 0] }, to: { pos: [120.3, 29.95, 0.5], look: [120, 30, 0] } },
  // 14-16: back to gut station for the exit ride
  { line: 14, from: { pos: [80, 30.3, 0.8], look: [80, 30, 0] }, to: { pos: [80.25, 30.0, 0.55], look: [80, 30, 0] } },
  { line: 16, from: { pos: [80.25, 30.0, 0.55], look: [80, 30, 0] }, to: { pos: [80.15, 30.0, 0.6], look: [80, 30, 0] } },
  // 17: back to the man for the shrug
  { line: 17, from: { pos: [0.4, 1.55, 0.95], look: [0, 1.45, 0.1] }, to: { pos: [0.32, 1.5, 0.85], look: [0, 1.42, 0.1] } },
];
