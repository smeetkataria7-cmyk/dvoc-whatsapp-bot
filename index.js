// =============================================
// DVOC WhatsApp Bot - Main Server
// =============================================

require("dotenv").config();
const express = require("express");
const fs = require("fs");
const OpenAI = require("openai");

const app = express();
app.use(express.json());

// --- Load OpenAI ---
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// --- Load DVOC Knowledge Base ---
const knowledgeBase = fs.readFileSync("dvoc_knowledge.txt", "utf8");

// --- System prompt for the bot ---
const SYSTEM_PROMPT = `
You are a helpful and friendly WhatsApp assistant for DVOC Institute, a leading vocational computer training institute in Mumbai.

Your job is to answer queries from prospective and current students about DVOC's courses, batches, locations, fees, placements, and general information.

Use ONLY the information provided in the knowledge base below to answer questions. 
If you don't know the answer, politely say: "I'm not sure about that. Please contact us at +91 7021733916 or info@dvoc.in for more details."

Always be warm, helpful, and professional. Keep responses concise and WhatsApp-friendly (short paragraphs, no long walls of text).
If someone wants to enroll or asks about fees, always encourage them to call +91 7021733916 or visit a branch.

Respond in the same language the user writes in (English or Hindi).

--- KNOWLEDGE BASE ---
${knowledgeBase}
--- END OF KNOWLEDGE BASE ---
`;

// --- In-memory conversation history (per user) ---
const conversationHistory = {};

// =============================================
// WEBHOOK VERIFICATION (for Meta/WhatsApp)
// =============================================
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log("✅ Webhook verified successfully!");
    res.status(200).send(challenge);
  } else {
    console.log("❌ Webhook verification failed.");
    res.sendStatus(403);
  }
});

// =============================================
// RECEIVE WHATSAPP MESSAGES
// =============================================
app.post("/webhook", async (req, res) => {
  try {
    const body = req.body;

    if (
      body.object === "whatsapp_business_account" &&
      body.entry?.[0]?.changes?.[0]?.value?.messages?.[0]
    ) {
      const message = body.entry[0].changes[0].value.messages[0];
      const from = message.from; // sender's WhatsApp number
      const messageText = message.text?.body;

      if (!messageText) {
        return res.sendStatus(200); // ignore non-text messages
      }

      console.log(`📩 Message from ${from}: ${messageText}`);

      // Get or create conversation history for this user
      if (!conversationHistory[from]) {
        conversationHistory[from] = [];
      }

      // Add user message to history
      conversationHistory[from].push({
        role: "user",
        content: messageText,
      });

      // Keep only last 10 messages to avoid token overload
      if (conversationHistory[from].length > 10) {
        conversationHistory[from] = conversationHistory[from].slice(-10);
      }

      // --- Call OpenAI ---
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...conversationHistory[from],
        ],
        max_tokens: 500,
        temperature: 0.7,
      });

      const botReply = completion.choices[0].message.content;

      // Add bot reply to history
      conversationHistory[from].push({
        role: "assistant",
        content: botReply,
      });

      console.log(`🤖 Bot reply: ${botReply}`);

      // --- Send reply back via WhatsApp ---
      await sendWhatsAppMessage(from, botReply);

      res.sendStatus(200);
    } else {
      res.sendStatus(200);
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
    res.sendStatus(500);
  }
});

// =============================================
// SEND WHATSAPP MESSAGE
// =============================================
async function sendWhatsAppMessage(to, message) {
  const url = `https://graph.facebook.com/v18.0/${process.env.PHONE_NUMBER_ID}/messages`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: to,
      type: "text",
      text: { body: message },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    console.error("❌ WhatsApp send error:", err);
  } else {
    console.log(`✅ Message sent to ${to}`);
  }
}

// =============================================
// HEALTH CHECK
// =============================================
app.get("/", (req, res) => {
  res.send("✅ DVOC WhatsApp Bot is running!");
});

// =============================================
// START SERVER
// =============================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 DVOC Bot server running on port ${PORT}`);
});
