// Fiche exercice 3D (moteur repris d'Atlas Fitness 3D) pour Ektyron.
// Construit par tools/build-atlas3d.sh → atlas3d/atlas3d.js (expose window.A3D_ENGINE).
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
import { animationById, animations, phaseAt, faultOf } from "./lib/animations";
import { exerciseById } from "./data/exercises";
import Mannequin, { type MuscleRoles, ROLE_COLORS } from "./three/Mannequin";

type View = "face" | "profil" | "dos" | "3/4";
const VIEWS: Record<View, [number, number, number]> = {
  face: [0, 1.1, 2.8],
  profil: [2.8, 1.1, 0],
  dos: [0, 1.1, -2.8],
  "3/4": [2.0, 1.35, 2.0],
};
const TARGET_HANDS: [number, number, number] = [0, 1.5, 0];
const TARGET_BODY: [number, number, number] = [0, 0.85, 0];

function Clock({ timeRef, playing, speed, duration, onLoop }: { timeRef: React.MutableRefObject<number>; playing: boolean; speed: number; duration: number; onLoop?: () => void }) {
  useFrame((_, dt) => {
    if (!playing) return;
    const t = timeRef.current + (Math.min(dt, 0.1) * speed) / duration;
    if (t >= 1) onLoop?.();
    timeRef.current = t % 1;
  });
  return null;
}

function CameraRig({ view, nonce, target, dist = 1 }: { view: View; nonce: number; target: [number, number, number]; dist?: number }) {
  const { camera, controls } = useThree() as unknown as { camera: THREE.PerspectiveCamera; controls: { target: THREE.Vector3; update: () => void } | null };
  useEffect(() => {
    const [x, y, z] = VIEWS[view];
    camera.position.set(target[0] + (x - target[0]) * dist, target[1] + (y - target[1]) * dist, target[2] + (z - target[2]) * dist);
    if (controls) {
      controls.target.set(...target);
      controls.update();
    } else camera.lookAt(...target);
  }, [view, nonce, camera, controls, target, dist]);
  return null;
}

function rolesOf(exId: string): MuscleRoles {
  const e = exerciseById[exId];
  const r: MuscleRoles = {};
  if (!e) return r;
  e.stabilizers.forEach((m) => (r[m] = "stabilisateur"));
  e.secondary.forEach((m) => (r[m] = "secondaire"));
  e.primary.forEach((m) => (r[m] = "principal"));
  return r;
}

export interface Opts { duo?: boolean; bad?: boolean; t?: number; view?: View; paused?: boolean; anatomy?: boolean; snap?: boolean; ctl?: { set?: (t: number, v: View, dist?: number, focus?: [number, number, number]) => void } }

