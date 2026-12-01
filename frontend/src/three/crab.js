// Builds the crab from simple shapes and returns the parts that get animated
export function buildCrab(THREE) {
  const material = (color, roughness = 0.45) => new THREE.MeshStandardMaterial({ color, roughness });
  const skin = shellTexture(THREE);
  // Clean, glossy red shell with faint pale freckles
  const chitin = (color) => new THREE.MeshPhysicalMaterial({
    color, map: skin, bumpMap: skin, bumpScale: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12,
  });
  const shell = chitin("#dc1f12");
  const shade = chitin("#b3140b");
  const belly = chitin("#f4dcc3");
  const white = material("#ffffff", 0.2);
  const black = material("#0b0b0b", 0.15);
  const straw = material("#e8c887", 0.9);
  const ribbon = material("#ff1fb4", 0.6);
  const up = new THREE.Vector3(0, 1, 0);
  const vector = (p) => new THREE.Vector3(...p);

  function mesh(parent, geometry, mat, position = [0, 0, 0], scale = [1, 1, 1]) {
    const item = new THREE.Mesh(geometry, mat);
    item.position.set(...position);
    item.scale.set(...scale);
    item.castShadow = true;
    item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  const ball = (parent, mat, radius, position, scale) =>
    mesh(parent, new THREE.SphereGeometry(radius, 48, 32), mat, position, scale);

  // A tapered limb segment running from one point to another
  function limb(parent, mat, from, to, startRadius, endRadius) {
    const direction = vector(to).sub(vector(from));
    const geometry = new THREE.CylinderGeometry(endRadius, startRadius, direction.length(), 20);
    const item = mesh(parent, geometry, mat);
    item.position.copy(vector(from).add(vector(to)).multiplyScalar(0.5));
    item.quaternion.setFromUnitVectors(up, direction.normalize());
    ball(parent, mat, startRadius * 1.08, from);
    return item;
  }

  const crab = new THREE.Group();
  const body = new THREE.Group();
  crab.add(body);
  ball(body, shell, 1, [0, -0.7, 0], [2.25, 1.35, 1.5]);
  ball(body, belly, 1, [0, -1.15, 0.3], [1.85, 0.9, 1.32]);

  // Shell speckles, placed on the front surface of the body
  [[-1.5, -0.2], [-1.2, 0.2], [1.55, -0.35], [1.25, 0.15], [0.8, 0.38], [-0.7, 0.4]].forEach(([x, y], i) => {
    const z = 1.5 * Math.sqrt(Math.max(0, 1 - (x / 2.25) ** 2 - (y / 1.35) ** 2));
    ball(body, shade, 0.07 + (i % 3) * 0.025, [x, y - 0.7, z]);
  });

  // Small spikes along both sides of the shell
  [-1, 1].forEach((side) => {
    [0.35, 0.1, -0.15, -0.4].forEach((angle, i) => {
      const spike = mesh(body, new THREE.ConeGeometry(0.11 - i * 0.012, 0.34, 16), shade,
        [side * 2.25 * Math.cos(angle), -0.7 + 1.35 * Math.sin(angle), 0.2]);
      spike.rotation.z = side * (angle - Math.PI / 2);
    });
    // Feelers and mouth parts
    limb(body, shade, [side * 0.2, -0.25, 1.4], [side * 0.34, 0.18, 1.78], 0.035, 0.008);
    limb(body, shade, [side * 0.32, -0.98, 1.38], [side * 0.1, -1.28, 1.5], 0.09, 0.025);
  });

  const smile = mesh(body, new THREE.TorusGeometry(0.42, 0.055, 16, 48, Math.PI), black, [0, -0.72, 1.5]);
  smile.rotation.z = Math.PI;

  const eyes = [-1, 1].map((side) => {
    limb(body, shell, [side * 0.55, 0.3, 0.7], [side * 0.72, 1.12, 0.95], 0.17, 0.13);
    const eye = new THREE.Group();
    eye.position.set(side * 0.74, 1.32, 0.98);
    body.add(eye);
    ball(eye, white, 0.38);
    ball(eye, black, 0.21, [0, 0, 0.25]);
    ball(eye, white, 0.065, [0.08, 0.09, 0.45]);
    return eye;
  });

  const hat = new THREE.Group();
  hat.position.set(0.05, 2.25, 0.25);
  hat.rotation.set(0.12, 0, -0.1);
  body.add(hat);
  mesh(hat, new THREE.CylinderGeometry(1.35, 1.4, 0.09, 64), straw);
  mesh(hat, new THREE.CylinderGeometry(0.62, 0.76, 0.6, 48), straw, [0, 0.32, 0]);
  ball(hat, straw, 0.62, [0, 0.6, 0], [1, 0.35, 1]);
  mesh(hat, new THREE.CylinderGeometry(0.73, 0.775, 0.2, 48), ribbon, [0, 0.17, 0]);

  [-1, 1].forEach((side) => {
    [0, 1, 2].forEach((i) => {
      const hip = [side * (1.7 - i * 0.15), -1.15 - i * 0.12, 0.5 - i * 0.55];
      const knee = [side * (3.05 - i * 0.2), -1.0 - i * 0.28, 0.65 - i * 0.7];
      const foot = [side * (3.35 - i * 0.35), -2.65, 0.9 - i * 0.7];
      limb(crab, shell, hip, knee, 0.24, 0.17);
      limb(crab, shade, knee, foot, 0.17, 0.02);
    });
  });

  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    crab.add(arm);
    const elbow = [side * 3.35, -0.55, 0.7];
    const wrist = [side * 4.05, 0.5, 0.7];
    limb(arm, shell, [side * 1.8, -0.55, 0.6], elbow, 0.34, 0.28);
    limb(arm, shell, elbow, wrist, 0.3, 0.34);
    ball(arm, shell, 0.62, [side * 4.2, 0.88, 0.6], [1.05, 1.15, 0.8]);
    // The back finger sits behind the card, the front finger overlaps it
    limb(arm, shell, [side * 4.65, 1.15, 0.35], [side * 4.9, 2.15, 0.25], 0.3, 0.03);
    const front = new THREE.Group();
    arm.add(front);
    limb(front, shell, [side * 3.85, 1.15, 0.95], [side * 3.9, 1.98, 1.1], 0.27, 0.05);
    front.traverse((part) => part.layers.enable(1));

    const grip = new THREE.Object3D();
    grip.position.set(side * 4.3, 1.55, 0.6);
    arm.add(grip);
    return { arm, grip, front, side };
  });

  return { crab, body, hat, eyes, arms };
}

// Draws small, soft freckles that vary the shell without making it look dirty
function shellTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const brush = canvas.getContext("2d");
  brush.fillStyle = "#f4f4f4";
  brush.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 700; i++) {
    brush.fillStyle = i % 3 ? "rgba(255,255,255,0.8)" : "rgba(190,150,140,0.18)";
    brush.beginPath();
    brush.arc(Math.random() * 512, Math.random() * 512, 0.8 + Math.random() * 1.8, 0, Math.PI * 2);
    brush.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}
