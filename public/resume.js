// Resume Interview Tab Logic

const ResumeState = {
  pdfBase64: null,
  fileName: '',
  questions: [],
  current: 0,
  answered: [],
  loading: false,
  mode: 'both',
  difficulty: 'mid',
  askedTopics: []
};

function handleResumeDrop(e) {
  e.preventDefault();
  document.getElementById('uploadZone').classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.type === 'application/pdf') loadResumePDF(file);
  else alert('Please drop a PDF file.');
}

function handleResumeFile(e) {
  const file = e.target.files[0];
  if (file) loadResumePDF(file);
}

function loadResumePDF(file) {
  ResumeState.fileName = file.name;
  const reader = new FileReader();
  reader.onload = (e) => {
    ResumeState.pdfBase64 = e.target.result.split(',')[1];
    showResumeLoaded();
    startResumeSession();
  };
  reader.readAsDataURL(file);
}

function showResumeLoaded() {
  hideEl('resumeUploadArea');
  showEl('resumeLoadedArea');
  document.getElementById('resumeFileName').textContent = ResumeState.fileName;
}

function changeResume() {
  ResumeState.pdfBase64 = null;
  ResumeState.questions = [];
  ResumeState.answered = [];
  ResumeState.askedTopics = [];
  hideEl('resumeLoadedArea');
  showEl('resumeUploadArea');
  document.getElementById('resumeFileInput').value = '';
}

