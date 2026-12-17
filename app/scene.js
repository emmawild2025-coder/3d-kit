// Build the 3D world: studio look (from the kit), the man, and the digestive-tract cutaway stations.
import * as THREE from 'three';
import { loadMan, manPose } from '../cast.js';
import { makeVessel, makeFlow, membrane, lumpGeo } from '../anatomy.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildStudio(scene) {
  scene.fog = new THREE.Fog(new THREE.Color('#6db3ca'), 2.2, 7.5);
  scene.add(new THREE.HemisphereLight(0xf4fbff, 0x9a8478, 0.8));
  const sun = new THREE.DirectionalLight(0xffe8d0, 2.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.006;
  Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 12 });
  scene.add(sun, sun.target);
  const sky = new THREE.DirectionalLight(0xdff2ff, 0.85);
  sky.castShadow = true;
  sky.shadow.mapSize.set(1024, 1024);
  sky.shadow.bias = -0.0005; sky.shadow.normalBias = 0.008;
  Object.assign(sky.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 12 });
  scene.add(sky, sky.target);
  const floorSh = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.16, color: 0x0a4a66 }));
  floorSh.rotation.x = -Math.PI / 2;
  floorSh.position.y = 0.001;
  floorSh.receiveShadow = true;
  scene.add(floorSh);
  return { sun, sky, floorSh };
}

// gradient dome for the blue backdrop look + reflection environment
export function buildBackdrop(scene, renderer) {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 48, 24),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false })
  );
  const p = dome.geometry.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const lo = new THREE.Color('#a9d4e4'), hi = new THREE.Color('#4a9cb8');
  const tc = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 40;
    tc.copy(lo).lerp(hi, THREE.MathUtils.smoothstep(y, -0.2, 0.9));
    colors.set([tc.r, tc.g, tc.b], i * 3);
  }
  dome.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  dome.material.vertexColors = true;
  scene.add(dome);

  // PMREM environment: dome + softboxes, captured once for reflections
  const envG = new THREE.Group();
  const eb = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide, fog: false });
  const dome2 = new THREE.Mesh(new THREE.SphereGeometry(14, 48, 24), eb('#ffffff'));
  envG.add(dome2);
  const p2 = dome2.geometry.attributes.position;
  const c2 = new Float32Array(p2.count * 3);
  const lo2 = new THREE.Color('#5fb1c6'), hi2 = new THREE.Color('#b4dbe6'), fl2 = new THREE.Color('#4e9db3');
  for (let i = 0; i < p2.count; i++) {
    const y = p2.getY(i) / 14;
    tc.copy(y < 0 ? fl2 : lo2).lerp(y < 0 ? lo2 : hi2, y < 0 ? 1 + y : Math.pow(y, 0.7));
    c2.set([tc.r, tc.g, tc.b], i * 3);
  }
  dome2.geometry.setAttribute('color', new THREE.BufferAttribute(c2, 3));
  dome2.material.vertexColors = true;
  const box = (w, h, pos, k, col = '#fff7ee') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), eb(col, k));
    m.position.set(...pos);
    m.lookAt(0.2, 0.9, -0.1);
    envG.add(m);
  };
  box(6, 5, [-3.2, 7.5, 4.6], 3.0);
  box(3.5, 3, [4.5, 6.5, -2.5], 1.5, '#eaf6ff');
  const es = new THREE.Scene();
  es.add(envG);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(es, 0.01).texture;
  scene.environmentIntensity = 0.6;
  es.remove(envG);
}

// gum piece: squishy pink blob
export function makeGum(color = '#ff7fb2') {
  const geo = lumpGeo(0.028, 0.22, 3, 3, 2.5);
  geo.scale(1.5, 0.55, 1.0);
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color), roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.3,
    sheen: 0.4, sheenColor: new THREE.Color('#ffc7dd'), envMapIntensity: 0.8,
  }));
  m.castShadow = true;
  return m;
}

// glowing enzyme particles: small, semi-transparent (opacity 0.5) so there is no glare
export function makeEnzymes(n = 60, r = 0.008, color = '#9fe86e') {
  const geo = new THREE.SphereGeometry(r, 10, 8);
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color), transparent: true, opacity: 0.5,
    blending: THREE.NormalBlending, depthWrite: false,
  });
  const im = new THREE.InstancedMesh(geo, mat, n);
  im.frustumCulled = false;
  const seeds = [];
  for (let i = 0; i < n; i++) seeds.push([Math.random(), Math.random(), Math.random()]);
  return { im, seeds };
}

