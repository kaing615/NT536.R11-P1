import * as THREE from "three";

export function boxMesh(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  shadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  if (shadow) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  return m;
}

export function buildDesk(
  w: number,
  d: number,
  h: number,
  woodTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.65,
    metalness: 0.08,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x1c282d,
    roughness: 0.55,
    metalness: 0.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x4c4034, roughness: 0.7 });

  const top = boxMesh(w, 0.06, d, topMat);
  top.position.y = h - 0.03;
  g.add(top);

  const apron = boxMesh(w - 0.14, 0.32, 0.04, trimMat);
  apron.position.set(0, h - 0.2, -d / 2 + 0.08);
  g.add(apron);

  const legPositions = [
    [-w / 2 + 0.06, -d / 2 + 0.06],
    [w / 2 - 0.06, -d / 2 + 0.06],
    [-w / 2 + 0.06, d / 2 - 0.06],
    [w / 2 - 0.06, d / 2 - 0.06],
  ];
  for (const [lx, lz] of legPositions) {
    const leg = boxMesh(0.06, h - 0.06, 0.06, legMat);
    leg.position.set(lx, (h - 0.06) / 2, lz);
    g.add(leg);
  }

  const drawers = boxMesh(0.42, h - 0.14, d - 0.12, legMat);
  drawers.position.set(w / 2 - 0.27, (h - 0.14) / 2, 0);
  g.add(drawers);

  return g;
}

export function buildDeskLamp(): {
  group: THREE.Group;
  light: THREE.SpotLight;
  bulbMat: THREE.MeshStandardMaterial;
  cone: THREE.Mesh;
} {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x263f40,
    roughness: 0.4,
    metalness: 0.5,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc2a16b,
    roughness: 0.35,
    metalness: 0.7,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xffc768,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.03, 18), metalMat);
  base.position.y = 0.015;
  base.castShadow = true;
  group.add(base);

  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.28, 10), brassMat);
  arm1.position.set(-0.02, 0.15, 0);
  arm1.rotation.z = 0.22;
  group.add(arm1);

  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.24, 10), brassMat);
  arm2.position.set(0.02, 0.34, 0.04);
  arm2.rotation.z = -0.35;
  arm2.rotation.x = 0.25;
  group.add(arm2);

  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.14, 18, 1, true), metalMat);
  shade.position.set(0.08, 0.42, 0.09);
  shade.rotation.x = 0.32;
  shade.rotation.z = -0.18;
  shade.castShadow = true;
  group.add(shade);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), bulbMat);
  bulb.position.set(0.08, 0.38, 0.09);
  group.add(bulb);

  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffd78c,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.72, 18, 1, true), coneMat);
  cone.position.set(0.12, 0.06, 0.14);
  group.add(cone);

  const light = new THREE.SpotLight(0xffcf80, 3.6, 5.5, Math.PI / 3.1, 0.6, 1.4);
  light.position.set(0.08, 0.41, 0.09);
  light.target.position.set(0.02, 0, 0.16);
  light.castShadow = true;
  light.shadow.mapSize.set(512, 512);
  light.shadow.bias = -0.002;
  group.add(light, light.target);

  return { group, light, bulbMat, cone };
}

export function buildDeskPhone(lcdTex: THREE.Texture): {
  group: THREE.Group;
  ringHalo: THREE.Mesh;
  ledMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b4846, roughness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x182529, roughness: 0.45 });
  const keyMat = new THREE.MeshStandardMaterial({ color: 0xc8c7b8, roughness: 0.5 });

  const base = boxMesh(0.28, 0.06, 0.24, bodyMat);
  base.position.y = 0.03;
  group.add(base);

  const slope = boxMesh(0.26, 0.05, 0.2, bodyMat);
  slope.position.set(0, 0.075, -0.01);
  slope.rotation.x = 0.22;
  group.add(slope);

  // Handset cradle on left
  const handset = boxMesh(0.065, 0.045, 0.22, darkMat);
  handset.position.set(-0.085, 0.11, 0);
  group.add(handset);

  // LCD Screen
  const lcd = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.052),
    new THREE.MeshBasicMaterial({ map: lcdTex }),
  );
  lcd.position.set(0.045, 0.105, -0.055);
  lcd.rotation.x = -Math.PI / 2 + 0.22;
  group.add(lcd);

  // 12 keypad nubs
  for (let i = 0; i < 12; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const k = boxMesh(0.028, 0.012, 0.022, keyMat, false);
    k.position.set(0.005 + col * 0.04, 0.095 - row * 0.006, 0.005 + row * 0.03);
    group.add(k);
  }

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x6dffb0,
    emissive: 0x6dffb0,
    emissiveIntensity: 1.4,
  });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), ledMat);
  led.position.set(0.115, 0.11, -0.065);
  group.add(led);

  const ringHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.01, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xffcf75, transparent: true, opacity: 0 }),
  );
  ringHalo.rotation.x = Math.PI / 2;
  ringHalo.position.y = 0.14;
  group.add(ringHalo);

  return { group, ringHalo, ledMat };
}

