import { useEffect, useRef, useState } from "react";
import { buildCrab } from "../three/crab.js";
import { buildStage } from "../three/stage.js";

const VIEW_WIDTH = 12.6;
const DISTANCE = 14.8;
const FLOOR = -2.66;
const FOV = 35;
const DRAG_SPEED = 0.008;
const TURN = Math.PI * 2;

// Renders a crab that can be spun by dragging, with each child card pinned to a claw
export default function CrabScene({ children }) {
  const stage = useRef(null);
  const back = useRef(null);
  const front = useRef(null);
  const [state, setState] = useState("loading");

  useEffect(() => {
    let active = true;
    let cleanup = () => {};

    // Loaded on demand so other pages do not download Three.js
    import("three").then((THREE) => {
      if (!active) return;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
      const renderers = [back, front].map((ref) => {
        const renderer = new THREE.WebGLRenderer({ canvas: ref.current, antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        return renderer;
      });

      const lights = [
        new THREE.HemisphereLight("#ffffff", "#2a1410", 1.6),
        new THREE.DirectionalLight("#ffffff", 2.4),
        new THREE.DirectionalLight("#ff1fb4", 2.2),
        new THREE.DirectionalLight("#ffffff", 1.4),
      ];
      lights[1].position.set(3, 9, 6);
      lights[2].position.set(-8, 2, -4);
      lights[3].position.set(8, 3, -5);
      // Only the main light casts shadows
      const key = lights[1];
      renderers[0].shadowMap.enabled = true;
      renderers[0].shadowMap.type = THREE.PCFSoftShadowMap;
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.03;
      key.shadow.radius = 4;

      lights.forEach((light) => {
        light.layers.enable(1);
        scene.add(light);
      });

      const { crab, body, hat, eyes, arms } = buildCrab(THREE);
      scene.add(crab, buildStage(THREE, FLOOR));

      const cards = [...stage.current.querySelectorAll("[data-claw]")];
      const point = new THREE.Vector3();
      const mouse = { x: 0, y: 0 };
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let width = 0;
      let height = 0;
      let frame;
      // yaw eases towards "target"; "spin" is the speed left over after a drag
      let yaw = 0;
      let target = 0;
      let spin = 0;
      let dragX = null;
      const area = stage.current;

      const resize = () => {
        width = stage.current.clientWidth;
        height = back.current.clientHeight;
        renderers.forEach((renderer) => renderer.setSize(width, height, false));
        camera.aspect = width / height;
        // Moves the camera back on narrow screens so both claws stay visible
        const visible = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360) * camera.aspect;
        camera.position.set(0, 2.2, DISTANCE * Math.max(1, VIEW_WIDTH / visible));
        camera.lookAt(0, 0.3, 0);
        camera.updateProjectionMatrix();
      };
      const look = (event) => {
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = (event.clientY / window.innerHeight) * 2 - 1;
      };

      const grab = (event) => {
        if (event.button !== 0 || event.target.closest(".crab-card")) return;
        event.preventDefault();
        dragX = event.clientX;
        spin = 0;
        area.setPointerCapture(event.pointerId);
        area.classList.add("dragging");
      };
      const drag = (event) => {
        if (dragX === null) return;
        spin = (event.clientX - dragX) * DRAG_SPEED;
        target += spin;
        dragX = event.clientX;
      };
      const release = () => {
        dragX = null;
        area.classList.remove("dragging");
      };
      const faceFront = () => {
        spin = 0;
        target = Math.round(target / TURN) * TURN;
      };
      const reset = (event) => !event.target.closest(".crab-card") && faceFront();
      const typing = (event) => event.target.matches("input") && faceFront();
      const keys = (event) => {
        const step = { ArrowLeft: -0.35, ArrowRight: 0.35 }[event.key];
        if (!step || event.target !== back.current) return;
        event.preventDefault();
        spin = 0;
        target += step;
      };

      const render = (now) => {
        const time = still ? 0 : now / 1000;
        // The feet stay on the stage while the body breathes and the hat hovers
        body.position.y = Math.sin(time * 1.6) * 0.05;
        hat.position.y = 2.28 + Math.sin(time * 2.1) * 0.1;
        hat.rotation.y = Math.sin(time * 0.7) * 0.25;
        body.rotation.y += (mouse.x * 0.12 - body.rotation.y) * 0.05;
        const blink = time % 4 > 3.85 ? 0.12 : 1;
        eyes.forEach((eye) => {
          eye.scale.y = blink;
          eye.rotation.set(mouse.y * 0.3, mouse.x * 0.45, 0);
        });
        arms.forEach(({ arm, side }) => {
          arm.position.y = Math.sin(time * 1.6 + side) * 0.08;
        });

        if (dragX === null && !still) {
          target += spin;
          spin *= 0.93;
        }
        yaw += (target - yaw) * (still ? 1 : 0.16);
        crab.rotation.y = yaw;

        scene.updateMatrixWorld();
        camera.updateMatrixWorld();
        arms.forEach(({ grip, front: pincer }, i) => {
          grip.getWorldPosition(point);
          const depth = point.z;
          // A claw that swings round the back takes its card behind the crab
          const behind = depth < 0;
          pincer.traverse((part) => (behind ? part.layers.disable(1) : part.layers.enable(1)));
          point.project(camera);
          const card = cards[i];
          const half = card.offsetWidth / 2;
          const x = Math.min(Math.max(((point.x + 1) / 2) * width, half + 8), width - half - 8);
          // Never lets a card leave the top of the screen
          const y = Math.max(((1 - point.y) / 2) * height, card.offsetHeight + 12);
          card.classList.toggle("behind", behind);
          card.style.setProperty("--x", `${x}px`);
          card.style.setProperty("--y", `${y}px`);
          card.style.setProperty("--size", Math.min(1.08, Math.max(0.78, 1 + (depth - 0.6) * 0.045)));
          card.style.setProperty("--turn", `${Math.sin(yaw) * 28}deg`);
        });

        camera.layers.set(0);
        renderers[0].render(scene, camera);
        camera.layers.set(1);
        renderers[1].render(scene, camera);
        frame = requestAnimationFrame(render);
      };

      resize();
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", look);
      area.addEventListener("pointerdown", grab);
      area.addEventListener("pointermove", drag);
      area.addEventListener("pointerup", release);
      area.addEventListener("pointercancel", release);
      area.addEventListener("dblclick", reset);
      area.addEventListener("focusin", typing);
      area.addEventListener("keydown", keys);
      frame = requestAnimationFrame(render);
      setState("ready");

      cleanup = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", look);
        area.removeEventListener("pointerdown", grab);
        area.removeEventListener("pointermove", drag);
        area.removeEventListener("pointerup", release);
        area.removeEventListener("pointercancel", release);
        area.removeEventListener("dblclick", reset);
        area.removeEventListener("focusin", typing);
        area.removeEventListener("keydown", keys);
        scene.traverse((item) => {
          item.geometry?.dispose();
          item.material?.map?.dispose();
          item.material?.dispose();
        });
        renderers.forEach((renderer) => renderer.dispose());
      };
    }).catch((error) => {
      console.error("3D scene failed:", error);
      if (active) setState("failed");
    });

    return () => {
      active = false;
      cleanup();
    };
  }, []);

  return (
    <div ref={stage} className={`crab-stage ${state}`}>
      <canvas ref={back} className="crab-back" role="img" tabIndex={0}
        aria-label="Crab on a stage, wearing a floating beach hat and holding two cards. Use the arrow keys to spin it." />
      {children}
      <canvas ref={front} className="crab-front" aria-hidden="true" />
      {state === "ready" && <p className="crab-hint">Drag to spin the crab · double-click to reset</p>}
      {state !== "ready" && (
        <p className="crab-status">{state === "loading" ? "Loading the crab..." : "The 3D crab could not load."}</p>
      )}
    </div>
  );
}
