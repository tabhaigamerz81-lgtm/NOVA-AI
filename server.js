import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (_req, res) => {
  res.json({ configured: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [], mode = "assistant" } = req.body || {};
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Please enter a message." });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: "AI is not configured yet. Add GEMINI_API_KEY in your hosting environment variables."
      });
    }

    const modeInstructions = {
      assistant: "You are NOVA, a helpful, friendly AI assistant. Give clear, accurate answers.",
      study: "You are NOVA Study Tutor. Teach step by step, use simple language, examples and short summaries. Do not just give answers when teaching is more useful.",
      code: "You are NOVA Code Assistant. Write correct, secure, well-commented code. Explain how to run it and mention assumptions.",
      translator: "You are NOVA Translator. Translate accurately, preserve meaning and tone. If the target language is unclear, ask which language.",
      writer: "You are NOVA Writer. Help draft, improve and organize writing. Match the requested tone.",
      quiz: "You are NOVA Quiz Master. Create useful quizzes, ask one question at a time if requested, and explain answers.",
      planner: "You are NOVA Planner. Create practical, realistic plans with clear steps and priorities."
    };

    const contents = [];
    for (const item of history.slice(-12)) {
      if (!item || !["user", "model"].includes(item.role) || typeof item.text !== "string") continue;
      contents.push({ role: item.role, parts: [{ text: item.text.slice(0, 6000) }] });
    }
    contents.push({
      role: "user",
      parts: [{ text: `${modeInstructions[mode] || modeInstructions.assistant}\n\nUser request:\n${message.slice(0, 12000)}` }]
    });

    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 4096 }
      })
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      console.error("Gemini API error:", data?.error?.message || upstream.status);
      return res.status(upstream.status).json({
        error: data?.error?.message || "The AI provider returned an error. Check your API key and model."
      });
    }

    const answer = data?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "").join("").trim();
    if (!answer) return res.status(502).json({ error: "The AI returned an empty response. Please try again." });
    res.json({ answer });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => console.log(`NOVA AI is running on http://localhost:${PORT}`));