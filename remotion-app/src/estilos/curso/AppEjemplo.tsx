/* AppEjemplo — un celular con una app de inversión GENÉRICA dibujada con código, para enseñar los pasos sin grabar la app real.
 * No copia el diseño ni la marca de ninguna casa de bolsa: dice "App de ejemplo". Los nombres de botones son los comunes.
 * pantalla: 'inicio' | 'buscar' | 'ficha' | 'orden' | 'resumen' | 'deposito' | 'seguridad' | 'constancias' | 'plan' | 'exchange'
 *           cripto: 'billetera' | 'enviar' | 'semilla' | 'retiro' · clips: 'mensaje' | 'editor' | 'metricas'
 * datos: textos de la pantalla (clave, nombre, precio, cambio, cantidad, tipo, comision, iva, total, saldo, texto...)
 * toque: texto del botón o fila que se "toca" (aparece un círculo que pulsa encima).
 */
import { useLayoutEffect, useRef, useState } from 'react';
import { continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, MONO, TITULO } from './diseno';
import { useIdioma } from '../../idioma';

export type DatosApp = Record<string, string>;

const VERDE = '#12A150';
const ROJO = '#D93A3A';
const GRIS = '#8A8A90';
const FONDO = '#F6F6F4';
// área útil dentro del teléfono (620×780 menos marco, barra de arriba y márgenes)
const ANCHO = 620 - 32 - 72;
const ALTO_UTIL = 780 - 32 - 64 - 20 - 26;

const Boton = ({ t, primario = true, activo }: { t: string; primario?: boolean; activo?: boolean }) => (
  <div style={{ background: primario ? C.tinta : '#fff', color: primario ? '#fff' : C.tinta, border: `3px solid ${C.tinta}`, borderRadius: 16, padding: '16px 0', textAlign: 'center', fontFamily: TITULO, fontWeight: 800, fontSize: 28, outline: activo ? `6px solid ${C.acento}` : 'none', outlineOffset: 4 }}>{t}</div>
);

const Fila = ({ a, b, fuerte, color }: { a: string; b: string; fuerte?: boolean; color?: string }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '2px solid #E6E6E2', fontFamily: TITULO, fontSize: 27, fontWeight: fuerte ? 800 : 500 }}>
    <span style={{ color: fuerte ? C.tinta : GRIS }}>{a}</span><span style={{ color: color || C.tinta }}>{b}</span>
  </div>
);

const MiniGrafica = ({ subida = true, frame }: { subida?: boolean; frame: number }) => {
  const pts = [40, 48, 44, 58, 52, 66, 60, 74, 70, 82, 78, 90].map((v, i) => [i * 52, 150 - (subida ? v : 130 - v)]);
  const largo = 700;
  const t = interpolate(frame, [8, 40], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <svg width="100%" viewBox="0 0 572 160" style={{ display: 'block' }}>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={subida ? VERDE : ROJO} strokeWidth={6} strokeLinejoin="round" strokeDasharray={largo} strokeDashoffset={largo * (1 - t)} />
    </svg>
  );
};

// la misma curva de retención de la lección 3.3 (azul, de 100% a 40%)
const CurvaRetencion = ({ frame }: { frame: number }) => {
  const v = [100, 70, 66, 63, 61, 60, 45, 42, 40];
  const pts = v.map((y, i) => [i * 70, 10 + (100 - y) * 1.5]);
  const t = interpolate(frame, [8, 40], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <svg width="100%" viewBox="0 0 572 110" style={{ display: 'block' }}>
      <polyline points={pts.map((q) => q.join(',')).join(' ')} fill="none" stroke={C.acento} strokeWidth={6} strokeLinejoin="round" strokeDasharray={900} strokeDashoffset={900 * (1 - t)} />
    </svg>
  );
};

