// Round podium, wide enough for the feet at any angle, whose top surface sits where the crab's feet end
export function buildStage(THREE, top) {
  const stage = new THREE.Group();

  function disc(radius, height, y, material) {
    const item = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 96), material);
    item.position.y = y;
    item.receiveShadow = true;
    stage.add(item);
    return item;
  }

  disc(3.75, 0.3, top - 0.15, new THREE.MeshStandardMaterial({ color: "#2b2b2e", roughness: 0.55, metalness: 0.2 }));
  disc(3.81, 0.04, top - 0.05, new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  disc(3.74, 0.02, top, new THREE.MeshStandardMaterial({ color: "#343438", roughness: 0.6, metalness: 0.15 }));

  return stage;
}
