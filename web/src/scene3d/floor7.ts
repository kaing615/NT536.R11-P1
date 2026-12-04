import * as THREE from "three";
import type { SaveData } from "@/engine/types";
import { sfx } from "@/engine/sfx";
import { getRoomPropState } from "@/ui/room-props";
import { openPropInspector } from "@/ui/prop-inspector";
import {
  buildArchiveShelves,
  buildCctvWall,
  buildCeilingTroffer,
  buildCoffeeMug,
  buildCrtTerminal,
  buildDesk,
  buildDeskCalendar,
  buildDeskLamp,
  buildDeskPhone,
  buildExitDoorAndKeypad,
  buildFilingCabinet,
  buildHingedDoor,
  buildKeyboard,
  buildLockerBank,
  buildPaperScrap,
  buildPhotoFrame,
  buildPottedPlant,
  buildServerRack,
  buildSwivelChair,
  buildVenetianBlinds,
  buildWallClock,
  boxMesh,
} from "./models";
import {
  createDeskWoodTexture,
  createFloorGridTexture,
  createHazardStripTexture,
  createLiveCctvTextures,
  createLiveKeypadTexture,
  createLivePhoneLcdTexture,
  createLiveTerminalTexture,
  createNightSkyTexture,
  createPaperTexture,
  createPhotoTexture,
  createRugTexture,
  createSignTexture,
  createSoftDotTexture,
  createWallClockTexture,
  createWallTexture,
  createWoodFloorTexture,
} from "./textures";
import type { AABB, Door3D, DoorId, Interactable3D, RoomZone } from "./types";

// Non-overlapping Floor 7 plan:
// - North of z = -4.5 behind Office window is 100% open rainy night exterior.
// - Guard (-9.5..-3.5, -4.5..3.5) connects South to Archive (-9.5..-3.5, 3.5..9.5).
// - Archive connects East to Tech Room (-3.5..3.5, 3.5..9.5).
// - Office & Tech Room both open East into Exit Corridor (3.5..8.5, -4.5..9.5).
export const ROOM_ZONES: RoomZone[] = [
  {
    pageId: "page_office",
    stage: "office",
    minX: -3.5,
    maxX: 3.5,
    minZ: -4.5,
    maxZ: 3.5,
    spawn: { x: 0, z: 2.65, yaw: 0, pitch: -0.07 },
  },
  {
    pageId: "page_guard",
    stage: "guard",
    minX: -9.5,
    maxX: -3.5,
    minZ: -4.5,
    maxZ: 3.5,
    spawn: { x: -5.6, z: 1.5, yaw: 0.08, pitch: -0.05 },
  },
  {
    pageId: "page_archive",
    stage: "archive",
    minX: -9.5,
    maxX: -3.5,
    minZ: 3.5,
    maxZ: 9.5,
    spawn: { x: -6.5, z: 4.9, yaw: Math.PI, pitch: -0.06 },
  },
  {
    pageId: "page_hacker",
    stage: "hacker",
    minX: -3.5,
    maxX: 3.5,
    minZ: 3.5,
    maxZ: 9.5,
    spawn: { x: -2.2, z: 6.5, yaw: -Math.PI / 2, pitch: -0.05 },
  },
  {
    pageId: "page_door",
    stage: "door",
    minX: 3.5,
    maxX: 8.5,
    minZ: -4.5,
    maxZ: 9.5,
    spawn: { x: 5.0, z: 1.5, yaw: -Math.PI / 2, pitch: -0.04 },
  },
];

export function detectRoom(x: number, z: number): RoomZone | null {
  for (const r of ROOM_ZONES) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return r;
  }
  return null;
}

export interface Floor7Scene {
  colliders: AABB[];
  doors: Map<DoorId, Door3D>;
  interactables: Interactable3D[];
  update: (t: number, dt: number, save: SaveData, onFlashAllowed: boolean) => void;
  syncSave: (save: SaveData) => void;
  dispose: () => void;
}

