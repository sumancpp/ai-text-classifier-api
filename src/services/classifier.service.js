const { GoogleGenerativeAI } = require('@google/generative-ai');
const { defaultConfidence, clampConfidence } = require('../utils/confidence');

const CATEGORIES = ['Complaint', 'Query', 'Feedback', 'Other'];
const MODEL_NAME = process.env.AI_MODEL || 'gemini-3-flash-preview';
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Ensure the model output always conforms to a valid category and clamped confidence score.
function normalize(parsed) {
  const category = CATEGORIES.includes(parsed?.category) ? parsed.category : 'Other';
  const confidence = clampConfidence(parsed?.confidence);
  return { category, confidence };
}

// Deterministic keyword-based fallback used when MOCK_MODE=true.
function mockClassify(text) {
  const lower = text.toLowerCase();
  const complaintKeywords = ['broken', 'bad', 'angry', 'worst', 'terrible', 'refund'];
  const queryKeywords = ['how', 'what', 'when', 'why', 'where'];
  const feedbackKeywords = ['love', 'great', 'thanks', 'awesome', 'excellent'];

  if (complaintKeywords.some((kw) => lower.includes(kw))) {
    return { category: 'Complaint', confidence: 0.9 };
  }
  if (lower.endsWith('?') || queryKeywords.some((kw) => lower.includes(kw))) {
    return { category: 'Query', confidence: 0.85 };
  }
  if (feedbackKeywords.some((kw) => lower.includes(kw))) {
    return { category: 'Feedback', confidence: 0.9 };
  }
  return { category: 'Other', confidence: defaultConfidence() };
}

async function classify(text) {
  if (process.env.MOCK_MODE === 'true') {
    return mockClassify(text);
  }

  const prompt = `Classify the following customer message into exactly one of: Complaint, Query, Feedback, Other.
Return strict JSON in this shape: {"category": "<one of the categories>", "confidence": <number between 0 and 1>}.
Message: """${text}"""`;

  const model = genAI.getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0,
    },
  });

  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error('Gemini API request timed out after 15s'));
    }, 15000);
  });

  try {
    const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
    const raw = result.response.text();
    const parsed = JSON.parse(raw);
    return normalize(parsed);
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = { classify };
