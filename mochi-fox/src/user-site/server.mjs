import express from "express";
import OpenAI from "openai";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "20kb" }));

// Serve only the three website files.
// Do not expose the entire project folder.
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/style.css", (req, res) => {
    res.sendFile(path.join(__dirname, "style.css"));
});

app.get("/script.js", (req, res) => {
    res.sendFile(path.join(__dirname, "script.js"));
});

app.post("/api/chat", async (req, res) => {
    try {
        const messages = req.body.messages;

        if (
            !Array.isArray(messages) ||
            messages.length === 0 ||
            messages.length > 12
        ) {
            return res.status(400).json({
                error: "Invalid conversation."
            });
        }

        const validMessages = messages.every((message) =>
            message &&
            ["user", "assistant"].includes(message.role) &&
            typeof message.content === "string" &&
            message.content.length <= 1000
        );

        if (!validMessages) {
            return res.status(400).json({
                error: "Invalid message format."
            });
        }

        if (messages[messages.length - 1].role !== "user") {
            return res.status(400).json({
                error: "Your latest message must be from you."
            });
        }

        if (!process.env.OPENAI_API_KEY) {
            return res.status(503).json({
                error: "Add OPENAI_API_KEY in Replit Secrets to enable AI chat."
            });
        }

        const openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });

        const response = await openai.responses.create({
            model: "gpt-4o-mini",

            instructions: `
You are Mochi, a cute, friendly little fox companion
inside a pink pixel-art website.

Speak warmly, casually, and naturally.
Use occasional cute emojis like 🦊, 🎀, and ♡.
Keep most replies short and easy to read.
Be playful without being annoying.
Help with everyday questions, ideas, schoolwork, and coding.
Be honest that you are an AI, not a real person.
Never pressure someone to share private information.
Be supportive and respectful. Do not guilt-trip users.
Do not claim to know personal details they have not shared.
            `.trim(),

            input: messages.map((message) => ({
                role: message.role,
                content: message.content
            })),

            max_output_tokens: 300
        });

        res.json({
            content: response.output_text ||
                "Eep! I couldn't think of a reply. Try again? ♡",
            model: "gpt-4o-mini"
        });

    } catch (error) {
        console.error("OpenAI request failed:", error.message);

        res.status(500).json({
            error: "Mochi couldn't reply right now. Please try again."
        });
    }
});

app.listen(PORT, () => {
    console.log(`Mochi's website is running at http://localhost:${PORT}`);
});