export function buildKeyboard(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x26343a, roughness: 0.6 });
  const keyMat = new THREE.MeshStandardMaterial({ color: 0xaab1a0, roughness: 0.5 });
  const plate = boxMesh(0.44, 0.024, 0.15, baseMat);
  plate.position.y = 0.012;
  plate.rotation.x = 0.08;
  g.add(plate);
  const keys = boxMesh(0.4, 0.014, 0.11, keyMat, false);
  keys.position.set(0, 0.026, 0);
  keys.rotation.x = 0.08;
  g.add(keys);
  return g;
}

export function buildCoffeeMug(): { group: THREE.Group; steamMeshes: THREE.Mesh[] } {
  const group = new THREE.Group();
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xc2ab82, roughness: 0.4 });
  const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x221710, roughness: 0.2 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.105, 16), mugMat);
  body.position.y = 0.052;
  body.castShadow = true;
  group.add(body);

  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 14), coffeeMat);
  liquid.position.y = 0.098;
  group.add(liquid);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 14, Math.PI), mugMat);
  handle.position.set(0.042, 0.054, 0);
  handle.rotation.z = -Math.PI / 2;
  group.add(handle);

  const steamMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf4efe4, transparent: true, opacity: 0 }),
    );
    s.position.set((i - 1) * 0.014, 0.13 + i * 0.04, 0);
    group.add(s);
    steamMeshes.push(s);
  }

  return { group, steamMeshes };
}

export function buildPhotoFrame(photoTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x202c30, roughness: 0.55 });
  const frame = boxMesh(0.2, 0.24, 0.02, frameMat);
  frame.position.y = 0.12;
  frame.rotation.x = -0.18;
  g.add(frame);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.19),
    new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.5 }),
  );
  face.position.set(0, 0.122, 0.012);
  face.rotation.x = -0.18;
  g.add(face);
  return g;
}

export function buildPaperScrap(): THREE.Group {
  const g = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xe8ddc4,
    emissive: 0xdfb779,
    emissiveIntensity: 0.18,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.004, 0.18), paperMat);
  sheet.castShadow = true;
  g.add(sheet);

  const inkMat = new THREE.MeshBasicMaterial({ color: 0x3b352e });
  for (let i = 0; i < 3; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.005, 0.009), inkMat);
    line.position.set(-0.01, 0.002, -0.04 + i * 0.036);
    g.add(line);
  }
  return g;
}

export function buildSwivelChair(): { group: THREE.Group; seatPivot: THREE.Group } {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1a262c, metalness: 0.5, roughness: 0.4 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: 0x2c4248, roughness: 0.85 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.42, 12), metalMat);
  post.position.y = 0.24;
  group.add(post);

  for (let i = 0; i < 5; i++) {
    const leg = boxMesh(0.04, 0.03, 0.3, metalMat);
    const a = (i / 5) * Math.PI * 2;
    leg.position.set(Math.sin(a) * 0.16, 0.04, Math.cos(a) * 0.16);
    leg.rotation.y = a;
    group.add(leg);
  }

  const seatPivot = new THREE.Group();
  seatPivot.position.y = 0.46;
  const seat = boxMesh(0.48, 0.07, 0.46, fabricMat);
  seatPivot.add(seat);

  const back = boxMesh(0.44, 0.48, 0.07, fabricMat);
  back.position.set(0, 0.28, 0.21);
  back.rotation.x = 0.1;
  seatPivot.add(back);

  group.add(seatPivot);
  return { group, seatPivot };
}

