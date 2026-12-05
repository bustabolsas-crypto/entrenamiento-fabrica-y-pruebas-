/* PopaBarco: la popa del barco vista desde cubierta, mirando la estela, en el MISMO mar del atardecer (usa MarAtardecer
 * de fondo). Es donde se ve el MECANISMO de la corredera: carrete con la cuerda, mano en la borda, tabla que cae al agua,
 * nudos que pasan por la mano y se cuentan, reloj de arena sobre la borda con su número grabado.
 *
 * momento:
 *   'listo'  → la tabla espera sobre la borda, la cuerda floja (antes de medir)
 *   'tirar'  → la tabla sale volando, cae al agua (salpica) y se queda atrás
 *   'corre'  → la cuerda corre: cada nudo que pasa por la mano suma 1 en la placa (el número sube CUANDO pasa el nudo)
 *   'medir'  → cuerda casi quieta: se marca la distancia entre dos nudos ("14 m"), se ilumina el reloj ("28 s") y la placa dice el resultado
 *
 * Zona segura de TikTok: nada importante abajo a la derecha ni debajo de y≈1400 (ahí van subtítulos y botones).
 * Todo sale de useCurrentFrame(); nada de Math.random(). */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { MarAtardecer } from './MarAtardecer';
import { armarConteo } from './conteo';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  momento?: 'listo' | 'tirar' | 'corre' | 'medir';
  hora?: 'atardecer' | 'noche' | 'dia';
  nudos?: number; // 'corre': cuántos nudos pasan por la mano (1 a 9)
  unidad?: string; // texto chico bajo el número de la placa cuando termina de contar, ej. "nudos"
  reloj?: boolean | { texto?: string }; // reloj de arena sobre la borda; texto grabado en su base, ej. "28 s"
  marca?: string; // 'medir': distancia entre dos nudos, ej. "14 m"
  resultado?: string; // 'medir': lo que dice la placa al final, ej. "1 nudo"
  piel?: string;
  cuentaFrames?: number[]; // lo llena producir.js desde "contarEn": cuándo dice la voz cada número
};

const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

