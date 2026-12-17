// AI provider: Groq (free tier). Key is read from .env.local on the server only.
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

async function callAI(prompt) {
  const key = process.env.AI_API_KEY;
  if (!key) throw new Error("AI is not set up. Add AI_API_KEY in .env.local");

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.4,
      max_tokens: 400,
      messages: [
        { role: "system", content: "You write short, clear, fair workplace feedback. Use simple English. Never invent facts." },
        { role: "user", content: prompt },
      ],
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `AI error ${res.status}`);
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("AI returned an empty reply.");
  return text;
}

export async function POST(req) {
  try {
    const { prompt } = await req.json();
    if (!prompt) return Response.json({ error: "No prompt" }, { status: 400 });
    return Response.json({ text: await callAI(prompt) });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