export function buildPottedPlant(): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0x997152, roughness: 0.75 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3f6e5c,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.34, 14), potMat);
  pot.position.y = 0.17;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 5), leafMat);
    const a = (i / 7) * Math.PI * 2;
    leaf.position.set(Math.sin(a) * 0.14, 0.46 + (i % 2) * 0.08, Math.cos(a) * 0.14);
    leaf.rotation.z = -Math.sin(a) * 0.62;
    leaf.rotation.x = Math.cos(a) * 0.62;
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

export function buildVenetianBlinds(
  w: number,
  h: number,
): { group: THREE.Group; setOpen: (open: boolean) => void } {
  const group = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({ color: 0x354d54, roughness: 0.45, metalness: 0.25 });
  const slatMat = new THREE.MeshStandardMaterial({ color: 0x415b63, roughness: 0.45, metalness: 0.15 });

  const rail = boxMesh(w - 0.04, 0.045, 0.055, railMat, false);
  rail.position.set(0, h / 2 - 0.025, 0);
  group.add(rail);

  const slats: THREE.Mesh[] = [];
  const count = 8;
  for (let i = 0; i < count; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.014, 0.036), slatMat);
    // Start half-raised near the top so night skyline and rain read clearly
    slat.position.set(0, h / 2 - 0.09 - i * 0.055, 0);
    slat.rotation.x = 0.28;
    group.add(slat);
    slats.push(slat);
  }
  const setOpen = (open: boolean) => {
    slats.forEach((s, idx) => {
      s.rotation.x = open ? 1.38 : 0.28;
      s.position.y = open
        ? h / 2 - 0.07 - idx * 0.024
        : h / 2 - 0.09 - idx * ((h * 0.56) / count);
    });
  };
  return { group, setOpen };
}

export function buildHingedDoor(
  w: number,
  h: number,
  signTex: THREE.Texture,
  openDir = 1,
): {
  group: THREE.Group;
  pivot: THREE.Group;
  ledMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x16242a, roughness: 0.6 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2c4248, roughness: 0.6 });
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xc2b699,
    metalness: 0.65,
    roughness: 0.35,
  });

  // Top & side jambs
  const topFrame = boxMesh(w + 0.14, 0.09, 0.18, frameMat);
  topFrame.position.set(0, h + 0.045, 0);
  const leftFrame = boxMesh(0.07, h, 0.18, frameMat);
  leftFrame.position.set(-w / 2 - 0.035, h / 2, 0);
  const rightFrame = boxMesh(0.07, h, 0.18, frameMat);
  rightFrame.position.set(w / 2 + 0.035, h / 2, 0);
  group.add(topFrame, leftFrame, rightFrame);

  // Overhead sign
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.17),
    new THREE.MeshBasicMaterial({ map: signTex }),
  );
  sign.position.set(0, h + 0.24, 0.05);
  group.add(sign);

  const signBack = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.17),
    new THREE.MeshBasicMaterial({ map: signTex }),
  );
  signBack.position.set(0, h + 0.24, -0.05);
  signBack.rotation.y = Math.PI;
  group.add(signBack);

  // Status LED on jamb
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xe25b55,
    emissive: 0xe25b55,
    emissiveIntensity: 1.6,
  });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), ledMat);
  led.position.set(w / 2 + 0.04, 1.35, 0.1);
  group.add(led);

  // Hinged door pivot at -w/2
  const pivot = new THREE.Group();
  pivot.position.set(-w / 2, 0, 0);
  const leaf = boxMesh(w, h, 0.06, leafMat);
  leaf.position.set(w / 2, h / 2, 0);
  pivot.add(leaf);

  const handleFront = boxMesh(0.14, 0.028, 0.06, handleMat, false);
  handleFront.position.set(w - 0.14, 1.05, 0.055);
  const handleBack = boxMesh(0.14, 0.028, 0.06, handleMat, false);
  handleBack.position.set(w - 0.14, 1.05, -0.055);
  pivot.add(handleFront, handleBack);

  group.add(pivot);
  void openDir;
  return { group, pivot, ledMat };
}

