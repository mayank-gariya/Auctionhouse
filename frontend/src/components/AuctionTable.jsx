import { useEffect, useRef, useState } from "react";
import { buildItem } from "../three/items.js";
import { artType } from "./ItemArt.jsx";

const VIEW_WIDTH = 15;
const TABLE_RADIUS = 5;
const TILT = (38 * Math.PI) / 180;
const HEADROOM = 90;
const REST = 1.15;
const FLIGHT = 2.2;

// Spins fast, dips, then launches upward, matching the opening crab
function flyAway(object, light, age, distance) {
  const spin = Math.min(age / 1.2, 1);
  object.rotation.y = spin * spin * Math.PI * 10;
  const lift = Math.max(0, (age - 1.05) / (FLIGHT - 1.05));
  const dip = lift < 0.2 ? -Math.sin((lift / 0.2) * Math.PI) * 0.35 : 0;
  object.position.y = REST + dip + Math.max(0, lift - 0.2) ** 2 * distance * 1.8;
  light.visible = lift > 0.1;
  light.position.y = object.position.y - 2.2;
  light.material.opacity = Math.min(lift * 2, 1) * (1 - lift) * 1.4;
}

export default function AuctionTable({ item }) {
  const area = useRef(null);
  const canvas = useRef(null);
  const show = useRef(null);
  const latest = useRef(item);
  const [failed, setFailed] = useState(false);
  latest.current = item;

  useEffect(() => {
    show.current?.(item);
  }, [item?.id, item?.title]);

  useEffect(() => {
    let active = true;
    let cleanup = () => {};

    import("three").then((THREE) => {
      if (!active) return;

      const renderer = new THREE.WebGLRenderer({ canvas: canvas.current, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
      camera.position.set(0, Math.sin(TILT) * 30, Math.cos(TILT) * 30);
      camera.lookAt(0, 0, 0);

      const key = new THREE.DirectionalLight("#ffffff", 1.5);
      key.position.set(2, 9, 5);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
      // Pink light from the left tints that side of every item
      const pink = new THREE.DirectionalLight("#ff1fb4", 4);
      pink.position.set(-9, 2.5, 2);
      scene.add(new THREE.HemisphereLight("#ffffff", "#150a12", 0.8), key, pink);

      const table = new THREE.Group();
      scene.add(table);
      const disc = (radius, height, y, material) => {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 96), material);
        mesh.position.y = y;
        mesh.receiveShadow = true;
        table.add(mesh);
      };
      disc(TABLE_RADIUS, 0.45, -0.25, new THREE.MeshStandardMaterial({ color: "#222226", roughness: 0.4, metalness: 0.35 }));
      disc(TABLE_RADIUS + 0.07, 0.07, -0.04, new THREE.MeshBasicMaterial({ color: "#ffffff" }));
      disc(TABLE_RADIUS - 0.06, 0.06, 0, new THREE.MeshStandardMaterial({ color: "#2c2a30", roughness: 0.7 }));
      disc(1.5, 0.12, 0.08, new THREE.MeshStandardMaterial({ color: "#111114", roughness: 0.25, metalness: 0.5 }));

      const beam = () => {
        const mesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.9, 3.4, 32, 1, true),
          new THREE.MeshBasicMaterial({ color: "#ff6fd0", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        mesh.visible = false;
        scene.add(mesh);
        return mesh;
      };

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const leaving = [];
      let current = null;
      let distance = 10;
      let frame;
      const clock = () => performance.now() / 1000;

      show.current = (next) => {
        if (current?.id === next?.id) return;
        if (current) {
          if (still) scene.remove(current.object);
          else leaving.push({ ...current, light: beam(), start: clock() });
          current = null;
        }
        if (next) {
          const object = buildItem(THREE, artType(next.title));
          object.position.y = REST;
          object.visible = false;
          scene.add(object);
          // A new item waits for the previous one to leave
          current = { id: next.id, object, start: clock() + (leaving.length ? FLIGHT : 0) };
        }
      };

      const resize = () => {
        const width = area.current.clientWidth;
        const height = area.current.clientHeight;
        const unit = VIEW_WIDTH / width;
        renderer.setSize(width, height + HEADROOM, false);
        camera.left = -VIEW_WIDTH / 2;
        camera.right = VIEW_WIDTH / 2;
        camera.bottom = (-height / 2) * unit;
        camera.top = (height / 2 + HEADROOM) * unit;
        camera.updateProjectionMatrix();
        // Stretches the table depth to stay inside the ring of seats
        table.scale.z = (0.27 * height * unit) / Math.sin(TILT) / TABLE_RADIUS;
        distance = camera.top * 2;
      };

      const render = () => {
        const time = clock();
        if (current && time >= current.start) {
          const age = time - current.start;
          const drop = still ? 1 : Math.min(age / 0.7, 1);
          current.object.visible = true;
          current.object.position.y = REST + (1 - drop) ** 3 * 4 + (still ? 0 : Math.sin(time * 1.8) * 0.1);
          current.object.rotation.y = still ? -0.35 : Math.sin(time * 0.7) * 0.7;
        }
        for (let i = leaving.length - 1; i >= 0; i--) {
          const { object, light, start } = leaving[i];
          object.visible = true;
          flyAway(object, light, time - start, distance);
          if (time - start > FLIGHT) {
            scene.remove(object, light);
            leaving.splice(i, 1);
          }
        }
        renderer.render(scene, camera);
        frame = requestAnimationFrame(render);
      };

      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(area.current);
      show.current(latest.current);
      render();

      cleanup = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        show.current = null;
        scene.traverse((part) => {
          part.geometry?.dispose();
          part.material?.dispose();
        });
        renderer.dispose();
      };
    }).catch((error) => {
      console.error("3D table failed:", error);
      if (active) setFailed(true);
    });

    return () => {
      active = false;
      cleanup();
    };
  }, []);

  return (
    <div ref={area} id="table-3d" className={`table-3d ${failed ? "failed" : ""}`}>
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
