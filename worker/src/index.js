const MODEL = "gemini-3.8-flash";
const ALLOWED_ORIGINS = new Set([
  "https://prajinxpepsi.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
]);

const json = (body, status = 200, origin = "") => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    ...(origin ? { "Access-Control-Allow-Origin": origin } : {})
  }
});

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "";
    if (request.method === "OPTIONS") {
      if (!allowedOrigin) return new Response(null, { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": allowedOrigin,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin"
        }
      });
    }

    const url = new URL(request.url);
    if (url.pathname !== "/api/chat") return json({ error: "Not found." }, 404, allowedOrigin);
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, allowedOrigin);
    if (!allowedOrigin) return json({ error: "This site is not allowed to use the tutor API." }, 403);
    if (!env.GEMINI_API_KEY) return json({ error: "The tutor backend is missing its Gemini API key configuration." }, 503, allowedOrigin);

    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > 24000) return json({ error: "That message is too large. Please shorten it." }, 413, allowedOrigin);

    let body;
    try { body = await request.json(); }
    catch { return json({ error: "Please send a valid chat message." }, 400, allowedOrigin); }

    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 20) {
      return json({ error: "A chat can contain up to 20 recent messages." }, 400, allowedOrigin);
    }

    const safeMessages = [];
    let totalChars = 0;
    for (const message of body.messages) {
      if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string") {
        return json({ error: "One of the chat messages is invalid." }, 400, allowedOrigin);
      }
      const content = message.content.trim();
      if (!content || content.length > 5000) {
        return json({ error: "Each message must be between 1 and 5,000 characters." }, 400, allowedOrigin);
      }
      totalChars += content.length;
      safeMessages.push({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: content }]
      });
    }
    if (totalChars > 16000) return json({ error: "Please start a new chat or shorten the conversation." }, 413, allowedOrigin);

    const modes = {
      teach: "Explain concepts in small steps, use age-appropriate language, examples, and check understanding.",
      homework: "Be a patient homework coach. Give hints and guide the learner step by step rather than simply completing all the work.",
      quiz: "Run an interactive quiz, asking one question at a time and waiting for the learner's answer before continuing.",
      plan: "Help create a realistic study plan with specific goals, short study sessions, and breaks."
    };
    const mode = typeof body.mode === "string" && modes[body.mode] ? body.mode : "teach";
    const subject = typeof body.subject === "string" ? body.subject.slice(0, 50) : "General";
    const system = "You are StudySpace AI, a supportive school tutor for middle- and high-school learners. Be accurate, encouraging, age-appropriate, and concise. Never shame the learner. If uncertain, say so. Do not ask for personal, private, or sensitive information. " +
      "Learning mode: " + modes[mode] + " Subject: " + subject + ".";

    try {
      const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent", {
        method: "POST",
        headers: {
          "x-goog-api-key": env.GEMINI_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: safeMessages,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 1200
          }
        })
      });

      const result = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        console.error("Gemini API returned status", upstream.status);
        if (upstream.status === 429) {
          return json({ error: "Gemini's free usage limit has been reached for now. Please try again later." }, 429, allowedOrigin);
        }
        return json({ error: "The AI provider is temporarily unavailable. Please try again shortly." }, 502, allowedOrigin);
      }

      const reply = result.candidates?.[0]?.content?.parts
        ?.map(part => typeof part.text === "string" ? part.text : "")
        .join("")
        .trim();

      if (!reply) {
        return json({ error: "The tutor returned an empty response. Please try again." }, 502, allowedOrigin);
      }
      return json({ reply }, 200, allowedOrigin);
    } catch (error) {
      console.error("Tutor request failed:", error?.message || "unknown error");
      return json({ error: "Could not reach the AI provider. Please try again." }, 502, allowedOrigin);
    }
  }
};