function setResumeMode(mode, btn) {
  ResumeState.mode = mode;
  document.querySelectorAll('#resumeModeToggle .toggle-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

async function startResumeSession() {
  if (!AI.hasKey()) {
    document.getElementById('resumeLoading').style.display = 'flex';
    document.getElementById('resumeLoading').innerHTML =
      '<div style="text-align:center;padding:40px"><p style="color:var(--yellow)">⚡ Add a Groq or Gemini API key to enable resume interview questions.</p><button class="btn-primary" style="margin-top:12px" onclick="showApiModal()">Add key →</button></div>';
    return;
  }

  const s = ResumeState;
  s.loading = true;
  document.getElementById('resumeLoading').style.display = 'flex';
  hideEl('resumeQuestion');
  hideEl('resumeGenMore');

  try {
    const diff = document.getElementById('resumeDifficulty').value;
    s.difficulty = diff;
    s.questions = await AI.generateResumeQuestions(s.pdfBase64, s.mode, diff, 6, s.askedTopics);
    s.questions.forEach(q => { if (q.topic) s.askedTopics.push(q.topic); });
    s.current = 0;
    s.answered = new Array(s.questions.length).fill(null);
    renderResumeNav();
    showResumeQuestion();
  } catch (err) {
    document.getElementById('resumeLoading').innerHTML =
      `<div style="text-align:center;padding:30px;color:var(--red)">⚠️ ${escHtml(err.message)}<br><button class="btn-secondary" style="margin-top:12px" onclick="startResumeSession()">Retry</button></div>`;
  } finally {
    s.loading = false;
  }
}

function renderResumeNav() {
  const nav = document.getElementById('resumeNav');
  const s = ResumeState;
  nav.innerHTML = s.questions.map((_, i) => {
    const ans = s.answered[i];
    let cls = 'nav-dot';
    if (i === s.current) cls += ' current';
    else if (!ans) cls += '';
    else if (ans.skipped) cls += ' skipped';
    else cls += ' correct';
    return `<button class="${cls}" onclick="jumpToResume(${i})">${i + 1}</button>`;
  }).join('');
}

function showResumeQuestion() {
  const s = ResumeState;
  if (!s.questions.length) return;
  if (s.current >= s.questions.length) { showResumeComplete(); return; }

  document.getElementById('resumeLoading').style.display = 'none';
  showEl('resumeQuestion');
  hideEl('resumeGenMore');

  const q = s.questions[s.current];
  const catBadge = q.category === 'behavioral' ? 'badge-behavioral' : 'badge-technical';
  const catLabel = q.category === 'behavioral' ? 'BEHAVIORAL' : 'TECHNICAL';
  const typeBadge = `badge-${q.type}`;

  document.getElementById('rqType').textContent = catLabel;
  document.getElementById('rqType').className = `q-tag ${catBadge}`;
  document.getElementById('rqDiff').textContent = q.topic || q.type;
  document.getElementById('rqDiff').className = `q-tag ${typeBadge}`;
  document.getElementById('rqCounter').textContent = `${s.current + 1} / ${s.questions.length}`;
  document.getElementById('rqText').textContent = q.question;

  if (q.code) {
    document.getElementById('rqCodeContent').textContent = q.code;
    showEl('rqCode');
  } else { hideEl('rqCode'); }

  hideEl('rqExplanation');
  document.getElementById('resumeNext').disabled = true;

  if (q.type === 'mcq') {
    hideEl('resumeAnswerArea');
    showEl('rqOptions');
    document.getElementById('rqOptions').innerHTML = q.options.map((opt, i) =>
      `<button class="option-btn" onclick="selectResumeOption(${i})">
        <span class="option-label">${String.fromCharCode(65 + i)}</span>
        <span>${escHtml(opt)}</span>
      </button>`
    ).join('');
  } else {
    showEl('resumeAnswerArea');
    hideEl('rqOptions');
    document.getElementById('rqAnswer').value = '';
    document.getElementById('rqAnswer').disabled = false;
  }

  const prev = s.answered[s.current];
  if (prev && !prev.skipped) restoreResumeAnswer(q, prev);
  renderResumeNav();
}

function restoreResumeAnswer(q, ans) {
  if (q.type === 'mcq') {
    const btns = document.querySelectorAll('#rqOptions .option-btn');
    btns.forEach(b => b.disabled = true);
    if (ans.chosen !== undefined) {
      btns[ans.chosen]?.classList.add(ans.correct ? 'correct' : 'wrong');
      if (!ans.correct) btns[q.answer]?.classList.add('correct');
    }
  } else {
    document.getElementById('rqAnswer').value = ans.answer || '';
    document.getElementById('rqAnswer').disabled = true;
  }
  if (ans.explanation) {
    document.getElementById('rqExpText').textContent = ans.explanation;
    showEl('rqExplanation');
  }
  document.getElementById('resumeNext').disabled = false;
}

async function selectResumeOption(idx) {
  const s = ResumeState;
  const q = s.questions[s.current];
  const btns = document.querySelectorAll('#rqOptions .option-btn');
  btns.forEach(b => b.disabled = true);

  const isCorrect = idx === q.answer;
  btns[idx].classList.add(isCorrect ? 'correct' : 'wrong');
  if (!isCorrect && q.answer >= 0) btns[q.answer]?.classList.add('correct');

  addPoints(isCorrect ? 10 : 0);
  if (isCorrect) addCorrect();

  showEl('rqExplanation');
  document.getElementById('rqExpSpinner').classList.add('visible');
  const explanation = q.explanation || (isCorrect ? 'Correct!' : 'Review this concept.');
  document.getElementById('rqExpSpinner').classList.remove('visible');
  document.getElementById('rqExpText').textContent = explanation;
  document.getElementById('resumeNext').disabled = false;

  s.answered[s.current] = { correct: isCorrect, skipped: false, chosen: idx, explanation };
  renderResumeNav();
}

async function submitResumeAnswer() {
  const s = ResumeState;
  const q = s.questions[s.current];
  const answer = document.getElementById('rqAnswer').value.trim();
  if (!answer) return;

  document.getElementById('rqAnswer').disabled = true;
  showEl('rqExplanation');
  document.getElementById('rqExpSpinner').classList.add('visible');
  document.getElementById('rqExpText').textContent = '';

  let feedback = q.modelAnswer ? `Key points to cover: ${q.modelAnswer}` : q.explanation || 'Good attempt!';
  if (AI.hasKey()) {
    try { feedback = await AI.evaluateResumeAnswer(q, answer); } catch {}
  }

  document.getElementById('rqExpSpinner').classList.remove('visible');
  document.getElementById('rqExpText').textContent = feedback;
  document.getElementById('resumeNext').disabled = false;
  addPoints(8); addCorrect();
  s.answered[s.current] = { done: true, answer, explanation: feedback, skipped: false };
  renderResumeNav();
}

function skipResume() {
  ResumeState.answered[ResumeState.current] = { skipped: true };
  ResumeState.current < ResumeState.questions.length - 1
    ? (ResumeState.current++, showResumeQuestion())
    : showResumeComplete();
}

function nextResume() {
  ResumeState.current < ResumeState.questions.length - 1
    ? (ResumeState.current++, showResumeQuestion())
    : showResumeComplete();
}

function jumpToResume(i) { ResumeState.current = i; showResumeQuestion(); }

function showResumeComplete() {
  hideEl('resumeQuestion');
  showEl('resumeGenMore');
  renderResumeNav();
}

async function generateMoreResume() {
  hideEl('resumeGenMore');
  document.getElementById('resumeLoading').style.display = 'flex';
  hideEl('resumeQuestion');
  try {
    const s = ResumeState;
    const newQs = await AI.generateResumeQuestions(s.pdfBase64, s.mode, s.difficulty, 5, s.askedTopics);
    newQs.forEach(q => { if (q.topic) s.askedTopics.push(q.topic); });
    s.questions = [...s.questions, ...newQs];
    s.answered = [...s.answered, ...new Array(newQs.length).fill(null)];
    s.current = s.questions.length - newQs.length;
    renderResumeNav();
    showResumeQuestion();
  } catch (err) {
    showEl('resumeGenMore');
    alert('Error: ' + err.message);
  } finally {
    document.getElementById('resumeLoading').style.display = 'none';
  }
}

function showEl(id) { const e = document.getElementById(id); if (e) e.style.display = ''; }
function hideEl(id) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }