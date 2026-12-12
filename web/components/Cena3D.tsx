"use client";
import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { comprimento } from "@/lib/planta";
import { sol } from "@/lib/sol";
import type { Ambiente, Dados, Parede } from "@/lib/types";


type Bloco = { key: string; pos: [number, number, number]; tam: [number, number, number]; giro: number; cor: string; visivel: boolean; solido?: boolean };

/** Peça que cresce de baixo para cima quando entra e encolhe quando sai. No modo captura aparece instantaneamente. */
function Peca({ b, instantaneo }: { b: Bloco; instantaneo: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const k = useRef(instantaneo ? (b.visivel ? 1 : 0) : 0);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    if (instantaneo) {
      k.current = b.visivel ? 1 : 0;
      g.visible = b.visivel;
      g.scale.y = 1;
      return;
    }
    k.current = THREE.MathUtils.damp(k.current, b.visivel ? 1 : 0, 6, Math.min(dt, 0.05));
    g.visible = k.current > 0.01;
    g.scale.y = Math.max(k.current, 0.001);
  });
  return (
    <group ref={ref} position={b.pos} rotation-y={b.giro} visible={instantaneo ? b.visivel : undefined}>
      <mesh position-y={b.tam[1] / 2} castShadow receiveShadow>
        <boxGeometry args={b.tam} />
        <meshStandardMaterial color={b.cor} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Nome do ambiente como sprite (textura de canvas): sai também na captura do PDF, ao contrário de HTML sobre o canvas. */
function Rotulo({ a }: { a: Ambiente }) {
  const [tex, setTex] = useState<{ map: THREE.CanvasTexture; proporcao: number } | null>(null);
  useEffect(() => {
    const c = document.createElement("canvas");
    const g = c.getContext("2d")!;
    g.font = "600 40px system-ui, sans-serif";
    c.width = Math.ceil(g.measureText(a.nome).width) + 32; // mudar o tamanho zera o contexto
    c.height = 64;
    g.font = "600 40px system-ui, sans-serif";
    g.fillStyle = "rgba(255,255,255,0.88)";
    g.beginPath();
    g.roundRect(0, 0, c.width, c.height, 12);
    g.fill();
    g.fillStyle = "#17203a";
    g.textBaseline = "middle";
    g.fillText(a.nome, 16, 34);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    setTex({ map, proporcao: c.width / c.height });
    return () => map.dispose();
  }, [a.nome]);
  if (!tex) return null;
  const altura = 0.45;
  return (
    <sprite position={[a.x, 0.6, a.z]} scale={[altura * tex.proporcao, altura, 1]} renderOrder={10}>
      <spriteMaterial map={tex.map} depthTest={false} transparent />
    </sprite>
  );
}

/** Quebra a parede em trechos ao redor das portas e janelas. */
function trechos(w: Parede, h: number, etapa: number): Bloco[] {
  const total = comprimento(w);
  const ux = (w.x2 - w.x1) / total, uz = (w.z2 - w.z1) / total, giro = Math.atan2(-uz, ux);
  const cor = w.status === "demolir" ? (etapa === 0 ? "#f2b134" : "#ded8cc")
    : etapa >= 8 ? "#f3efe6" : etapa >= 7 ? "#cfcac0" : w.status === "nova" ? "#c4603a" : "#ded8cc";
  const visivel = w.status === "demolir" ? etapa === 0 : w.status === "nova" ? etapa >= 4 : true;
  const lista: Bloco[] = [];
  const add = (a: number, b: number, y0: number, y1: number) => {
    if (b - a < 0.01 || y1 - y0 < 0.01) return;
    const c = (a + b) / 2;
    lista.push({ key: `${w.id}-${lista.length}`, pos: [w.x1 + ux * c, y0, w.z1 + uz * c], tam: [b - a, y1 - y0, 0.15], giro, cor, visivel, solido: y0 < 1.5 });
  };
  let ini = 0;
  for (const a of [...w.aberturas].sort((x, y) => x.pos - y.pos)) {
    const base = a.tipo === "janela" ? 1 : 0;
    add(ini, a.pos, 0, h);
    add(Math.max(ini, a.pos), a.pos + a.largura, 0, base);
    add(Math.max(ini, a.pos), a.pos + a.largura, Math.min(2.1, h), h);
    ini = Math.max(ini, a.pos + a.largura);
  }
  add(ini, total, 0, h);
  return lista;
}

function montar(d: Dados, etapa: number) {
  const h = d.altura, blocos: Bloco[] = [], pilares = new Map<string, [number, number]>();
  for (const w of d.paredes) {
    if (comprimento(w) < 0.05) continue;
    blocos.push(...trechos(w, h, etapa));
    if (w.status !== "nova") continue;
    const total = comprimento(w), giro = Math.atan2(-(w.z2 - w.z1), w.x2 - w.x1);
    const meio: [number, number] = [(w.x1 + w.x2) / 2, (w.z1 + w.z2) / 2];
    blocos.push({ key: `${w.id}-f`, pos: [meio[0], 0, meio[1]], tam: [total + 0.2, 0.12, 0.3], giro, cor: "#8e949e", visivel: etapa >= 2 && etapa < 7 });
    blocos.push({ key: `${w.id}-c`, pos: [meio[0], h, meio[1]], tam: [total, 0.18, 0.17], giro, cor: etapa >= 8 ? "#f3efe6" : "#8e949e", visivel: etapa >= 5 });
    for (const [x, z] of [[w.x1, w.z1], [w.x2, w.z2]]) pilares.set(`${x.toFixed(1)}:${z.toFixed(1)}`, [x, z]);
  }
  for (const [k, [x, z]] of pilares)
    blocos.push({ key: `p${k}`, pos: [x, 0, z], tam: [0.22, h, 0.22], giro: 0, cor: etapa >= 8 ? "#f3efe6" : "#8e949e", visivel: etapa >= 3, solido: true });
  return blocos;
}

function caixa(d: Dados) {
  const ws = d.paredes.filter((w) => w.status !== "demolir");
  const xs = ws.flatMap((w) => [w.x1, w.x2]), zs = ws.flatMap((w) => [w.z1, w.z2]);
  if (!xs.length) return { cx: 0, cz: 0, w: 8, d: 8, temParedes: false };
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, temParedes: true };
}

