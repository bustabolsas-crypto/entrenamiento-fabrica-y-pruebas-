/**
 * LEER EL CHAT EN VIVO, sin cuenta y sin claves:
 *  - Twitch: el chat es IRC público. Entramos como "justinfan" (usuario anónimo de solo lectura que Twitch permite).
 *  - Kick: su página usa un WebSocket de Pusher público. Kick NO guarda el chat de los videos pasados,
 *          así que si no lo escuchas en vivo, se pierde.
 * Si se cae la conexión, se vuelve a conectar sola.
 *
 *   escucharChat({ plataforma: 'twitch', canal: 'thedanirep' }, (m) => console.log(m))  → m = {t, texto, autor}
 */
const ahora = () => Date.now() / 1000;
const PUSHER_KICK = 'wss://ws-us2.pusher.com/app/32cbd69e4b950bf97679?protocol=7&client=js&version=8.4.0&flash=false';

const twitch = (canal, alMensaje, log) => {
  let ws; let cerrado = false;
  const conectar = () => {
    ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
    ws.onopen = () => {
      ws.send('PASS SCHMOOPIIE');
      ws.send(`NICK justinfan${Math.floor(10000 + (Date.now() % 80000))}`);
      ws.send(`JOIN #${canal.toLowerCase()}`);
      log(`💬 escuchando chat de twitch.tv/${canal}`);
    };
    ws.onmessage = (e) => {
      for (const linea of String(e.data).split('\r\n')) {
        if (linea.startsWith('PING')) { ws.send('PONG :tmi.twitch.tv'); continue; }
        const m = linea.match(/^(?:@\S+ )?:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/);
        if (m) alMensaje({ t: ahora(), autor: m[1], texto: m[2] });
      }
    };
    ws.onclose = () => { if (!cerrado) setTimeout(conectar, 5000); };
    ws.onerror = () => {};
  };
  conectar();
  return () => { cerrado = true; ws?.close(); };
};

// Kick: el número de sala (chatroom) sale de kick.com/api/v2/channels/<canal>. Esa página a veces la bloquea Cloudflare;
// si pasa, ábrela en tu navegador, busca "chatroom":{"id": y pon ese número en la cuenta: { "canal": "...", "chatroom": 123 }
const salaKick = async (canal) => {
  for (const url of [`https://kick.com/api/v2/channels/${canal}`, `https://kick.com/api/v1/channels/${canal}`]) {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' } });
      if (r.ok) { const d = await r.json(); if (d?.chatroom?.id) return d.chatroom.id; }
    } catch { /* bloqueado */ }
  }
  return null;
};

const kick = (canal, alMensaje, log, chatroom) => {
  let ws; let cerrado = false;
  const conectar = async () => {
    const sala = chatroom || await salaKick(canal);
    if (!sala) { log(`⚠️  No pude sacar la sala de chat de kick.com/${canal} (Cloudflare). Pon "chatroom" en la cuenta (ver chat-vivo.js).`); return; }
    ws = new WebSocket(PUSHER_KICK);
    ws.onopen = () => {
      ws.send(JSON.stringify({ event: 'pusher:subscribe', data: { auth: '', channel: `chatrooms.${sala}.v2` } }));
      log(`💬 escuchando chat de kick.com/${canal} (sala ${sala})`);
    };
    ws.onmessage = (e) => {
      let d; try { d = JSON.parse(e.data); } catch { return; }
      if (d.event === 'pusher:ping') { ws.send(JSON.stringify({ event: 'pusher:pong', data: {} })); return; }
      if (!/ChatMessageEvent/.test(d.event || '')) return;
      let m; try { m = typeof d.data === 'string' ? JSON.parse(d.data) : d.data; } catch { return; }
      alMensaje({ t: ahora(), autor: m?.sender?.username || '', texto: String(m?.content || '').replace(/\[emote:\d+:([^\]]+)\]/g, '$1') });
    };
    ws.onclose = () => { if (!cerrado) setTimeout(conectar, 5000); };
    ws.onerror = () => {};
  };
  conectar();
  return () => { cerrado = true; ws?.close(); };
};

/** Chat de mentiras para probar sin internet: normal, y explota en los segundos que digas. */
const falso = (picos, alMensaje) => {
  const t0 = ahora();
  const frases = ['hola', 'que onda', 'xd', 'gg', 'buenas', 'jajaja', 'q paso', 'saludos de mx'];
  const iv = setInterval(() => {
    const s = ahora() - t0;
    const enPico = picos.some((p) => s >= p && s < p + 8);
    const n = enPico ? 12 : (Math.random() < 0.6 ? 1 : 0);
    for (let i = 0; i < n; i++) alMensaje({ t: ahora(), autor: `u${Math.floor(Math.random() * 500)}`, texto: enPico ? (i % 3 ? 'JAJAJAJAJA' : 'NOOOO clip') : frases[Math.floor(Math.random() * frases.length)] });
  }, 1000);
  return () => clearInterval(iv);
};

export const escucharChat = ({ plataforma, canal, chatroom, picosFalsos }, alMensaje, log = console.log) => {
  if (plataforma === 'prueba') return falso(picosFalsos || [40], alMensaje);
  if (plataforma === 'kick') return kick(canal, alMensaje, log, chatroom);
  return twitch(canal, alMensaje, log);
};

export const linkDe = ({ plataforma, canal }) => (plataforma === 'kick' ? `https://kick.com/${canal}` : plataforma === 'youtube' ? `https://www.youtube.com/@${canal}/live` : `https://www.twitch.tv/${canal}`);