export function buildFloor7(
  scene: THREE.Scene,
  onTriggerPropNotice: (label: string) => void,
  onCameraPause: (paused: boolean) => void,
): Floor7Scene {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const floorTex = track(createWoodFloorTexture());
  const wallTex = track(createWallTexture());
  const deskWood = track(createDeskWoodTexture());
  const photoTex = track(createPhotoTexture());
  const skyTex = track(createNightSkyTexture());
  const softDotTex = track(createSoftDotTexture());
  const rugTex = track(createRugTexture());
  const clockTex = track(createWallClockTexture());
  const techFloorTex = track(createFloorGridTexture());
  const hazardTex = track(createHazardStripTexture());

  const cctvLive = track(createLiveCctvTextures());
  const termLive = track(createLiveTerminalTexture());
  const phoneLcdLive = track(createLivePhoneLcdTexture());
  const keypadLive = track(createLiveKeypadTexture());

  const signGuard = track(createSignTexture("BẢO VỆ"));
  const signArchive = track(createSignTexture("KHO LƯU TRỮ"));
  const signTech = track(createSignTexture("PHÒNG KỸ THUẬT"));
  const signExit = track(createSignTexture("LỐI RA"));
  const signExitBright = track(createSignTexture("CỬA THOÁT HIỂM", "#dfb779", "#101b22"));
  const noticeTex = track(
    createPaperTexture(
      ["Kiểm tra khóa: 22:47", "Nội bộ: 101 102 103", "Cất bản sao tủ 3"],
      "THÔNG BÁO",
    ),
  );

  // Ambient + Exterior Moon + Balanced Interior Fill Lighting
  const hemi = new THREE.HemisphereLight(0x98c4ce, 0x202f38, 0.98);
  scene.add(hemi);

  const moonLight = new THREE.DirectionalLight(0xaad4de, 0.92);
  moonLight.position.set(-2.5, 5.5, -11);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  const officeLight = new THREE.PointLight(0xbbe0e2, 1.35, 11, 1.3);
  officeLight.position.set(0, 2.88, -0.5);
  const guardLight = new THREE.PointLight(0x8be4ce, 2.1, 10, 1.3);
  guardLight.position.set(-6.5, 2.88, -0.5);
  const archiveLight = new THREE.PointLight(0xa8cfc4, 2.0, 10, 1.3);
  archiveLight.position.set(-6.5, 2.88, 6.5);
  const techLight = new THREE.PointLight(0x7ae2ce, 2.1, 10, 1.3);
  techLight.position.set(0, 2.88, 6.5);
  const doorNorthLight = new THREE.PointLight(0xe0b975, 2.2, 11, 1.25);
  doorNorthLight.position.set(6.0, 2.88, 0.8);
  const doorSouthLight = new THREE.PointLight(0xd9b36f, 1.6, 10, 1.3);
  doorSouthLight.position.set(6.0, 2.88, 6.2);
  scene.add(officeLight, guardLight, archiveLight, techLight, doorNorthLight, doorSouthLight);

  // Floor & Ceiling covering exactly the 5-room Floor 7 footprint (x: -9.5..8.5, z: -4.5..9.5)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18.4, 14.4),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78, metalness: 0.08 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(-0.5, 0, 2.5);
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(18.4, 14.4),
    new THREE.MeshStandardMaterial({ color: 0x1a2a32, roughness: 0.92 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(-0.5, 3.2, 2.5);
  scene.add(ceiling);

  // Architectural Ceiling Beams
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x16242b, roughness: 0.8 });
  for (const bz of [-1.5, 3.5, 6.5]) {
    const beam = boxMesh(18.0, 0.14, 0.2, beamMat, false);
    beam.position.set(-0.5, 3.13, bz);
    scene.add(beam);
  }

  // Ceiling Light Troffers per room
  const troffers: Array<[number, number, number]> = [
    [0, -0.5, 0xd8eff0],
    [-6.5, -0.5, 0xbef5e4],
    [-6.5, 6.5, 0xd9eee8],
    [0, 6.5, 0xb4f0e4],
    [6.0, 0.8, 0xffe4ad],
    [6.0, 6.2, 0xffe4ad],
  ];
  for (const [tx, tz, tint] of troffers) {
    const tr = buildCeilingTroffer(tint);
    tr.position.set(tx, 3.17, tz);
    scene.add(tr);
  }

  // Subtle floor zone accents (Office rug, Tech anti-static grid, Exit hazard strip)
  const officeRug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.6),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 }),
  );
  officeRug.rotation.x = -Math.PI / 2;
  officeRug.position.set(0, 0.004, -1.65);
  officeRug.receiveShadow = true;
  scene.add(officeRug);

  const techFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 5.8),
    new THREE.MeshStandardMaterial({ map: techFloorTex, roughness: 0.7, metalness: 0.12 }),
  );
  techFloor.rotation.x = -Math.PI / 2;
  techFloor.position.set(0, 0.004, 6.5);
  techFloor.receiveShadow = true;
  scene.add(techFloor);

  const exitHazard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 1.5),
    new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.8 }),
  );
  exitHazard.rotation.x = -Math.PI / 2;
  exitHazard.position.set(7.92, 0.005, 1.5);
  scene.add(exitHazard);

  const colliders: AABB[] = [];
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 });
  const H = 3.2;
  const T = 0.22;

  const addWall = (x1: number, z1: number, x2: number, z2: number, yStart = 0, yHeight = H) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const mesh = boxMesh(len, yHeight, T, wallMat);
    mesh.position.set((x1 + x2) / 2, yStart + yHeight / 2, (z1 + z2) / 2);
    mesh.rotation.y = -Math.atan2(dz, dx);
    scene.add(mesh);
    if (yStart < 1.2) {
      const padX = Math.abs(dz) >= Math.abs(dx) ? T / 2 : 0;
      const padZ = Math.abs(dx) >= Math.abs(dz) ? T / 2 : 0;
      const minX = Math.min(x1, x2) - padX;
      const maxX = Math.max(x1, x2) + padX;
      const minZ = Math.min(z1, z2) - padZ;
      const maxZ = Math.max(z1, z2) + padZ;
      colliders.push({ minX, maxX, minZ, maxZ });
    }
  };

  // Perimeter walls (nothing north of z = -4.5!)
  addWall(-9.5, -4.5, -3.5, -4.5); // Guard North
  addWall(3.5, -4.5, 8.5, -4.5); // Exit Corridor North
  addWall(-9.5, -4.5, -9.5, 9.5); // West perimeter (Guard + Archive)
  addWall(-9.5, 9.5, 8.5, 9.5); // South perimeter (Archive + Tech + Corridor)
  addWall(8.5, -4.5, 8.5, 9.5); // East perimeter (Corridor + Exit Door)
  addWall(-3.5, 3.5, 3.5, 3.5); // Solid divider between Office & Tech Room

  // Office North window wall (z = -4.5, x from -3.5 to 3.5) opening x ∈ [-1.65, 1.65], y ∈ [0.9, 2.6]
  addWall(-3.5, -4.5, -1.65, -4.5);
  addWall(1.65, -4.5, 3.5, -4.5);
  addWall(-1.65, -4.5, 1.65, -4.5, 0, 0.9);
  addWall(-1.65, -4.5, 1.65, -4.5, 2.6, 0.6);
  colliders.push({ minX: -1.65, maxX: 1.65, minZ: -4.62, maxZ: -4.38 });

  // Window frame, sill, clear glass & slim mullions
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e3038, roughness: 0.45, metalness: 0.25 });
  const winSill = boxMesh(3.38, 0.06, 0.28, frameMat, false);
  winSill.position.set(0, 0.91, -4.48);
  const winTop = boxMesh(3.38, 0.06, 0.24, frameMat, false);
  winTop.position.set(0, 2.59, -4.48);
  const winLeft = boxMesh(0.06, 1.7, 0.24, frameMat, false);
  winLeft.position.set(-1.65, 1.75, -4.48);
  const winRight = boxMesh(0.06, 1.7, 0.24, frameMat, false);
  winRight.position.set(1.65, 1.75, -4.48);
  scene.add(winSill, winTop, winLeft, winRight);

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(3.28, 1.68),
    new THREE.MeshStandardMaterial({
      color: 0x6296a6,
      transparent: true,
      opacity: 0.14,
      roughness: 0.08,
      metalness: 0.15,
    }),
  );
  glass.position.set(0, 1.75, -4.5);
  scene.add(glass);

  const vBar = boxMesh(0.04, 1.68, 0.05, frameMat, false);
  vBar.position.set(0, 1.75, -4.48);
  const hBar = boxMesh(3.28, 0.04, 0.05, frameMat, false);
  hBar.position.set(0, 1.88, -4.48);
  scene.add(vBar, hBar);

  const blinds = buildVenetianBlinds(3.2, 1.64);
  blinds.group.position.set(0, 1.75, -4.38);
  scene.add(blinds.group);

  // Exterior rainy night sky, skyscrapers, beacons & 3D rain outside North window (z < -5)
  const skyBg = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 16),
    new THREE.MeshBasicMaterial({ map: skyTex }),
  );
  skyBg.position.set(0, 3.0, -21);
  scene.add(skyBg);

  const beacons: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 15; i++) {
    const bx = -10.5 + i * 1.5;
    const bw = 0.95 + (i % 3) * 0.25;
    const bh = 3.2 + ((i * 19) % 8) * 0.72;
    const bz = -11.5 - (i % 4) * 1.8;
    const bldg = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, 1.2),
      new THREE.MeshStandardMaterial({
        color: i % 2 ? 0x162933 : 0x112029,
        roughness: 0.9,
      }),
    );
    bldg.position.set(bx, bh / 2 - 1.2, bz);
    scene.add(bldg);

    // Lit city windows
    const rows = Math.floor(bh / 0.72);
    for (let r = 1; r < rows; r++) {
      for (let c = 0; c < 2; c++) {
        if ((i + r + c) % 3 === 0) continue;
        const winLit = new THREE.Mesh(
          new THREE.PlaneGeometry(0.16, 0.22),
          new THREE.MeshBasicMaterial({
            color: (i + r + c) % 2 === 0 ? 0xd9b372 : 0x5d94a0,
          }),
        );
        winLit.position.set(
          bx + (c - 0.5) * (bw * 0.42),
          -0.6 + r * 0.56,
          bz + 0.61,
        );
        scene.add(winLit);
      }
    }

    // Occasional rooftop blinking warning beacon
    if (i % 3 === 1) {
      const bm = new THREE.MeshBasicMaterial({ color: 0xff5a52 });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bm);
      beacon.position.set(bx, bh - 1.15, bz);
      scene.add(beacon);
      beacons.push(bm);
    }
  }

  // 280 3D rain streaks strictly outside North window (z ∈ [-5.1, -13.5])
  const rainCount = 280;
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 10;
    const ry = Math.random() * 6.0;
    const rz = -5.15 - Math.random() * 8.2;
    rainPos[i * 6 + 0] = rx;
    rainPos[i * 6 + 1] = ry;
    rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.06;
    rainPos[i * 6 + 4] = ry - 0.32;
    rainPos[i * 6 + 5] = rz;
  }
  const rainGeo = track(new THREE.BufferGeometry());
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainLines = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: 0xcbe8ec, transparent: true, opacity: 0.62 }),
  );
  scene.add(rainLines);

  const lightning = new THREE.PointLight(0xdceff2, 0, 26);
  lightning.position.set(0, 5.2, -9.5);
  scene.add(lightning);

  // Soft circular floating dust motes inside the 5 rooms (x: -9..8, z: -4..9)
  const dustCount = 85;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3 + 0] = -8.8 + Math.random() * 16.8;
    dustPos[i * 3 + 1] = 0.5 + Math.random() * 2.2;
    dustPos[i * 3 + 2] = -4.0 + Math.random() * 13.0;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      map: softDotTex,
      color: 0xffe6b3,
      size: 0.055,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(dustPoints);

  // Interior dividing walls with doorways & 3D Hinged Doors
  const doors = new Map<DoorId, Door3D>();
  const addDoorwayWall = (
    id: DoorId,
    axis: "x" | "z",
    fixedCoord: number,
    start: number,
    end: number,
    doorCenter: number,
    signTex: THREE.Texture,
    rotY: number,
  ) => {
    const dw = 1.36;
    const dh = 2.35;
    const dHalf = dw / 2;
    if (axis === "z") {
      addWall(fixedCoord, start, fixedCoord, doorCenter - dHalf);
      addWall(fixedCoord, doorCenter + dHalf, fixedCoord, end);
      addWall(fixedCoord, doorCenter - dHalf, fixedCoord, doorCenter + dHalf, dh, H - dh);
    } else {
      addWall(start, fixedCoord, doorCenter - dHalf, fixedCoord);
      addWall(doorCenter + dHalf, fixedCoord, end, fixedCoord);
      addWall(doorCenter - dHalf, fixedCoord, doorCenter + dHalf, fixedCoord, dh, H - dh);
    }

    const built = buildHingedDoor(dw, dh, signTex);
    if (axis === "z") built.group.position.set(fixedCoord, 0, doorCenter);
    else built.group.position.set(doorCenter, 0, fixedCoord);
    built.group.rotation.y = rotY;
    scene.add(built.group);

    if (axis === "z") {
      colliders.push({
        minX: fixedCoord - 0.14,
        maxX: fixedCoord + 0.14,
        minZ: doorCenter - dHalf,
        maxZ: doorCenter + dHalf,
        doorId: id,
      });
    } else {
      colliders.push({
        minX: doorCenter - dHalf,
        maxX: doorCenter + dHalf,
        minZ: fixedCoord - 0.14,
        maxZ: fixedCoord + 0.14,
        doorId: id,
      });
    }

    doors.set(id, {
      id,
      pivot: built.pivot,
      closedAngle: 0,
      openAngle: -Math.PI * 0.52,
      ledMat: built.ledMat,
      unlocked: false,
      currentAngle: 0,
    });
    return built.group;
  };

  // 1. Office <-> Guard (x = -3.5, z: -4.5..3.5, door at z = -1.1)
  const guardDoorObj = addDoorwayWall("guard", "z", -3.5, -4.5, 3.5, -1.1, signGuard, Math.PI / 2);
  // 2. Guard <-> Archive (z = 3.5, x: -9.5..-3.5, door at x = -7.6)
  const archiveDoorObj = addDoorwayWall("archive", "x", 3.5, -9.5, -3.5, -7.6, signArchive, Math.PI);
  // 3. Archive <-> Tech (x = -3.5, z: 3.5..9.5, door at z = 6.5)
  const techDoorObj = addDoorwayWall("tech", "z", -3.5, 3.5, 9.5, 6.5, signTech, -Math.PI / 2);
  // 4. Office <-> Exit Corridor (x = 3.5, z: -4.5..3.5, door at z = -1.1)
  const exitOfficeDoorObj = addDoorwayWall("exit_office", "z", 3.5, -4.5, 3.5, -1.1, signExit, -Math.PI / 2);
  // 5. Tech <-> Exit Corridor (x = 3.5, z: 3.5..9.5, door at z = 6.5)
  const exitTechDoorObj = addDoorwayWall("exit_tech", "z", 3.5, 3.5, 9.5, 6.5, signExit, -Math.PI / 2);

  // =========================================================================
  // ROOM 1: OFFICE (x ∈ [-3.5, 3.5], z ∈ [-4.5, 3.5])
  // =========================================================================
  const officeDesk = buildDesk(2.8, 1.05, 0.76, deskWood);
  officeDesk.position.set(0, 0, -1.55);
  scene.add(officeDesk);
  colliders.push({ minX: -1.42, maxX: 1.42, minZ: -2.1, maxZ: -1.0 });

  const lamp = buildDeskLamp();
  lamp.group.position.set(0.42, 0.76, -1.78);
  scene.add(lamp.group);

  const officePhone = buildDeskPhone(phoneLcdLive.texture);
  officePhone.group.position.set(-0.98, 0.76, -1.45);
  scene.add(officePhone.group);

  const officeKb = buildKeyboard();
  officeKb.position.set(-0.18, 0.76, -1.35);
  scene.add(officeKb);

  const officeCal = buildDeskCalendar();
  officeCal.position.set(-0.62, 0.76, -1.66);
  officeCal.rotation.y = 0.18;
  scene.add(officeCal);

  const officeMug = buildCoffeeMug();
  officeMug.group.position.set(0.84, 0.76, -1.39);
  scene.add(officeMug.group);

  const officePhoto = buildPhotoFrame(photoTex);
  officePhoto.position.set(1.18, 0.76, -1.66);
  officePhoto.rotation.y = -0.32;
  scene.add(officePhoto);

  const scrapA = buildPaperScrap();
  scrapA.position.set(-0.18, 0.764, -1.19);
  scrapA.rotation.y = 0.08;
  const scrapB = buildPaperScrap();
  scrapB.position.set(0.84, 0.87, -1.39);
  scrapB.rotation.set(0.45, 0.2, 0.1);
  const scrapC = buildPaperScrap();
  scrapC.position.set(1.26, 0.764, -1.45);
  scrapC.rotation.y = -0.25;
  scene.add(scrapA, scrapB, scrapC);

  const blotter = boxMesh(
    0.58,
    0.015,
    0.34,
    new THREE.MeshStandardMaterial({ color: 0x3b544c, roughness: 0.75 }),
    false,
  );
  blotter.position.set(0.28, 0.768, -1.21);
  scene.add(blotter);

  const officeChair = buildSwivelChair();
  officeChair.group.position.set(-0.15, 0, -2.4);
  officeChair.seatPivot.rotation.y = 0.2;
  scene.add(officeChair.group);

  const plant = buildPottedPlant();
  plant.position.set(-2.75, 0, -3.75);
  scene.add(plant);
  colliders.push({ minX: -3.05, maxX: -2.45, minZ: -4.05, maxZ: -3.45 });

  const officeCabinet = buildFilingCabinet();
  officeCabinet.position.set(-2.92, 0, 2.75);
  officeCabinet.rotation.y = Math.PI / 2;
  scene.add(officeCabinet);
  colliders.push({ minX: -3.35, maxX: -2.55, minZ: 2.38, maxZ: 3.12 });

  const officeClock = buildWallClock(clockTex);
  officeClock.position.set(2.45, 2.35, -4.37);
  scene.add(officeClock);

  const noticeBoard = boxMesh(
    0.76,
    0.54,
    0.04,
    new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.7 }),
  );
  noticeBoard.position.set(2.45, 1.56, -4.37);
  scene.add(noticeBoard);

  // =========================================================================
  // ROOM 2: GUARD ROOM (x ∈ [-9.5, -3.5], z ∈ [-4.5, 3.5])
  // =========================================================================
  const cctvWall = buildCctvWall(cctvLive.textures);
  cctvWall.position.set(-5.35, 1.78, -4.35);
  scene.add(cctvWall);

  const guardDesk = buildDesk(2.2, 0.92, 0.76, deskWood);
  guardDesk.position.set(-5.55, 0, -2.25);
  scene.add(guardDesk);
  colliders.push({ minX: -6.68, maxX: -4.42, minZ: -2.74, maxZ: -1.76 });

  const guardPhone = buildDeskPhone(phoneLcdLive.texture);
  guardPhone.group.position.set(-6.35, 0.76, -2.18);
  scene.add(guardPhone.group);

  const guardKb = buildKeyboard();
  guardKb.position.set(-5.45, 0.76, -2.12);
  scene.add(guardKb);

  const guardLog = boxMesh(
    0.24,
    0.03,
    0.3,
    new THREE.MeshStandardMaterial({ color: 0x455a53, roughness: 0.7 }),
  );
  guardLog.position.set(-4.85, 0.775, -2.18);
  scene.add(guardLog);

  const guardDrawerHit = boxMesh(
    0.42,
    0.22,
    0.04,
    new THREE.MeshStandardMaterial({ color: 0x2e4047, roughness: 0.6 }),
  );
  guardDrawerHit.position.set(-4.72, 0.56, -1.77);
  scene.add(guardDrawerHit);

  const lockers = buildLockerBank();
  lockers.group.position.set(-9.12, 0, -1.2);
  lockers.group.rotation.y = Math.PI;
  scene.add(lockers.group);
  colliders.push({ minX: -9.45, maxX: -8.75, minZ: -1.95, maxZ: -0.45 });

  // =========================================================================
  // ROOM 3: ARCHIVE ROOM (x ∈ [-9.5, -3.5], z ∈ [+3.5, +9.5])
  // =========================================================================
  const shelves = buildArchiveShelves();
  shelves.group.position.set(-8.95, 0, 6.8);
  shelves.group.rotation.y = Math.PI / 2;
  scene.add(shelves.group);
  colliders.push({ minX: -9.35, maxX: -8.55, minZ: 5.75, maxZ: 7.85 });

  const archiveDesk = buildDesk(2.0, 0.9, 0.76, deskWood);
  archiveDesk.position.set(-6.2, 0, 8.2);
  scene.add(archiveDesk);
  colliders.push({ minX: -7.24, maxX: -5.16, minZ: 7.72, maxZ: 8.68 });

  const terminal = buildCrtTerminal(termLive.texture);
  terminal.position.set(-5.9, 0.76, 8.25);
  terminal.rotation.y = Math.PI;
  scene.add(terminal);

  const archivePhone = buildDeskPhone(phoneLcdLive.texture);
  archivePhone.group.position.set(-6.95, 0.76, 8.12);
  archivePhone.group.rotation.y = Math.PI;
  scene.add(archivePhone.group);

  const archiveCabinet = buildFilingCabinet();
  archiveCabinet.position.set(-4.35, 0, 8.85);
  archiveCabinet.rotation.y = Math.PI;
  scene.add(archiveCabinet);
  colliders.push({ minX: -4.72, maxX: -3.98, minZ: 8.45, maxZ: 9.25 });

  // =========================================================================
  // ROOM 4: TECH / MINH'S ROOM (x ∈ [-3.5, 3.5], z ∈ [+3.5, +9.5])
  // =========================================================================
  const rack = buildServerRack();
  rack.group.position.set(0.0, 0, 8.95);
  rack.group.rotation.y = Math.PI;
  scene.add(rack.group);
  colliders.push({ minX: -0.52, maxX: 0.52, minZ: 8.55, maxZ: 9.35 });

  const auxCabinet = boxMesh(
    0.9,
    1.85,
    0.55,
    new THREE.MeshStandardMaterial({ color: 0x243b44, roughness: 0.52 }),
  );
  auxCabinet.position.set(1.65, 0.925, 9.05);
  scene.add(auxCabinet);
  colliders.push({ minX: 1.15, maxX: 2.15, minZ: 8.75, maxZ: 9.35 });

  const techDesk = buildDesk(1.5, 0.8, 0.76, deskWood);
  techDesk.position.set(-1.55, 0, 4.85);
  scene.add(techDesk);
  colliders.push({ minX: -2.34, maxX: -0.76, minZ: 4.42, maxZ: 5.28 });

  const techPhone = buildDeskPhone(phoneLcdLive.texture);
  techPhone.group.position.set(-1.85, 0.76, 4.85);
  scene.add(techPhone.group);

  // =========================================================================
  // ROOM 5: EXIT DOOR HALLWAY (x ∈ [3.5, 8.5], z ∈ [-4.5, +9.5])
  // =========================================================================
  const exitSetup = buildExitDoorAndKeypad(keypadLive.texture, signExitBright);
  exitSetup.group.position.set(8.35, 0, 1.5);
  exitSetup.group.rotation.y = -Math.PI / 2;
  scene.add(exitSetup.group);

  // =========================================================================
  // INTERACTABLE REGISTRY (Progression Hotspots + Environmental Props)
  // =========================================================================
  const props = getRoomPropState();
  let chairSpinVel = 0;

  const interactables: Interactable3D[] = [
    // Office progression hotspots
    {
      id: "hs_phone_any",
      room: "page_office",
      label: "Điện thoại bàn",
      kind: "hotspot",
      hotspotIds: ["hs_phone", "hs_phone_locked"],
      object: officePhone.group,
      anchor: new THREE.Vector3(-0.98, 0.92, -1.45),
    },
    {
      id: "hs_window",
      room: "page_office",
      label: "Cửa sổ",
      kind: "hotspot",
      hotspotIds: ["hs_window"],
      object: glass,
      anchor: new THREE.Vector3(0, 1.68, -4.45),
    },
    {
      id: "hs_scrap_keyboard",
      room: "page_office",
      label: "Mảnh giấy dưới bàn phím",
      kind: "hotspot",
      hotspotIds: ["hs_scrap_keyboard"],
      object: scrapA,
      anchor: new THREE.Vector3(-0.18, 0.82, -1.19),
    },
    {
      id: "hs_scrap_mug",
      room: "page_office",
      label: "Mảnh giấy trong cốc",
      kind: "hotspot",
      hotspotIds: ["hs_scrap_mug"],
      object: scrapB,
      anchor: new THREE.Vector3(0.84, 0.94, -1.39),
    },
    {
      id: "hs_scrap_frame",
      room: "page_office",
      label: "Mảnh giấy sau khung ảnh",
      kind: "hotspot",
      hotspotIds: ["hs_scrap_frame"],
      object: scrapC,
      anchor: new THREE.Vector3(1.26, 0.84, -1.45),
    },
    {
      id: "hs_assemble",
      room: "page_office",
      label: "Ghép danh bạ",
      kind: "hotspot",
      hotspotIds: ["hs_assemble"],
      object: blotter,
      anchor: new THREE.Vector3(0.28, 0.82, -1.21),
    },
    {
      id: "hs_door_side_any",
      room: "page_office",
      label: "Cửa phòng bảo vệ",
      kind: "hotspot",
      hotspotIds: ["hs_door_side", "hs_door_side_locked", "hs_back_office"],
      object: guardDoorObj,
      anchor: new THREE.Vector3(-3.45, 1.25, -1.1),
    },
    {
      id: "hs_door_main_any",
      room: "page_office",
      label: "Cửa thoát hiểm",
      kind: "hotspot",
      hotspotIds: ["hs_door_main", "hs_door_main_locked", "hs_back_hub"],
      object: exitOfficeDoorObj,
      anchor: new THREE.Vector3(3.45, 1.25, -1.1),
    },
    {
      id: "hs_secret_plant",
      room: "page_office",
      label: "Chậu cây",
      kind: "hotspot",
      hotspotIds: ["hs_secret_plant"],
      object: plant,
      anchor: new THREE.Vector3(-2.75, 0.55, -3.75),
    },

    // Office interactive 3D props
    {
      id: "prop_lamp",
      room: "page_office",
      label: "Đèn bàn",
      kind: "prop",
      object: lamp.group,
      anchor: new THREE.Vector3(0.45, 1.1, -1.72),
      onPropInteract: () => {
        props.lampOff = !props.lampOff;
        sfx("switch");
        onTriggerPropNotice(props.lampOff ? "Đèn bàn: TẮT" : "Đèn bàn: BẬT");
      },
    },
    {
      id: "prop_blinds",
      room: "page_office",
      label: "Rèm sáo cửa sổ",
      kind: "prop",
      object: blinds.group,
      anchor: new THREE.Vector3(-1.35, 2.15, -4.35),
      onPropInteract: () => {
        props.blindsUp = !props.blindsUp;
        blinds.setOpen(props.blindsUp);
        sfx("blinds");
        onTriggerPropNotice(props.blindsUp ? "Đã kéo rèm sáo lên" : "Đã hạ rèm sáo xuống");
      },
    },
    {
      id: "prop_notice_board",
      room: "page_office",
      label: "Bảng thông báo",
      kind: "prop",
      object: noticeBoard,
      anchor: new THREE.Vector3(2.45, 1.56, -4.35),
      onPropInteract: () => {
        onCameraPause(true);
        openPropInspector(
          {
            kind: "paper",
            stamp: "THÔNG BÁO NỘI BỘ",
            title: "Lịch bảo trì hệ thống khóa tầng 7",
            lines: [
              "Khung giờ khóa kiểm tra ban đêm: 22:47",
              "Người có quyền kích hoạt từ xa: Quản trị viên tầng",
              "Đường dây nội bộ 101, 102, 103 luôn duy trì nguồn dự phòng.",
            ],
            note: "Ghi chú dán mép: «Đừng quên cất bản sao vào tủ trước giờ kiểm tra.»",
          },
          () => onCameraPause(false),
        );
      },
    },
    {
      id: "prop_chair",
      room: "page_office",
      label: "Ghế xoay",
      kind: "prop",
      object: officeChair.group,
      anchor: new THREE.Vector3(-0.15, 0.72, -2.4),
      onPropInteract: () => {
        chairSpinVel = 7.5;
        sfx("creak");
        onTriggerPropNotice("Ghế còn hơi ấm");
      },
    },
    {
      id: "prop_mug_after",
      room: "page_office",
      label: "Cốc cà phê",
      kind: "prop",
      object: officeMug.group,
      anchor: new THREE.Vector3(0.84, 0.85, -1.39),
      onPropInteract: () => {
        props.mugWarm = !props.mugWarm;
        sfx("clunk");
        onTriggerPropNotice(props.mugWarm ? "Cà phê còn nóng bốc hơi" : "Cốc cà phê trên bàn");
      },
    },
    {
      id: "prop_frame_after",
      room: "page_office",
      label: "Khung ảnh nhóm",
      kind: "prop",
      object: officePhoto,
      anchor: new THREE.Vector3(1.18, 0.88, -1.66),
      onPropInteract: () => {
        onCameraPause(true);
        openPropInspector(
          {
            kind: "photo",
            title: "Ảnh nhóm ca trực tầng 7",
            caption: "Ảnh chụp Khải, Minh và tổ kỹ thuật trước ngày 07/11.",
            backTitle: "MẶT SAU KHUNG ẢNH",
            backLines: [
              "07/11 — Minh báo tủ nối dây ở phòng kỹ thuật có người can thiệp.",
              "Tài khoản quản trị DUY truy cập lúc 22:45.",
              "Nếu cửa tầng 7 bị khóa, kiểm tra nhật ký trên máy lưu trữ.",
            ],
          },
          () => onCameraPause(false),
        );
      },
    },

    // Guard Room
    {
      id: "hs_cctv",
      room: "page_guard",
      label: "Màn hình camera",
      kind: "hotspot",
      hotspotIds: ["hs_cctv"],
      object: cctvWall,
      anchor: new THREE.Vector3(-5.35, 1.78, -4.3),
    },
    {
      id: "hs_locker",
      room: "page_guard",
      label: "Ngăn tủ số 3",
      kind: "hotspot",
      hotspotIds: ["hs_locker"],
      object: lockers.group,
      anchor: new THREE.Vector3(-8.8, 1.1, -0.75),
    },
    {
      id: "hs_to_archive",
      room: "page_guard",
      label: "Sang kho lưu trữ",
      kind: "hotspot",
      hotspotIds: ["hs_to_archive", "hs_back_guard"],
      object: archiveDoorObj,
      anchor: new THREE.Vector3(-7.6, 1.25, 3.45),
    },
    {
      id: "hs_phone_guard",
      room: "page_guard",
      label: "Điện thoại",
      kind: "hotspot",
      hotspotIds: ["hs_phone_guard"],
      object: guardPhone.group,
      anchor: new THREE.Vector3(-6.35, 0.9, -2.18),
    },
    {
      id: "hs_secret_drawer",
      room: "page_guard",
      label: "Ngăn kéo bàn trực",
      kind: "hotspot",
      hotspotIds: ["hs_secret_drawer"],
      object: guardDrawerHit,
      anchor: new THREE.Vector3(-4.72, 0.56, -1.75),
    },
    {
      id: "prop_guard_kb",
      room: "page_guard",
      label: "Bàn phím camera",
      kind: "prop",
      object: guardKb,
      anchor: new THREE.Vector3(-5.45, 0.82, -2.12),
      onPropInteract: () => {
        props.cctvChannel = (props.cctvChannel + 1) % 6;
        sfx("beep");
        onTriggerPropNotice(`Chuyển kênh CAM 0${props.cctvChannel + 1}`);
      },
    },
    {
      id: "prop_guard_log",
      room: "page_guard",
      label: "Sổ trực ca",
      kind: "prop",
      object: guardLog,
      anchor: new THREE.Vector3(-4.85, 0.82, -2.18),
      onPropInteract: () => {
        onCameraPause(true);
        openPropInspector(
          {
            kind: "paper",
            stamp: "SỔ TRỰC CA 07/11",
            title: "Ghi chép bàn giao của bảo vệ Khải",
            lines: [
              "22:30 — Nhận ca đêm, tầng 7 chỉ còn mình anh Minh ở phòng kỹ thuật.",
              "22:40 — Chuyển bản sao hồ sơ vào ngăn tủ số 3 cho an toàn.",
              "22:44 — Rời bàn trực ra thang máy đón người kiểm tra.",
            ],
            note: "Gạch chân bút đỏ: «Mã ca truy cập kho lưu trữ khớp giờ tôi rời phòng trực.»",
          },
          () => onCameraPause(false),
        );
      },
    },

    // Archive Room
    {
      id: "hs_terminal",
      room: "page_archive",
      label: "Máy tính lưu hồ sơ",
      kind: "hotspot",
      hotspotIds: ["hs_terminal"],
      object: terminal,
      anchor: new THREE.Vector3(-5.9, 1.1, 8.2),
    },
    {
      id: "hs_to_hacker",
      room: "page_archive",
      label: "Sang phòng kỹ thuật",
      kind: "hotspot",
      hotspotIds: ["hs_to_hacker", "hs_back_archive"],
      object: techDoorObj,
      anchor: new THREE.Vector3(-3.55, 1.25, 6.5),
    },
    {
      id: "hs_phone_archive",
      room: "page_archive",
      label: "Điện thoại",
      kind: "hotspot",
      hotspotIds: ["hs_phone_archive"],
      object: archivePhone.group,
      anchor: new THREE.Vector3(-6.95, 0.9, 8.12),
    },
    {
      id: "hs_secret_box",
      room: "page_archive",
      label: "Thùng hồ sơ nhãn đỏ",
      kind: "hotspot",
      hotspotIds: ["hs_secret_box"],
      object: shelves.secretBox,
      anchor: new THREE.Vector3(-8.85, 1.95, 7.36),
    },
    {
      id: "prop_archive_shelves",
      room: "page_archive",
      label: "Kệ cặp hồ sơ",
      kind: "prop",
      object: shelves.group,
      anchor: new THREE.Vector3(-8.8, 1.15, 6.6),
      onPropInteract: () => {
        onCameraPause(true);
        openPropInspector(
          {
            kind: "paper",
            stamp: "KHO LƯU TRỮ TẦNG 7",
            title: "Mục lục tập hồ sơ 0711",
            lines: [
              "Tập A — Biên bản hiện trường gốc (đã chuyển sang bản điện tử).",
              "Tập B — Nhật ký chỉnh sửa bởi tài khoản quản trị DUY.",
              "Tập C — Sơ đồ đấu dây đường liên lạc nội bộ máy 103.",
            ],
            note: "Một số gáy bìa bị rút vội, còn kẹp nhãn ngày 07/11.",
          },
          () => onCameraPause(false),
        );
      },
    },

    // Tech Room
    {
      id: "hs_cables",
      room: "page_hacker",
      label: "Tủ nối dây điện thoại",
      kind: "hotspot",
      hotspotIds: ["hs_cables"],
      object: rack.cablesGroup,
      anchor: new THREE.Vector3(0, 1.25, 8.6),
    },
    {
      id: "hs_rack_note",
      room: "page_hacker",
      label: "Tờ ghi chú trên cửa tủ",
      kind: "hotspot",
      hotspotIds: ["hs_rack_note"],
      object: rack.noteMesh,
      anchor: new THREE.Vector3(-0.58, 1.55, 8.67),
    },
    {
      id: "hs_to_door",
      room: "page_hacker",
      label: "Sang cửa thoát hiểm",
      kind: "hotspot",
      hotspotIds: ["hs_to_door"],
      object: exitTechDoorObj,
      anchor: new THREE.Vector3(3.45, 1.25, 6.5),
    },
    {
      id: "hs_phone_hacker",
      room: "page_hacker",
      label: "Điện thoại",
      kind: "hotspot",
      hotspotIds: ["hs_phone_hacker"],
      object: techPhone.group,
      anchor: new THREE.Vector3(-1.85, 0.9, 4.85),
    },
    {
      id: "prop_aux_rack",
      room: "page_hacker",
      label: "Tủ chuyển mạch phụ",
      kind: "prop",
      object: auxCabinet,
      anchor: new THREE.Vector3(1.65, 1.25, 8.75),
      onPropInteract: () => {
        props.rackSweepAt = Date.now();
        sfx("beep");
        onTriggerPropNotice("Quét tín hiệu tủ phụ: OK");
      },
    },

    // Exit Door Hallway
    {
      id: "hs_keypad",
      room: "page_door",
      label: "Bàn phím mật mã",
      kind: "hotspot",
      hotspotIds: ["hs_keypad"],
      object: exitSetup.keypadGroup,
      anchor: new THREE.Vector3(8.29, 1.35, 2.62),
    },
    {
      id: "prop_exit_door_push",
      room: "page_door",
      label: "Cánh cửa thoát hiểm",
      kind: "prop",
      object: exitSetup.doorMesh,
      anchor: new THREE.Vector3(8.28, 1.15, 1.5),
      onPropInteract: () => {
        sfx("clunk");
        onTriggerPropNotice("Chốt từ đang khóa, hãy nhập mã ở bàn phím bên phải");
      },
    },
    {
      id: "prop_exit_sign",
      room: "page_door",
      label: "Đèn biển thoát hiểm",
      kind: "prop",
      object: exitSetup.group,
      anchor: new THREE.Vector3(8.28, 2.66, 1.5),
      onPropInteract: () => {
        props.signFlickerAt = Date.now();
        sfx("switch");
        onTriggerPropNotice("Đèn thoát hiểm: Nguồn dự phòng đang bật");
      },
    },
  ];

  let nextLightning = 12;

  const syncSave = (save: SaveData) => {
    const f = save.flags;
    scrapA.visible = !f.got_scrap_a;
    scrapB.visible = !f.got_scrap_b;
    scrapC.visible = !f.got_scrap_c;
    blotter.visible = Boolean(f.scraps_ready) && !f.directory_complete;

    const setDoorUnlocked = (id: DoorId, open: boolean) => {
      const d = doors.get(id);
      if (!d) return;
      d.unlocked = open;
      d.ledMat.color.setHex(open ? 0x6dffb0 : 0xe25b55);
      d.ledMat.emissive.setHex(open ? 0x6dffb0 : 0xe25b55);
    };
    setDoorUnlocked("guard", Boolean(f.directory_complete));
    setDoorUnlocked("archive", Boolean(f.cctv_complete));
    setDoorUnlocked("tech", Boolean(f.terminal_complete));
    setDoorUnlocked("exit_office", Boolean(f.cables_complete));
    setDoorUnlocked("exit_tech", Boolean(f.cables_complete));

    const tries = Number(f.door_tries ?? 3);
    keypadLive.update(tries);
    exitSetup.tryLeds.forEach((m, i) => {
      m.emissiveIntensity = tries > 2 - i ? 1.5 : 0.12;
    });

    blinds.setOpen(props.blindsUp);
  };

  const update = (t: number, dt: number, save: SaveData, allowFlash: boolean) => {
    const f = save.flags;
    // Animate rain streaks outside North window
    const attr = rainGeo.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < rainCount; i++) {
      arr[i * 6 + 1] -= dt * 8.2;
      arr[i * 6 + 4] -= dt * 8.2;
      if (arr[i * 6 + 1] < -0.5) {
        const ny = 5.6 + Math.random() * 0.6;
        arr[i * 6 + 1] = ny;
        arr[i * 6 + 4] = ny - 0.32;
      }
    }
    attr.needsUpdate = true;

    // Blinking skyline beacons
    beacons.forEach((bm, idx) => {
      const pulse = Math.sin(t * 2.4 + idx * 1.3);
      bm.color.setHex(pulse > 0.25 ? 0xff5a52 : 0x451816);
    });

    // Gentle dust mote float
    const dAttr = dustGeo.getAttribute("position") as THREE.BufferAttribute;
    const dArr = dAttr.array as Float32Array;
    for (let i = 0; i < dustCount; i++) {
      dArr[i * 3 + 1] += Math.sin(t * 0.8 + i) * dt * 0.04;
    }
    dAttr.needsUpdate = true;

    // Distant lightning
    if (allowFlash) {
      if (t > nextLightning) {
        lightning.intensity = 4.6;
        nextLightning = t + 15 + Math.random() * 10;
      } else {
        lightning.intensity *= Math.max(0, 1 - dt * 8);
      }
    } else {
      lightning.intensity = 0;
    }

    // Swinging doors & Locker #3
    for (const d of doors.values()) {
      const target = d.unlocked ? d.openAngle : d.closedAngle;
      d.currentAngle += (target - d.currentAngle) * Math.min(1, dt * 6);
      d.pivot.rotation.y = d.currentAngle;
    }
    const targetLocker = f.cctv_complete ? -0.45 : 0;
    lockers.locker3Pivot.rotation.y += (targetLocker - lockers.locker3Pivot.rotation.y) * Math.min(1, dt * 5);

    // Desk lamp toggle
    const lampOn = !props.lampOff;
    lamp.light.intensity = lampOn ? 3.8 + Math.sin(t * 2.1) * 0.14 : 0;
    lamp.bulbMat.emissiveIntensity = lampOn ? 1.6 : 0.05;
    lamp.cone.visible = lampOn;

    // Swivel chair spin
    if (Math.abs(chairSpinVel) > 0.05) {
      officeChair.seatPivot.rotation.y += chairSpinVel * dt;
      chairSpinVel *= Math.max(0, 1 - dt * 3.2);
    }

    // Coffee mug steam
    officeMug.steamMeshes.forEach((m, i) => {
      const mat = m.material as THREE.MeshBasicMaterial;
      if (!props.mugWarm) {
        mat.opacity = 0;
      } else {
        const phase = (t * 0.65 + i * 0.33) % 1;
        m.position.y = 0.12 + phase * 0.18;
        m.position.x = (i - 1) * 0.012 + Math.sin(t * 2 + i) * 0.008;
        mat.opacity = Math.sin(phase * Math.PI) * 0.38;
      }
    });

    // Phone ring halo
    const ringing = Boolean(
      (f.phone_101 && !f.heard101) ||
        (f.phone_102 && !f.heard102) ||
        (f.phone_103 && !f.heard103),
    );
    phoneLcdLive.update(t, ringing);
    for (const ph of [officePhone, guardPhone, archivePhone, techPhone]) {
      const hm = ph.ringHalo.material as THREE.MeshBasicMaterial;
      if (ringing) {
        const pulse = (t * 1.4) % 1;
        ph.ringHalo.scale.setScalar(0.6 + pulse * 1.2);
        hm.opacity = (1 - pulse) * 0.75;
        ph.ledMat.color.setHex(0xffb84d);
        ph.ledMat.emissive.setHex(0xffb84d);
      } else {
        hm.opacity = 0;
        ph.ledMat.color.setHex(0x6dffb0);
        ph.ledMat.emissive.setHex(0x6dffb0);
      }
    }

    // Server rack LEDs
    const sweeping = Date.now() - props.rackSweepAt < 1150;
    rack.leds.forEach((lm, idx) => {
      if (sweeping) {
        lm.emissiveIntensity = Math.sin(t * 18 - idx * 0.5) > 0 ? 2.2 : 0.2;
      } else if (f.cables_complete) {
        lm.emissiveIntensity = 1.4 + Math.sin(t * 5 + idx) * 0.4;
      } else {
        lm.emissiveIntensity = Math.sin(t * (2.5 + (idx % 5)) + idx) > 0 ? 1.5 : 0.25;
      }
    });

    // Exit sign flicker
    if (allowFlash && Date.now() - props.signFlickerAt < 600) {
      exitSetup.signMat.emissiveIntensity = Math.floor(t * 24) % 2 ? 1.2 : 0.1;
    } else {
      exitSetup.signMat.emissiveIntensity = 0.7;
    }

    // Live screens
    cctvLive.update(t, props.cctvChannel, Boolean(f.cctv_complete));
    termLive.update(t, Boolean(f.terminal_complete));
  };

  return {
    colliders,
    doors,
    interactables,
    update,
    syncSave,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
