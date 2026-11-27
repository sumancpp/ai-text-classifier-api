# INT Backend Assignment
## AI-Assisted Text Classification API
**Candidate:** Suman Maityy
**Date:** 27 November 2026
**Assignment:** Assignment 1 (AI-Assisted Text Classification API)

---

## 1. Problem Understanding

The goal is to build a backend service that accepts free-text input from a user and returns one of four categories (Complaint, Query, Feedback, Other) along with a confidence score. The service must call an AI model, handle failures gracefully, and expose a clean REST API. The scope is intentionally small: a single POST endpoint with clear separation of routing, controller, and service logic.

---

## 2. Architecture

```text
Client (curl / Postman)
        |
        v
POST /api/classify  [Express route]
        |
        v
classifyText()  [Controller]
  - validates req.body.text
  - calls service
        |
        v
classify(text)  [Service]
  - if MOCK_MODE=true -> mockClassify()
  - else -> Gemini generateContent() with 15s timeout
  - normalize() output
        |
        v
Google Gemini API (gemini-3-flash-preview)
        |
        v
normalize() -> { category, confidence }
        |
        v
Response JSON 200
        |
        (on error) -> errorHandler middleware -> JSON error + HTTP status
```

- **Routes:** Single `POST /api/classify` route mapped to the controller.
- **Controller:** Validates input (returns `400` on missing, empty, or non-string `text`) and shapes the JSON response.
- **Service:** Builds the prompt, calls the Gemini API with a 15-second timeout via `Promise.race`, and normalizes the output (invalid category -> `Other`, missing/invalid confidence -> `0.6` default, clamped to `[0, 1]` rounded to 2 decimal places).
- **Middleware:** Centralized error handling that reads `err.status` or `err.statusCode`, or defaults to `500`.
- **Utils:** Pure helper functions for confidence clamping and default fallback (`clampConfidence`, `defaultConfidence`).

---

## 3. API Contract

**Allowed categories:** `Complaint` | `Query` | `Feedback` | `Other`

**Request body**
```json
{
  "text": "My order arrived broken and nobody replied"
}
```

**Success response (200)**
```json
{
  "input": "My order arrived broken and nobody replied",
  "category": "Complaint",
  "confidence": 0.98
}
```

**Validation error response (400)**
```json
{
  "error": "Field \"text\" is required."
}
```

**curl example**
```bash
curl -X POST http://localhost:3000/api/classify \
  -H "Content-Type: application/json" \
  -d '{"text":"My order arrived broken and nobody replied"}'
```

---

## 4. AI Usage and Prompt Design

- **Model:** Google Gemini, default `gemini-3-flash-preview`, configurable via the `AI_MODEL` environment variable.
- **SDK:** `@google/generative-ai` official Node.js SDK.
- **Prompt:** The model is instructed to classify the message into exactly one of the four categories and return strict JSON: `{"category": "<one of the categories>", "confidence": <number between 0 and 1>}`. The user message is embedded verbatim inside triple quotes to prevent prompt injection from overriding instructions.
- **Generation config:** `responseMimeType: "application/json"` forces structured JSON output, and `temperature: 0` gives deterministic results.
- **Fallback mapping (satisfies assignment requirement "use your own mapping if AI does not return confidence"):**
  - If category is not one of the four allowed values -> `"Other"`
  - If confidence is missing, non-numeric, or `NaN` -> `0.6`
  - Confidence is always clamped to `[0, 1]` and rounded to two decimal places
- **Deterministic mock mode:** When `MOCK_MODE=true`, a keyword-based classifier returns a category without any network call, so the service is fully demoable without an API key. This is useful for graders who do not have a Gemini key.

**Exact prompt string used in `src/services/classifier.service.js`:**
```text
Classify the following customer message into exactly one of: Complaint, Query, Feedback, Other.
Return strict JSON in this shape: {"category": "<one of the categories>", "confidence": <number between 0 and 1>}.
Message: """${text}"""
```

---

## 5. Error Handling and Edge Cases

| Scenario | HTTP | Response |
| :--- | :--- | :--- |
| Missing or empty or non-string text | 400 | `{"error":"Field \"text\" is required."}` |
| Gemini returns non-200 | `err.status` or 500 | `{"error":"<message>"}` |
| Gemini times out after 15s | 500 | `{"error":"Gemini API request timed out after 15s"}` |
| Model returns invalid category | 200 | category mapped to `Other` |
| Model omits confidence | 200 | confidence defaulted to `0.6` |
| Missing `GEMINI_API_KEY` | 400 or 500 | error passed through to client with clear message |

All errors flow through a single `errorHandler` middleware so error responses stay consistent across the entire API.

---

## 6. Tech Choices and Trade-offs

- **Why Node.js and Express:** Fast to build, minimal ceremony, easy to read for reviewers, and natural `async`/`await` support for HTTP calls.
- **Why the Google Gemini SDK over raw `axios`:** Cleaner integration with Gemini's `generateContent` and `responseMimeType` config, clearer error objects (`err.status` is populated), and less boilerplate.
- **Why keep controller and service separated:** Controllers stay thin and focused on HTTP validation/response shaping, while the service owns all AI concerns and can be unit-tested in isolation.
- **Why `MOCK_MODE` exists:** Lets anyone clone and test the API in 30 seconds without an API key, and acts as a safety net if the Gemini API is unavailable during review.
- **Why `normalize()` is important:** LLMs can hallucinate categories or omit confidence fields. `normalize()` guarantees the public API contract is always met regardless of model behavior.
- **Trade-offs considered:** No database (stateless), no authentication (out of scope), no rate limiting (would add `express-rate-limit` in production), and no retry logic (left for future work).

---

## 7. Local Run Instructions

```bash
npm install
cp .env.example .env   # add your GEMINI_API_KEY (or set MOCK_MODE=true to run without a key)
npm start
```

---

## 8. Future Improvements

- Rate limiting (`express-rate-limit`)
- Request logging (`pino` or `morgan`)
- Retries with exponential backoff for transient upstream errors
- Unit and integration tests (`jest` + `supertest`)
- Batch classification endpoint
- Pluggable AI provider interface (Gemini / OpenAI / local model)
- `Dockerfile` and `docker-compose.yml`
- Health check endpoint (`GET /health`)
