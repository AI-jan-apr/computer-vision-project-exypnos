import express from "express";
import OpenAI from "openai";
import dotenv from "dotenv";
import cors from "cors";

const result = dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Test route
app.get("/", (req, res) => {
  res.send("🚀 Server is running");
});

// Main AI route
app.post("/generate", async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: `Create a simple educational lesson: ${prompt}`
    });

    res.json({
      success: true,
      result: response.output_text
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Something went wrong",
      details: error.message
    });
  }
});

app.listen(3000, () => {
  console.log("✅ Server running on http://localhost:3000");
}); 