const SITE = "https://sy6899980-ux.github.io";
const VOICES = ["simran_hi_conversation","aditya_hi_conversational","ritu_hi_customer","ishita_hi_devotional","kavya_hi_conversational","aarti_hi_customer","shubh_hi_ecomm","ratan_hi_customer_expressive"aparna_hi_customer","shubh_hi_customer","anand_hi_news","anand_hi_documentary","roopa_hi_narration","mani_hi_devotional"];

export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": SITE,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    const reply = (data, status = 200) => Response.json(data, { status, headers: cors });

    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method === "GET") return reply({ message: "Sachin Voice API chal rahi hai", keySet: !!env.SARVAM_API_KEY });
    if (request.method !== "POST" || request.headers.get("Origin") !== SITE) return reply({ error: "अनुमति नहीं है" }, 403);
    if (!env.SARVAM_API_KEY) return reply({ error: "API Key अभी सेट नहीं है" }, 500);

    if (env.LIMITER) {
      const ip = request.headers.get("CF-Connecting-IP") || "x";
      const { success } = await env.LIMITER.limit({ key: ip });
      if (!success) return reply({ error: "एक मिनट रुककर फिर कोशिश करें" }, 429);
    }

    let body;
    try { body = await request.json(); } catch { return reply({ error: "गलत अनुरोध" }, 400); }
    const text = String(body?.text || "").trim();
    if (!text || text.length > 500) return reply({ error: "1 से 500 अक्षर लिखें" }, 400);
    const speaker = VOICES.includes(body.voice) ? body.voice : VOICES[0];

    const res = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "api-subscription-key": env.SARVAM_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        text, speaker,
        language_code: "hi-IN",
        model: "bulbul:v4-flash",
        output_audio_codec: "mp3",
        enable_preprocessing: true
      })
    });
    if (!res.ok) {
      console.log("Sarvam error", res.status, await res.text());
      return reply({ error: "आवाज़ नहीं बन पाई (कोड " + res.status + ")। क्रेडिट या API Key जाँचें।" }, 502);
    }
    const data = await res.json();
    return reply({ audio: data.audios[0] });
  }
};
