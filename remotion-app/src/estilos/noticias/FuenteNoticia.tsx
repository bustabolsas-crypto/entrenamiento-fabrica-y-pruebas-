/* FuenteNoticia — De dónde sale la noticia: tarjetas de cada medio (nombre, fecha y dominio del link) que se apilan,
 * con un sello "CONFIRMADO EN N MEDIOS". Solo texto de los medios: nunca sus logos.
 */
import { interpolate, useCurrentFrame } from 'remotion';
import { EscenarioNoticias, Sello, tono, useAparece, SANS, MONO } from './base';
import { useT } from '../../idioma';

interface Fuente { medio: string; fecha?: string; link?: string; titulo?: string }
interface Props { fuentes: Fuente[]; titulo?: string; sello?: string; tono?: string; duracionFrames: number }

const dominio = (link?: string) => {
  try { return link ? new URL(link).hostname.replace(/^www\./, '') : ''; } catch { return ''; }
};

const TarjetaFuente = ({ f, i, t }: { f: Fuente; i: number; t?: string }) => {
  const c = tono(t);
  const a = useAparece(4 + i * 9, 170, 14);
  const frame = useCurrentFrame();
  const tecleo = Math.round(interpolate(frame, [8 + i * 9, 26 + i * 9], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) * dominio(f.link).length);
  return (
    <div style={{
      width: 820, padding: '22px 30px', borderRadius: 20, background: 'rgba(8,14,12,0.92)', border: `3px solid ${c.neon}88`,
      boxShadow: `0 20px 50px rgba(0,0,0,0.6), 0 0 26px ${c.fuerte}44`, opacity: a,
      transform: `translateX(${(1 - a) * (i % 2 ? 300 : -300)}px) rotate(${(i % 2 ? 1.5 : -1.5) * (1 - a * 0.6)}deg)`,
      display: 'flex', flexDirection: 'column', gap: 10,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20 }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 52, color: '#fff', textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.medio}</div>
        {f.fecha ? <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, color: c.neon, whiteSpace: 'nowrap' }}>{f.fecha}</div> : null}
      </div>
      {f.link ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#ffffff10', borderRadius: 12, padding: '8px 16px' }}>
          <svg width={26} height={26} viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2" fill={c.neon} /><path d="M8 10 V7 a4 4 0 0 1 8 0 V10" fill="none" stroke={c.neon} strokeWidth="2.5" /></svg>
          <div style={{ fontFamily: MONO, fontSize: 40, color: '#ffffffcc' }}>{dominio(f.link).slice(0, tecleo)}<span style={{ opacity: frame % 16 < 8 ? 1 : 0, color: c.neon }}>▍</span></div>
        </div>
      ) : null}
    </div>
  );
};

export const FuenteNoticia = ({ fuentes = [], titulo: tituloDado, sello, tono: t, duracionFrames }: Props) => {
  const T = useT();
  const titulo = tituloDado ?? T.fuentes;
  const lista = fuentes.slice(0, 3);
  // "confirmado" solo si lo dice el guion: varios medios en la misma noticia no confirman cada dato
  const texto = sello ?? (lista.length > 1 ? T.medios(lista.length) : T.conFechaYFuente);
  return (
    <EscenarioNoticias t={t} titulo={titulo} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>
        {lista.map((f, i) => <TarjetaFuente key={i} f={f} i={i} t={t} />)}
        <div style={{ marginTop: 20 }}><Sello texto={texto} retraso={12 + lista.length * 9} colorSello={tono(t).neon} rot={-4} tamano={50} /></div>
      </div>
    </EscenarioNoticias>
  );
};