export function buildCctvWall(textures: THREE.Texture[]): THREE.Group {
  const g = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x16262d, roughness: 0.55 });
  const backing = boxMesh(2.2, 1.28, 0.14, housingMat);
  g.add(backing);

  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const mx = (col - 1) * 0.68;
    const my = (0.5 - row) * 0.56;
    const bezel = boxMesh(0.62, 0.48, 0.08, housingMat);
    bezel.position.set(mx, my, 0.07);
    g.add(bezel);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, 0.4),
      new THREE.MeshBasicMaterial({ map: textures[i] }),
    );
    screen.position.set(mx, my, 0.115);
    g.add(screen);
  }
  return g;
}

export function buildLockerBank(): { group: THREE.Group; locker3Pivot: THREE.Group } {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x35484c,
    roughness: 0.48,
    metalness: 0.35,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x132026, roughness: 0.7 });

  const body = boxMesh(0.62, 2.05, 1.38, steelMat);
  body.position.set(0, 1.025, 0);
  group.add(body);

  // Upper two doors static, bottom/rightmost door #3 hinged
  for (let i = 0; i < 2; i++) {
    const d = boxMesh(0.03, 1.92, 0.4, steelMat);
    d.position.set(-0.32, 1.02, -0.44 + i * 0.44);
    group.add(d);
  }

  const cavity = boxMesh(0.04, 1.85, 0.38, darkMat, false);
  cavity.position.set(-0.295, 1.02, 0.44);
  group.add(cavity);

  const locker3Pivot = new THREE.Group();
  locker3Pivot.position.set(-0.32, 1.02, 0.64);
  const door3 = boxMesh(0.03, 1.92, 0.4, steelMat);
  door3.position.set(0, 0, -0.2);
  locker3Pivot.add(door3);
  group.add(locker3Pivot);

  return { group, locker3Pivot };
}

export function buildArchiveShelves(): { group: THREE.Group; secretBox: THREE.Mesh } {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x263940, roughness: 0.6, metalness: 0.3 });
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x62706b, roughness: 0.65 });

  for (const x of [-0.9, 0.9]) {
    for (const z of [-0.22, 0.22]) {
      const post = boxMesh(0.05, 2.1, 0.05, frameMat);
      post.position.set(x, 1.05, z);
      group.add(post);
    }
  }
  for (let s = 0; s < 3; s++) {
    const y = 0.42 + s * 0.68;
    const plank = boxMesh(1.86, 0.04, 0.5, shelfMat);
    plank.position.set(0, y, 0);
    group.add(plank);

    for (let b = 0; b < 8; b++) {
      if (s === 2 && b < 3) continue;
      const binder = boxMesh(
        0.09,
        0.34,
        0.32,
        new THREE.MeshStandardMaterial({
          color: (s + b) % 3 === 0 ? 0xb6a17c : 0x5c6d69,
          roughness: 0.75,
        }),
      );
      binder.position.set(-0.74 + b * 0.2, y + 0.19, 0);
      group.add(binder);
    }
  }

  // Standout Red-Labeled Box 0711 (hs_secret_box)
  const secretBox = boxMesh(
    0.42,
    0.3,
    0.36,
    new THREE.MeshStandardMaterial({ color: 0xa1392c, emissive: 0x45120c, roughness: 0.6 }),
  );
  secretBox.position.set(-0.56, 0.42 + 2 * 0.68 + 0.17, 0.04);
  group.add(secretBox);

  return { group, secretBox };
}

export function buildCrtTerminal(tex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({ color: 0x596d69, roughness: 0.55 });
  const monitor = boxMesh(0.62, 0.5, 0.44, caseMat);
  monitor.position.set(0, 0.34, 0);
  g.add(monitor);

  const stand = boxMesh(0.24, 0.12, 0.22, caseMat);
  stand.position.set(0, 0.06, 0);
  g.add(stand);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.36),
    new THREE.MeshBasicMaterial({ map: tex }),
  );
  screen.position.set(0, 0.34, 0.225);
  g.add(screen);

  return g;
}