/** Primeira pessoa: WASD/setas ou botões para andar, arrastar para olhar. */
function Caminhada({ blocos, inicio, teclas }: { blocos: Bloco[]; inicio: [number, number]; teclas: Set<string> }) {
  const { camera, gl } = useThree();
  const olhar = useRef({ yaw: 0, pitch: 0 });
  useEffect(() => {
    camera.position.set(inicio[0], 1.6, inicio[1]);
    camera.rotation.order = "YXZ";
    let ultimo: [number, number] | null = null;
    const el = gl.domElement;
    const baixa = (e: PointerEvent) => { ultimo = [e.clientX, e.clientY]; };
    const move = (e: PointerEvent) => {
      if (!ultimo) return;
      olhar.current.yaw += (e.clientX - ultimo[0]) * 0.005;
      olhar.current.pitch = THREE.MathUtils.clamp(olhar.current.pitch + (e.clientY - ultimo[1]) * 0.004, -1, 1);
      ultimo = [e.clientX, e.clientY];
    };
    const sobe = () => { ultimo = null; };
    const tecla = (e: KeyboardEvent) => {
      if ((e.target as Element | null)?.closest?.("input, textarea, select")) return;
      const k = e.key.toLowerCase();
      if (k.startsWith("arrow")) e.preventDefault();
      if (e.type === "keydown") teclas.add(k); else teclas.delete(k);
    };
    el.addEventListener("pointerdown", baixa);
    addEventListener("pointermove", move);
    addEventListener("pointerup", sobe);
    addEventListener("keydown", tecla);
    addEventListener("keyup", tecla);
    return () => {
      el.removeEventListener("pointerdown", baixa);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", sobe);
      removeEventListener("keydown", tecla);
      removeEventListener("keyup", tecla);
      teclas.clear();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dt) => {
    const t = (...k: string[]) => (k.some((x) => teclas.has(x)) ? 1 : 0);
    const f = t("w", "arrowup") - t("s", "arrowdown"), l = t("d", "arrowright") - t("a", "arrowleft");
    const { yaw, pitch } = olhar.current, v = 2.8 * Math.min(dt, 0.05);
    const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * l) * v, dz = (-Math.cos(yaw) * f - Math.sin(yaw) * l) * v;
    const bate = (x: number, z: number) => blocos.some((b) => {
      if (!b.solido || !b.visivel) return false;
      const rx = x - b.pos[0], rz = z - b.pos[2], c = Math.cos(b.giro), s = Math.sin(b.giro);
      return Math.abs(rx * c - rz * s) < b.tam[0] / 2 + 0.2 && Math.abs(rx * s + rz * c) < b.tam[2] / 2 + 0.2;
    });
    if (!bate(camera.position.x + dx, camera.position.z)) camera.position.x += dx;
    if (!bate(camera.position.x, camera.position.z + dz)) camera.position.z += dz;
    camera.rotation.set(pitch, yaw, 0);
  });
  return null;
}

