// AI API integration — Groq and Gemini

const AI = {
  provider: null,
  key: null,

  init() {
    const provider = localStorage.getItem('golab_provider');
    const key = localStorage.getItem('golab_key');
    if (provider && key) {
      this.provider = provider;
      this.key = key;
      return true;
    }
    return false;
  },

  save(provider, key) {
    this.provider = provider;
    this.key = key;
    localStorage.setItem('golab_provider', provider);
    localStorage.setItem('golab_key', key);
  },

  hasKey() {
    return !!(this.provider && this.key);
  },

  async call(prompt, systemPrompt = '') {
    if (this.provider === 'groq') return this.callGroq(prompt, systemPrompt);
    if (this.provider === 'gemini') return this.callGemini(prompt, systemPrompt);
    throw new Error('No API provider configured');
  },

  async callGroq(prompt, systemPrompt) {
    const messages = [];
    if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
    messages.push({ role: 'user', content: prompt });

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages,
        temperature: 0.7,
        max_tokens: 2048
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Groq API error ${res.status}`);
    }
    const data = await res.json();
    return data.choices[0].message.content;
  },

  async callGemini(prompt, systemPrompt) {
    const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: fullPrompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
        })
      }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Gemini API error ${res.status}`);
    }
    const data = await res.json();
    return data.candidates[0].content.parts[0].text;
  },

parseJSON(text) {
    // Strip markdown fences if present
    text = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    // Remove control characters that break JSON parsing (tabs, newlines, etc inside strings)
    text = text.replace(/[\x00-\x1F\x7F]/g, '');
    // Find first [ or { and last ] or }
    const start = Math.min(
      text.indexOf('[') === -1 ? Infinity : text.indexOf('['),
      text.indexOf('{') === -1 ? Infinity : text.indexOf('{')
    );
    const endArr = text.lastIndexOf(']');
    const endObj = text.lastIndexOf('}');
    const end = Math.max(endArr, endObj);
    if (start === Infinity || end === -1) throw new Error('No JSON found in response');
    return JSON.parse(text.slice(start, end + 1));
  },

  // Generate quiz questions
  async generateQuiz(topics, difficulty, count = 6, weakTopics = []) {
    const topicList = weakTopics.length > 0
      ? `Focus especially on these weak areas: ${weakTopics.join(', ')}. Also cover: ${topics.join(', ')}`
      : topics.join(', ');

    const prompt = `Generate ${count} Go programming multiple-choice questions about: ${topicList}
Difficulty: ${difficulty}

Return ONLY a JSON array. No explanation, no markdown. Each object must have EXACTLY these fields:
[
  {
    "topic": "goroutines",
    "difficulty": "${difficulty}",
    "question": "What does the go keyword do?",
    "code": "optional Go code snippet or empty string",
    "options": ["option A", "option B", "option C", "option D"],
    "answer": 1,
    "explanation": "Detailed explanation of why the answer is correct and others are wrong"
  }
]

Rules:
- All questions must be about Go (golang), not other languages
- Options should be plausible — wrong answers should be common mistakes
- Code snippets use valid Go syntax
- Explanation should be 2-4 sentences, educational
- answer is the 0-based index of the correct option
- Mix conceptual and code-based questions`;

    const raw = await this.call(prompt);
    const questions = this.parseJSON(raw);
    return questions.map(q => ({ ...q, answer: parseInt(q.answer) }));
  },

  // Generate debug challenges
  async generateDebug(topics, difficulty, count = 4, weakTopics = []) {
    const topicList = weakTopics.length > 0
      ? `Focus on: ${weakTopics.join(', ')} and ${topics.join(', ')}`
      : topics.join(', ');

    const prompt = `Generate ${count} Go debugging challenges about: ${topicList}
Difficulty: ${difficulty}

Return ONLY a JSON array:
[
  {
    "topic": "goroutines",
    "difficulty": "${difficulty}",
    "description": "One sentence describing what the program should do",
    "buggyCode": "complete Go program with exactly one bug",
    "fixedCode": "the corrected Go program",
    "explanation": "What the bug is, why it happens, and how the fix works (3-4 sentences)"
  }
]

Rules:
- Each program should be a complete runnable Go file with package main
- Exactly ONE bug per program — subtle but findable
- Common Go bugs: goroutine races, nil pointer, wrong type, missing error check, closure capture, defer order
- fixedCode must be valid Go that compiles and runs correctly
- Keep programs short: 10-25 lines`;

    const raw = await this.call(prompt);
    return this.parseJSON(raw);
  },

  // Generate syntax exercises
  async generateSyntax(topics, difficulty, count = 5, weakTopics = []) {
    const topicList = weakTopics.length > 0
      ? `Focus on: ${weakTopics.join(', ')} and ${topics.join(', ')}`
      : topics.join(', ');

    const prompt = `Generate ${count} Go fill-in-the-blank syntax exercises about: ${topicList}
Difficulty: ${difficulty}

Return ONLY a JSON array:
[
  {
    "topic": "channels",
    "difficulty": "${difficulty}",
    "description": "Short instruction (one sentence)",
    "template": "Go code with ___ for each blank",
    "blanks": [
      { "placeholder": "make", "answer": "make", "hint": "built-in function" }
    ],
    "fullCode": "complete correct code",
    "explanation": "Why this syntax is correct, what each part means"
  }
]

Rules:
- Use ___ (triple underscore) for each blank in template
- blanks array must have one entry per ___ in template
- Answers should be keywords, types, expressions, or short Go syntax
- placeholder is a hint shown in the input box
- Don't make blanks too trivial (not just single letters) or too long
- explanation should teach the concept behind the syntax`;

    const raw = await this.call(prompt);
    return this.parseJSON(raw);
  },

  // Get explanation for a wrong answer
  async explainWrongAnswer(question, selectedAnswer, correctAnswer) {
    const prompt = `A student answered a Go programming question incorrectly.

Question: ${question.question}
${question.code ? `Code:\n${question.code}` : ''}
Options: ${question.options.map((o, i) => `${i}: ${o}`).join(', ')}
Student chose: ${selectedAnswer} (${question.options[selectedAnswer]})
Correct answer: ${correctAnswer} (${question.options[correctAnswer]})

In 2-3 sentences, explain why the student's answer is wrong and why the correct answer is right. Be direct and educational. Don't start with "Great question" or similar filler.`;

    return this.call(prompt);
  },

  // Evaluate debug answer
  async evaluateDebug(challenge, userAnswer) {
    const prompt = `A student is debugging a Go program.

Program description: ${challenge.description}
Buggy code:
${challenge.buggyCode}

Student's answer: "${userAnswer}"

The actual bug is: ${challenge.explanation}

Evaluate the student's answer in 2-3 sentences. Say whether they identified the right bug, what they got right or wrong, and reinforce the key learning. Be encouraging but accurate.`;

    return this.call(prompt);
  }
};

