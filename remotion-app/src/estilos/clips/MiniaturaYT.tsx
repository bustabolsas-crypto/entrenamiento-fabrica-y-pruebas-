import React from 'react';
import { AbsoluteFill, OffthreadVideo, Img, staticFile, useVideoConfig } from 'remotion';
import { SANS } from '../../fuentes';

// Miniatura de YouTube (1280×720 al exportar): un cuadro del mejor momento + título gigante.
// Es un cuadro fijo: no se anima. producir.js la usa sola para sacar el PNG.
type Props = {
  titulo: string;
  src?: string; // video (clips/…mp4) o imagen de fondo
  desde?: number; // segundo del video que se usa de fondo
  etiqueta?: string; // cintillo chico arriba (ej. "TOP 4")
  color?: string;
  duracionFrames: number;
};

export const MiniaturaYT = ({ titulo, src, desde = 0, etiqueta, color = '#ffd400' }: Props) => {
  const { width, height } = useVideoConfig();
  const horizontal = width > height;
  const esVideo = src ? /\.(mp4|webm|mov|mkv)$/i.test(src) : false;
  const palabras = titulo.toUpperCase().split(/\s+/);
  // la palabra más larga va en color (la que más "pega")
  const fuerte = palabras.reduce((m, p, i) => (p.replace(/[^A-ZÁÉÍÓÚÑ0-9]/g, '').length > palabras[m].replace(/[^A-ZÁÉÍÓÚÑ0-9]/g, '').length ? i : m), 0);
  const tam = Math.min(horizontal ? 190 : 160, Math.round((horizontal ? 3700 : 2600) / Math.max(10, titulo.length)));
  return (
    <AbsoluteFill style={{ background: '#111', overflow: 'hidden' }}>
      {src ? (
        <AbsoluteFill style={{ transform: 'scale(1.08)', filter: 'saturate(1.35) contrast(1.1)' }}>
          {esVideo ? (
            <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(desde * 30)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          )}
        </AbsoluteFill>
      ) : null}
      {/* oscurece donde va el texto para que se lea en el celular */}
      <AbsoluteFill style={{ background: horizontal ? 'linear-gradient(90deg, #000d 0%, #0009 45%, #0000 75%)' : 'linear-gradient(0deg, #000d 0%, #0008 45%, #0000 70%)' }} />
      <div style={{ position: 'absolute', left: 70, right: horizontal ? 480 : 70, bottom: horizontal ? undefined : 260, top: horizontal ? '50%' : undefined, transform: horizontal ? 'translateY(-50%)' : undefined }}>
        {etiqueta ? (
          <div style={{ display: 'inline-block', fontFamily: SANS, fontWeight: 900, fontSize: 110, color: '#000', background: color, padding: '4px 34px', transform: 'rotate(-3deg)', marginBottom: 24 }}>{etiqueta}</div>
        ) : null}
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: tam, lineHeight: 0.98, color: '#fff', WebkitTextStroke: `${Math.round(tam / 11)}px #000`, paintOrder: 'stroke fill', textShadow: '0 10px 0 #000' }}>
          {palabras.map((p, i) => (
            <span key={i} style={{ color: i === fuerte ? color : '#fff' }}>{p}{i < palabras.length - 1 ? ' ' : ''}</span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