function Player({ exId, tech, opts = {}, active = true }: { exId: string; tech: boolean; opts?: Opts; active?: boolean }) {
  const ex = exerciseById[exId];
  const anim = ex?.animation ? animationById[ex.animation] : animationById[exId];
  const roles = useRef(rolesOf(exId)).current;
  const timeRef = useRef(opts.t ?? 0);
  const [playing, setPlaying] = useState(!opts.paused);
  const [speed, setSpeed] = useState(1);
  const [anatomy, setAnatomy] = useState(opts.anatomy ?? true);
  const [view, setView] = useState<View>(opts.view ?? "3/4");
  const [nonce, setNonce] = useState(0);
  const [phase, setPhase] = useState("");
  const [cam, setCam] = useState<{ dist: number; focus?: [number, number, number] }>({ dist: 1 });
  if (opts.ctl) opts.ctl.set = (t, v, dist = 1, focus) => { timeRef.current = t; setView(v); setCam({ dist, focus }); setNonce((n) => n + 1); };
  const [open, setOpen] = useState(false);
  // Deux temps : une répétition correcte, puis la même avec l'erreur la plus fréquente.
  const [duo, setDuo] = useState(opts.duo ?? true);
  const faultRef = useRef(!!opts.bad);
  const [bad, setBad] = useState(!!opts.bad);
  const onLoop = () => { faultRef.current = duo && !faultRef.current; setBad(faultRef.current); };

  useEffect(() => {
    const id = setInterval(() => anim && setPhase(phaseAt(anim, timeRef.current)), 150);
    return () => clearInterval(id);
  }, [anim]);

  if (!anim) return null;
  const target = cam.focus ?? anim.camTarget ?? (anim.anchor === "hands" ? TARGET_HANDS : TARGET_BODY);
  const focusKey = String(target);

  return (
    <div className="a3d-box">
      <div className="a3d-stage">
        <Canvas frameloop={active ? "always" : "never"} shadows camera={{ position: VIEWS[opts.view ?? "3/4"], fov: 40 }} dpr={[1, 2]} gl={{ preserveDrawingBuffer: !!opts.snap }}>
          <color attach="background" args={["#05070B"]} />
          <hemisphereLight args={["#ffe2c4", "#0f172a", 0.75]} />
          <directionalLight position={[3, 5, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-4, 3, -3]} intensity={0.55} color="#ff8a3d" />
          <Clock timeRef={timeRef} playing={playing} speed={speed} duration={anim.duration} onLoop={onLoop} />
          <Suspense fallback={null}>
            <Mannequin anim={anim} timeRef={timeRef} anatomy={anatomy} roles={roles} fault={faultRef} />
          </Suspense>
          <ContactShadows position={[0, 0.002, 0]} opacity={0.5} blur={2.5} scale={6} />
          <OrbitControls makeDefault enablePan={false} minDistance={opts.snap ? 0.2 : 1.5} maxDistance={7} target={target} />
          <CameraRig key={focusKey} view={view} nonce={nonce} target={target} dist={cam.dist * (anim.camDist ?? 1)} />
        </Canvas>
        {duo && <div className={"a3d-duo " + (bad ? "ko" : "ok")}>{bad ? "✗ À éviter : " + faultOf(anim).label : "✓ Bon geste"}</div>}
        <div className={"a3d-phase a3d-" + (phase === "concentrique" ? "con" : phase === "excentrique" ? "exc" : "iso")}>{phase}</div>
        {anatomy && (
          <div className="a3d-leg">
            {(["principal", "secondaire", "stabilisateur"] as const).map((r) => (
              <span key={r}><i style={{ background: ROLE_COLORS[r] }} />{r}</span>
            ))}
          </div>
        )}
        {anim.machine?.label && <div className="a3d-mach">{anim.machine.label} · <span>cyan</span> = pièces qui bougent</div>}
      </div>
      <div className="a3d-ctl">
        <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Lecture"}>{playing ? "❚❚" : "▶"}</button>
        <button className={speed === 0.5 ? "on" : ""} onClick={() => setSpeed(speed === 0.5 ? 1 : 0.5)}>×0,5</button>
        {(Object.keys(VIEWS) as View[]).map((v) => (
          <button key={v} className={view === v ? "on" : ""} onClick={() => { setView(v); setNonce((n) => n + 1); }}>{v}</button>
        ))}
        <button className={anatomy ? "on" : ""} onClick={() => setAnatomy((a) => !a)} aria-label="Muscles colorés">Muscles</button>
        <button className={duo ? "on" : ""} onClick={() => { setDuo((d) => !d); faultRef.current = false; setBad(false); }} aria-label="Bon geste puis geste à éviter">✓✗</button>
        {tech && <button className={open ? "on" : ""} onClick={() => setOpen((o) => !o)}>Technique</button>}
      </div>
      <div className="a3d-cred">Anatomie : BodyParts3D © DBCLS, CC BY 4.0 (modifié)</div>
      {tech && open && ex && (
        <div className="a3d-tech">
          <p><b>Départ</b>{ex.start}</p>
          <p><b>Mouvement</b>{ex.execution}</p>
          {ex.concentric && <p><b className="a3d-con">Effort</b>{ex.concentric}</p>}
          {ex.eccentric && <p><b className="a3d-exc">Retour</b>{ex.eccentric}</p>}
          <p><b>Respiration</b>{ex.breathing}</p>
          <p><b>Amplitude</b>{ex.amplitude}</p>
          {ex.mistakes.length > 0 && <><b>Erreurs fréquentes</b><ul>{ex.mistakes.map((m) => <li key={m}>{m}</li>)}</ul></>}
          {ex.safety.length > 0 && <><b>Sécurité</b><ul>{ex.safety.map((m) => <li key={m}>{m}</li>)}</ul></>}
          <small>Repères pédagogiques, pas un avis médical. Couleurs des muscles : sollicitation estimée, pas une mesure.</small>
        </div>
      )}
    </div>
  );
}

