/* VideoFabrica — La composición única que arma un video completo a partir de un guion procesado.
 * Cada escena usa una pieza del catálogo; encima van la voz, la música y los subtítulos.
 */
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { PIEZAS } from './piezas/registro';
import { Subtitulos, type Palabra, type EstiloSubtitulos } from './components/Subtitulos';
import { Escena, type Camara, type Transicion, type Filtro, type Toma } from './components/Escena';
import { Sticker, type StickerProps } from './components/Sticker';
import { Apariciones, type Aparicion } from './components/Apariciones';
import { Marcador, type MarcadorProps } from './components/Marcador';
import { Efectos } from './components/efectos/Efectos';
import { getTema } from './temas';
import { IdiomaContexto, type Idioma } from './idioma';

export interface EscenaProcesada {
  pieza: string;
  props: Record<string, unknown>;
  inicio: number;   // frame
  duracion: number; // frames
  subtitulosY?: number; // posición vertical de subtítulos en esta escena (la pone el catálogo)
  sinSubtitulos?: boolean; // la pieza ya escribe lo que dice la voz (ej. CapituloYT): sin subtítulos encima
  transicion?: Transicion;
  camara?: Camara;
  sacudidas?: number[]; // frames relativos a la escena
  stickers?: StickerProps[]; // frame relativo a la escena
  colorSubtitulos?: string;  // color de énfasis solo para esta escena
  efectos?: string[];        // efectos visuales encima de la escena (polvo, grano, niebla...)
  filtro?: Filtro;           // pintado | ondas | acuarela | vhs
  encuadre?: { tipo?: 'general' | 'medio' | 'primerPlano'; x?: number; y?: number };
  tomas?: Toma[];            // cortes dentro de la escena (frames relativos)
  apariciones?: Aparicion[]; // cosas que entran al mundo en una palabra (dentro de la cámara)
}

export interface EfectoSonido {
  archivo: string;  // ruta dentro de public/, ej. "sfx/whoosh.wav"
  frame: number;    // frame absoluto del video
  volumen?: number;
}

export interface VideoFabricaProps {
  cuenta: string;
  escenas: EscenaProcesada[];
  voz?: string;     // ruta dentro de public/
  musica?: string;  // ruta dentro de public/
  volumenMusica?: number;
  musicaDesde?: number; // segundo de la pista donde ya suena fuerte (se salta la intro bajita)
  palabras: Palabra[];
  subtitulos?: boolean;
  estiloSubtitulos?: EstiloSubtitulos;
  colorSubtitulos?: string;
  efectos?: EfectoSonido[];
  etiqueta?: string; // ej. "PARTE 2"
  marcador?: MarcadorProps; // estado de la historia encima de todo el video (base 10)
  duracionFrames: number;
  idioma?: Idioma; // 'en' en las cuentas en inglés: los textos fijos de las piezas salen en inglés
}

const PiezaFaltante = ({ id }: { id: string }) => (
  <AbsoluteFill style={{ background: '#300', color: '#fff', justifyContent: 'center', alignItems: 'center', fontSize: 50, fontFamily: 'sans-serif', textAlign: 'center', padding: 80 }}>
    Falta la pieza "{id}" en el catálogo
  </AbsoluteFill>
);

export const VideoFabrica = ({
  cuenta,
  escenas,
  voz,
  musica,
  volumenMusica = 0.12,
  musicaDesde = 0,
  palabras,
  subtitulos = true,
  estiloSubtitulos = 'karaoke',
  colorSubtitulos,
  efectos = [],
  etiqueta,
  marcador,
  idioma = 'es',
}: VideoFabricaProps) => {
  const { durationInFrames, fps } = useVideoConfig();
  const tema = getTema(cuenta);
  const frame = useCurrentFrame();
  const escenaActual = escenas.find((e) => frame >= e.inicio && frame < e.inicio + e.duracion);
  const { width: anchoVideo, height: altoVideo } = useVideoConfig();
  // en horizontal (YouTube) los subtítulos van abajo, sin importar la posición de la ficha (pensada para vertical)
  const subY = anchoVideo > altoVideo ? 880 : escenaActual?.subtitulosY ?? 1430;

  return (
    <IdiomaContexto.Provider value={idioma}><AbsoluteFill style={{ background: tema.colorFondo }}>
      {escenas.map((e, i) => {
        const Pieza = PIEZAS[e.pieza];
        return (
          <Sequence key={i} from={e.inicio} durationInFrames={e.duracion} name={`${i + 1}. ${e.pieza}`}>
            <Escena duracion={e.duracion} transicion={i === 0 ? 'corte' : e.transicion} camara={e.camara} sacudidas={e.sacudidas} filtro={e.filtro} encuadre={e.encuadre} tomas={e.tomas}>
              {Pieza ? <Pieza {...e.props} duracionFrames={e.duracion} cuenta={cuenta} /> : <PiezaFaltante id={e.pieza} />}
              <Apariciones lista={e.apariciones} />
              <Efectos lista={e.efectos} duracion={e.duracion} />
            </Escena>
            {(e.stickers ?? []).map((st, k) => <Sticker key={k} {...st} />)}
          </Sequence>
        );
      })}

      {etiqueta ? (
        <div style={{
          // arriba a la izquierda, fuera de donde van los títulos de las piezas
          position: 'absolute', top: 48, left: 48, zIndex: 60,
          background: tema.colorPrimario, color: '#fff', padding: '8px 24px', borderRadius: 999,
          fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 800, fontSize: 32, letterSpacing: 3,
          boxShadow: '0 4px 14px rgba(0,0,0,0.35)',
        }}>
          {etiqueta}
        </div>
      ) : null}

      {marcador ? <Marcador {...marcador} /> : null}

      {subtitulos && !escenaActual?.sinSubtitulos ? (
        <Subtitulos
          palabras={palabras}
          estilo={estiloSubtitulos}
          posicionY={subY}
          colorResaltado={escenaActual?.colorSubtitulos ?? colorSubtitulos ?? (tema.colorPrimario === '#facc15' ? '#22d3ee' : '#facc15')}
        />
      ) : null}

      {efectos.map((ef, i) => (
        <Sequence key={`sfx-${i}`} from={Math.max(0, ef.frame)} name={`sfx ${ef.archivo}`}>
          <Audio src={staticFile(ef.archivo)} volume={ef.volumen ?? 0.5} />
        </Sequence>
      ))}

      {voz ? <Audio src={staticFile(voz)} /> : null}
      {musica ? (
        <Audio
          src={staticFile(musica)}
          trimBefore={Math.round(musicaDesde * fps)}
          loop
          volume={(f) =>
            interpolate(f, [0, 6, durationInFrames - fps * 1.5, durationInFrames], [0, volumenMusica, volumenMusica, 0], {
              extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
            })
          }
        />
      ) : null}
    </AbsoluteFill></IdiomaContexto.Provider>
  );
};
