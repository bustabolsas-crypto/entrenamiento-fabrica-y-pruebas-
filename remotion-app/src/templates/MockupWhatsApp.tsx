/* MockupWhatsApp — iPhone realista con chat de WhatsApp animado.
 * Props: mensajes ([{tipo, texto}]), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';
import { useT } from '../idioma';

interface Mensaje {
  tipo: 'cliente' | 'bot';
  texto: string;
}

interface MockupWhatsAppProps {
  mensajes: Mensaje[];
  duracionFrames: number;
  cuenta?: string;
}

const INTERVAL = 25;
const TYPING_DURATION = 20;

type ScheduleItem =
  | { kind: 'typing'; msgIndex: number; start: number; end: number }
  | { kind: 'message'; msgIndex: number; start: number };

function buildSchedule(mensajes: Mensaje[]): ScheduleItem[] {
  const items: ScheduleItem[] = [];
  let cursor = 0;
  mensajes.forEach((msg, i) => {
    if (msg.tipo === 'bot') {
      items.push({ kind: 'typing', msgIndex: i, start: cursor, end: cursor + TYPING_DURATION });
      cursor += TYPING_DURATION;
    }
    items.push({ kind: 'message', msgIndex: i, start: cursor });
    cursor += INTERVAL;
  });
  return items;
}

const TypingDots = ({ frame }: { frame: number }) => (
  <div style={{ display: 'flex', gap: 7, alignItems: 'center', padding: '14px 18px' }}>
    {[0, 1, 2].map((i) => {
      const phase = (frame + i * 8) % 24;
      const y = interpolate(phase, [0, 6, 12, 24], [0, -7, 0, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const scale = interpolate(phase, [0, 6, 12, 24], [1, 1.3, 1, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      return <div key={i} style={{ width: 13, height: 13, borderRadius: '50%', backgroundColor: '#90949c', transform: `translateY(${y}px) scale(${scale})` }} />;
    })}
  </div>
);

const BatteryIcon = () => (
  <svg width="28" height="14" viewBox="0 0 28 14" fill="none">
    <rect x="1" y="2" width="23" height="10" rx="2.5" stroke="white" strokeOpacity="0.9" strokeWidth="1.5"/>
    <rect x="25" y="4.5" width="2" height="5" rx="1" fill="white" fillOpacity="0.7"/>
    <rect x="2.5" y="3.5" width="18" height="7" rx="1.5" fill="white" fillOpacity="0.9"/>
  </svg>
);

const WifiIcon = () => (
  <svg width="22" height="16" viewBox="0 0 22 16" fill="none">
    <path d="M11 13.5C11.83 13.5 12.5 12.83 12.5 12C12.5 11.17 11.83 10.5 11 10.5C10.17 10.5 9.5 11.17 9.5 12C9.5 12.83 10.17 13.5 11 13.5Z" fill="white" fillOpacity="0.9"/>
    <path d="M6.5 9.5C7.8 8.2 9.3 7.5 11 7.5C12.7 7.5 14.2 8.2 15.5 9.5" stroke="white" strokeOpacity="0.9" strokeWidth="1.5" strokeLinecap="round"/>
    <path d="M3 6.5C5.2 4.3 7.9 3 11 3C14.1 3 16.8 4.3 19 6.5" stroke="white" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

const SignalIcon = () => (
  <svg width="20" height="16" viewBox="0 0 20 16" fill="none">
    <rect x="0" y="10" width="3.5" height="6" rx="1" fill="white" fillOpacity="0.9"/>
    <rect x="5.5" y="7" width="3.5" height="9" rx="1" fill="white" fillOpacity="0.9"/>
    <rect x="11" y="4" width="3.5" height="12" rx="1" fill="white" fillOpacity="0.9"/>
    <rect x="16.5" y="0" width="3.5" height="16" rx="1" fill="white" fillOpacity="0.9"/>
  </svg>
);

const DoubleCheck = () => (
  <svg width="28" height="16" viewBox="0 0 28 16" fill="none">
    <path d="M1 8L5.5 12.5L14 4" stroke="#4fc3f7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M8 8L12.5 12.5L21 4" stroke="#4fc3f7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export const MockupWhatsApp = ({ mensajes, duracionFrames, cuenta }: MockupWhatsAppProps) => {
  const T = useT();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);
  const schedule = buildSchedule(mensajes);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;

  // Glow sutil bajo el teléfono
  const glowOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        background: tema.gradiente,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: fadeOut,
      }}
    >
      <VideoBackground cuenta={cuenta} />
      {/* Glow bajo el teléfono */}
      <div
        style={{
          position: 'absolute',
          bottom: 160,
          width: 600,
          height: 80,
          borderRadius: '50%',
          background: `radial-gradient(ellipse, ${tema.colorPrimario}33 0%, transparent 70%)`,
          filter: 'blur(20px)',
          opacity: glowOpacity,
        }}
      />

      {/* iPhone frame — marco negro 14px, border-radius 65px */}
      <div
        style={{
          width: 810,
          height: 1701,
          backgroundColor: '#0a0a0a',
          borderRadius: 65,
          padding: 14,
          boxShadow: [
            '0 80px 200px rgba(0,0,0,0.95)',
            '0 30px 80px rgba(0,0,0,0.7)',
            `0 0 0 1px ${tema.colorPrimario}22`,
            '0 0 0 2px rgba(255,255,255,0.12)',
            'inset 0 0 0 1px rgba(255,255,255,0.06)',
          ].join(', '),
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
        }}
      >
        {/* Screen */}
        <div
          style={{
            flex: 1,
            backgroundColor: '#ECE5DD',
            borderRadius: 52,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Status bar */}
          <div
            style={{
              backgroundColor: '#075E54',
              padding: '10px 28px 6px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ color: 'rgba(255,255,255,0.95)', fontSize: 22, fontFamily: 'Inter, sans-serif', fontWeight: 700, letterSpacing: 0.5 }}>9:41</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <SignalIcon /><WifiIcon /><BatteryIcon />
            </div>
          </div>

          {/* Dynamic Island pill */}
          <div
            style={{
              position: 'absolute',
              top: 14 + 10,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 130,
              height: 36,
              backgroundColor: '#000',
              borderRadius: 100,
              zIndex: 10,
            }}
          />

          {/* WhatsApp header */}
          <div
            style={{
              background: 'linear-gradient(90deg, #075E54 0%, #128C7E 100%)',
              padding: '12px 20px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              flexShrink: 0,
            }}
          >
            <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: 34, fontFamily: 'sans-serif', lineHeight: 1 }}>‹</span>
            <div style={{ width: 60, height: 60, borderRadius: '50%', backgroundColor: '#128C7E', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '2px solid rgba(255,255,255,0.25)' }}>
              <span style={{ color: '#fff', fontSize: 28, fontWeight: 800, fontFamily: 'Inter, sans-serif' }}>M</span>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ color: '#fff', fontSize: 26, fontWeight: 700, fontFamily: 'Inter, sans-serif', lineHeight: 1.2 }}>{T.miNegocio}</div>
              <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 18, fontFamily: 'Inter, sans-serif' }}>{T.enLinea}</div>
            </div>
            <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 30, fontFamily: 'sans-serif' }}>⋮</span>
          </div>

          {/* Chat area */}
          <div style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'hidden' }}>
            {schedule.map((item, idx) => {
              if (item.kind === 'typing') {
                if (frame < item.start || frame >= item.end) return null;
                const fadeIn = interpolate(frame, [item.start, item.start + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
                const slideY = interpolate(fadeIn, [0, 1], [16, 0]);
                return (
                  <div key={`typing-${idx}`} style={{ alignSelf: 'flex-start', backgroundColor: '#fff', borderRadius: '0 12px 12px 12px', opacity: fadeIn, transform: `translateY(${slideY}px)`, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                    <TypingDots frame={frame} />
                  </div>
                );
              }
              if (frame < item.start) return null;
              const msg = mensajes[item.msgIndex];
              const isBot = msg.tipo === 'bot';
              const bounceSpring = spring({ frame: frame - item.start, fps, config: { damping: 9, stiffness: 280, mass: 0.6 } });
              const slideY = interpolate(bounceSpring, [0, 1], [40, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              const opacity = interpolate(bounceSpring, [0, 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              return (
                <div key={`msg-${item.msgIndex}`} style={{ alignSelf: isBot ? 'flex-end' : 'flex-start', maxWidth: '72%', backgroundColor: isBot ? '#DCF8C6' : '#FFFFFF', borderRadius: isBot ? '12px 0 12px 12px' : '0 12px 12px 12px', padding: '12px 16px 8px', opacity, transform: `translateY(${slideY}px)`, boxShadow: '0 1px 4px rgba(0,0,0,0.14)' }}>
                  <div style={{ color: '#111', fontSize: 28, fontFamily: 'Inter, sans-serif', lineHeight: 1.45 }}>{msg.texto}</div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4, marginTop: 4 }}>
                    <span style={{ color: '#8a9aaf', fontSize: 17, fontFamily: 'Inter, sans-serif' }}>9:4{item.msgIndex}</span>
                    {isBot && <DoubleCheck />}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Input bar */}
          <div style={{ backgroundColor: '#F0F0F0', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            <div style={{ fontSize: 24, flexShrink: 0, color: '#888' }}>:)</div>
            <div style={{ flex: 1, backgroundColor: '#fff', borderRadius: 30, padding: '10px 20px', color: '#aaa', fontSize: 22, fontFamily: 'Inter, sans-serif' }}>{T.mensaje}</div>
            <div style={{ width: 56, height: 56, borderRadius: '50%', backgroundColor: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="24" height="24" viewBox="0 0 22 22" fill="none">
                <path d="M11 2.5C6.3 2.5 2.5 6.3 2.5 11C2.5 12.6 2.9 14.1 3.7 15.4L2.5 19.5L6.8 18.4C8.1 19.1 9.5 19.5 11 19.5C15.7 19.5 19.5 15.7 19.5 11C19.5 6.3 15.7 2.5 11 2.5Z" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
        </div>

        {/* Home bar inferior */}
        <div
          style={{
            position: 'absolute',
            bottom: 14,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 140,
            height: 5,
            borderRadius: 100,
            backgroundColor: 'rgba(255,255,255,0.35)',
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
