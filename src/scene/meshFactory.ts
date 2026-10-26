import * as THREE from "three";
import { type AssetId } from "../catalog";

/**
 * Stage 1 procedural prototype components.
 * Do not use these meshes to claim species accuracy or engineering feasibility.
 */
const woodMaterial = () => new THREE.MeshStandardMaterial({ color: 0x846a4d, roughness: 0.94 });
const leafMaterial = (color: number) => new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.85 });

function connect(group: THREE.Group, start: THREE.Vector3, end: THREE.Vector3, radius: number, material: THREE.Material): void {
  const direction = new THREE.Vector3().subVectors(end, start);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.65, radius, direction.length(), 7), material);
  mesh.position.copy(start).addScaledVector(direction, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  group.add(mesh);
}

function makeRock(smooth: boolean): THREE.Group {
  const group = new THREE.Group();
  const stone = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.52, smooth ? 1 : 0),
    new THREE.MeshStandardMaterial({ color: smooth ? 0xa4a096 : 0x788685, roughness: 1 })
  );
  stone.scale.set(1.0, smooth ? 0.59 : 0.91, 0.8);
  stone.castShadow = stone.receiveShadow = true;
  group.add(stone);
  return group;
}

function makeWood(): THREE.Group {
  const group = new THREE.Group();
  const material = woodMaterial();
  const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  connect(group, vec(-0.36, 0, 0), vec(0.16, 0.65, 0), 0.13, material);
  connect(group, vec(0.16, 0.65, 0), vec(0.72, 1.19, -0.12), 0.083, material);
  connect(group, vec(0.15, 0.65, 0), vec(-0.36, 1.18, 0.28), 0.07, material);
  connect(group, vec(0.48, 0.96, -0.09), vec(0.94, 1.27, 0.12), 0.045, material);
  return group;
}

function makePlant(type: "anubias" | "fern" | "grass"): THREE.Group {
  const group = new THREE.Group();
  const green = type === "anubias" ? 0x37835c : type === "fern" ? 0x5b9b6c : 0x82ad77;
  const material = leafMaterial(green);
  const count = type === "grass" ? 19 : 11;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4;
    const span = type === "grass" ? 0.19 : 0.36;
    const height = (type === "grass" ? 0.4 : 0.65) + ((i * 13) % 11) / 25;
    const endpoint = new THREE.Vector3(Math.cos(angle) * span, height, Math.sin(angle) * span);
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(endpoint.x * 0.32, height * 0.5, endpoint.z * 0.32),
      endpoint
    );
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 8, type === "grass" ? 0.009 : 0.014, 4, false), material
    );
    group.add(stem);
    if (type !== "grass") {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 7), material);
      leaf.scale.set(type === "fern" ? 0.09 : 0.16, 0.04, type === "fern" ? 0.21 : 0.28);
      leaf.position.copy(endpoint);
      leaf.rotation.y = angle;
      group.add(leaf);
    }
  }
  return group;
}

function makeFish(blue: boolean): THREE.Group {
  const group = new THREE.Group();
  const color = blue ? 0x6aadc1 : 0xd5a56f;
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.12 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), material);
  body.scale.set(0.31, 0.16, 0.095);
  body.castShadow = true;
  group.add(body);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 3), material);
  fin.rotation.z = -Math.PI / 2;
  fin.position.x = -0.37;
  fin.name = "tail";
  group.add(fin);
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x13252a })
  );
  eye.position.set(0.22, 0.05, 0.09);
  group.add(eye);
  return group;
}

export function makeAssetMesh(id: AssetId): THREE.Group {
  switch (id) {
    case "seiryu": return makeRock(false);
    case "riverstone": return makeRock(true);
    case "driftwood": return makeWood();
    case "anubias": return makePlant("anubias");
    case "fern": return makePlant("fern");
    case "grass": return makePlant("grass");
    case "goldfish": return makeFish(false);
    case "bluefish": return makeFish(true);
  }
}

export function disposeTree(object: THREE.Object3D): void {
  const materials = new Set<THREE.Material>();
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.dispose();
    const material = child.material;
    for (const entry of Array.isArray(material) ? material : [material]) materials.add(entry);
  });
  for (const material of materials) material.dispose();
}