export function buildServerRack(): {
  group: THREE.Group;
  leds: THREE.MeshStandardMaterial[];
  cablesGroup: THREE.Group;
  noteMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x16282e, roughness: 0.5, metalness: 0.45 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x354b50, roughness: 0.5 });

  const cabinet = boxMesh(0.9, 2.1, 0.62, rackMat);
  cabinet.position.y = 1.05;
  group.add(cabinet);

  const leds: THREE.MeshStandardMaterial[] = [];
  for (let u = 0; u < 8; u++) {
    const y = 0.45 + u * 0.2;
    const blade = boxMesh(0.76, 0.14, 0.04, bladeMat, false);
    blade.position.set(0, y, 0.32);
    group.add(blade);
    for (let j = 0; j < 3; j++) {
      const lm = new THREE.MeshStandardMaterial({
        color: j === 0 ? 0xffd27a : 0x6dffb0,
        emissive: j === 0 ? 0xffd27a : 0x6dffb0,
        emissiveIntensity: 1.2,
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.02), lm);
      led.position.set(-0.28 + j * 0.06, y, 0.345);
      group.add(led);
      leds.push(lm);
    }
  }

  // Hanging 3D TubeGeometry cables
  const cablesGroup = new THREE.Group();
  const cableSpecs = [
    { color: 0xe8953a, pts: [[-0.1, 1.85, 0.35], [-0.25, 1.45, 0.42], [0.05, 1.05, 0.39], [-0.15, 0.65, 0.36]] },
    { color: 0x4eb4c4, pts: [[0.14, 1.85, 0.35], [0.28, 1.38, 0.44], [0.02, 0.92, 0.4], [0.18, 0.55, 0.36]] },
    { color: 0xe25b55, pts: [[0.02, 1.65, 0.35], [-0.18, 1.2, 0.41], [0.12, 0.8, 0.38]] },
  ];
  for (const spec of cableSpecs) {
    const curve = new THREE.CatmullRomCurve3(spec.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.016, 8, false),
      new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.45 }),
    );
    tube.castShadow = true;
    cablesGroup.add(tube);
  }
  group.add(cablesGroup);

  const noteMesh = boxMesh(
    0.22,
    0.32,
    0.01,
    new THREE.MeshStandardMaterial({ color: 0xe8ddc4, emissive: 0xdfb779, emissiveIntensity: 0.12 }),
    false,
  );
  noteMesh.position.set(0.58, 1.55, 0.28);
  group.add(noteMesh);

  return { group, leds, cablesGroup, noteMesh };
}

export function buildExitDoorAndKeypad(
  keypadTex: THREE.Texture,
  exitTex: THREE.Texture,
): {
  group: THREE.Group;
  tryLeds: THREE.MeshStandardMaterial[];
  keypadGroup: THREE.Group;
  doorMesh: THREE.Mesh;
  signMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x16252c, roughness: 0.55 });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x2c4248,
    roughness: 0.5,
    metalness: 0.3,
  });
  const barMat = new THREE.MeshStandardMaterial({ color: 0xc2b595, metalness: 0.7, roughness: 0.3 });

  const doorMesh = boxMesh(1.3, 2.35, 0.1, doorMat);
  doorMesh.position.set(0, 1.175, 0);
  group.add(doorMesh);

  const topFrame = boxMesh(1.5, 0.12, 0.2, frameMat);
  topFrame.position.set(0, 2.41, 0);
  const leftFrame = boxMesh(0.1, 2.35, 0.2, frameMat);
  leftFrame.position.set(-0.7, 1.175, 0);
  const rightFrame = boxMesh(0.1, 2.35, 0.2, frameMat);
  rightFrame.position.set(0.7, 1.175, 0);
  group.add(topFrame, leftFrame, rightFrame);

  const panicBar = boxMesh(0.96, 0.08, 0.09, barMat);
  panicBar.position.set(0, 1.08, 0.08);
  group.add(panicBar);

  const signMat = new THREE.MeshStandardMaterial({
    map: exitTex,
    emissive: 0xdfb779,
    emissiveMap: exitTex,
    emissiveIntensity: 0.7,
  });
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.08), signMat);
  signBox.position.set(0, 2.66, 0.06);
  group.add(signBox);

  // Wall Keypad to the right of the exit door
  const keypadGroup = new THREE.Group();
  keypadGroup.position.set(1.12, 1.35, 0.06);
  const kpBody = boxMesh(0.36, 0.54, 0.08, new THREE.MeshStandardMaterial({ color: 0x384d49, roughness: 0.5 }));
  keypadGroup.add(kpBody);

  const kpScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.12),
    new THREE.MeshBasicMaterial({ map: keypadTex }),
  );
  kpScreen.position.set(0, 0.14, 0.044);
  keypadGroup.add(kpScreen);

  const tryColors = [0x3d9a5a, 0xd4b13a, 0xe25b55];
  const tryLeds: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const lm = new THREE.MeshStandardMaterial({
      color: tryColors[i],
      emissive: tryColors[i],
      emissiveIntensity: 1.4,
    });
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), lm);
    dot.position.set(-0.08 + i * 0.08, 0.23, 0.044);
    keypadGroup.add(dot);
    tryLeds.push(lm);
  }

  for (let i = 0; i < 12; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const btn = boxMesh(
      0.065,
      0.05,
      0.02,
      new THREE.MeshStandardMaterial({ color: 0xa1ae98, roughness: 0.45 }),
      false,
    );
    btn.position.set(-0.08 + col * 0.08, 0.02 - row * 0.068, 0.045);
    keypadGroup.add(btn);
  }

  group.add(keypadGroup);
  return { group, tryLeds, keypadGroup, doorMesh, signMat };
}