AI.init();
// ── RESUME METHODS ────────────────────────────────────────────────────────

AI.generateResumeQuestions = async function(resumeBase64, mode, difficulty, count = 6, previousTopics = []) {
  const modeInstruction = mode === 'technical'
    ? 'Only technical questions about projects, technologies, architecture decisions, and code.'
    : mode === 'behavioral'
    ? 'Only behavioral questions (STAR format): teamwork, challenges, leadership, failures, learning.'
    : 'Mix of technical questions about projects/tech AND behavioral questions.';

  const avoidStr = previousTopics.length
    ? `Avoid repeating these already-asked topics: ${previousTopics.join(', ')}.`
    : '';

  const prompt = `You are a senior technical interviewer. Read the resume below and generate ${count} interview questions.

Mode: ${modeInstruction}
Level: ${difficulty} engineer
${avoidStr}

For each question, decide the best format:
- "mcq" for concept checks (4 options)
- "descriptive" for open-ended (explain, describe, tell me about)
- "syntax" for fill-in-the-blank code if they mention a specific tech

Return ONLY a JSON array, no markdown:
[
  {
    "type": "descriptive",
    "category": "technical",
    "topic": "short topic label",
    "question": "Tell me about the architecture of [project from resume]...",
    "code": "",
    "options": [],
    "answer": -1,
    "modelAnswer": "Key points a good answer should cover: ...",
    "explanation": "What to look for in the candidate's answer"
  },
  {
    "type": "mcq",
    "category": "technical",
    "topic": "REST APIs",
    "question": "Based on your experience, which HTTP status code...",
    "code": "",
    "options": ["200", "201", "204", "400"],
    "answer": 1,
    "modelAnswer": "",
    "explanation": "Why this is the correct answer"
  }
]

Rules:
- Reference specific projects, companies, technologies from the resume
- Make questions feel like a real interview, not generic
- For descriptive questions, modelAnswer should have 3-5 bullet points of what a great answer includes
- type must be one of: mcq, descriptive, syntax`;

  if (this.provider === 'groq') {
    return this._generateResumeGroq(prompt, resumeBase64, count);
  } else {
    return this._generateResumeGemini(prompt, resumeBase64, count);
  }
};

