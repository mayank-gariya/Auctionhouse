// Small 3D models for the lots shown on the auction table
export function buildItem(THREE, type) {
  const make = (color, roughness = 0.35, metalness = 0.1) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const white = make("#f5f3f7");
  const black = make("#111114", 0.15, 0.5);
  const pink = make("#ff1fb4", 0.4);
  const item = new THREE.Group();

  const add = (geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    item.add(mesh);
    return mesh;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const tube = (radius, length) => new THREE.CylinderGeometry(radius, radius, length, 48);

  if (type === "vr") {
    add(box(2, 0.95, 0.9), white);
    add(box(1.75, 0.65, 0.12), black, [0, 0, 0.48]);
    add(new THREE.TorusGeometry(1, 0.11, 16, 64), black, [0, 0, -0.35], [Math.PI / 2, 0, 0]);
    add(tube(0.07, 0.05), pink, [0.65, -0.05, 0.57], [Math.PI / 2, 0, 0]);
  } else if (type === "glasses") {
    [-1, 1].forEach((side) => {
      add(new THREE.TorusGeometry(0.48, 0.09, 16, 64), black, [side * 0.62, 0, 0.5]);
      add(tube(0.45, 0.04), make("#8f6bff", 0.05, 0.6), [side * 0.62, 0, 0.5], [Math.PI / 2, 0, 0]);
      add(box(0.09, 0.09, 1.3), black, [side * 1.14, 0.08, -0.15]);
    });
    add(box(0.32, 0.09, 0.09), black, [0, 0.12, 0.5]);
  } else if (type === "camera") {
    add(box(1.9, 1.15, 0.7), white);
    add(box(1.92, 0.62, 0.72), black, [0, -0.05, 0]);
    add(box(0.65, 0.25, 0.55), black, [-0.25, 0.68, 0]);
    add(tube(0.5, 0.4), white, [0, -0.05, 0.52], [Math.PI / 2, 0, 0]);
    add(tube(0.36, 0.5), black, [0, -0.05, 0.56], [Math.PI / 2, 0, 0]);
    add(box(0.3, 0.13, 0.12), pink, [0.62, 0.4, 0.36]);
  } else {
    add(box(1.3, 1, 1.3), white);
    add(box(1.45, 0.28, 1.45), white, [0, 0.6, 0]);
    add(box(0.25, 1.32, 1.47), pink, [0, 0.1, 0]);
    add(box(1.47, 1.32, 0.25), pink, [0, 0.1, 0]);
    add(new THREE.TorusGeometry(0.24, 0.08, 12, 32), pink, [0, 0.9, 0]);
  }
  return item;
}
