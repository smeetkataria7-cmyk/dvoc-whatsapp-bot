// =============================================
// DVOC WhatsApp Bot - Quiz Flow
// =============================================

require("dotenv").config();
const express = require("express");
const fetch = require("node-fetch");

const app = express();
app.use(express.json());

// =============================================
// QUIZ DATA
// =============================================
const QUESTIONS = [
  {
    id: "Q1",
    text: "What is your current education level?\n\n1. 10th Pass\n2. 12th Pass\n3. Diploma\n4. Undergraduate / Pursuing Degree\n5. Graduate\n6. Postgraduate\n\nReply with a number 👆",
    options: ["10th Pass","12th Pass","Diploma","Undergraduate","Graduate","Postgraduate"]
  },
  {
    id: "Q2",
    text: "Which best describes you?\n\n1. Student\n2. Fresher / Job Seeker\n3. Working Professional\n4. Business Owner\n5. Freelancer\n\nReply with a number 👆",
    options: ["Student","Fresher / Job Seeker","Working Professional","Business Owner","Freelancer"]
  },
  {
    id: "Q3",
    text: "Which career area interests you most?\n\n1. 📱 Digital Marketing & Social Media\n2. 📊 Data Analytics & Business Intelligence\n3. 💻 Software Development & Coding\n4. 🤖 AI & Automation\n5. 💰 Finance & Business Analytics\n6. 🎨 Graphic Design & Creativity\n\nReply with a number 👆",
    options: ["Digital Marketing","Data Analytics","Full Stack Development","AI Essentials","Fintech & Business Analytics","Graphic Design"]
  },
  {
    id: "Q4",
    text: "What is your main goal?\n\n1. Get a job\n2. Upgrade my skills\n3. Switch my career\n4. Grow my business\n5. Start freelancing\n6. Learn new technology\n\nReply with a number 👆",
    options: ["Get a Job","Upgrade Skills","Career Switch","Grow Business","Freelancing","Learn Technology"]
  },
  {
    id: "Q5",
    text: "Do you have prior experience in this field?\n\n1. No experience\n2. Beginner\n3. Intermediate\n4. Experienced\n\nReply with a number 👆",
    options: ["No Experience","Beginner","Intermediate","Experienced"]
  },
  {
    id: "Q6",
    text: "Which DVOC branch is most convenient for you?\n\n1. 📍 Andheri East\n2. 📍 Vile Parle East\n3. 📍 Grant Road West\n4. 🌐 Need Online Option\n\nReply with a number 👆",
    options: ["Andheri East","Vile Parle East","Grant Road West","Online Option"]
  },
  {
    id: "Q7",
    text: "When are you planning to start?\n\n1. ⚡ Immediately\n2. 📅 Within 1 Month\n3. 📅 Within 3 Months\n4. 🔍 Just Exploring\n\nReply with a number 👆",
    options: ["Immediately","Within 1 Month","Within 3 Months","Just Exploring"]
  }
];

const COURSES = {
  "Digital Marketing": {
    name: "Professional Program in Digital Marketing",
    duration: "110 hours",
    learn: "SEO, Meta Ads, Google Ads, Social Media, Analytics",
    careers: "Digital Marketer, Social Media Executive, Performance Marketer"
  },
  "Data Analytics": {
    name: "Professional Program in Data Analytics",
    duration: "180 hours",
    learn: "Excel, SQL, Power BI, Python, Analytics",
    careers: "Data Analyst, Business Analyst"
  },
  "Full Stack Development": {
    name: "Advanced Program in Full Stack Development",
    duration: "524 hours",
    learn: "Front-end, Back-end, Databases, Project Building",
    careers: "Full Stack Developer, Web Developer"
  },
  "Fintech & Business Analytics": {
    name: "Professional Program in FinTech & Business Analytics",
    duration: "492 hours",
    learn: "Finance, Analytics, FinTech Tools, Business Data Skills",
    careers: "Business Analyst, FinTech Analyst"
  },
  "AI Essentials": {
    name: "Professional Certificate in AI Essentials",
    duration: "36 hours",
    learn: "ChatGPT, Gemini, Midjourney, AI tools for real-world use",
    careers: "AI-enabled professional in any field"
  },
  "Graphic Design": {
    name: "Foundation in Graphic Designing",
    duration: "60 hours",
    learn: "Photoshop, Illustrator, InDesign, Branding",
    careers: "Graphic Designer, Social Media Designer"
  }
};

// =============================================
// USER SESSION STORAGE (in-memory)
// =============================================
// Each user gets: { step, answers, leadStep, leadData }
const sessions = {};

function getSession(phone) {
  if (!sessions[phone]) {
    sessions[phone] = { step: 0, answers: {}, leadStep: null, leadData: {} };
  }
  return sessions[phone];
}

function resetSession(phone) {
  sessions[phone] = { step: 0, answers: {}, leadStep: null, leadData: {} };
}

// =============================================
// QUIZ LOGIC
// =============================================
function handleQuizInput(phone, text) {
  const s = getSession(phone);
  const trimmed = text.trim().toLowerCase();

  // Allow restart at any point
  if (trimmed === "hi" || trimmed === "hello" || trimmed === "start" || trimmed === "restart") {
    resetSession(phone);
    return getWelcomeMessage();
  }

  // Lead capture phase
  if (s.leadStep) {
    return handleLeadCapture(phone, text);
  }

  // Quiz phase
  if (s.step === 0) {
    return getWelcomeMessage();
  }

  const qIndex = s.step - 1;
  if (qIndex >= QUESTIONS.length) return null;

  const q = QUESTIONS[qIndex];
  const num = parseInt(trimmed);

  if (isNaN(num) || num < 1 || num > q.options.length) {
    return `Please reply with a number between 1 and ${q.options.length}. 😊\n\n${q.text}`;
  }

  const answer = q.options[num - 1];

  // Store answer
  const keys = ["education_level","user_type","career_interest","career_goal","experience_level","preferred_center","joining_timeframe"];
  s.answers[keys[qIndex]] = answer;
  s.step++;

  // More questions?
  if (s.step <= QUESTIONS.length) {
    return QUESTIONS[s.step - 1].text;
  }

  // All questions done — show recommendation
  return getRecommendation(phone);
}