AI._generateResumeGroq = async function(prompt, resumeBase64, count) {
  const extractPrompt = `I have a resume in base64 PDF format. Extract all text content from it and return only the plain text.

Base64 PDF (first 2000 chars): ${resumeBase64.substring(0, 2000)}...

If you cannot read it, return: "CANNOT_EXTRACT"`;

  let resumeText = '';
  try {
    const extractRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: extractPrompt }],
        max_tokens: 1000
      })
    });
    const d = await extractRes.json();
    const t = d.choices?.[0]?.message?.content || '';
    if (!t.includes('CANNOT_EXTRACT')) resumeText = t;
  } catch {}

  const finalPrompt = resumeText
    ? prompt + `\n\nRESUME TEXT:\n${resumeText}`
    : prompt + '\n\nNote: Generate questions for a typical Go/backend developer since PDF could not be parsed.';

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${this.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: 'You are a senior technical interviewer. Respond only with valid JSON arrays, no markdown.' },
        { role: 'user', content: finalPrompt }
      ],
      max_tokens: 2048, temperature: 0.7
    })
  });
  const data = await res.json();
  return this.parseJSON(data.choices[0].message.content);
};

AI._generateResumeGemini = async function(prompt, resumeBase64, count) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { inline_data: { mime_type: 'application/pdf', data: resumeBase64 } },
            { text: prompt }
          ]
        }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
      })
    }
  );
  if (!res.ok) throw new Error(`Gemini API error ${res.status}`);
  const data = await res.json();
  return this.parseJSON(data.candidates[0].content.parts[0].text);
};

AI.evaluateResumeAnswer = async function(question, userAnswer) {
  const prompt = `Interview question: "${question.question}"
${question.modelAnswer ? `Key points expected: ${question.modelAnswer}` : ''}

Candidate's answer: "${userAnswer}"

Give feedback in 3-4 sentences:
1. What they got right
2. What was missing or could be stronger
3. One tip to improve this answer

Be constructive and specific. Don't be generic.`;
  return this.call(prompt);
};

// ── BACKEND METHODS ───────────────────────────────────────────────────────

AI.generateBackendQuestions = async function(topics, difficulty, count = 6, qType = 'all', weakTopics = []) {
  const topicList = weakTopics.length
    ? `Focus especially on: ${weakTopics.join(', ')}. Also cover: ${topics.join(', ')}`
    : topics.join(', ');

  const typeInstruction = qType === 'all'
    ? 'Mix all types: mcq (2), descriptive (2), debug (1), syntax (1)'
    : `All questions should be type: "${qType}"`;

  const prompt = `Generate ${count} Go backend/API development questions about: ${topicList}
Difficulty: ${difficulty}
${typeInstruction}

Return ONLY a JSON array:
[
  {
    "type": "mcq",
    "topic": "middleware",
    "difficulty": "${difficulty}",
    "question": "Question text",
    "code": "optional Go code snippet or empty string",
    "options": ["A", "B", "C", "D"],
    "answer": 0,
    "modelAnswer": "",
    "explanation": "Why correct",
    "template": "",
    "blanks": []
  }
]

For type "syntax": fill template with ___ blanks, populate blanks array: [{placeholder, answer, hint}]
For type "debug": provide buggyCode and fixedCode fields instead of options
For type "descriptive": options=[], answer=-1, fill modelAnswer with key points
For type "mcq": 4 options, answer is 0-based index

Topics to cover: REST API design, net/http package, gorilla/mux or chi router, middleware chains,
request/response handling, JSON marshaling, HTTP methods, status codes, error handling in handlers,
context propagation, rate limiting concepts, CORS, authentication middleware, path parameters, query params.
All code must be valid Go.`;

  const raw = await this.call(prompt);
  const qs = this.parseJSON(raw);
  return qs.map(q => ({ ...q, answer: parseInt(q.answer) || -1 }));
};