const Pantalla = ({ p, d, toque, frame }: { p: string; d: DatosApp; toque?: string; frame: number }) => {
  // cursos en inglés: los textos de ejemplo salen en inglés (L('español', 'english'))
  const en = useIdioma() === 'en';
  const L = (es: string, ing: string) => (en ? ing : es);
  const sube = !(d.cambio || '+').startsWith('-');
  if (p === 'inicio') {
    const pos = (d.posiciones || L('VOO:2,140.10:+3.2%|WALMEX:1,050.00:-1.1%|Smart Cash:5,000.00:+0.3%', 'SMPL:2,140.10:+3.2%|INTL:1,050.00:-1.1%|Cash:5,000.00:+0.3%')).split('|').map((x) => x.split(':'));
    return (
      <>
        <div style={{ fontFamily: MONO, fontSize: 22, color: GRIS, letterSpacing: 2 }}>{L('TOTAL INVERTIDO', 'TOTAL INVESTED')}</div>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 66, letterSpacing: -2 }}>${d.total || '8,190.10'}</div>
        <div style={{ fontFamily: TITULO, fontWeight: 700, fontSize: 28, color: sube ? VERDE : ROJO }}>{d.cambio || '+1.4%'} {L('desde que empezaste', 'since you started')}</div>
        <div style={{ marginTop: 34, fontFamily: TITULO, fontWeight: 800, fontSize: 30 }}>{L('Tu portafolio', 'Your portfolio')}</div>
        {pos.map(([n, v, c], i) => <Fila key={i} a={n} b={`$${v}  ${c || ''}`} color={c?.startsWith('-') ? ROJO : c ? VERDE : undefined} />)}
      </>
    );
  }
  if (p === 'buscar') {
    const escrito = d.texto || 'VOO';
    const letras = Math.floor(interpolate(frame, [6, 6 + escrito.length * 5], [0, escrito.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
    const res = (d.resultados || 'VOO · Vanguard S&P 500 ETF|VOOG · Vanguard S&P 500 Growth|VT · Vanguard Total World').split('|');
    return (
      <>
        <div style={{ border: `3px solid ${C.tinta}`, borderRadius: 14, padding: '18px 22px', fontFamily: TITULO, fontSize: 32, fontWeight: 700 }}>🔍 {escrito.slice(0, letras)}<span style={{ opacity: frame % 20 < 10 ? 1 : 0 }}>|</span></div>
        <div style={{ marginTop: 20, opacity: letras >= escrito.length ? 1 : 0.2 }}>
          {res.map((r, i) => <div key={i} style={{ padding: '22px 6px', borderBottom: '2px solid #E6E6E2', fontFamily: TITULO, fontSize: 28, fontWeight: i === 0 ? 800 : 500, background: toque && r.startsWith(toque) ? '#EEF0FF' : 'transparent' }}>{r}</div>)}
        </div>
      </>
    );
  }
  if (p === 'ficha') {
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 52 }}>{d.clave || 'VOO'}</div>
        <div style={{ fontFamily: TITULO, fontSize: 26, color: GRIS }}>{d.nombre || L('Vanguard S&P 500 ETF · SIC', 'Vanguard S&P 500 ETF · NYSE Arca')}</div>
        <div style={{ marginTop: 16, fontFamily: TITULO, fontWeight: 900, fontSize: 58 }}>${d.precio || '9,512.40'}</div>
        <div style={{ fontFamily: TITULO, fontWeight: 700, fontSize: 28, color: sube ? VERDE : ROJO }}>{d.cambio || '+0.8%'} {L('hoy', 'today')}</div>
        <div style={{ margin: '10px 0' }}><MiniGrafica subida={sube} frame={frame} /></div>
        <Fila a={L('Máximo del día', 'Day high')} b={`$${d.maximo || '9,540.00'}`} />
        <Fila a={L('Mínimo del día', 'Day low')} b={`$${d.minimo || '9,431.20'}`} />
        <Fila a={L('Volumen', 'Volume')} b={d.volumen || '12,480'} />
        <div style={{ display: 'flex', gap: 16, marginTop: 18 }}>
          <div style={{ flex: 1 }}><Boton t={L('Vender', 'Sell')} primario={false} activo={toque === L('Vender', 'Sell')} /></div>
          <div style={{ flex: 1 }}><Boton t={L('Comprar', 'Buy')} activo={toque === L('Comprar', 'Buy')} /></div>
        </div>
      </>
    );
  }
  if (p === 'orden') {
    const mercado = L('A mercado', 'Market');
    const tipos = (d.tipos || L('A mercado|Limitada', 'Market|Limit')).split('|');
    const elegido = d.tipo || tipos[0];
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 44 }}>{L('Comprar', 'Buy')} {d.clave || 'VOO'}</div>
        <div style={{ fontFamily: MONO, fontSize: 22, color: GRIS, marginTop: 20, letterSpacing: 2 }}>{L('TIPO DE ORDEN', 'ORDER TYPE')}</div>
        <div style={{ display: 'flex', gap: 12, marginTop: 10, flexWrap: 'wrap' }}>
          {tipos.map((t) => <div key={t} style={{ padding: '14px 20px', borderRadius: 40, border: `3px solid ${C.tinta}`, background: t === elegido ? C.tinta : '#fff', color: t === elegido ? '#fff' : C.tinta, fontFamily: TITULO, fontWeight: 700, fontSize: 26, outline: toque === t ? `6px solid ${C.acento}` : 'none', outlineOffset: 3 }}>{t}</div>)}
        </div>
        <div style={{ marginTop: 26 }}>
          <Fila a={L('Títulos', 'Shares')} b={d.cantidad || '1'} fuerte />
          {elegido !== mercado ? <Fila a={d.etiquetaPrecio || L('Precio límite', 'Limit price')} b={`$${d.precio || '9,500.00'}`} fuerte /> : <Fila a={L('Precio', 'Price')} b={L('El mejor del momento', 'Best available now')} />}
          <Fila a={L('Vigencia', 'Time in force')} b={d.vigencia || L('Hoy', 'Day')} />
        </div>
        <div style={{ marginTop: 30 }}><Boton t={L('Revisar orden', 'Review order')} activo={toque === L('Revisar orden', 'Review order')} /></div>
      </>
    );
  }
  if (p === 'resumen') {
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 44 }}>{L('Revisa tu orden', 'Review your order')}</div>
        <div style={{ marginTop: 10 }}>
          <Fila a={L('Emisora', 'Symbol')} b={d.clave || 'VOO'} />
          <Fila a={L('Tipo', 'Order type')} b={d.tipo || L('Limitada', 'Limit')} />
          <Fila a={L('Títulos', 'Shares')} b={d.cantidad || '1'} />
          <Fila a={L('Precio', 'Price')} b={`$${d.precio || '9,500.00'}`} />
          <Fila a={L('Comisión', 'Commission')} b={`$${d.comision || '23.75'}`} />
          {en && !d.iva ? null : <Fila a="IVA de la comisión" b={`$${d.iva || '3.80'}`} />}
          <Fila a={L('Total', 'Estimated total')} b={`$${d.total || '9,527.55'}`} fuerte />
        </div>
        <div style={{ marginTop: 20 }}><Boton t={L('Confirmar compra', 'Place order')} activo={toque === L('Confirmar compra', 'Place order')} /></div>
        {d.listo ? <div style={{ marginTop: 14, textAlign: 'center', fontFamily: TITULO, fontWeight: 800, fontSize: 28, color: VERDE }}>✓ {d.listo}</div> : null}
      </>
    );
  }
  if (p === 'deposito' && en) {
    // EE. UU.: transferencia ACH desde tu banco vinculado (sin números de cuenta en pantalla)
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 44 }}>Transfer money in</div>
        <div style={{ marginTop: 18, fontFamily: TITULO, fontWeight: 900, fontSize: 56 }}>${d.monto || '100.00'} <span style={{ fontSize: 26, color: GRIS }}>USD</span></div>
        <div style={{ marginTop: 12 }}>
          <Fila a="From" b={d.desde || 'My bank · checking ••• 4417'} />
          <Fila a="To" b={d.hacia || 'Brokerage account'} />
          <Fila a="Via" b="ACH bank transfer" />
          <Fila a="Arrives" b={d.llega || '1–3 business days'} />
          <Fila a="Account holder" b="In your name ✓" fuerte color={VERDE} />
        </div>
        <div style={{ marginTop: 26 }}><Boton t="Transfer" activo={toque === 'Transfer'} /></div>
      </>
    );
  }
  if (p === 'deposito') {
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 44 }}>Depositar</div>
        <div style={{ fontFamily: TITULO, fontSize: 28, color: GRIS, marginTop: 10 }}>Transfiere desde tu banco a esta CLABE:</div>
        <div style={{ marginTop: 24, background: '#fff', border: `3px dashed ${C.tinta}`, borderRadius: 16, padding: '26px 20px', textAlign: 'center', fontFamily: MONO, fontSize: 36, letterSpacing: 2 }}>{d.clabe || '0000 0000 0000 000000'}</div>
        <div style={{ marginTop: 18, fontFamily: TITULO, fontSize: 26, color: GRIS }}>Beneficiario: tu nombre · Banco: el de tu casa de bolsa</div>
        <div style={{ marginTop: 30 }}><Boton t="Copiar CLABE" activo={toque === 'Copiar CLABE'} /></div>
        <div style={{ marginTop: 26, fontFamily: TITULO, fontSize: 26, fontWeight: 700 }}>⚠ Solo desde una cuenta a tu nombre</div>
      </>
    );
  }
  if (p === 'seguridad') {
    const on = toque ? interpolate(frame, [20, 30], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 44 }}>{L('Seguridad', 'Security')}</div>
        {[[L('Doble factor de autenticación', 'Two-factor authentication'), on], [L('Dispositivo autorizado', 'Trusted device'), 1], [L('Avisos de cada operación', 'Alerts for every trade'), 1], [L('Avisos de cada retiro', 'Alerts for every withdrawal'), 1], [L('Bloqueo con huella o rostro', 'Face or fingerprint lock'), 1]].map(([t, v], i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 0', borderBottom: '2px solid #E6E6E2', fontFamily: TITULO, fontSize: 28, fontWeight: 600 }}>
            <span>{t as string}</span>
            <div style={{ width: 84, height: 46, borderRadius: 30, background: (v as number) > 0.5 ? VERDE : '#CFCFCB', position: 'relative' }}>
              <div style={{ position: 'absolute', top: 5, left: 5 + (v as number) * 38, width: 36, height: 36, borderRadius: 20, background: '#fff' }} />
            </div>
          </div>
        ))}
        <div style={{ marginTop: 30, background: '#fff', border: `3px solid ${C.tinta}`, borderRadius: 14, padding: '18px 20px', fontFamily: TITULO, fontSize: 28, fontWeight: 800, color: C.tinta }}>{d.aviso || L('⚠ Nadie de tu casa de bolsa te pedirá tus códigos.', '⚠ Real support will never ask for your codes.')}</div>
      </>
    );
  }
  if (p === 'constancias') {
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 40 }}>{L('Estados de cuenta y constancias', 'Statements and tax forms')}</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          {[L('Estados de cuenta', 'Statements'), L('Constancias', 'Tax forms')].map((t) => <div key={t} style={{ flex: 1, textAlign: 'center', padding: '14px 0', borderBottom: `5px solid ${t === L('Constancias', 'Tax forms') ? C.acento : 'transparent'}`, fontFamily: TITULO, fontWeight: 800, fontSize: 26 }}>{t}</div>)}
        </div>
        {(d.lista || L('Constancia fiscal 2026|Constancia fiscal 2025', '2026 Form 1099 · consolidated|2025 Form 1099 · consolidated')).split('|').map((t, i) => <Fila key={i} a={t} b={L('Descargar', 'Download')} color={C.acento} />)}
      </>
    );
  }
  if (p === 'plan') {
    // la hoja "Mi plan" (lección 9.5): zona=1|2|3 resalta la parte de la que se habla
    const zona = Number(d.zona || 0);
    // t1..t3 y b1..b3 ("a|b|c") cambian los textos (el curso de cripto usa los suyos)
    const lista = (k: string, def: string[]) => (d[k] ? d[k].split('|') : def);
    const bloques: [string, string[]][] = [
      [d.t1 || L('1 · Para qué invierto', '1 · Why I invest'), lista('b1', [d.meta || L('Meta: retiro a los 60', 'Goal: retire at 60'), L('Fondo de emergencia: listo ✓', 'Emergency fund: ready ✓'), L('Aguanto ver caer: 30%', 'I can handle a drop of: 30%')])],
      [d.t2 || L('2 · Cómo invierto', '2 · How I invest'), lista('b2', [d.mezcla || L('60% acciones · 40% renta fija', '60% stocks · 40% bonds'), L('Núcleo 85% · satélites 15%', 'Core 85% · satellites 15%'), L('Aporto $3,000 el día 15', '$300 in on the 15th')])],
      [d.t3 || L('3 · Mis reglas', '3 · My rules'), lista('b3', [L('Nada prestado ni opciones', 'No margin, no options'), L('Espero 24 h antes de operar', 'Wait 24 h before big trades'), L('Declaro en abril', 'File taxes by April 15')])],
    ];
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 44 }}>{L('Mi plan', 'My plan')}</div>
        {bloques.map(([t, filas], i) => {
          const activo = zona === i + 1;
          const a = activo ? interpolate(frame, [10, 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
          return (
            <div key={i} style={{ marginTop: 16, borderRadius: 14, padding: '14px 18px', border: `4px solid ${activo ? C.acento : '#E6E6E2'}`, background: activo ? `rgba(39,65,255,${0.06 * a})` : '#fff', opacity: zona && !activo ? 0.45 : 1 }}>
              <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 28, color: activo ? C.acento : C.tinta }}>{t}</div>
              {filas.map((f, j) => <div key={j} style={{ fontFamily: TITULO, fontSize: 24, fontWeight: 600, marginTop: 6 }}>{f}</div>)}
            </div>
          );
        })}
      </>
    );
  }
  if (p === 'billetera') {
    // billetera propia: saldos y botones Recibir / Enviar
    const filas = (d.monedas || L('BTC:0.0021:$3,890 MXN|ETH:0.08:$4,800 MXN|USDC:150:$2,700 MXN', 'BTC:0.0021:$202|ETH:0.08:$240|USDC:150:$150')).split('|').map((x) => x.split(':'));
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 40 }}>{d.titulo || L('Mi billetera', 'My wallet')}</div>
        <div style={{ fontFamily: TITULO, fontSize: 24, color: GRIS }}>{d.sub || L('Tú guardas las llaves', 'You hold the keys')}</div>
        <div style={{ marginTop: 14 }}>{filas.map(([m, c, v]) => <Fila key={m} a={`${m} · ${c}`} b={v} fuerte />)}</div>
        <div style={{ display: 'flex', gap: 14, marginTop: 26 }}>
          <div style={{ flex: 1 }}><Boton t={L('Recibir', 'Receive')} primario={false} activo={toque === 'Recibir' || toque === 'Receive'} /></div>
          <div style={{ flex: 1 }}><Boton t={L('Enviar', 'Send')} activo={toque === 'Enviar' || toque === 'Send'} /></div>
        </div>
      </>
    );
  }
  if (p === 'enviar') {
    const dir = d.direccion || '0x7a3f9…2c91e';
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 40 }}>{L('Enviar', 'Send')} {d.moneda || 'USDC'}</div>
        <div style={{ marginTop: 12 }}>
          <Fila a={L('Red', 'Network')} b={d.red || 'Polygon'} fuerte color={d.alerta === 'red' ? ROJO : C.tinta} />
          <Fila a={L('Dirección', 'Address')} b={dir} fuerte color={d.alerta === 'direccion' ? ROJO : C.tinta} />
          <Fila a={L('Cantidad', 'Amount')} b={d.cantidad || '10 USDC'} />
          <Fila a={L('Comisión de red', 'Network fee')} b={d.comision || '≈ 0.02 USDC'} />
        </div>
        <div style={{ marginTop: 16, background: '#fff', border: `3px solid ${C.tinta}`, borderRadius: 14, padding: '12px 16px', fontFamily: TITULO, fontSize: 24, fontWeight: 700 }}>
          {d.aviso || L('⚠ Revisa red y dirección. Un envío no se puede regresar.', '⚠ Check network and address. A transfer can\'t be reversed.')}
        </div>
        <div style={{ marginTop: 18 }}><Boton t={d.boton || L('Enviar', 'Send')} activo={toque === (d.boton || L('Enviar', 'Send'))} /></div>
      </>
    );
  }
  if (p === 'semilla') {
    // frase semilla de ejemplo: las palabras van tapadas a propósito
    const n = Number(d.palabras || 12);
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 38 }}>{L('Tu frase de recuperación', 'Your recovery phrase')}</div>
        <div style={{ fontFamily: TITULO, fontSize: 23, color: GRIS, marginTop: 4 }}>{L('Escríbela en papel. Nunca en fotos ni en la nube.', 'Write it on paper. Never in photos or the cloud.')}</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginTop: 18 }}>
          {Array.from({ length: n }, (_, i) => (
            <div key={i} style={{ background: '#fff', border: '2px solid #E6E6E2', borderRadius: 10, padding: '18px 10px', fontFamily: MONO, fontSize: 22 }}>
              <span style={{ color: GRIS }}>{i + 1}.</span> <span style={{ background: '#D9D9D4', color: 'transparent', borderRadius: 4 }}>{L('palabra', 'word')}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16, background: C.tinta, color: '#fff', borderRadius: 14, padding: '12px 16px', fontFamily: TITULO, fontSize: 24, fontWeight: 800 }}>
          {L('Quien tenga estas palabras tiene tu dinero.', 'Whoever has these words has your money.')}
        </div>
      </>
    );
  }
  if (p === 'retiro') {
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 40 }}>{L('Retirar pesos', 'Withdraw dollars')}</div>
        <div style={{ marginTop: 18, fontFamily: TITULO, fontWeight: 900, fontSize: 52 }}>${d.monto || '2,000.00'} <span style={{ fontSize: 26, color: GRIS }}>{L('MXN', 'USD')}</span></div>
        <div style={{ marginTop: 12 }}>
          <Fila a={L('A', 'To')} b={d.destino || L('Mi cuenta · CLABE ••• 4417', 'My bank · checking ••• 4417')} />
          <Fila a={L('Por', 'Via')} b={L('SPEI', 'ACH bank transfer')} />
          <Fila a={L('Comisión', 'Fee')} b={d.comision || L('se muestra antes de confirmar', 'shown before you confirm')} />
          <Fila a={L('Titular', 'Account holder')} b={d.titular || L('A tu nombre ✓', 'In your name ✓')} fuerte color={VERDE} />
        </div>
        <div style={{ marginTop: 26 }}><Boton t={L('Retirar', 'Withdraw')} activo={toque === 'Retirar' || toque === 'Withdraw'} /></div>
      </>
    );
  }
  if (p === 'mensaje') {
    // mensaje para pedir permiso a un creador (curso de clips)
    const lineas = (d.texto || L('Hola, soy Ana. Me encanta tu contenido de juegos.|Quiero hacer clips cortos de tus streams para TikTok, YouTube e Instagram, siempre con tu nombre y tu link.|¿Me das permiso? Si tienes reglas, las sigo.', 'Hi, I\'m Ana. I love your gaming content.|I\'d like to make short clips of your streams for TikTok, YouTube and Instagram, always with your name and your link.|Can I have your permission? If you have rules, I\'ll follow them.')).split('|');
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 36 }}>{d.para || L('Mensaje al creador', 'Message to the creator')}</div>
        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-end' }}>
          {lineas.map((l, i) => {
            const a = interpolate(frame, [8 + i * 10, 18 + i * 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return <div key={i} style={{ maxWidth: '88%', background: C.acento, color: '#fff', borderRadius: '22px 22px 6px 22px', padding: '14px 18px', fontFamily: TITULO, fontSize: 25, fontWeight: 600, lineHeight: 1.3, opacity: a, transform: `translateY(${(1 - a) * 12}px)` }}>{l}</div>;
          })}
        </div>
        <div style={{ marginTop: 18, fontFamily: TITULO, fontSize: 22, color: GRIS, textAlign: 'right' }}>{L('Con un clip de muestra adjunto ✓', 'Sample clip attached ✓')}</div>
      </>
    );
  }
  if (p === 'editor') {
    // línea de tiempo de un clip: partes que se quedan (azul) y partes que se cortan (gris rayado)
    const tramos: [number, boolean, string][] = [[12, false, 'hola'], [22, true, ''], [10, false, 'pausa'], [28, true, ''], [12, false, 'chat'], [16, true, '']];
    const total = tramos.reduce((t, x) => t + x[0], 0);
    const quedan = tramos.filter((x) => x[1]).reduce((t, x) => t + x[0], 0);
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 38 }}>Editor</div>
        <div style={{ marginTop: 14, height: 300, borderRadius: 18, background: '#1d1d22', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 26 }}>
          <div style={{ background: '#fff', color: C.tinta, fontFamily: TITULO, fontWeight: 900, fontSize: 30, padding: '6px 14px', borderRadius: 8 }}>{L('NO LO ', 'I CAN\'T ')}<span style={{ color: C.acento }}>{L('PUEDO', 'BELIEVE')}</span>{L(' CREER', ' IT')}</div>
        </div>
        <div style={{ marginTop: 18, display: 'flex', height: 90, borderRadius: 10, overflow: 'hidden', border: '2px solid #E6E6E2' }}>
          {tramos.map(([w, q, t], i) => (
            <div key={i} style={{ width: `${(w / total) * 100}%`, background: q ? C.acento : 'repeating-linear-gradient(45deg,#D9D9D4 0 6px,#EDEDE9 6px 12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 19, fontWeight: 700, color: q ? '#fff' : '#3A3A40', borderRight: '2px solid #fff' }}>{q ? '' : '✂'}</div>
          ))}
        </div>
        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', fontFamily: TITULO, fontSize: 24 }}>
          <span style={{ color: GRIS }}>Original {total} s</span><span style={{ fontWeight: 800 }}>{L('Clip final', 'Final clip')} {quedan} s</span>
        </div>
        <div style={{ marginTop: 10, display: 'flex', gap: 18, fontFamily: TITULO, fontSize: 22 }}>
          <span><span style={{ display: 'inline-block', width: 18, height: 18, background: C.acento, borderRadius: 4, verticalAlign: 'middle' }} /> {L('se queda', 'kept')}</span>
          <span><span style={{ display: 'inline-block', width: 18, height: 18, background: '#D9D9D4', borderRadius: 4, verticalAlign: 'middle' }} /> {L('se corta', 'cut')}</span>
        </div>
      </>
    );
  }
  if (p === 'metricas') {
    const filas = (d.filas || L('Retención promedio:58%|Vistas completas:40%|Compartidos y guardados:1,240|Seguidores nuevos:+380', 'Average retention:58%|Watched to the end:40%|Shares and saves:1,240|New followers:+380')).split('|').map((x) => x.split(':'));
    return (
      <>
        <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 38 }}>{d.titulo || L('Estadísticas del clip', 'Clip analytics')}</div>
        <div style={{ fontFamily: TITULO, fontSize: 24, color: GRIS }}>{d.vistas || L('48,200 vistas · 7 días', '48,200 views · 7 days')}</div>
        <div style={{ marginTop: 14 }}>{filas.map(([a, b]) => <Fila key={a} a={a} b={b} fuerte />)}</div>
        <div style={{ marginTop: 18 }}><CurvaRetencion frame={frame} /></div>
        <div style={{ fontFamily: TITULO, fontSize: 22, color: GRIS, textAlign: 'center' }}>{L('Retención segundo a segundo', 'Second-by-second retention')}</div>
      </>
    );
  }
  // 'exchange': para el curso de cripto
  return (
    <>
      <div style={{ fontFamily: TITULO, fontWeight: 900, fontSize: 44 }}>{d.titulo || L('Comprar BTC', 'Buy BTC')}</div>
      <div style={{ marginTop: 20, fontFamily: TITULO, fontWeight: 900, fontSize: 56 }}>${d.monto || '500.00'} <span style={{ fontSize: 28, color: GRIS }}>{L('MXN', 'USD')}</span></div>
      <div style={{ fontFamily: TITULO, fontSize: 28, color: GRIS }}>≈ {d.recibe || '0.00027 BTC'}</div>
      <div style={{ marginTop: 20 }}>
        <Fila a={L('Precio', 'Price')} b={d.precio || L('el del momento', 'current market')} />
        <Fila a={L('Comisión', 'Fee')} b={d.comision || L('se muestra antes de confirmar', 'shown before you confirm')} />
      </div>
      <div style={{ marginTop: 30 }}><Boton t={d.boton || L('Comprar', 'Buy')} activo={toque === (d.boton || L('Comprar', 'Buy'))} /></div>
    </>
  );
};

