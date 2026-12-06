// Cloudflare Worker: يستقبل طلبات متجر SECK ويرسلها إلى تيليغرام
// المتغيرات المطلوبة (Settings > Variables and Secrets):
//   BOT_TOKEN  (Secret)  توكن البوت من @BotFather
//   CHAT_ID    (Text)    رقم حسابك في تيليغرام
//   ALLOWED_ORIGIN (Text, اختياري) رابط متجرك مثل https://seck.pages.dev

export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });

    try {
      const fd = await req.formData();
      if (fd.get('bot-field')) return new Response('ok', { headers: cors });

      const clean = (k, n = 60) => String(fd.get(k) || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
      const playerId = clean('player_id', 20).replace(/\D/g, '');
      const proof = fd.get('proof');

      if (playerId.length < 6) return new Response('bad id', { status: 400, headers: cors });
      if (!proof || typeof proof === 'string' || !proof.type.startsWith('image/') || proof.size > 8 * 1024 * 1024) {
        return new Response('bad proof', { status: 400, headers: cors });
      }

      const caption = [
        '🛒 طلب جديد',
        'رقم الطلب: ' + clean('ref', 20),
        'الباقة: ' + clean('pack'),
        'السعر: ' + clean('price'),
        'رقم اللاعب (ID): ' + playerId,
        'طريقة الدفع: ' + clean('method'),
        'رقم المرسل: ' + clean('sender', 20)
      ].join('\n');

      const out = new FormData();
      out.append('chat_id', env.CHAT_ID);
      out.append('caption', caption);
      out.append('photo', proof, 'proof.jpg');

      const r = await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/sendPhoto', { method: 'POST', body: out });
      if (!r.ok) return new Response('telegram error', { status: 502, headers: cors });
      return new Response('ok', { headers: cors });
    } catch (e) {
      return new Response('error', { status: 500, headers: cors });
    }
  }
};
