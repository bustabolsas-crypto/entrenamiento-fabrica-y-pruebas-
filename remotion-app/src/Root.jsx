import { Composition, Folder } from 'remotion';
import { VideoFabrica } from './VideoFabrica';
import { PIEZAS } from './piezas/registro';
import indice from '../../catalogo/_indice.json';

const FPS = 30;
const ANCHO = 1080;
const ALTO = 1920;
const DURACION_PREVIEW = 150;

export const RemotionRoot = () => {
  return (
    <>
      {/* Composición que usa la fábrica: todo el video sale de las props (guion procesado). */}
      <Composition
        id="VideoFabrica"
        component={VideoFabrica}
        fps={FPS}
        width={ANCHO}
        height={ALTO}
        durationInFrames={300}
        calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, props.duracionFrames || 300) })}
        defaultProps={{
          cuenta: 'datos_que_no_sabias',
          duracionFrames: 300,
          palabras: [],
          escenas: [
            { pieza: 'HookTexto', props: { textoPrincipal: 'Vista previa', textoSecundario: 'de la fábrica' }, inicio: 0, duracion: 150 },
            { pieza: 'StatBig', props: { numero: 100, sufijo: '', contexto: 'videos al día' }, inicio: 150, duracion: 150 },
          ],
        }}
      />

      {/* La misma composición en HORIZONTAL (YouTube largo 16:9): la usa producir.js cuando el guion trae "orientacion": "horizontal".
          Solo sirven las piezas cuya ficha dice "formatos": [..., "horizontal"]. */}
      <Composition
        id="VideoHorizontal"
        component={VideoFabrica}
        fps={FPS}
        width={ALTO}
        height={ANCHO}
        durationInFrames={300}
        calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, props.duracionFrames || 300) })}
        defaultProps={{ cuenta: 'datos_que_no_sabias', duracionFrames: 150, palabras: [], escenas: [{ pieza: 'CapituloYT', props: { numero: 1, titulo: 'Vista previa horizontal' }, inicio: 0, duracion: 150 }] }}
      />

      {/* Vista previa de cada pieza del catálogo con su ejemplo (para revisarlas en el Studio). */}
      <Folder name="Catalogo">
        {indice.piezas
          .filter((p) => PIEZAS[p.id])
          .map((p) => (
            <Composition
              key={p.id}
              id={`Pieza-${p.id}`}
              component={PIEZAS[p.id]}
              fps={FPS}
              width={ANCHO}
              height={ALTO}
              durationInFrames={DURACION_PREVIEW}
              defaultProps={{ ...p.ejemplo, duracionFrames: DURACION_PREVIEW, cuenta: 'datos_que_no_sabias' }}
            />
          ))}
      </Folder>
    </>
  );
};
