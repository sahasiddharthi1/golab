// Go Lab — Main Application Logic

const State = {
  currentTab: 'quiz',
  stats: { pts: 0, correct: 0, done: 0 },

  quiz: {
    questions: [],
    current: 0,
    answered: [],   // {correct: bool, skipped: bool}
    loading: false,
    topic: 'all',
    difficulty: 'intermediate'
  },

  debug: {
    challenges: [],
    current: 0,
    answered: [],
    loading: false,
    topic: 'all',
    difficulty: 'intermediate'
  },

  syntax: {
    exercises: [],
    current: 0,
    answered: [],
    loading: false,
    topic: 'all',
    difficulty: 'beginner'
  }
};

// ─── INIT ──────────────────────────────────────────────────────────────────

window.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupTopicButtons();
  setupDifficultySelects();
  loadSavedStats();

  if (AI.hasKey()) {
    document.getElementById('apiBanner').classList.add('hidden');
  }

  loadQuiz();
  loadDebug();
  loadSyntax();
});

function loadSavedStats() {
  const saved = JSON.parse(localStorage.getItem('golab_stats') || '{}');
  if (saved.pts) State.stats = saved;
  updateStatsUI();
}

function saveStats() {
  localStorage.setItem('golab_stats', JSON.stringify(State.stats));
}

// ─── TABS ──────────────────────────────────────────────────────────────────