/** Ajusta FOV e reposiciona a câmera ao alternar entre orbitar e caminhar sem recriar o contexto WebGL. */
function AjusteCamera({ andando, posOrbita }: { andando: boolean; posOrbita: [number, number, number] }) {
  const { camera } = useThree();
  const anterior = useRef(andando);
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = andando ? 70 : 45;
      camera.updateProjectionMatrix();
    }
    if (anterior.current && !andando) {
      camera.position.set(...posOrbita);
    }
    anterior.current = andando;
  }, [andando, camera, posOrbita]);
  return null;
}

/** Luz direcional apontada para o centro da planta (não para a origem 0,0,0). */
function SolLuz({ cx, cz, pos, intensidade, sombras }: {
  cx: number; cz: number; pos: [number, number, number]; intensidade: number; sombras: boolean;
}) {
  const alvo = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    alvo.position.set(cx, 0, cz);
    alvo.updateMatrixWorld();
  }, [alvo, cx, cz]);
  return (
    <>
      <primitive object={alvo} />
      <directionalLight
        target={alvo}
        position={[cx + pos[0], pos[1], cz + pos[2]]}
        intensity={intensidade}
        castShadow={sombras}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
      />
    </>
  );
}

/** capturar: guarda o buffer do WebGL para toDataURL (PDF). Fica desligado nas telas normais por custar memória. */
type Props = {
  dados: Dados; etapa: number; capturar?: boolean;
  andando?: boolean; semTeto?: boolean; hora?: number; sombras?: boolean;
  teclas?: Set<string>; // teclas de caminhada vindas do visualizador (botões na tela)
  cheia?: boolean; // ocupa o contêiner inteiro em vez de ser um cartão
};

export default function Cena3D({ dados, etapa, capturar = false, andando = false, semTeto = false, hora = 11, sombras = true, teclas: teclasFora, cheia = false }: Props) {
  const interno = useMemo(() => new Set<string>(), []);
  const teclas = teclasFora ?? interno;
  const luz = sol(hora);
  const blocos = useMemo(() => montar(dados, etapa), [dados, etapa]);
  const { cx, cz, w, d, temParedes } = useMemo(() => caixa(dados), [dados]);
  const raio = Math.max(w, d, 6);
  const sobe = raio * 0.1, agua = Math.hypot(d / 2 + 0.3, sobe);
  const posOrbita = useMemo<[number, number, number]>(() => [cx + raio, raio * 1.1, cz + raio * 1.3], [cx, cz, raio]);

  return (
      <div className={cheia ? "cena-cheia" : "card tela"}>
        <Canvas shadows={sombras} gl={{ preserveDrawingBuffer: capturar }} camera={{ position: posOrbita, fov: andando ? 70 : 45 }}>
          <AjusteCamera andando={andando} posOrbita={posOrbita} />
          <color attach="background" args={[luz.ceu]} />
          <hemisphereLight args={["#ffffff", andando ? "#d8d0c2" : "#6d7a55", luz.ambiente]} />
          <SolLuz cx={cx} cz={cz} pos={luz.pos} intensidade={luz.intensidade} sombras={sombras} />
          <mesh rotation-x={-Math.PI / 2} position={[cx, -0.03, cz]} receiveShadow>
            <planeGeometry args={[120, 120]} />
            <meshStandardMaterial color="#8fae6d" />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[cx, 0, cz]} receiveShadow>
            <planeGeometry args={[w, d]} />
            <meshStandardMaterial color={etapa >= 7 ? "#cdb89a" : "#a59c90"} />
          </mesh>
          {dados.ambientes.map((a) => <Rotulo key={a.id} a={a} />)}
          {blocos.map((b) => <Peca key={b.key} b={b} instantaneo={capturar} />)}
          {etapa >= 6 && temParedes && [-1, 1].map((lado) => (
            <mesh key={lado} position={[cx, dados.altura + 0.18 + sobe / 2, cz + lado * (d / 4 + 0.15)]} rotation-x={lado * Math.atan2(sobe, d / 2 + 0.3)} castShadow>
              <boxGeometry args={[w + 0.6, 0.08, agua]} />
              <meshStandardMaterial color="#3f5373" transparent opacity={semTeto ? 0.22 : 1} depthWrite={!semTeto} />
            </mesh>
          ))}
          {andando
            ? <Caminhada blocos={blocos} inicio={[cx, cz + d / 2 + 3]} teclas={teclas} />
            : <OrbitControls target={[cx, 1, cz]} maxPolarAngle={1.45} />}
        </Canvas>
      </div>
  );
}