export async function buildScene(renderer) {
  const scene = new THREE.Scene();
  buildStudio(scene);
  buildBackdrop(scene, renderer);

  // ---- the man (standing, facing +z). If manA.glb fails, the film continues without him.
  let man = null;
  try {
    man = await loadMan({ scene, people: [] }, 'A', { shirt: '#b8322a' });
    manPose(man, 0, { sit: 0, at: [0, 0], yaw: 0, lean: 0.02, headPitch: 0.05 });
  } catch (e) { console.warn('[gum] manA.glb failed to load:', e); }

  // ---- body-interior stations, far from the set (like the kit's film.station(i))
  const station = (i) => V(40 * (i + 1), 30, 0);

  // station 0: throat + stomach
  const st0 = station(0);
  const stomachG = new THREE.Group();
  stomachG.position.copy(st0);
  scene.add(stomachG);

  // esophagus tube curving down into the stomach
  const esoPts = [];
  for (let i = 0; i <= 24; i++) {
    const k = i / 24;
    esoPts.push([0.18 * Math.sin(k * 1.7), 0.55 - 0.95 * k, 0.10 * (1 - k) * Math.cos(k * 2.2)]);
  }
  const esoph = makeVessel(esoPts, 0.045, '#d8a3a6');
  esoph.material = membrane('#e0b0b4', 0.55);
  stomachG.add(esoph);

  // stomach body: lumpy blob with a see-through front wall
  const stomach = new THREE.Group();
  const bodyGeo = lumpGeo(0.16, 0.14, 7, 5, 2.2);
  bodyGeo.scale(1.25, 0.9, 0.85);
  const bodyMesh = new THREE.Mesh(bodyGeo, membrane('#e8a48c', 0.55));
  stomach.add(bodyMesh);
  // acid pool inside the stomach
  const acidMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#cfe86e'), transparent: true, opacity: 0.45, roughness: 0.2, clearcoat: 0.8, envMapIntensity: 1.2, depthWrite: false });
  const acid = new THREE.Mesh(lumpGeo(0.12, 0.1, 4, 4, 2.0), acidMat);
  acid.scale.set(1.15, 0.55, 0.8);
  acid.position.set(0, -0.05, 0.02);
  stomach.add(acid);
  stomach.position.set(0, -0.5, 0.15);
  stomachG.add(stomach);

  // station 1: small + large intestine
  const st1 = station(1);
  const gutG = new THREE.Group();
  gutG.position.copy(st1);
  scene.add(gutG);

  // winding small intestine (narrow tube)
  const siPts = [];
  for (let i = 0; i <= 60; i++) {
    const k = i / 60;
    siPts.push([-0.45 + 0.9 * k, 0.10 * Math.sin(k * 17), 0.07 * Math.cos(k * 13)]);
  }
  const small = makeVessel(siPts, 0.05, '#cc9ea2');
  small.material = membrane('#dba8ab', 0.55);
  gutG.add(small);

  // wider large intestine: an upside-down U frame around the small one
  const liPts = [];
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    // up the left side, across the top, down the right side
    let x, y, z;
    if (k < 0.3) { const u = k / 0.3; x = -0.55; y = -0.35 + 0.75 * u; z = 0.10 * Math.sin(u * 3); }
    else if (k < 0.72) { const u = (k - 0.3) / 0.42; x = -0.55 + 1.1 * u; y = 0.40 + 0.03 * Math.sin(u * 9); z = 0.10 * Math.sin(u * 5) * (1 - u * 0.4); }
    else { const u = (k - 0.72) / 0.28; x = 0.55; y = 0.40 - 0.85 * u; z = 0.10 * Math.sin(u * 3 + 1); }
    liPts.push([x, y, z]);
  }
  const large = makeVessel(liPts, 0.085, '#c8999c');
  large.material = membrane('#d4a0a4', 0.55);
  gutG.add(large);

  // blue water droplets drifting through the large intestine wall
  const drops = makeFlow(large, { count: 14, r: 0.018, color: '#8fd0ee' });
  gutG.add(drops);

  // station 2: blockage bend — a narrow U-bend where lots of gum clumps
  const st2 = station(2);
  const bendG = new THREE.Group();
  bendG.position.copy(st2);
  scene.add(bendG);
  const bendPts = [];
  for (let i = 0; i <= 30; i++) {
    const k = i / 30;
    bendPts.push([-0.4 + 0.8 * k, 0.16 * Math.sin(k * Math.PI), 0.06 * Math.cos(k * 5)]);
  }
  const bend = makeVessel(bendPts, 0.055, '#cc9ea2');
  bend.material = membrane('#dba8ab', 0.55);
  bendG.add(bend);

  return { scene, man, stomachG, stomach, esoph, acid, gutG, small, large, drops, bendG, bend, stations: { st0, st1, st2 } };
}