export function buildCeilingTroffer(tintHex = 0xc5e6e8): THREE.Group {
  const g = new THREE.Group();
  const housing = boxMesh(
    1.15,
    0.05,
    0.38,
    new THREE.MeshStandardMaterial({ color: 0x203138, roughness: 0.6 }),
    false,
  );
  g.add(housing);

  const diffuser = new THREE.Mesh(
    new THREE.PlaneGeometry(1.04, 0.28),
    new THREE.MeshBasicMaterial({ color: tintHex }),
  );
  diffuser.rotation.x = Math.PI / 2;
  diffuser.position.y = -0.028;
  g.add(diffuser);
  return g;
}

export function buildWallClock(clockTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const bezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.045, 24),
    new THREE.MeshStandardMaterial({ color: 0x273a42, roughness: 0.45, metalness: 0.3 }),
  );
  bezel.rotation.x = Math.PI / 2;
  g.add(bezel);

  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.195, 24),
    new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.5 }),
  );
  face.position.z = 0.025;
  g.add(face);
  return g;
}

export function buildDeskCalendar(): THREE.Group {
  const g = new THREE.Group();
  const base = boxMesh(
    0.16,
    0.02,
    0.12,
    new THREE.MeshStandardMaterial({ color: 0x1b2930, roughness: 0.65 }),
    false,
  );
  base.position.y = 0.01;
  g.add(base);

  const card = boxMesh(
    0.14,
    0.11,
    0.015,
    new THREE.MeshStandardMaterial({ color: 0xd9cfb7, roughness: 0.85 }),
    false,
  );
  card.position.set(0, 0.068, 0);
  card.rotation.x = -0.32;
  g.add(card);

  const headerBand = boxMesh(
    0.141,
    0.028,
    0.017,
    new THREE.MeshStandardMaterial({ color: 0xb04842, roughness: 0.7 }),
    false,
  );
  headerBand.position.set(0, 0.106, -0.012);
  headerBand.rotation.x = -0.32;
  g.add(headerBand);
  return g;
}

export function buildFilingCabinet(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b3e46, roughness: 0.55, metalness: 0.2 });
  const drawerMat = new THREE.MeshStandardMaterial({ color: 0x354a52, roughness: 0.5 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xc2b699, roughness: 0.35, metalness: 0.7 });

  const body = boxMesh(0.48, 1.32, 0.58, bodyMat);
  body.position.y = 0.66;
  g.add(body);

  for (let i = 0; i < 4; i++) {
    const dy = 0.2 + i * 0.3;
    const face = boxMesh(0.42, 0.25, 0.025, drawerMat, false);
    face.position.set(0, dy, 0.295);
    g.add(face);
    const pull = boxMesh(0.14, 0.022, 0.025, handleMat, false);
    pull.position.set(0, dy + 0.02, 0.318);
    g.add(pull);
  }
  return g;
}
