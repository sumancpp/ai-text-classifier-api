# AI-Assisted Text Classification API

## Overview
A lightweight Node.js and Express backend service that classifies customer text into one of four categories (`Complaint`, `Query`, `Feedback`, or `Other`) using Google Gemini. Exposes a single `POST` endpoint with request validation, confidence normalization, and centralized error handling. Built for the INT backend assignment.

## Tech Stack
- Node.js + Express
- Google Gemini API (`@google/generative-ai` SDK)
- `axios`, `dotenv`

## Project Structure
```text
ai-text-classifier-api/
├── src/
│   ├── app.js                              # Express app bootstrap
│   ├── routes/classify.routes.js           # POST /api/classify route
│   ├── controllers/classify.controller.js  # Request validation + response shaping
│   ├── services/classifier.service.js      # Gemini AI call + normalize + mock fallback
│   ├── middleware/errorHandler.js          # Centralized error middleware
│   └── utils/confidence.js                 # Confidence clamp + default helper
├── .env.example
├── package.json
└── README.md
```

## Setup

### 1. Install
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
```
Then edit `.env`:
- `GEMINI_API_KEY`: your real Google AI Studio key (get free at https://aistudio.google.com/apikey)
- `AI_MODEL`: default `gemini-3-flash-preview`
- `PORT`: default `3000`
- `MOCK_MODE`: set `true` to run without a Gemini key (keyword-based fallback for demo/testing)

### 3. Run
```bash
npm start        # production
npm run dev      # dev with nodemon
```
Server starts on `http://localhost:3000`.

## API Reference

### POST /api/classify

**Request body**
```json
{"text": "My order arrived broken and nobody replied"}
```

**Success response (200)**
```json
{"input": "My order arrived broken and nobody replied", "category": "Complaint", "confidence": 0.9}
```

**Validation error (400)**
```json
{"error": "Field \"text\" is required."}
```

**curl example**
```bash
curl -X POST http://localhost:3000/api/classify -H "Content-Type: application/json" -d '{"text":"My order arrived broken and nobody replied"}'
```

**Allowed categories:** `Complaint` | `Query` | `Feedback` | `Other`

## How AI Was Used
- **Model:** Google Gemini (default `gemini-3-flash-preview`, configurable via `AI_MODEL` env var)
- **SDK:** `@google/generative-ai`
- **Prompt design:** instruct model to classify into exactly one of four categories and return strict JSON `{"category": "...", "confidence": 0-1}`
- **Generation config:** `responseMimeType: "application/json"`, `temperature: 0` for deterministic output
- **Fallback mapping:** invalid category maps to `Other`; missing or non-numeric confidence maps to `defaultConfidence()` (`0.6`), satisfying the requirement to use a custom mapping when AI does not return confidence
- **Confidence clamping:** `clampConfidence()` ensures a `0`-`1` range rounded to 2 decimal places
- **Mock mode:** `MOCK_MODE=true` bypasses the Gemini call with a deterministic keyword-based classifier so graders can test locally without an API key

## Error Handling
| Scenario | HTTP Status | Response |
| :--- | :--- | :--- |
| Missing / empty / non-string `text` | `400` | `{"error": "Field \"text\" is required."}` |
| Gemini API non-200 | upstream status or `500` | `{"error": "<message>"}` |
| Gemini timeout (15s) | `500` | `{"error": "<timeout message>"}` |
| Invalid category from model | `200` | mapped to `Other` |
| Missing confidence from model | `200` | defaults to `0.6` |

## Possible Improvements
- Rate limiting
- Request logging
- Unit and integration tests
- Batch classification endpoint
- Pluggable AI provider interface
- Dockerfile