// ───── Vue anatomique (onglet Corps) : corps debout, muscles d'un groupe allumés ─────
const STAND_ANIM = {
  id: "stand", name: "Debout", duration: 4, anchor: "feet" as const, anchorTarget: [0, 0, 0] as [number, number, number],
  keys: [{ t: 0, pose: { shAbd: 8, elbow: 10, hipAbd: 3, knee: 2, grip: 25 } }, { t: 1, pose: { shAbd: 8, elbow: 10, hipAbd: 3, knee: 2, grip: 25 } }],
  concentric: null, props: [],
};
const ANAT_VIEWS: Record<string, [number, number, number]> = { face: [0, 1.0, 3.2], profil: [3.2, 1.0, 0], dos: [0, 1.0, -3.2], "3/4": [2.3, 1.2, 2.3] };

type AnatCtl = { set?: (r: MuscleRoles) => void; pick?: (id: string) => void };
/** Toucher court (pas un glissé) sur la scène → muscle visé (le premier devant, sous la peau). */
function Picker({ ctl }: { ctl: AnatCtl }) {
  const { gl, camera, scene } = useThree();
  useEffect(() => {
    const el = gl.domElement;
    let d: { x: number; y: number; t: number } | null = null;
    const down = (e: PointerEvent) => { d = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    const up = (e: PointerEvent) => {
      if (!d) return;
      const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y), dt = performance.now() - d.t;
      d = null;
      if (moved > 10 || dt > 600 || !ctl.pick) return;
      const r = el.getBoundingClientRect();
      const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const rc = new THREE.Raycaster();
      rc.setFromCamera(v, camera);
      const ms: THREE.Object3D[] = [];
      scene.traverse((o) => { if (o.name.startsWith("M__") && o.visible) ms.push(o); });
      const h = rc.intersectObjects(ms, false)[0];
      if (h) ctl.pick(h.object.name.split("__")[1]);
    };
    const cancel = () => { d = null; };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", cancel);
    return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", cancel); };
  }, [gl, camera, scene, ctl]);
  return null;
}

function AnatomyView({ ctl }: { ctl: AnatCtl }) {
  const [roles, setRoles] = useState<MuscleRoles>({});
  const [view, setView] = useState("face");
  const [nonce, setNonce] = useState(0);
  const timeRef = useRef(0);
  ctl.set = (r) => setRoles(r);
  return (
    <div className="a3d-box">
      <div className="a3d-stage">
        <Canvas shadows camera={{ position: ANAT_VIEWS.face, fov: 40 }} dpr={[1, 2]}>
          <color attach="background" args={["#05070B"]} />
          <hemisphereLight args={["#ffe2c4", "#0f172a", 0.75]} />
          <directionalLight position={[3, 5, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-4, 3, -3]} intensity={0.55} color="#ff8a3d" />
          <Suspense fallback={null}>
            <Mannequin anim={STAND_ANIM} timeRef={timeRef} anatomy roles={roles} />
          </Suspense>
          <ContactShadows position={[0, 0.002, 0]} opacity={0.5} blur={2.5} scale={6} />
          <OrbitControls makeDefault enablePan={false} minDistance={1.2} maxDistance={6} target={[0, 0.95, 0]} />
          <AnatCam pos={ANAT_VIEWS[view]} nonce={nonce} />
          <Picker ctl={ctl} />
        </Canvas>
        <div className="a3d-leg">
          {(["principal", "secondaire"] as const).filter((r) => r === "principal" || Object.values(roles).includes(r)).map((r) => (
            <span key={r}><i style={{ background: ROLE_COLORS[r] }} />{r === "principal" ? "choisi" : "même groupe"}</span>
          ))}
        </div>
      </div>
      <div className="a3d-ctl">
        {Object.keys(ANAT_VIEWS).map((v) => (
          <button key={v} className={view === v ? "on" : ""} onClick={() => { setView(v); setNonce((n) => n + 1); }}>{v}</button>
        ))}
      </div>
      <div className="a3d-cred">Anatomie : BodyParts3D © DBCLS, CC BY 4.0 (modifié)</div>
    </div>
  );
}
function AnatCam({ pos, nonce }: { pos: [number, number, number]; nonce: number }) {
  const { camera, controls } = useThree() as unknown as { camera: THREE.PerspectiveCamera; controls: { target: THREE.Vector3; update: () => void } | null };
  useEffect(() => {
    camera.position.set(...pos);
    if (controls) { controls.target.set(0, 0.95, 0); controls.update(); }
  }, [pos, nonce, camera, controls]);
  return null;
}


