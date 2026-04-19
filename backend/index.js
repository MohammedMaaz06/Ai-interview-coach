import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";

dotenv.config();
const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json());

const GROQ_API_KEY = process.env.GROQ_API_KEY

app.get("/api/test", (req, res) => {
    res.json({ status: "Backend running ✅" });
});

app.post("/api/question", async (req, res) => {
    const { role, level, type, asked } = req.body;
    console.log("📩 /api/question called:", { role, level, type });

    try {
        const response = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            max_tokens: 200,
            messages: [
                {
                    role: "user",
                    content: `Generate ONE ${type} interview question for a ${level} ${role} position.
Previously asked (do not repeat): ${asked?.join(", ") || "none"}.
Reply with ONLY the question. No numbering. No extra text.`
                }
            ]
        });

        const question = response.choices[0].message.content.trim();
        console.log("✅ Question:", question);
        res.json({ question });

    } catch (err) {
        console.error("❌ Error:", err.message);
        res.status(500).json({ error: err.message });
    }
});

app.post("/api/evaluate", async (req, res) => {
    const { question, answer, role, level } = req.body;
    console.log("📩 /api/evaluate called");

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    try {
        const stream = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            max_tokens: 800,
            stream: true,
            messages: [
                {
                    role: "user",
                    content: `You are an expert interviewer for ${level} ${role} positions.

Question asked: "${question}"
Candidate's answer: "${answer}"

Evaluate with:
1. **Score** – X/10 with one reason
2. **What was good** – 1-2 bullet points
3. **What to improve** – 1-2 bullet points
4. **Ideal answer hint** – 2-3 sentences

Be encouraging but honest. Keep it concise.`
                }
            ]
        });

        for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content || "";
            if (text) {
                res.write(`data: ${JSON.stringify({ text })}\n\n`);
            }
        }

        res.write("data: [DONE]\n\n");
        res.end();

    } catch (err) {
        console.error("❌ Evaluate error:", err.message);
        res.write(`data: ${JSON.stringify({ text: `\n\n❌ Error: ${err.message}` })}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`✅ Backend running at http://localhost:${PORT}`);
});