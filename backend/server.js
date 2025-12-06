require("dotenv").config();
const express = require("express");
const cors = require("cors");
const OpenAI = require("openai");

const app = express();
const PORT = process.env.PORT || 5000;

// MIDDLEWARE
app.use(cors());            // allow requests from localhost:3000
app.use(express.json());    // parse JSON body

// SIMPLE TEST ROUTE
app.get("/", (req, res) => {
  res.send("Backend is running ✅");
});

// ---- IN-MEMORY STORAGE ----
let resumes = [];

// SAVE RESUME
app.post("/api/resume", (req, res) => {
  console.log("➡ POST /api/resume");
  console.log("Body:", req.body);

  const resume = req.body;
  const id = resumes.length;
  resumes.push(resume);

  res.json({ message: "Resume saved", id });
});

// GET RESUME BY ID (optional)
app.get("/api/resume/:id", (req, res) => {
  console.log("➡ GET /api/resume/" + req.params.id);
  const id = Number(req.params.id);
  const resume = resumes[id];

  if (!resume) {
    return res.status(404).json({ error: "Resume not found" });
  }

  res.json(resume);
});

// ---- OPENAI AI SUGGESTION ----
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post("/api/improve", async (req, res) => {
  try {
    console.log("➡ POST /api/improve");
    console.log("Body:", req.body);

    const { sectionName, text } = req.body;

    if (!text || text.trim() === "") {
      return res.json({
        improvedText: "Please enter some text first to get suggestions.",
      });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content:
            "You are an expert resume writer. Improve the user's text to be professional and concise.",
        },
        {
          role: "user",
          content: `Improve this ${sectionName} section of a resume:\n\n${text}`,
        },
      ],
      max_tokens: 200,
      temperature: 0.7,
    });

    const improved = completion.choices[0].message.content;
    res.json({ improvedText: improved });
  } catch (err) {
    console.error("❌ Error in /api/improve:", err);
    res.status(500).json({ error: "AI request failed on server" });
  }
});

// START SERVER
app.listen(PORT, () => {
  console.log("✅ Server running on http://localhost:" + PORT);
});