// ───── Mode « bio-scan » (HUD) : corps turquoise qui tourne lentement, muscles ciblés orange, machine visible.
// La page dessine les étiquettes : onFrame reçoit le temps de la répétition et la position à l'écran de chaque muscle ciblé.
type HudBus = { playing: boolean; speed: number; seekTo?: number | null; setBad?: (risk: string[] | null) => void; onFrame?: (f: { t: number; pts: Record<string, { x: number; y: number; front: boolean }> }) => void };
function HudScene({ anim, roles, bus }: { anim: (typeof animations)[number]; roles: MuscleRoles; bus: HudBus }) {
  const timeRef = useRef(0);
  const anchors = useRef<Record<string, THREE.Vector3>>({});
  // « Voir l'erreur » : la même animation déformée par l'erreur, muscles concernés en rouge.
  const faultRef = useRef(false);
  const [risk, setRisk] = useState<string[] | undefined>(undefined);
  bus.setBad = (r) => { faultRef.current = !!r; setRisk(r ?? undefined); };
  const { camera, size } = useThree();
  const tmp = useRef(new THREE.Vector3()).current, dir = useRef(new THREE.Vector3()).current;
  // Couleurs Ektyron : les pièces mobiles cyan de la machine passent à l'orange de l'appli (copies, sans toucher aux autres fiches).
  const { scene } = useThree();
  const swapped = useRef(new Map<string, THREE.Material>()).current;
  const CY = new Set(["22d3ee", "67e8f9", "0891b2"]);
  useFrame(() => {
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!m || Array.isArray(m) || !m.color || !CY.has(m.color.getHexString())) return;
      let n = swapped.get(m.uuid) as THREE.MeshStandardMaterial | undefined;
      if (!n) { n = m.clone(); const h = m.color.getHexString(); n.color.set(h === "22d3ee" ? "#FF7A1A" : h === "0891b2" ? "#E85D00" : "#FFAA66"); n.emissive?.set("#E85D00"); swapped.set(m.uuid, n); }
      (o as THREE.Mesh).material = n;
    });
  });
  useFrame((_, dt) => {
    if (bus.seekTo != null) { timeRef.current = bus.seekTo; bus.seekTo = null; }
    if (bus.playing) timeRef.current = (timeRef.current + (Math.min(dt, 0.1) * bus.speed) / anim.duration) % 1;
    if (!bus.onFrame) return;
    const pts: Record<string, { x: number; y: number; front: boolean }> = {};
    camera.getWorldDirection(dir);
    for (const [id, v] of Object.entries(anchors.current)) {
      if (!roles[id] && !risk?.includes(id)) continue;
      tmp.copy(v).project(camera);
      // « devant » : le muscle est du côté de la caméra par rapport à l'axe du corps
      const front = new THREE.Vector3(v.x, 0, v.z).dot(new THREE.Vector3(-dir.x, 0, -dir.z)) > -0.02;
      pts[id] = { x: (tmp.x * 0.5 + 0.5) * size.width, y: (-tmp.y * 0.5 + 0.5) * size.height, front };
    }
    bus.onFrame({ t: timeRef.current, pts });
  });
  const target = anim.camTarget ?? (anim.anchor === "hands" ? TARGET_HANDS : anim.anchor === "floor" ? ([0, 0.42, 0] as [number, number, number]) : TARGET_BODY);
  // Caméra : même angle pour tous, reculée pour les grosses machines.
  useEffect(() => {
    const k = 1.08 * (anim.camDist ?? 1);
    camera.position.set(target[0] + 2.0 * k, target[1] + 0.6 * k, target[2] - 1.9 * k);
    camera.lookAt(...target);
  }, [anim, camera]);
  return (
    <>
      <ambientLight intensity={0.35} color="#ffffff" />
      <directionalLight position={[2, 4, 3]} intensity={1.1} color="#ffffff" />
      <directionalLight position={[-3, 2, -3]} intensity={0.9} color="#FFAA66" />
      <pointLight position={[0, 1.4, 1.2]} intensity={0.6} color="#FF8A3D" distance={3} />
      <Suspense fallback={null}>
        <Mannequin anim={anim} timeRef={timeRef} anatomy roles={roles} fault={faultRef} hud={{ anchors, risk }} />
      </Suspense>
      <gridHelper args={[6, 30, "#3FE0D0", "#0F4A46"]} position={[0, 0.001, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        <ringGeometry args={[0.42, 0.45, 64]} />
        <meshBasicMaterial color="#3FE0D0" transparent opacity={0.6} />
      </mesh>
      <OrbitControls makeDefault enablePan={false} enableZoom zoomSpeed={0.8} minDistance={0.9} maxDistance={6} autoRotate autoRotateSpeed={-0.9} target={target} minPolarAngle={0.9} maxPolarAngle={1.75} />
    </>
  );
}
(window as unknown as { A3D_ENGINE: unknown }).A3D_ENGINE = {
  /** Onglet Corps : mannequin anatomique debout ; set(roles) allume les muscles (id → principal / secondaire). */
  anatomy(el: HTMLElement, roles: MuscleRoles = {}, onPick?: (id: string) => void) {
    const root = createRoot(el);
    const ctl: AnatCtl = { pick: onPick };
    root.render(<AnatomyView ctl={ctl} />);
    let pending: MuscleRoles | null = roles;
    const set = (r: MuscleRoles) => { if (ctl.set) ctl.set(r); else pending = r; };
    const iv = setInterval(() => { if (ctl.set && pending) { ctl.set(pending); pending = null; clearInterval(iv); } }, 50);
    return { stop: () => { clearInterval(iv); root.unmount(); }, set };
  },
  /** Scène « bio-scan » : animation + rôles des muscles ; renvoie stop() et les réglages lecture / vitesse. */
  hud(el: HTMLElement, animId: string, roles: MuscleRoles, onFrame?: HudBus["onFrame"]) {
    const ex = exerciseById[animId];
    const anim = animationById[animId] ?? (ex?.animation ? animationById[ex.animation] : undefined);
    if (!roles || !Object.keys(roles).length) roles = rolesOf(animId);
    const root = createRoot(el);
    const bus: HudBus = { playing: true, speed: 1, onFrame };
    let on = true;
    const draw = () => root.render(
      <Canvas frameloop={on ? "always" : "never"} camera={{ position: [2.0, 1.45, -1.9], fov: 38 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}>
        <HudScene anim={anim} roles={roles} bus={bus} />
      </Canvas>,
    );
    draw();
    return { stop: () => root.unmount(),
      /** Scène hors écran : rendu suspendu (false) / relancé (true). */
      active: (b: boolean) => { if (b !== on) { on = b; draw(); } }, play: (b: boolean) => { bus.playing = b; }, speed: (v: number) => { bus.speed = v; }, seek: (t: number) => { bus.seekTo = t; },
      /** true : geste à éviter (muscles concernés en rouge) ; false : retour au bon geste. */
      bad: (b: boolean, risk?: string[]) => bus.setBad?.(b ? risk ?? faultOf(anim).risk ?? [] : null) };
  },
  /** Données d'un exercice Atlas pour la fiche bio-scan (muscles, textes, erreur, machine). */
  info(exId: string) {
    const e = exerciseById[exId];
    const a = e?.animation ? animationById[e.animation] : animationById[exId];
    if (!e || !a) return null;
    const f = faultOf(a);
    return { ...e, anim: a.id, duration: a.duration, concentric: a.concentric, conText: e.concentric, machine: a.machine?.label ?? null,
      props: a.props.map((p) => p.kind), fault: { label: f.label, risk: f.risk ?? [] } };
  },
  anims: animations.map((a) => a.id),
  mount(el: HTMLElement, exId: string, tech = true, opts: Opts = {}) {
    const root = createRoot(el);
    let id = exId, on = true;
    const draw = () => root.render(<Player exId={id} tech={tech} opts={opts} active={on} />);
    draw();
    const stop = () => root.unmount();
    stop.show = (x: string) => { id = x; draw(); };
    /** Scène gardée en vie hors écran : rendu suspendu (false) / relancé (true), sans rien recharger. */
    stop.active = (b: boolean) => { if (b !== on) { on = b; draw(); } };
    return stop;
  },
};