export const AppEjemplo = ({ pantalla, datos = {}, toque }: { pantalla: string; datos?: DatosApp; toque?: string }) => {
  const idioma = useIdioma();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ent = spring({ frame: frame - 6, fps, config: { damping: 16, stiffness: 120 } });
  // mide lo que ocupa la pantalla a escala 1 y la agranda (hasta 1.3) o la achica para que llene el alto disponible
  const caja = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  const [espera] = useState(() => delayRender('AppEjemplo: medir la pantalla'));
  useLayoutEffect(() => {
    const el = caja.current;
    if (el) {
      let s = 1;
      // 3 vueltas: al cambiar el ancho cambian los renglones, y con eso el alto
      for (let i = 0; i < 3; i++) {
        el.style.width = `${ANCHO / s}px`;
        const alto = el.scrollHeight;
        if (!alto) break;
        s = Math.max(0.8, Math.min(1.3, ALTO_UTIL / alto));
      }
      el.style.width = '';
      setEscala(Number(s.toFixed(3)));
    }
    continueRender(espera);
  }, [pantalla, JSON.stringify(datos), espera]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, transform: `translateY(${(1 - ent) * 60}px)`, opacity: ent }}>
      <div style={{ width: 620, height: 780, background: C.tinta, borderRadius: 64, padding: 16, boxShadow: '0 30px 60px #0000002a', transform: 'scale(0.98)' }}>
        <div style={{ width: '100%', height: '100%', background: FONDO, borderRadius: 50, overflow: 'hidden', position: 'relative' }}>
          <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 34px', fontFamily: MONO, fontSize: 20, color: GRIS }}>
            <span>9:41</span><span style={{ width: 120, height: 30, background: C.tinta, borderRadius: 20 }} /><span>●●●</span>
          </div>
          {/* el contenido se escala para llenar la pantalla del teléfono: antes quedaba arriba con el 40% de abajo vacío y letra chica */}
          <div style={{ padding: '10px 36px', fontSize: 0 }}>
            <div ref={caja} style={{ fontSize: 'initial', width: ANCHO / escala, transform: `scale(${escala})`, transformOrigin: '0 0' }}><Pantalla p={pantalla} d={datos} toque={toque} frame={frame} /></div>
          </div>
        </div>
      </div>
      <div style={{ fontFamily: MONO, fontSize: 20, letterSpacing: 2, color: '#55555A', textTransform: 'uppercase' }}>{idioma === 'en' ? 'Sample app · yours will look similar' : 'App de ejemplo · en tu app se ve parecido'}</div>
    </div>
  );
};
