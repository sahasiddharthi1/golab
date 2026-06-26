// Go Backend & APIs Tab Logic

const BackendState = {
  questions: [],
  current: 0,
  answered: [],
  loading: false,
  topic: 'all',
  difficulty: 'intermediate',
  qType: 'all'
};

// ── INIT ──────────────────────────────────────────────────────────────────

function initBackend() {
  // Type toggle buttons
  document.getElementById('backendTypeToggle').addEventListener('click', e => {
    const btn = e.target.closest('.toggle-btn');
    if (!btn) return;
    document.querySelectorAll('#backendTypeToggle .toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    BackendState.qType = btn.dataset.type;
    reloadBackend();
  });

  document.getElementById('backendDifficulty').addEventListener('change', e => {
    BackendState.difficulty = e.target.value;
    reloadBackend();
  });
}

async function loadBackend() {
  const s = BackendState;
  s.loading = true;
  showElement('backendLoading');
  hideElement('backendQuestion');
  hideElement('backendGenMore');

  try {
    if (AI.hasKey()) {
      const topics = s.topic === 'all'
        ? ['REST APIs', 'routing', 'middleware', 'HTTP handlers', 'JSON encoding', 'error handling in HTTP']
        : [s.topic];
      s.questions = await AI.generateBackendQuestions(topics, s.difficulty, 6, s.qType);
    } else {
      s.questions = getBuiltinBackend(s.topic, s.difficulty);
    }
    s.current = 0;
    s.answered = new Array(s.questions.length).fill(null);
    renderBackendNav();
    showBackendQuestion();
  } catch (err) {
    showError('backendCard', err.message);
  } finally {
    s.loading = false;
    showElement('backendLoading');
    document.getElementById('backendLoading').style.display = 'none';
  }
}

function reloadBackend() {
  BackendState.questions = [];
  loadBackend();
}

// ── NAV ───────────────────────────────────────────────────────────────────

function renderBackendNav() {
  const nav = document.getElementById('backendNav');
  const s = BackendState;
  nav.innerHTML = s.questions.map((_, i) => {
    const ans = s.answered[i];
    let cls = 'nav-dot';
    if (i === s.current) cls += ' current';
    else if (!ans) cls += '';
    else if (ans.skipped) cls += ' skipped';
    else if (ans.correct === false) cls += ' wrong';
    else cls += ' correct';
    return `<button class="${cls}" onclick="jumpToBackend(${i})">${i + 1}</button>`;
  }).join('');
}

// ── RENDER QUESTION ───────────────────────────────────────────────────────

function showBackendQuestion() {
  const s = BackendState;
  if (!s.questions.length) return;
  if (s.current >= s.questions.length) { showBackendComplete(); return; }

  document.getElementById('backendLoading').style.display = 'none';
  showElement('backendQuestion');
  hideElement('backendGenMore');

  const q = s.questions[s.current];
  const qDiv = document.getElementById('backendQuestion');
  const typeBadge = `badge-${q.type || 'mcq'}`;
  const typeLabel = (q.type || 'mcq').toUpperCase();

  let html = `
    <div class="q-meta">
      <span class="q-tag ${typeBadge}">${typeLabel}</span>
      <span class="q-tag topic-tag">${escHtml(q.topic || 'backend')}</span>
      <span class="q-tag diff-tag ${q.difficulty}">${escHtml(q.difficulty || '')}</span>
      <span class="q-counter">${s.current + 1} / ${s.questions.length}</span>
    </div>
    <p class="q-text">${escHtml(q.question)}</p>`;

  if (q.code || q.buggyCode) {
    const code = q.buggyCode || q.code;
    const isBuggy = !!q.buggyCode;
    html += `<div class="code-block ${isBuggy ? 'buggy-code' : ''}">
      <div class="code-header">
        <span>${isBuggy ? 'buggy.go' : 'example.go'}</span>
        ${isBuggy ? '<span class="bug-badge">🐛 contains a bug</span>' : ''}
      </div>
      <pre><code>${escHtml(code)}</code></pre>
    </div>`;
  }

  if (q.type === 'mcq') {
    html += `<div class="options" id="bkOptions">` +
      (q.options || []).map((opt, i) =>
        `<button class="option-btn" id="bkOpt${i}" onclick="selectBackendOption(${i})">
          <span class="option-label">${String.fromCharCode(65 + i)}</span>
          <span>${escHtml(opt)}</span>
        </button>`
      ).join('') + `</div>`;
  } else if (q.type === 'syntax') {
    html += renderBackendSyntax(q);
  } else {
    // descriptive or debug
    html += `<div class="debug-input-area">
      <label class="input-label">${q.type === 'debug' ? 'Describe the bug and the fix:' : 'Your answer:'}</label>
      <textarea id="bkAnswer" placeholder="${q.type === 'debug' ? 'The bug is...' : 'Explain...'}" style="min-height:80px"></textarea>
    </div>
    <button class="btn-submit" onclick="submitBackendAnswer()">Submit</button>`;
  }

  html += `<div class="explanation" id="bkExplanation" style="display:none">
    <div class="exp-header"><span>🤖</span><span>Explanation</span><div class="spinner-sm" id="bkExpSpinner"></div></div>`;

  if (q.fixedCode) {
    html += `<div class="correct-code">
      <div class="code-header"><span>fixed.go</span><span class="fix-badge">✅ fixed</span></div>
      <pre><code>${escHtml(q.fixedCode)}</code></pre>
    </div>`;
  }
  html += `<p id="bkExpText"></p></div>`;

  qDiv.innerHTML = html;
  document.getElementById('backendNext').disabled = true;

  const prev = s.answered[s.current];
  if (prev && !prev.skipped) restoreBackendAnswer(q, prev);
  renderBackendNav();
}

function renderBackendSyntax(q) {
  if (!q.template) return '<p style="color:var(--text3)">Syntax exercise</p>';
  const blanks = q.blanks || [];
  let idx = 0;
  const html = q.template.replace(/___/g, () => {
    const blank = blanks[idx] || { placeholder: '...', answer: '' };
    const r = `<input class="blank-input" data-idx="${idx}" data-answer="${escAttr(blank.answer)}" placeholder="${escAttr(blank.placeholder)}" style="min-width:${Math.max(60, blank.answer.length * 10)}px" onkeydown="if(event.key==='Enter')checkBackendSyntax()">`;
    idx++;
    return r;
  });
  return `<div class="syntax-code-area"><pre class="syntax-pre">${html}</pre></div>
    <button class="check-syntax-btn" onclick="checkBackendSyntax()">Check answer</button>`;
}

// ── INTERACTIONS ──────────────────────────────────────────────────────────

async function selectBackendOption(idx) {
  const s = BackendState;
  const q = s.questions[s.current];
  document.querySelectorAll('#bkOptions .option-btn').forEach(b => b.disabled = true);

  const isCorrect = idx === q.answer;
  document.getElementById(`bkOpt${idx}`)?.classList.add(isCorrect ? 'correct' : 'wrong');
  if (!isCorrect && q.answer >= 0) document.getElementById(`bkOpt${q.answer}`)?.classList.add('correct');

  addPoints(isCorrect ? 10 : 0);
  if (isCorrect) addCorrect();

  document.getElementById('bkExplanation').style.display = '';
  document.getElementById('bkExpText').textContent = q.explanation || '';
  document.getElementById('backendNext').disabled = false;

  s.answered[s.current] = { correct: isCorrect, skipped: false, chosen: idx };
  renderBackendNav();
}

async function submitBackendAnswer() {
  const s = BackendState;
  const q = s.questions[s.current];
  const ans = document.getElementById('bkAnswer')?.value?.trim();
  if (!ans) return;

  document.getElementById('bkAnswer').disabled = true;
  document.getElementById('bkExplanation').style.display = '';
  document.getElementById('bkExpSpinner').classList.add('visible');
  document.getElementById('bkExpText').textContent = '';

  let explanation = q.explanation || q.modelAnswer || '';
  if (AI.hasKey()) {
    try {
      explanation = await AI.call(`Student answered a Go backend question.
Question: "${q.question}"
${q.modelAnswer ? `Key points expected: ${q.modelAnswer}` : ''}
Student: "${ans}"
Give 2-3 sentences of feedback: what's correct, what's missing, key insight.`);
    } catch { explanation = q.explanation || 'Good effort! Review Go net/http docs.'; }
  }

  document.getElementById('bkExpSpinner').classList.remove('visible');
  document.getElementById('bkExpText').textContent = explanation;
  document.getElementById('backendNext').disabled = false;
  addPoints(10); addCorrect();
  s.answered[s.current] = { correct: true, skipped: false, answer: ans };
  renderBackendNav();
}

function checkBackendSyntax() {
  const s = BackendState;
  const inputs = document.querySelectorAll('.syntax-code-area .blank-input');
  let allCorrect = true;
  inputs.forEach(input => {
    const ok = input.value.trim().toLowerCase() === input.dataset.answer.trim().toLowerCase();
    input.classList.toggle('correct', ok);
    input.classList.toggle('wrong', !ok);
    input.disabled = true;
    if (!ok) allCorrect = false;
  });
  const q = s.questions[s.current];
  document.getElementById('bkExplanation').style.display = '';
  document.getElementById('bkExpText').textContent = q.explanation || '';
  addPoints(allCorrect ? 8 : 3);
  if (allCorrect) addCorrect();
  document.getElementById('backendNext').disabled = false;
  s.answered[s.current] = { correct: allCorrect, skipped: false };
  renderBackendNav();
}

function restoreBackendAnswer(q, ans) {
  if (q.type === 'mcq') {
    document.querySelectorAll('#bkOptions .option-btn').forEach(b => b.disabled = true);
    if (ans.chosen !== undefined) {
      document.getElementById(`bkOpt${ans.chosen}`)?.classList.add(ans.correct ? 'correct' : 'wrong');
      if (!ans.correct && q.answer >= 0) document.getElementById(`bkOpt${q.answer}`)?.classList.add('correct');
    }
  }
  document.getElementById('backendNext').disabled = false;
}

function skipBackend() {
  BackendState.answered[BackendState.current] = { skipped: true };
  BackendState.current < BackendState.questions.length - 1
    ? (BackendState.current++, showBackendQuestion())
    : showBackendComplete();
}

function nextBackend() {
  BackendState.current < BackendState.questions.length - 1
    ? (BackendState.current++, showBackendQuestion())
    : showBackendComplete();
}

function jumpToBackend(i) {
  BackendState.current = i;
  showBackendQuestion();
}

function showBackendComplete() {
  hideElement('backendQuestion');
  showElement('backendGenMore');
  const weak = getWeakBackendTopics();
  document.getElementById('backendWeakHint').textContent =
    weak.length ? `Focusing on weak areas: ${weak.join(', ')}` : '';
  renderBackendNav();
}

async function generateMoreBackend() {
  hideElement('backendGenMore');
  document.getElementById('backendLoading').style.display = 'flex';
  hideElement('backendQuestion');

  try {
    const s = BackendState;
    const weak = getWeakBackendTopics();
    const topics = s.topic === 'all'
      ? ['REST APIs', 'routing', 'middleware', 'handlers', 'JSON', 'auth']
      : [s.topic];
    const newQs = AI.hasKey()
      ? await AI.generateBackendQuestions(topics, s.difficulty, 5, s.qType, weak)
      : getBuiltinBackend(s.topic, s.difficulty).slice(0, 3);

    s.questions = [...s.questions, ...newQs];
    s.answered = [...s.answered, ...new Array(newQs.length).fill(null)];
    s.current = s.questions.length - newQs.length;
    renderBackendNav();
    showBackendQuestion();
  } catch (err) {
    showError('backendCard', err.message);
  } finally {
    document.getElementById('backendLoading').style.display = 'none';
  }
}

function getWeakBackendTopics() {
  const s = BackendState;
  const scores = {};
  s.questions.forEach((q, i) => {
    const ans = s.answered[i];
    if (!ans || ans.skipped) return;
    const t = q.topic || 'general';
    if (!scores[t]) scores[t] = { c: 0, t: 0 };
    scores[t].t++;
    if (ans.correct) scores[t].c++;
  });
  return Object.entries(scores).filter(([, v]) => v.t > 0 && v.c / v.t < 0.6).map(([k]) => k);
}

// ── BUILT-IN FALLBACK ─────────────────────────────────────────────────────

function getBuiltinBackend(topic, difficulty) {
  return [
    {
      type: 'mcq', topic: 'handlers', difficulty: 'beginner',
      question: 'Which function signature is correct for a Go HTTP handler?',
      code: '',
      options: [
        'func handler(w http.ResponseWriter, r *http.Request)',
        'func handler(r *http.Request, w http.ResponseWriter)',
        'func handler(ctx context.Context, r *http.Request) error',
        'func handler(w io.Writer, r *http.Request) error'
      ],
      answer: 0,
      explanation: 'Go HTTP handlers must have the signature (w http.ResponseWriter, r *http.Request). The ResponseWriter comes first. This matches the http.HandlerFunc type.'
    },
    {
      type: 'mcq', topic: 'routing', difficulty: 'intermediate',
      question: 'What does http.StripPrefix do?',
      code: 'http.Handle("/static/", http.StripPrefix("/static/", http.FileServer(http.Dir("./public"))))',
      options: [
        'Removes query parameters from the URL',
        'Strips the given prefix from the URL path before passing to the next handler',
        'Redirects all /static/ paths to the root',
        'Validates that the path starts with the given prefix'
      ],
      answer: 1,
      explanation: 'StripPrefix removes the specified prefix from the URL path. In this example, a request to /static/style.css becomes /style.css before FileServer handles it, so it correctly maps to ./public/style.css.'
    },
    {
      type: 'debug', topic: 'middleware', difficulty: 'intermediate',
      question: 'This middleware logs requests but breaks the handler chain. Why?',
      buggyCode: `func loggingMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        log.Printf("%s %s", r.Method, r.URL.Path)
        // forgot to call next.ServeHTTP(w, r)
    })
}`,
      fixedCode: `func loggingMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        log.Printf("%s %s", r.Method, r.URL.Path)
        next.ServeHTTP(w, r) // pass to the next handler
    })
}`,
      options: [], answer: -1,
      explanation: 'Middleware must call next.ServeHTTP(w, r) to continue the chain. Without it, the request logs but returns an empty 200 response — the actual handler never runs. This is the most common middleware bug in Go.'
    },
    {
      type: 'syntax', topic: 'json', difficulty: 'beginner',
      question: 'Write the struct tag to map the JSON field "user_name" to the Name field',
      template: 'type User struct {\n    Name string `json:"___"`\n}',
      blanks: [{ placeholder: 'user_name', answer: 'user_name', hint: 'JSON field name' }],
      fullCode: 'type User struct {\n    Name string `json:"user_name"`\n}',
      options: [], answer: -1,
      explanation: 'Struct tags control JSON serialization. `json:"user_name"` maps Name to user_name in JSON. You can also use `json:"name,omitempty"` to skip zero values, or `json:"-"` to always exclude a field.'
    },
    {
      type: 'descriptive', topic: 'middleware', difficulty: 'intermediate',
      question: 'Explain how you would implement authentication middleware in Go. What should it check and what should it do if auth fails?',
      code: '',
      options: [], answer: -1,
      modelAnswer: '1. Extract token from Authorization header or cookie. 2. Validate the token (JWT signature, expiry, etc). 3. On failure: write 401 status and return — do NOT call next. 4. On success: add user info to context using context.WithValue, then call next.ServeHTTP. 5. Downstream handlers read user from context.',
      explanation: 'Good auth middleware validates credentials, sets context values for downstream handlers, and short-circuits with 401 on failure.'
    }
  ].filter(q => topic === 'all' || q.topic === topic);
}

// Init when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  initBackend();

  // Hook backend tab into main tab switcher — load questions on first visit
  const backendTab = document.querySelector('[data-tab="backend"]');
  if (backendTab) {
    backendTab.addEventListener('click', () => {
      if (!BackendState.questions.length) loadBackend();
    });
  }

  // Also hook resume difficulty change
  const resumeDiff = document.getElementById('resumeDifficulty');
  if (resumeDiff) {
    resumeDiff.addEventListener('change', () => {
      if (ResumeState.pdfBase64) startResumeSession();
    });
  }
});