/**
 * DETECTOR DE PICOS DEL CHAT (en vivo). Así lo hacen los clippers automáticos que funcionan:
 *  - ráfaga:    mensajes de los últimos 5 s   (reacción instantánea)
 *  - sostenido: mensajes de los últimos 30 s  (confirma que no fue un spam suelto)
 *  - base:      lo normal de ESE canal (mediana de los últimos 10 min), así sirve igual para 50 o 50,000 viewers
 *  - copypasta: cuando muchos escriben LO MISMO (JAJAJA, KEKW, "CLIP IT", "NOOO") es reacción de grupo
 * Sin IA, sin internet: solo cuenta. La IA decide después si el momento sirve.
 */

const normalizar = (t) => String(t || '').toLowerCase()
  .replace(/(.)\1{2,}/g, '$1$1').replace(/(\p{L}{2})\1+/gu, '$1$1') // jajajajaja → jaja, nooooo → noo
  .replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 3).join(' ');

const mediana = (xs) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

export const PALABRAS_CLIP = /\b(clip|clipea|clipealo|clip it|no+|que+|jaja|jsjs|lmao|lol|kekw|omg|wtf|alv|nmms|noma+s|hijo|f+)\b/i;

export class DetectorPicos {
  constructor({ minimoBase = 0.3, factorRafaga = 3, factorSostenido = 1.8, enfriamiento = 90, minimoMensajes = 8 } = {}) {
    Object.assign(this, { minimoBase, factorRafaga, factorSostenido, enfriamiento, minimoMensajes });
    this.mensajes = []; // {t, texto, autor}
    this.tasas = []; // mensajes/seg cada segundo, últimos 10 min
    this.ultimoPico = -Infinity;
  }

  agregar(m) { this.mensajes.push(m); }

  /** Llamar 1 vez por segundo con la hora actual (segundos). Devuelve un pico o null. */
  revisar(ahora) {
    this.mensajes = this.mensajes.filter((m) => m.t > ahora - 120);
    const en = (s) => this.mensajes.filter((m) => m.t > ahora - s);
    const r5 = en(5);
    const r30 = en(30);
    const tasa5 = r5.length / 5;
    const tasa30 = r30.length / 30;
    this.tasas.push(tasa30);
    if (this.tasas.length > 600) this.tasas.shift();
    const base = Math.max(this.minimoBase, mediana(this.tasas.slice(0, -30)) || tasa30);
    // cuántos escribieron lo mismo en la ráfaga
    const conteo = {};
    for (const m of r5) { const k = normalizar(m.texto); if (k) conteo[k] = (conteo[k] || 0) + 1; }
    const [repetido, veces] = Object.entries(conteo).sort((a, b) => b[1] - a[1])[0] || ['', 0];
    const copypasta = r5.length ? veces / r5.length : 0;
    const autores = new Set(r5.map((m) => m.autor)).size;
    const reacciones = r5.filter((m) => PALABRAS_CLIP.test(m.texto)).length;

    const rafaga = tasa5 / base;
    const sostenido = tasa30 / base;
    const fuerza = rafaga * (1 + copypasta) * (1 + reacciones / Math.max(1, r5.length));
    const esPico = r5.length >= this.minimoMensajes && autores >= Math.min(5, this.minimoMensajes) && rafaga >= this.factorRafaga && sostenido >= this.factorSostenido * 0.6;
    if (!esPico || ahora - this.ultimoPico < this.enfriamiento) return null;
    this.ultimoPico = ahora;
    return {
      t: ahora, fuerza: +fuerza.toFixed(1), rafaga: +rafaga.toFixed(1), base: +base.toFixed(2),
      repetido, copypasta: +copypasta.toFixed(2),
      ultimos: this.mensajes.filter((m) => m.t > ahora - 40).slice(-50).map((m) => m.texto),
    };
  }
}