function getWelcomeMessage() {
  const s_placeholder = null; // just returning the message
  return `Hi! 👋 Welcome to *DVOC Institute*!\n\nI'll help you find the perfect course in just 7 quick questions.\n\nLet's start! 🚀\n\n${QUESTIONS[0].text}`;
}

function getRecommendation(phone) {
  const s = getSession(phone);
  const interest = s.answers.career_interest || "Digital Marketing";
  const course = COURSES[interest] || COURSES["Digital Marketing"];
  const center = s.answers.preferred_center || "your nearest branch";

  s.leadStep = "name";

  return `🎉 *Based on your answers, here's your perfect course:*\n\n` +
    `📚 *${course.name}*\n` +
    `⏱ Duration: ${course.duration}\n` +
    `📍 Branch: ${center}\n\n` +
    `✅ *You'll learn:*\n${course.learn}\n\n` +
    `💼 *Career options:*\n${course.careers}\n\n` +
    `💡 Fees will be shared by our counselor as per latest batches.\n\n` +
    `─────────────────\n` +
    `To connect you with a counselor, I need a few quick details.\n\n` +
    `Please share your *full name* 😊`;
}

// =============================================
// LEAD CAPTURE LOGIC
// =============================================
function handleLeadCapture(phone, text) {
  const s = getSession(phone);
  const trimmed = text.trim();

  if (s.leadStep === "name") {
    s.leadData.name = trimmed;
    s.leadStep = "phone";
    return `Thanks, *${trimmed}*! 😊\n\nPlease share your *mobile number* 📱`;
  }

  if (s.leadStep === "phone") {
    if (!/^\d{10}$/.test(trimmed.replace(/\s/g,""))) {
      return "Please enter a valid *10-digit mobile number*. 📱";
    }
    s.leadData.phone = trimmed;
    s.leadStep = "email";
    return `Got it! ✅\n\nPlease share your *email address* ✉️\n(Reply *skip* to skip)`;
  }

  if (s.leadStep === "email") {
    s.leadData.email = trimmed.toLowerCase() === "skip" ? "" : trimmed;
    s.leadStep = "calltime";
    return `Almost done! 🙌\n\nWhat's the best time for our counselor to call you?\n\n1. ⚡ Today\n2. 📅 Tomorrow\n3. 🌅 Morning (9am–12pm)\n4. ☀️ Afternoon (12pm–4pm)\n5. 🌆 Evening (4pm–7pm)\n\nReply with a number 👆`;
  }

  if (s.leadStep === "calltime") {
    const times = ["Today","Tomorrow","Morning (9am–12pm)","Afternoon (12pm–4pm)","Evening (4pm–7pm)"];
    const num = parseInt(trimmed);
    if (isNaN(num) || num < 1 || num > 5) {
      return "Please reply with a number between 1 and 5. 😊";
    }
    s.leadData.callTime = times[num - 1];
    s.leadStep = "consent";
    return `Can our counselor contact you on WhatsApp / call with course details?\n\n1. ✅ Yes, please contact me\n2. ❌ No thanks\n\nReply with a number 👆`;
  }

  if (s.leadStep === "consent") {
    const num = parseInt(trimmed);
    if (num !== 1 && num !== 2) {
      return "Please reply *1* for Yes or *2* for No. 😊";
    }
    s.leadData.consent = num === 1 ? "Yes" : "No";
    s.leadStep = "done";

    const interest = s.answers.career_interest || "Digital Marketing";
    const course = COURSES[interest] || COURSES["Digital Marketing"];

    // Reset session after completion
    const name = s.leadData.name;
    const callTime = s.leadData.callTime;
    setTimeout(() => resetSession(phone), 5000);

    return `Thank you, *${name}*! 🙏\n\n` +
      `Our DVOC counselor will contact you *${callTime}* with details about:\n\n` +
      `📚 ${course.name}\n\n` +
      `Feel free to also reach us at:\n` +
      `📞 *+91 7021733916*\n` +
      `✉️ info@dvoc.in\n\n` +
      `We look forward to helping you build your career! 🚀\n\n` +
      `_(Reply *Hi* anytime to start again)_`;
  }

  return null;
}

// =============================================
// WEBHOOK VERIFICATION
// =============================================
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log("✅ Webhook verified!");
    res.status(200).send(challenge);
  } else {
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
      const from = message.from;
      const messageText = message.text?.body;

      if (!messageText) return res.sendStatus(200);

      console.log(`📩 From ${from}: ${messageText}`);

      const s = getSession(from);

      // First message or "hi" — start quiz
      let reply;
      if (s.step === 0) {
        s.step = 1;
        reply = getWelcomeMessage();
      } else {
        reply = handleQuizInput(from, messageText);
      }

      if (reply) {
        await sendWhatsAppMessage(from, reply);
      }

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
    console.error("❌ Send error:", err);
  } else {
    console.log(`✅ Sent to ${from}`);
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
  console.log(`🚀 DVOC Bot running on port ${PORT}`);
});
