export interface Tema {
  colorFondo: string;
  colorPrimario: string;
  colorAcento: string;
  colorTexto: string;
  gradiente: string;
}

export const TEMAS: Record<string, Tema> = {
  somos_digitaliza: {
    colorFondo: '#0b1120',
    colorPrimario: '#2563eb',
    colorAcento: '#ffffff',
    colorTexto: '#ffffff',
    gradiente: 'linear-gradient(160deg, #0b1120 0%, #0f172a 50%, #1e293b 100%)',
  },
  distribuidora_bk: {
    colorFondo: '#1a1410',
    colorPrimario: '#ea580c',
    colorAcento: '#fef3c7',
    colorTexto: '#ffffff',
    gradiente: 'linear-gradient(160deg, #1a1410 0%, #231a12 50%, #2d2018 100%)',
  },
  datos_que_no_sabias: {
    colorFondo: '#1a0b2e',
    colorPrimario: '#c026d3',
    colorAcento: '#06b6d4',
    colorTexto: '#ffffff',
    gradiente: 'linear-gradient(160deg, #1a0b2e 0%, #1e0f38 50%, #0d1520 100%)',
  },
  miedo_nocturno: {
    colorFondo: '#0a0a0a',
    colorPrimario: '#991b1b',
    colorAcento: '#f5f5dc',
    colorTexto: '#f5f5dc',
    gradiente: 'linear-gradient(160deg, #0a0a0a 0%, #111111 50%, #1a0505 100%)',
  },
  cosas_que_pasan: {
    colorFondo: '#0f1729',
    colorPrimario: '#facc15',
    colorAcento: '#ec4899',
    colorTexto: '#ffffff',
    gradiente: 'linear-gradient(160deg, #0f1729 0%, #141e36 50%, #0f1220 100%)',
  },
};

export const getTema = (cuenta?: string): Tema =>
  TEMAS[cuenta ?? 'somos_digitaliza'] ?? TEMAS.somos_digitaliza;
