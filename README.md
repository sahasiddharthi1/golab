# 🦫 Go Lab — AI-Powered Go Practice Platform

Practice Go with infinite AI-generated quizzes, debugging challenges, and syntax exercises — powered by Groq or Gemini.

## Features

- **📋 Quiz** — Multiple choice questions with AI explanations for wrong answers
- **🐛 Debug** — Find the bug in real Go snippets; AI evaluates your answer
- **⌨️ Syntax** — Fill-in-the-blank exercises for Go syntax
- **✨ Infinite questions** — When you finish, generate more tailored to your weak areas
- **🎯 Topic filter** — Focus on goroutines, channels, interfaces, errors, etc.
- **📊 Stats** — Track points, correct answers, and exercises done
- **🔑 Groq OR Gemini** — Use either API (both free tier available)

---

## Quick Start

### Option 1: Node.js (simplest)

```bash
# No npm install needed — uses only Node.js built-ins
node server.js
# Open http://localhost:3000
```

### Option 2: Any static file server

```bash
# Python
cd public && python3 -m http.server 3000

# npx
npx serve public

# VS Code Live Server
# Right-click public/index.html → Open with Live Server
```

### Option 3: Deploy to the web (free)

**Netlify Drop** (fastest):
1. Go to https://app.netlify.com/drop
2. Drag the `public/` folder onto the page
3. Done — instant live URL

**Vercel**:
```bash
npx vercel public/
```

**GitHub Pages**:
1. Push the `public/` folder to a GitHub repo
2. Settings → Pages → Source: main branch, /public folder

---

## Adding Your API Key

The app works without an API key using built-in questions (8 quiz, 5 debug, 6 syntax).

With an API key, you get **unlimited AI-generated questions** tailored to topics you struggle with.

### Groq (recommended — fastest, free)
1. Sign up at https://console.groq.com
2. Create an API key (no credit card needed)
3. Click "Add key →" in the app banner
4. Keys are stored in your browser's localStorage — never sent to any server except Groq/Gemini directly

### Gemini (alternative, free)
1. Go to https://aistudio.google.com
2. Get API key
3. Click "Add key →" and choose Gemini tab

---

## Project Structure

```
golab/
├── public/              # All frontend files (serve this)
│   ├── index.html       # App shell
│   ├── style.css        # Dark theme styles
│   ├── questions.js     # Built-in question banks
│   ├── ai.js            # Groq + Gemini API integration
│   └── app.js           # Main app logic
├── server.js            # Optional Node.js server
└── README.md
```

---

## Customization

### Add your own questions
Edit `public/questions.js` and add objects to `BUILTIN_QUIZ`, `BUILTIN_DEBUG`, or `BUILTIN_SYNTAX` following the existing format.

### Change the AI model
In `public/ai.js`, find `callGroq()` and change the model:
```js
model: 'llama-3.3-70b-versatile',  // current
model: 'mixtral-8x7b-32768',       // alternative
model: 'llama-3.1-8b-instant',     // faster/cheaper
```

### Add topics
In `index.html`, add buttons to the `.topics` divs:
```html
<button class="topic-btn" data-topic="generics">Generics</button>
```

---

## How AI Generation Works

1. You click "Generate more" after finishing questions
2. The app identifies topics where your accuracy is < 60% (weak areas)
3. It sends a structured prompt to Groq/Gemini requesting JSON-formatted questions
4. Questions are appended to the current session
5. For wrong quiz answers, AI generates a personalized explanation in real-time

The AI is prompted to generate valid Go code, plausible wrong answers, and educational explanations.

---

## Privacy

- API keys are stored only in your browser (`localStorage`)
- Questions and your answers stay in your browser
- API calls go directly from your browser to Groq/Gemini — no intermediary server
- Nothing is logged or tracked