function setupTabs() {
  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${tab}`).classList.add('active');
      State.currentTab = tab;
    });
  });
}

// FIND this function and REPLACE with:
function setupTopicButtons() {
  ['quiz', 'debug', 'syntax', 'backend'].forEach(tab => {
    const container = document.getElementById(`${tab}Topics`);
    if (!container) return;
    container.addEventListener('click', e => {
      const btn = e.target.closest('.topic-btn');
      if (!btn) return;
      container.querySelectorAll('.topic-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (State[tab]) State[tab].topic = btn.dataset.topic;
      if (tab === 'quiz') reloadQuizForTopic();
      if (tab === 'debug') reloadDebugForTopic();
      if (tab === 'syntax') reloadSyntaxForTopic();
      if (tab === 'backend') reloadBackend();
    });
  });
}
function setupDifficultySelects() {
  ['quiz', 'debug', 'syntax'].forEach(tab => {
    const sel = document.getElementById(`${tab}Difficulty`);
    if (!sel) return;
    sel.addEventListener('change', () => {
      State[tab].difficulty = sel.value;
      if (tab === 'quiz') reloadQuizForTopic();
      if (tab === 'debug') reloadDebugForTopic();
      if (tab === 'syntax') reloadSyntaxForTopic();
    });
  });
}

// ─── STATS ─────────────────────────────────────────────────────────────────

function addPoints(pts) {
  State.stats.pts += pts;
  State.stats.done++;
  updateStatsUI();
  saveStats();
}

function addCorrect() {
  State.stats.correct++;
  updateStatsUI();
  saveStats();
}

function updateStatsUI() {
  document.getElementById('pts').textContent = State.stats.pts;
  document.getElementById('correct').textContent = State.stats.correct;
  document.getElementById('done').textContent = State.stats.done;
}

// ─── QUIZ ──────────────────────────────────────────────────────────────────

async function loadQuiz() {
  const s = State.quiz;
  s.loading = true;
  showLoading('quizLoading', true);
  hideElement('quizQuestion');
  hideElement('quizGenMore');

  try {
    if (AI.hasKey()) {
      const topics = s.topic === 'all'
        ? ['goroutines', 'channels', 'interfaces', 'error handling', 'maps', 'slices', 'structs']
        : [s.topic];
      s.questions = await AI.generateQuiz(topics, s.difficulty, 8);
    } else {
      s.questions = filterQuestions(BUILTIN_QUIZ, s.topic, s.difficulty);
    }
    s.current = 0;
    s.answered = new Array(s.questions.length).fill(null);
    renderQuizNav();
    showQuizQuestion();
  } catch (err) {
    showError('quizCard', err.message);
  } finally {
    s.loading = false;
    showLoading('quizLoading', false);
  }
}

function reloadQuizForTopic() {
  State.quiz.questions = [];
  loadQuiz();
}

function filterQuestions(list, topic, difficulty) {
  let filtered = topic === 'all' ? list : list.filter(q => q.topic === topic);
  if (difficulty !== 'all') {
    // Try to match difficulty, fall back to all if empty
    const byDiff = filtered.filter(q => q.difficulty === difficulty);
    if (byDiff.length > 0) filtered = byDiff;
  }
  return [...filtered].sort(() => Math.random() - 0.5);
}

function renderQuizNav() {
  const nav = document.getElementById('quizNav');
  const s = State.quiz;
  nav.innerHTML = s.questions.map((_, i) => {
    const ans = s.answered[i];
    let cls = 'nav-dot';
    if (i === s.current) cls += ' current';
    else if (ans === null) cls += '';
    else if (ans.skipped) cls += ' skipped';
    else if (ans.correct) cls += ' correct';
    else cls += ' wrong';
    return `<button class="${cls}" onclick="jumpToQuiz(${i})">${i + 1}</button>`;
  }).join('');
}

function showQuizQuestion() {
  const s = State.quiz;
  if (s.questions.length === 0) return;
  if (s.current >= s.questions.length) {
    showQuizComplete();
    return;
  }

  showLoading('quizLoading', false);
  showElement('quizQuestion');
  hideElement('quizGenMore');

  const q = s.questions[s.current];

  document.getElementById('qTopic').textContent = q.topic;
  document.getElementById('qDiff').textContent = q.difficulty;
  document.getElementById('qDiff').className = `q-tag diff-tag ${q.difficulty}`;
  document.getElementById('qCounter').textContent = `${s.current + 1} / ${s.questions.length}`;
  document.getElementById('qText').textContent = q.question;

  const codeEl = document.getElementById('qCode');
  if (q.code) {
    document.getElementById('qCodeContent').textContent = q.code;
    showElement('qCode');
  } else {
    hideElement('qCode');
  }

  const opts = document.getElementById('qOptions');
  opts.innerHTML = q.options.map((opt, i) => `
    <button class="option-btn" onclick="selectQuizOption(${i})">
      <span class="option-label">${String.fromCharCode(65 + i)}</span>
      <span>${escHtml(opt)}</span>
    </button>
  `).join('');

  hideElement('qExplanation');
  document.getElementById('quizNext').disabled = true;
  document.getElementById('quizSkip').disabled = false;

  // If already answered, restore state
  const prev = s.answered[s.current];
  if (prev !== null && prev !== undefined) {
    restoreQuizAnswer(q, prev);
  }

  renderQuizNav();
}

function restoreQuizAnswer(q, answer) {
  const btns = document.querySelectorAll('.option-btn');
  btns.forEach(b => b.disabled = true);
  if (answer.skipped) return;

  const chosen = answer.chosen;
  if (answer.correct) {
    btns[chosen].classList.add('correct');
  } else {
    btns[chosen].classList.add('wrong');
    btns[q.answer].classList.add('correct');
  }
  showExplanation('qExplanation', answer.explanation);
  document.getElementById('quizNext').disabled = false;
  document.getElementById('quizSkip').disabled = true;
}

async function selectQuizOption(idx) {
  const s = State.quiz;
  const q = s.questions[s.current];
  const btns = document.querySelectorAll('.option-btn');
  btns.forEach(b => b.disabled = true);
  document.getElementById('quizSkip').disabled = true;

  const isCorrect = idx === q.answer;

  btns[idx].classList.add(isCorrect ? 'correct' : 'wrong');
  if (!isCorrect) btns[q.answer].classList.add('correct');

  addPoints(isCorrect ? 10 : 0);
  if (isCorrect) addCorrect();

  // Get explanation
  showElement('qExplanation');
  document.getElementById('expSpinner').classList.add('visible');
  document.getElementById('expText').textContent = '';

  let explanation = q.explanation || '';
  if (AI.hasKey() && !isCorrect) {
    try {
      explanation = await AI.explainWrongAnswer(q, idx, q.answer);
    } catch {
      explanation = q.explanation || 'Check the Go documentation for more details.';
    }
  } else {
    explanation = q.explanation || (isCorrect ? '✓ Correct!' : 'Incorrect. Review Go fundamentals.');
  }

  document.getElementById('expSpinner').classList.remove('visible');
  document.getElementById('expText').textContent = explanation;
  document.getElementById('quizNext').disabled = false;

  s.answered[s.current] = { correct: isCorrect, skipped: false, chosen: idx, explanation };
  renderQuizNav();
}

function nextQuestion() {
  const s = State.quiz;
  if (s.current < s.questions.length - 1) {
    s.current++;
    showQuizQuestion();
  } else {
    showQuizComplete();
  }
}

function skipQuestion() {
  const s = State.quiz;
  s.answered[s.current] = { skipped: true };
  addPoints(0);
  if (s.current < s.questions.length - 1) {
    s.current++;
    showQuizQuestion();
  } else {
    showQuizComplete();
  }
}

function jumpToQuiz(i) {
  State.quiz.current = i;
  showQuizQuestion();
}

function showQuizComplete() {
  hideElement('quizQuestion');
  showElement('quizGenMore');
  const weak = getWeakTopics('quiz');
  document.getElementById('weakTopicsHint').textContent =
    weak.length ? `AI will focus on your weak areas: ${weak.join(', ')}` : '';
  renderQuizNav();
}

async function generateMoreQuiz() {
  const s = State.quiz;
  hideElement('quizGenMore');
  s.loading = true;
  showLoading('quizLoading', true);
  showElement('quizCard');
  hideElement('quizQuestion');

  try {
    const weak = getWeakTopics('quiz');
    const topics = s.topic === 'all'
      ? ['goroutines', 'channels', 'interfaces', 'error handling', 'maps', 'structs']
      : [s.topic];
    const newQs = AI.hasKey()
      ? await AI.generateQuiz(topics, s.difficulty, 6, weak)
      : filterQuestions(BUILTIN_QUIZ, s.topic, s.difficulty).slice(0, 4);

    s.questions = [...s.questions, ...newQs];
    s.answered = [...s.answered, ...new Array(newQs.length).fill(null)];
    s.current = s.questions.length - newQs.length;
    renderQuizNav();
    showQuizQuestion();
  } catch (err) {
    showError('quizCard', err.message);
  } finally {
    s.loading = false;
    showLoading('quizLoading', false);
  }
}

// ─── DEBUG ─────────────────────────────────────────────────────────────────

async function loadDebug() {
  const s = State.debug;
  s.loading = true;
  showLoading('debugLoading', true);
  hideElement('debugQuestion');
  hideElement('debugGenMore');

  try {
    if (AI.hasKey()) {
      const topics = s.topic === 'all'
        ? ['goroutines', 'pointers', 'loops', 'types', 'concurrency', 'closures']
        : [s.topic];
      s.challenges = await AI.generateDebug(topics, s.difficulty, 4);
    } else {
      s.challenges = filterQuestions(BUILTIN_DEBUG, s.topic, s.difficulty);
    }
    s.current = 0;
    s.answered = new Array(s.challenges.length).fill(null);
    renderDebugNav();
    showDebugQuestion();
  } catch (err) {
    showError('debugCard', err.message);
  } finally {
    s.loading = false;
    showLoading('debugLoading', false);
  }
}

function reloadDebugForTopic() {
  State.debug.challenges = [];
  loadDebug();
}

function renderDebugNav() {
  const nav = document.getElementById('debugNav');
  const s = State.debug;
  nav.innerHTML = s.challenges.map((_, i) => {
    const ans = s.answered[i];
    let cls = 'nav-dot';
    if (i === s.current) cls += ' current';
    else if (ans === null) cls += '';
    else if (ans.skipped) cls += ' skipped';
    else cls += ' correct';
    return `<button class="${cls}" onclick="jumpToDebug(${i})">${i + 1}</button>`;
  }).join('');
}

function showDebugQuestion() {
  const s = State.debug;
  if (s.challenges.length === 0) return;
  if (s.current >= s.challenges.length) {
    showDebugComplete();
    return;
  }

  showLoading('debugLoading', false);
  showElement('debugQuestion');
  hideElement('debugGenMore');

  const c = s.challenges[s.current];
  document.getElementById('dbTopic').textContent = c.topic;
  document.getElementById('dbDiff').textContent = c.difficulty;
  document.getElementById('dbDiff').className = `q-tag diff-tag ${c.difficulty}`;
  document.getElementById('dbCounter').textContent = `${s.current + 1} / ${s.challenges.length}`;
  document.getElementById('dbText').textContent = c.description;
  document.getElementById('dbCode').textContent = c.buggyCode;
  document.getElementById('dbAnswer').value = '';
  document.getElementById('dbAnswer').disabled = false;
  hideElement('dbExplanation');
  document.getElementById('debugNext').disabled = true;
  renderDebugNav();
}

async function submitDebug() {
  const s = State.debug;
  const c = s.challenges[s.current];
  const answer = document.getElementById('dbAnswer').value.trim();
  if (!answer) return;

  document.getElementById('dbAnswer').disabled = true;

  showElement('dbExplanation');
  document.getElementById('dbExpSpinner').classList.add('visible');
  document.getElementById('dbExpText').textContent = '';

  let explanation = c.explanation;
  if (AI.hasKey()) {
    try {
      explanation = await AI.evaluateDebug(c, answer);
    } catch {
      explanation = c.explanation;
    }
  }

  document.getElementById('dbExpSpinner').classList.remove('visible');
  document.getElementById('dbExpText').textContent = explanation;

  if (c.fixedCode) {
    document.getElementById('dbFixedCode').textContent = c.fixedCode;
    showElement('dbCorrectCode');
  }

  addPoints(15);
  addCorrect();
  document.getElementById('debugNext').disabled = false;
  s.answered[s.current] = { done: true, answer };
  renderDebugNav();
}

function nextDebug() {
  const s = State.debug;
  if (s.current < s.challenges.length - 1) {
    s.current++;
    showDebugQuestion();
  } else {
    showDebugComplete();
  }
}

function skipDebug() {
  const s = State.debug;
  s.answered[s.current] = { skipped: true };
  if (s.current < s.challenges.length - 1) {
    s.current++;
    showDebugQuestion();
  } else {
    showDebugComplete();
  }
}

function jumpToDebug(i) {
  State.debug.current = i;
  showDebugQuestion();
}

function showDebugComplete() {
  hideElement('debugQuestion');
  showElement('debugGenMore');
  renderDebugNav();
}

async function generateMoreDebug() {
  const s = State.debug;
  hideElement('debugGenMore');
  showLoading('debugLoading', true);
  hideElement('debugQuestion');

  try {
    const topics = s.topic === 'all'
      ? ['goroutines', 'pointers', 'loops', 'types', 'concurrency']
      : [s.topic];
    const newCs = AI.hasKey()
      ? await AI.generateDebug(topics, s.difficulty, 3)
      : filterQuestions(BUILTIN_DEBUG, s.topic, s.difficulty).slice(0, 2);

    s.challenges = [...s.challenges, ...newCs];
    s.answered = [...s.answered, ...new Array(newCs.length).fill(null)];
    s.current = s.challenges.length - newCs.length;
    renderDebugNav();
    showDebugQuestion();
  } catch (err) {
    showError('debugCard', err.message);
  } finally {
    showLoading('debugLoading', false);
  }
}

// ─── SYNTAX ────────────────────────────────────────────────────────────────

async function loadSyntax() {
  const s = State.syntax;
  s.loading = true;
  showLoading('syntaxLoading', true);
  hideElement('syntaxQuestion');
  hideElement('syntaxGenMore');

  try {
    if (AI.hasKey()) {
      const topics = s.topic === 'all'
        ? ['declarations', 'functions', 'goroutines', 'channels', 'interfaces', 'structs']
        : [s.topic];
      s.exercises = await AI.generateSyntax(topics, s.difficulty, 6);
    } else {
      s.exercises = filterQuestions(BUILTIN_SYNTAX, s.topic, s.difficulty);
    }
    s.current = 0;
    s.answered = new Array(s.exercises.length).fill(null);
    renderSyntaxNav();
    showSyntaxQuestion();
  } catch (err) {
    showError('syntaxCard', err.message);
  } finally {
    s.loading = false;
    showLoading('syntaxLoading', false);
  }
}

function reloadSyntaxForTopic() {
  State.syntax.exercises = [];
  loadSyntax();
}

function renderSyntaxNav() {
  const nav = document.getElementById('syntaxNav');
  const s = State.syntax;
  nav.innerHTML = s.exercises.map((_, i) => {
    const ans = s.answered[i];
    let cls = 'nav-dot';
    if (i === s.current) cls += ' current';
    else if (ans === null) cls += '';
    else if (ans.skipped) cls += ' skipped';
    else if (ans.correct) cls += ' correct';
    else cls += ' wrong';
    return `<button class="${cls}" onclick="jumpToSyntax(${i})">${i + 1}</button>`;
  }).join('');
}

function showSyntaxQuestion() {
  const s = State.syntax;
  if (s.exercises.length === 0) return;
  if (s.current >= s.exercises.length) {
    showSyntaxComplete();
    return;
  }

  showLoading('syntaxLoading', false);
  showElement('syntaxQuestion');
  hideElement('syntaxGenMore');

  const ex = s.exercises[s.current];
  document.getElementById('synTopic').textContent = ex.topic;
  document.getElementById('synDiff').textContent = ex.difficulty;
  document.getElementById('synDiff').className = `q-tag diff-tag ${ex.difficulty}`;
  document.getElementById('synCounter').textContent = `${s.current + 1} / ${s.exercises.length}`;
  document.getElementById('synText').textContent = ex.description;

  renderSyntaxBlanks(ex);
  hideElement('synExplanation');
  document.getElementById('syntaxNext').disabled = true;
  renderSyntaxNav();
}

function renderSyntaxBlanks(ex) {
  const template = ex.template || '';
  const blanks = ex.blanks || [];

  // Build HTML: replace each ___ with an input
  let idx = 0;
  const html = template.replace(/___/g, () => {
    const blank = blanks[idx] || { placeholder: '...', answer: '' };
    const inputHtml = `<input class="blank-input" 
      data-idx="${idx}"
      data-answer="${escAttr(blank.answer)}"
      placeholder="${escAttr(blank.placeholder)}"
      style="min-width: ${Math.max(60, blank.answer.length * 10)}px"
      onkeydown="if(event.key==='Enter') checkSyntax()">`;
    idx++;
    return inputHtml;
  });

  // Replace newlines with <br> for display
  const displayHtml = html.replace(/\n/g, '\n');

  const pre = document.getElementById('synCodeDisplay');
  pre.innerHTML = displayHtml;

  // Add check button
  const inputsDiv = document.getElementById('synInputs');
  inputsDiv.innerHTML = `<button class="check-syntax-btn" onclick="checkSyntax()" style="margin-top: 12px">Check answer</button>`;
}

function checkSyntax() {
  const s = State.syntax;
  const ex = s.exercises[s.current];
  const inputs = document.querySelectorAll('.blank-input');
  let allCorrect = true;

  inputs.forEach(input => {
    const expected = input.dataset.answer.trim().toLowerCase();
    const given = input.value.trim().toLowerCase();
    if (given === expected) {
      input.classList.add('correct');
      input.classList.remove('wrong');
    } else {
      input.classList.add('wrong');
      input.classList.remove('correct');
      allCorrect = false;
    }
    input.disabled = true;
  });

  showExplanation('synExplanation', ex.explanation || 'Good try! Review the Go documentation.');
  document.getElementById('synExpText').textContent = ex.explanation || '';
  showElement('synExplanation');

  addPoints(allCorrect ? 8 : 3);
  if (allCorrect) addCorrect();
  document.getElementById('syntaxNext').disabled = false;

  s.answered[s.current] = { correct: allCorrect, skipped: false };
  renderSyntaxNav();
}

function nextSyntax() {
  const s = State.syntax;
  if (s.current < s.exercises.length - 1) {
    s.current++;
    showSyntaxQuestion();
  } else {
    showSyntaxComplete();
  }
}

function skipSyntax() {
  const s = State.syntax;
  s.answered[s.current] = { skipped: true };
  if (s.current < s.exercises.length - 1) {
    s.current++;
    showSyntaxQuestion();
  } else {
    showSyntaxComplete();
  }
}

function jumpToSyntax(i) {
  State.syntax.current = i;
  showSyntaxQuestion();
}

function showSyntaxComplete() {
  hideElement('syntaxQuestion');
  showElement('syntaxGenMore');
  renderSyntaxNav();
}

async function generateMoreSyntax() {
  const s = State.syntax;
  hideElement('syntaxGenMore');
  showLoading('syntaxLoading', true);
  hideElement('syntaxQuestion');

  try {
    const topics = s.topic === 'all'
      ? ['declarations', 'functions', 'goroutines', 'channels', 'interfaces']
      : [s.topic];
    const newEx = AI.hasKey()
      ? await AI.generateSyntax(topics, s.difficulty, 4)
      : filterQuestions(BUILTIN_SYNTAX, s.topic, s.difficulty).slice(0, 3);

    s.exercises = [...s.exercises, ...newEx];
    s.answered = [...s.answered, ...new Array(newEx.length).fill(null)];
    s.current = s.exercises.length - newEx.length;
    renderSyntaxNav();
    showSyntaxQuestion();
  } catch (err) {
    showError('syntaxCard', err.message);
  } finally {
    showLoading('syntaxLoading', false);
  }
}

// ─── API KEY MODAL ─────────────────────────────────────────────────────────

let currentApiTab = 'groq';

function showApiModal() {
  document.getElementById('apiModal').style.display = 'flex';
}

function closeApiModal() {
  document.getElementById('apiModal').style.display = 'none';
}

function switchApiTab(provider) {
  currentApiTab = provider;
  document.querySelectorAll('.api-tab-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  showElement(provider === 'groq' ? 'groqApiForm' : 'geminiApiForm');
  hideElement(provider === 'groq' ? 'geminiApiForm' : 'groqApiForm');
}

function saveApiKey() {
  const key = currentApiTab === 'groq'
    ? document.getElementById('groqKeyInput').value.trim()
    : document.getElementById('geminiKeyInput').value.trim();

  if (!key) return;

  AI.save(currentApiTab, key);
  document.getElementById('apiBanner').classList.add('hidden');
  closeApiModal();

  // Reload with AI
  loadQuiz();
  loadDebug();
  loadSyntax();
}

// ─── HELPERS ───────────────────────────────────────────────────────────────

function showElement(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = '';
}

function hideElement(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}

function showLoading(id, show) {
  const el = document.getElementById(id);
  if (el) el.style.display = show ? 'flex' : 'none';
}

function showExplanation(id, text) {
  const el = document.getElementById(id);
  if (el) el.style.display = '';
}

function showError(cardId, message) {
  const card = document.getElementById(cardId);
  if (!card) return;
  card.innerHTML = `
    <div style="text-align:center; padding: 40px; color: var(--red);">
      <div style="font-size: 24px; margin-bottom: 10px;">⚠️</div>
      <p style="margin-bottom: 8px; font-weight: 500;">Failed to generate questions</p>
      <p style="font-size: 13px; color: var(--text3);">${escHtml(message)}</p>
      <button class="btn-secondary" style="margin-top: 16px" onclick="location.reload()">Retry</button>
    </div>`;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escAttr(str) {
  return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function getWeakTopics(tab) {
  const s = State[tab];
  const list = tab === 'quiz' ? s.questions : tab === 'debug' ? s.challenges : s.exercises;
  const topicScores = {};
  list.forEach((item, i) => {
    const ans = s.answered[i];
    if (!ans || ans.skipped) return;
    const t = item.topic;
    if (!topicScores[t]) topicScores[t] = { correct: 0, total: 0 };
    topicScores[t].total++;
    if (ans.correct) topicScores[t].correct++;
  });
  return Object.entries(topicScores)
    .filter(([, v]) => v.total > 0 && v.correct / v.total < 0.6)
    .map(([k]) => k);
}
