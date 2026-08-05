import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useLoader } from "@react-three/fiber";
import { Bounds, ContactShadows, Grid, Html, OrbitControls, useProgress } from "@react-three/drei";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import * as THREE from "three";
import { useI18n } from "../lib/i18n.jsx";
import { asset } from "../lib/api.js";

/* Draco-compressed GLB needs a decoder. It is served from the app's own origin
   rather than a CDN so the viewer keeps working offline and on a locked-down
   network — via asset(), so a subpath deploy resolves it too. */
const withDraco = (loader) => {
  const draco = new DRACOLoader();
  draco.setDecoderPath(asset("/draco/gltf/"));
  loader.setDRACOLoader(draco);
};

const PAPER = "#f0ebe2";
const KASHANI = "#37c3af";

const extOf = (url = "") => url.split("?")[0].split(".").pop().toLowerCase();

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
  } catch {
    return false;
  }
}

/**
 * Recentres the loaded object on the origin and rescales it to a predictable
 * size. FBX out of CAD tools is usually in centimetres or millimetres, so raw
 * units put the model either inside the camera or far outside the frustum.
 */
function Prepared({ object, scale = 1, wireframe }) {
  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    object.position.sub(centre);
    object.position.y += size.y / 2;
    return 4 / (Math.max(size.x, size.y, size.z) || 1);
  }, [object]);

  useEffect(() => {
    object.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((m) => {
        if (!m) return;
        // Models authored in SketchUp/3ds Max carry inconsistent face normals, so
        // single-sided rendering drops whole walls. Render both sides instead.
        m.side = THREE.DoubleSide;
        m.shadowSide = THREE.DoubleSide;
        // Fully transparent glass panes read as holes in the massing; keep a floor.
        if (m.transparent && m.opacity < 0.35) m.opacity = 0.35;
        m.wireframe = wireframe;
        // Remember the shaded colour so toggling back doesn't lose it.
        if (wireframe) {
          if (!m.userData.shadedColor && m.color) m.userData.shadedColor = m.color.clone();
          m.color?.set(PAPER);
        } else if (m.userData.shadedColor) {
          m.color?.copy(m.userData.shadedColor);
        }
        m.needsUpdate = true;
      });
    });
  }, [object, wireframe]);

  return (
    <group scale={fit * scale}>
      <primitive object={object} />
    </group>
  );
}

/* useLoader must be called unconditionally, so each format gets its own component. */

function FbxModel({ url, ...rest }) {
  const fbx = useLoader(FBXLoader, url);
  const object = useMemo(() => fbx.clone(true), [fbx]);
  return <Prepared object={object} {...rest} />;
}

function GltfModel({ url, ...rest }) {
  const gltf = useLoader(GLTFLoader, url, withDraco);
  const object = useMemo(() => gltf.scene.clone(true), [gltf]);
  return <Prepared object={object} {...rest} />;
}

function Loader() {
  const { progress } = useProgress();
  const { t } = useI18n();
  return (
    <Html center>
      <div className="mono" style={{ color: "var(--kashani)", fontSize: 11, whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ width: 7, height: 7, background: "var(--kashani)" }} />
        <bdi>
          {t("loading")} {Math.round(progress)}%
        </bdi>
      </div>
    </Html>
  );
}

export default function ModelViewer({ url, scale = 1, height = 560, showGrid = true }) {
  const { t } = useI18n();
  const [wireframe, setWireframe] = useState(false);
  const [visible, setVisible] = useState(false);
  const host = useRef(null);
  const supported = useMemo(webglAvailable, []);

  // Don't download a 20 MB model until the section is actually approached.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const modeButton = (mode, label) => (
    <button
      onClick={() => setWireframe(mode)}
      aria-pressed={wireframe === mode}
      className="mono"
      style={{
        fontSize: 11,
        padding: "6px 12px",
        cursor: "pointer",
        border: `1px solid ${wireframe === mode ? "var(--kashani)" : "var(--line-d-strong)"}`,
        background: wireframe === mode ? "var(--kashani-dim)" : "transparent",
        color: wireframe === mode ? "var(--kashani)" : "var(--mute)",
        transition: "color var(--dur-micro) var(--ease-draft), border-color var(--dur-micro) var(--ease-draft)"
      }}
    >
      {label}
    </button>
  );

  const Model = extOf(url) === "fbx" ? FbxModel : GltfModel;

  return (
    <div ref={host} style={{ border: "1px solid var(--line-d)", background: "var(--ink-1)" }}>
      <div style={{ display: "flex", gap: 10, padding: "12px 16px", borderBottom: "1px solid var(--line-d)", flexWrap: "wrap", alignItems: "center" }}>
        {modeButton(false, t("shaded"))}
        {modeButton(true, t("wireframe"))}
        <span className="mono" style={{ fontSize: 10, color: "var(--faint)", marginInlineStart: "auto" }}>
          <bdi>{t("dragToOrbit")}</bdi>
        </span>
      </div>

      <div style={{ height, position: "relative", background: "var(--ink-2)" }}>
        {!supported ? (
          <div className="mono" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "var(--faint)", fontSize: 11, padding: 20, textAlign: "center" }}>
            <bdi>WEBGL UNAVAILABLE — 3D VIEW DISABLED</bdi>
          </div>
        ) : visible ? (
          <Canvas
            shadows
            dpr={[1, 2]}
            camera={{ position: [5, 3.5, 6], fov: 38, near: 0.1, far: 200 }}
            onCreated={({ gl }) => {
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = 1.05;
            }}
          >
            <color attach="background" args={["#242019"]} />
            {/* Sky/ground bounce keeps the shaded sides readable rather than black. */}
            <hemisphereLight intensity={1.15} groundColor="#2e2a25" color="#ffffff" />
            <directionalLight position={[6, 9, 5]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]}>
              <orthographicCamera attach="shadow-camera" args={[-8, 8, 8, -8, 0.1, 40]} />
            </directionalLight>
            <directionalLight position={[-7, 4, -5]} intensity={0.9} color={KASHANI} />
            <directionalLight position={[0, 2, 9]} intensity={0.5} />

            <Suspense fallback={<Loader />}>
              <Bounds fit clip observe margin={1.15}>
                <Model url={url} scale={scale} wireframe={wireframe} />
              </Bounds>
              <ContactShadows position={[0, 0, 0]} opacity={0.5} scale={22} blur={2.4} far={9} color="#000000" />
            </Suspense>

            {showGrid && (
              <Grid
                position={[0, -0.001, 0]}
                args={[40, 40]}
                cellSize={0.5}
                cellThickness={0.6}
                cellColor="#3e3931"
                sectionSize={2.5}
                sectionThickness={1}
                sectionColor="#4a443a"
                fadeDistance={34}
                fadeStrength={1.4}
                infiniteGrid
              />
            )}

            <OrbitControls
              makeDefault
              enableDamping
              dampingFactor={0.07}
              minDistance={2}
              maxDistance={40}
              maxPolarAngle={Math.PI / 2.05}
              autoRotate
              autoRotateSpeed={0.5}
            />
          </Canvas>
        ) : (
          <div className="mono" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "var(--faint)", fontSize: 11 }}>
            <bdi>3D · {t("loading").toUpperCase()}</bdi>
          </div>
        )}
      </div>
    </div>
  );
}
