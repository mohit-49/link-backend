import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Scam Checker Backend is running!" });
});

app.post("/api/check-link", async (req, res) => {
  const { url } = req.body;

  if (!url || typeof url !== "string" || url.trim() === "") {
    return res.status(400).json({ error: "URL is required." });
  }

  try {
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "user",
              content: `You are a cybersecurity expert. Analyze this URL and tell if it is a scam/phishing/dangerous link or safe.

URL: ${url.trim()}

Respond in this exact JSON format (no extra text, no markdown, just raw JSON):
{
  "verdict": "DANGER" or "SAFE" or "SUSPICIOUS",
  "risk_level": "HIGH" or "MEDIUM" or "LOW",
  "reason": "Explain in simple language (2-3 sentences) WHY this link is dangerous or safe. Write as if explaining to a non-technical person.",
  "warning_signs": ["sign 1", "sign 2"],
  "recommendation": "What should the user do?"
}`,
            },
          ],
          temperature: 0.1,
        }),
      }
    );

    const data = await response.json();
    console.log("Groq response:", JSON.stringify(data, null, 2));
    const rawText = data.choices[0].message.content.trim();
    const cleaned = rawText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    const jsonStr = cleaned.slice(start, end + 1);
    const result = JSON.parse(jsonStr);

    res.json({ success: true, data: result });
  } catch (err) {
    console.error("Full error:", err.message);
    res.status(500).json({ error: "Something went wrong. Try again." });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Backend running at http://localhost:${PORT}`);
});