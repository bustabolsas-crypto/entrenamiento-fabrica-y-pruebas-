/* Conteo sincronizado: cuándo toca cada objeto (nudo, paso, vuelta) y cuánto ha avanzado la cosa que los lleva.
 * Si el guion trae "contarEn" (las palabras "uno", "dos"…), producir.js las convierte en `cuentaFrames` con los tiempos de la voz:
 * el objeto i toca la mano JUSTO cuando se oye su número. Sin eso, se reparten parejo entre t0 y t1.
 * Error real (nudos v3): repartidos parejo, el "1" salía 1 s antes de que la voz dijera "uno". */
export type Conteo = { tiempos: number[]; avance: (f: number) => number; contados: (f: number) => number };

export const armarConteo = ({ n, sep, duracion, cuentaFrames }: { n: number; sep: number; duracion: number; cuentaFrames?: number[] }): Conteo => {
  let tiempos: number[];
  if (Array.isArray(cuentaFrames) && cuentaFrames.length >= n && n > 0) {
    tiempos = cuentaFrames.slice(0, n).map((t) => Math.max(0, Math.min(duracion - 1, t)));
    for (let i = 1; i < n; i++) tiempos[i] = Math.max(tiempos[i], tiempos[i - 1] + 3); // siempre en orden
  } else {
    const t0 = duracion * 0.16, t1 = duracion * 0.84;
    const dt = n > 1 ? (t1 - t0) / (n - 1) : t1 - t0;
    tiempos = Array.from({ length: n }, (_, i) => t0 + i * dt);
  }
  // velocidad de entrada y de salida (px por frame) para antes del primero y después del último
  const dtIni = n > 1 ? tiempos[1] - tiempos[0] : duracion * 0.5;
  const dtFin = n > 1 ? tiempos[n - 1] - tiempos[n - 2] : duracion * 0.5;
  const avance = (f: number) => {
    if (f <= tiempos[0]) return (f - tiempos[0]) * (sep / Math.max(1, dtIni));
    for (let j = 0; j < n - 1; j++) {
      if (f <= tiempos[j + 1]) return (j + (f - tiempos[j]) / Math.max(1, tiempos[j + 1] - tiempos[j])) * sep;
    }
    return (n - 1) * sep + (f - tiempos[n - 1]) * (sep / Math.max(1, dtFin));
  };
  const contados = (f: number) => tiempos.filter((t) => f >= t).length;
  return { tiempos, avance, contados };
};