export const PopaBarco: React.FC<Props> = ({ duracionFrames = 120, momento = 'corre', hora = 'atardecer', nudos = 5, unidad = '', reloj = true, marca, resultado, piel = '#e0a77a', cuentaFrames }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = (W / 1080) * 1.2; // primer plano de la popa: todo un poco más grande
  const D = duracionFrames;

  // medidas de la cubierta
  const bordaY = H * 0.68; // parte de arriba de la borda
  const cuerdaY = bordaY - 12 * k; // la cuerda descansa sobre la borda
  const carreteX = W * 0.17;
  const carreteR = 130 * k;
  const manoX = W * 0.5;
  const relojX = W * 0.7;
  const sep = W * 0.22; // distancia en pantalla entre dos nudos

  // ── la cuerda: velocidad y cruces de nudos ──
  let recorrido = 0; // cuánto ha corrido la cuerda (px)
  let contados = 0;
  let fUltimo = -999;
  const tiempos: number[] = [];
  if (momento === 'corre') {
    const c = armarConteo({ n: nudos, sep, duracion: D, cuentaFrames });
    tiempos.push(...c.tiempos);
    recorrido = c.avance(f) - 58 * k; // en tiempos[i] el nudo i TOCA los dedos (orilla izquierda de la mano): ahí se cuenta
    contados = c.contados(f);
    fUltimo = contados > 0 ? tiempos[contados - 1] : -999;
  } else if (momento === 'medir') {
    recorrido = f * 0.35 * k; // casi quieta
  }
  const brinco = contados > 0 ? spring({ frame: f - fUltimo, fps, config: { damping: 7, stiffness: 160 } }) : 0;

  // nudos sobre la borda (entre el carrete y la mano)
  const nudosBorda: number[] = [];
  if (momento === 'corre') {
    for (let i = 0; i < nudos + 2; i++) {
      const x = manoX + recorrido - i * sep; // el nudo i llega a la mano cuando recorrido = i*sep
      if (x > carreteX + carreteR * 0.4 && x < manoX + 60 * k) nudosBorda.push(x);
    }
  } else if (momento === 'medir') {
    const x0 = manoX - 50 * k + (recorrido % (W * 0.02));
    nudosBorda.push(x0, x0 - sep);
  } else {
    nudosBorda.push(carreteX + carreteR + 50 * k);
  }

  // ── la tabla (barquilla): dónde está y qué tan lejos ──
  let tabla = { x: W * 0.76, y: bordaY - 52 * k, esc: 1, rot: Math.sin(f / 9) * 4, enAgua: false };
  let salpica = -1; // frame en que cae al agua
  if (momento === 'tirar') {
    const a = D * 0.28, b = D * 0.58;
    if (f >= a && f < b) {
      const t = (f - a) / (b - a);
      tabla = { x: interpolate(t, [0, 1], [W * 0.76, W * 0.49]), y: interpolate(t, [0, 1], [bordaY - 52 * k, H * 0.635]) - Math.sin(t * Math.PI) * H * 0.16,
        esc: interpolate(t, [0, 1], [1, 0.62]), rot: t * 300, enAgua: false };
    } else if (f >= b) {
      const t = interpolate(f, [b, D], [0, 1], clamp);
      tabla = { x: W * 0.49, y: interpolate(t, [0, 1], [H * 0.635, H * 0.585]), esc: interpolate(t, [0, 1], [0.62, 0.42]), rot: Math.sin(f / 7) * 6, enAgua: true };
    }
    salpica = b;
  } else if (momento === 'corre' || momento === 'medir') {
    const t = interpolate(f, [0, D], [0, 1]);
    const lejos = momento === 'corre' ? interpolate(t, [0, 1], [0, 1]) : 0.6 + t * 0.1;
    tabla = { x: W * 0.495, y: interpolate(lejos, [0, 1], [H * 0.6, H * 0.525]), esc: interpolate(lejos, [0, 1], [0.42, 0.2]), rot: Math.sin(f / 7) * 6, enAgua: true };
  }

  // reloj de arena: cuánto ha caído
  const conReloj = !!reloj;
  const relojTexto = typeof reloj === 'object' ? reloj.texto : undefined;
  const pArena = momento === 'corre' ? interpolate(f, [D * 0.1, D * 0.9], [0, 1], clamp) : momento === 'medir' ? 1 : 0;
  // 'medir': primero se ilumina la marca de la cuerda, luego el reloj, luego la placa con el resultado
  const luzMarca = momento === 'medir' ? interpolate(f, [D * 0.08, D * 0.18, D * 0.42, D * 0.5], [0, 1, 1, 0.35], clamp) : 0;
  const luzReloj = momento === 'medir' ? interpolate(f, [D * 0.42, D * 0.5, D * 0.7, D * 0.78], [0, 1, 1, 0.35], clamp) : 0;
  const sResultado = momento === 'medir' && resultado ? spring({ frame: f - D * 0.7, fps, config: { damping: 10 } }) : 0;

  const giro = (recorrido / carreteR) * (180 / Math.PI); // el carrete gira con la cuerda que suelta
  const tiron = momento === 'corre' ? Math.sin(f / 3) * 2 * k : 0;

  // punto donde la cuerda sale de la mano hacia la tabla
  const manoY = cuerdaY + tiron;
  const dibujaCuerdaTabla = momento !== 'listo' && !(momento === 'tirar' && f < D * 0.28);

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* el mismo mar del video */}
      <MarAtardecer duracionFrames={D} hora={hora} horizonte={0.5} />

      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="pbMadera" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#8a5a2e" /><stop offset="1" stopColor="#4a2b12" /></linearGradient>
          <linearGradient id="pbCubierta" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5a3818" /><stop offset="1" stopColor="#1e1006" /></linearGradient>
          <linearGradient id="pbManga" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#2a3f7a" /><stop offset="1" stopColor="#121b3d" /></linearGradient>
          <linearGradient id="pbPiel" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={piel} /><stop offset="1" stopColor="#b97c52" /></linearGradient>
          <linearGradient id="pbArena" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f3d08a" /><stop offset="1" stopColor="#c99645" /></linearGradient>
          <linearGradient id="pbLaton" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f6d58a" /><stop offset="1" stopColor="#a97a2c" /></linearGradient>
        </defs>

        {/* estela: franja clara que se aleja hasta el horizonte */}
        <path d={`M${W * 0.36} ${bordaY} L${W * 0.485} ${H * 0.505} L${W * 0.515} ${H * 0.505} L${W * 0.64} ${bordaY} Z`} fill="#ffffff" opacity={0.08} />
        {Array.from({ length: 16 }).map((_, i) => {
          const t = ((i / 16 + f / 90) % 1);
          const y = H * 0.505 + (bordaY - H * 0.505) * t * t;
          const ancho = (W * 0.03 + W * 0.25 * t * t);
          return <rect key={i} x={W * 0.5 - ancho / 2 + Math.sin(i * 2.1) * ancho * 0.3} y={y} width={ancho * 0.35} height={2 + 5 * t} rx={3} fill="#fff" opacity={0.18 + 0.3 * t} />;
        })}

        {/* la tabla en el agua o en el aire */}
        {(momento !== 'listo') && (
          <g transform={`translate(${tabla.x} ${tabla.y}) scale(${tabla.esc * k * 1.25}) rotate(${tabla.rot})`}>
            {tabla.enAgua && <ellipse cx={0} cy={44} rx={80} ry={14} fill="#ffffff" opacity={0.25} />}
            <path d="M0 -62 L50 0 A71 71 0 0 1 -50 0 Z" fill="#a8723c" stroke="#4a2b12" strokeWidth={5} strokeLinejoin="round" />
            <path d="M0 -55 L0 18 M-22 -26 L-30 12 M22 -26 L30 12" stroke="#7a4a20" strokeWidth={3} />
            <path d="M47 4 A68 68 0 0 1 -47 4" stroke="#5a5a62" strokeWidth={10} fill="none" />
            <circle cx={0} cy={-10} r={6} fill="#3a2414" />
          </g>
        )}
        {/* salpicadura */}
        {salpica > 0 && f >= salpica && f < salpica + 30 && (() => {
          const t = (f - salpica) / 30;
          return (
            <g transform={`translate(${W * 0.49} ${H * 0.64})`} opacity={1 - t}>
              {[0, 1, 2].map((i) => <ellipse key={i} cx={0} cy={0} rx={(40 + 110 * t + i * 30) * k} ry={(10 + 26 * t + i * 8) * k} fill="none" stroke="#fff" strokeWidth={4 * k} />)}
              {Array.from({ length: 10 }).map((_, i) => {
                const ang = -Math.PI * (0.15 + 0.7 * (i / 9));
                const r = 140 * t * k;
                return <circle key={i} cx={Math.cos(ang) * r} cy={Math.sin(ang) * r + 60 * t * t * k} r={7 * k} fill="#e6f4ff" />;
              })}
            </g>
          );
        })()}

        {/* cuerda de la mano a la tabla (con su curva) */}
        {dibujaCuerdaTabla && (
          <path d={`M${manoX + 30 * k} ${manoY} Q${(manoX + tabla.x) / 2 + 40 * k} ${(manoY + tabla.y) / 2 + 40 * k} ${tabla.x} ${tabla.y - 8 * k}`}
            stroke="#d9b27a" strokeWidth={6 * k} fill="none" strokeDasharray={`${14 * k} ${6 * k}`} strokeDashoffset={-recorrido * 0.6} />
        )}

        {/* cubierta */}
        <rect x={0} y={bordaY + 40 * k} width={W} height={H - bordaY} fill="url(#pbCubierta)" />
        {Array.from({ length: 13 }).map((_, i) => {
          const x = (i / 12) * W;
          return <line key={i} x1={W * 0.5 + (x - W * 0.5) * 0.6} y1={bordaY + 40 * k} x2={W * 0.5 + (x - W * 0.5) * 2.2} y2={H} stroke="rgba(0,0,0,0.35)" strokeWidth={3 * k} />;
        })}
        {/* borda (barandal de madera): postes y viga de arriba */}
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={(i / 7) * W - 14 * k} y={bordaY} width={28 * k} height={70 * k} fill="url(#pbMadera)" />
        ))}
        <rect x={0} y={bordaY + 58 * k} width={W} height={18 * k} fill="#3c2412" />
        <rect x={0} y={bordaY} width={W} height={30 * k} rx={6 * k} fill="url(#pbMadera)" />
        <rect x={0} y={bordaY} width={W} height={5 * k} fill="#c08a52" opacity={0.7} />

        {/* carrete de la corredera, sujeto a la borda */}
        <rect x={carreteX - 12 * k} y={cuerdaY - carreteR} width={24 * k} height={carreteR + 20 * k} fill="#3c2412" />
        <g transform={`translate(${carreteX} ${cuerdaY - carreteR}) rotate(${giro})`}>
          <circle r={carreteR} fill="#6b4220" stroke="#3a2414" strokeWidth={6 * k} />
          <circle r={carreteR * 0.78} fill="#c89a5c" />
          {Array.from({ length: 7 }).map((_, i) => <circle key={i} r={carreteR * (0.3 + i * 0.07)} fill="none" stroke="#8a6334" strokeWidth={4 * k} />)}
          {[0, 90, 180, 270].map((a) => <rect key={a} x={-5 * k} y={-carreteR} width={10 * k} height={carreteR * 2} fill="#4a2b12" transform={`rotate(${a})`} />)}
          <circle r={18 * k} fill="#2a180a" />
          <rect x={carreteR - 6 * k} y={-10 * k} width={50 * k} height={20 * k} rx={8 * k} fill="#4a2b12" />
        </g>

        {/* cuerda sobre la borda: del carrete a la mano */}
        <g transform={`translate(0 ${tiron})`}>
          <line x1={carreteX} y1={cuerdaY} x2={manoX + 30 * k} y2={cuerdaY} stroke="#c89a5c" strokeWidth={22 * k} strokeLinecap="round" />
          <line x1={carreteX} y1={cuerdaY} x2={manoX + 30 * k} y2={cuerdaY} stroke="#8a6334" strokeWidth={22 * k} strokeDasharray={`${8 * k} ${12 * k}`} strokeDashoffset={-recorrido} />
          {nudosBorda.map((x, i) => (
            <g key={i}>
              <ellipse cx={x} cy={cuerdaY} rx={27 * k} ry={30 * k} fill="#a87a42" stroke="#5a3a16" strokeWidth={3 * k} />
              <path d={`M${x - 12 * k} ${cuerdaY - 14 * k} Q${x} ${cuerdaY} ${x + 12 * k} ${cuerdaY + 14 * k}`} stroke="#5a3a16" strokeWidth={4 * k} fill="none" />
            </g>
          ))}
          {/* 'medir': la distancia entre los dos nudos, marcada SOBRE la cuerda */}
          {momento === 'medir' && marca && nudosBorda.length >= 2 && (() => {
            const [a, b2] = [nudosBorda[1], nudosBorda[0]];
            const y = cuerdaY - 58 * k;
            return (
              <g opacity={0.35 + 0.65 * luzMarca}>
                <path d={`M${a} ${cuerdaY - 26 * k} L${a} ${y} L${b2} ${y} L${b2} ${cuerdaY - 26 * k}`} stroke="#ffe3a3" strokeWidth={5 * k} fill="none" />
                <rect x={(a + b2) / 2 - 85 * k} y={y - 56 * k} width={170 * k} height={74 * k} rx={14 * k} fill="#2a160a" stroke="#ffd27a" strokeWidth={3 * k}
                  style={{ filter: `drop-shadow(0 0 ${18 * luzMarca}px rgba(255,200,90,0.9))` }} />
                <text x={(a + b2) / 2} y={y - 2 * k} textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight={900} fontSize={54 * k} fill="#ffe3a3">{marca}</text>
              </g>
            );
          })()}
        </g>

        {/* la tabla esperando sobre la borda ('listo' y el inicio de 'tirar') */}
        {(momento === 'listo' || (momento === 'tirar' && f < D * 0.28)) && (
          <g>
            <path d={`M${manoX + 30 * k} ${cuerdaY} Q${(manoX + W * 0.76) / 2} ${cuerdaY + 26 * k} ${W * 0.76} ${bordaY - 70 * k}`} stroke="#c89a5c" strokeWidth={8 * k} fill="none" />
            <g transform={`translate(${W * 0.76} ${bordaY - 52 * k + (momento === 'tirar' ? -interpolate(f, [D * 0.12, D * 0.28], [0, 40 * k], clamp) : -interpolate(f, [D * 0.55, D * 0.7, D * 0.9, D], [0, 34 * k, 34 * k, 10 * k], clamp))}) scale(${k * 1.25 * (momento === 'listo' ? 1 + 0.08 * Math.max(0, Math.sin(Math.PI * interpolate(f, [D * 0.55, D], [0, 1], clamp))) : 1)}) rotate(${Math.sin(f / 9) * 4})`}
              style={{ filter: momento === 'listo' ? `drop-shadow(0 0 ${interpolate(f, [D * 0.5, D * 0.65], [0, 22], clamp)}px rgba(255,210,120,0.9))` : undefined }}>
              <path d="M0 -62 L50 0 A71 71 0 0 1 -50 0 Z" fill="#a8723c" stroke="#4a2b12" strokeWidth={5} strokeLinejoin="round" />
            <path d="M0 -55 L0 18 M-22 -26 L-30 12 M22 -26 L30 12" stroke="#7a4a20" strokeWidth={3} />
            <path d="M47 4 A68 68 0 0 1 -47 4" stroke="#5a5a62" strokeWidth={10} fill="none" />
            </g>
          </g>
        )}

        {/* mano que sostiene la cuerda en la borda (la manga baja hacia la cubierta) */}
        <g transform={`translate(${manoX} ${manoY}) scale(${1.35 * (1 - 0.06 * Math.max(0, 1 - Math.abs(f - fUltimo) / 5))})`}>
          <path d={`M${-34 * k} ${30 * k} L${62 * k} ${22 * k} L${70 * k} ${600 * k} L${-70 * k} ${600 * k} Z`} fill="url(#pbManga)" />
          <rect x={-34 * k} y={10 * k} width={100 * k} height={34 * k} rx={10 * k} fill="#eeeeee" transform={`rotate(-8)`} />
          <ellipse cx={20 * k} cy={-4 * k} rx={58 * k} ry={40 * k} fill="url(#pbPiel)" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={(-26 + i * 24) * k} y={-34 * k} width={23 * k} height={50 * k} rx={11 * k} fill="url(#pbPiel)" stroke="#9c6640" strokeWidth={2 * k} />
          ))}
          <path d={`M${-34 * k} ${4 * k} Q${-44 * k} ${-30 * k} ${-6 * k} ${-38 * k}`} stroke="url(#pbPiel)" strokeWidth={22 * k} strokeLinecap="round" fill="none" />
        </g>

        {/* reloj de arena sobre la borda, con su número grabado en la base */}
        {conReloj && (() => {
          const RW = 190 * k, RH = 320 * k;
          const x = relojX - RW / 2, y = bordaY - RH;
          const arriba = 1 - pArena;
          return (
            <g transform={`translate(${x} ${y})`} style={{ filter: luzReloj > 0 ? `drop-shadow(0 0 ${26 * luzReloj}px rgba(255,200,90,0.95))` : undefined }}>
              <rect x={0} y={0} width={RW} height={18 * k} rx={5 * k} fill="url(#pbMadera)" />
              <rect x={-8 * k} y={RH - 46 * k} width={RW + 16 * k} height={46 * k} rx={8 * k} fill="url(#pbMadera)" />
              {[10 * k, RW - 18 * k].map((px) => <rect key={px} x={px} y={18 * k} width={8 * k} height={RH - 64 * k} fill="#5a3518" />)}
              {/* arena de arriba y de abajo */}
              <clipPath id="pbArriba"><path d={`M${22 * k} ${18 * k} L${RW - 22 * k} ${18 * k} Q${RW - 22 * k} ${70 * k} ${RW / 2 + 5 * k} ${(RH - 46 * k) / 2} L${RW / 2 - 5 * k} ${(RH - 46 * k) / 2} Q${22 * k} ${70 * k} ${22 * k} ${18 * k} Z`} /></clipPath>
              <clipPath id="pbAbajo"><path d={`M${RW / 2 - 5 * k} ${(RH - 46 * k) / 2} L${RW / 2 + 5 * k} ${(RH - 46 * k) / 2} Q${RW - 22 * k} ${130 * k} ${RW - 22 * k} ${RH - 46 * k} L${22 * k} ${RH - 46 * k} Q${22 * k} ${130 * k} ${RW / 2 - 5 * k} ${(RH - 46 * k) / 2} Z`} /></clipPath>
              <g clipPath="url(#pbArriba)"><rect x={0} y={18 * k + (1 - arriba) * 92 * k} width={RW} height={100 * k} fill="url(#pbArena)" /></g>
              <g clipPath="url(#pbAbajo)"><rect x={0} y={RH - 46 * k - pArena * 80 * k} width={RW} height={100 * k} fill="url(#pbArena)" /></g>
              {pArena > 0 && pArena < 1 && <rect x={RW / 2 - 2 * k} y={(RH - 46 * k) / 2} width={4 * k} height={(RH - 46 * k) / 2 - pArena * 80 * k} fill="#e9c27a" />}
              <path d={`M${22 * k} ${18 * k} L${RW - 22 * k} ${18 * k} Q${RW - 22 * k} ${70 * k} ${RW / 2 + 5 * k} ${(RH - 46 * k) / 2} Q${RW - 22 * k} ${130 * k} ${RW - 22 * k} ${RH - 46 * k} L${22 * k} ${RH - 46 * k} Q${22 * k} ${130 * k} ${RW / 2 - 5 * k} ${(RH - 46 * k) / 2} Q${22 * k} ${70 * k} ${22 * k} ${18 * k} Z`}
                fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.55)" strokeWidth={2.5 * k} />
              {relojTexto && (
                <>
                  <rect x={RW / 2 - 78 * k} y={RH - 50 * k} width={156 * k} height={52 * k} rx={6 * k} fill="url(#pbLaton)" stroke="#6b4a14" strokeWidth={2 * k} />
                  <text x={RW / 2} y={RH - 11 * k} textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight={900} fontSize={40 * k} fill="#3a2406">{relojTexto}</text>
                </>
              )}
            </g>
          );
        })()}
      </svg>

      {/* placa de latón junto a la mano: cuenta los nudos que ya pasaron (o el resultado al medir) */}
      {(contados > 0 || sResultado > 0) && (() => {
        const textoPlaca = sResultado > 0 ? resultado! : String(contados);
        const termina = momento === 'corre' && contados === nudos && unidad;
        const esc = sResultado > 0 ? sResultado : 0.75 + 0.25 * brinco;
        return (
          <div style={{ position: 'absolute', left: sResultado > 0 ? manoX - 50 * k : manoX, top: bordaY - 250 * k, transform: `translate(-50%,-50%) scale(${esc})`,
            minWidth: 170 * k, padding: `${10 * k}px ${30 * k}px`, borderRadius: 26 * k, textAlign: 'center',
            background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`, boxShadow: `0 0 ${40 * k}px rgba(255,190,80,0.6), inset 0 ${4 * k}px 0 rgba(255,255,255,0.4)`,
            fontFamily: 'Inter, system-ui, sans-serif', color: '#3a2406', fontWeight: 900, whiteSpace: 'nowrap' }}>
            <div style={{ fontSize: (textoPlaca.length > 4 ? 72 : 120) * k, lineHeight: 1.05 }}>{textoPlaca}</div>
            {termina && <div style={{ fontSize: 40 * k, marginTop: -4 * k }}>{unidad}</div>}
          </div>
        );
      })()}
      {/* palito que une la placa con la mano (para que no flote) */}
      {(contados > 0 || sResultado > 0) && (
        <div style={{ position: 'absolute', left: manoX - 3 * k, top: bordaY - 180 * k, width: 6 * k, height: 130 * k, background: '#6b4a14', opacity: 0.9 }} />
      )}
    </AbsoluteFill>
  );
};
