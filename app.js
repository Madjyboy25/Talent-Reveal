/**
 * Talent Reveal Quiz - Main application logic
 * Loads questions from questions.json, talents from talents.json.
 * Tracks session state: questions asked, points per talent, progress.
 * Supports branching via optional "next" on answers; otherwise random selection.
 */

(function () {
  'use strict';

  const TOTAL_QUESTIONS = 12;
  let questions = [];
  let talentsMap = {};
  let state = {
    askedIds: new Set(),
    points: {},
    currentQuestion: null,
    questionCount: 0
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const screens = {
    start: $('#start-screen'),
    quiz: $('#quiz-screen'),
    result: $('#result-screen')
  };

  const elements = {
    startBtn: $('#start-btn'),
    progressFill: $('#progress-fill'),
    progressText: $('#progress-text'),
    questionText: $('#question-text'),
    answersContainer: $('#answers'),
    resultContent: $('#result-content'),
    resultBadge: $('#result-badge'),
    resultTitle: $('#result-title'),
    resultDescription: $('#result-description'),
    resultStrengths: $('#result-strengths'),
    resultFamous: $('#result-famous'),
    resultCareers: $('#result-careers'),
    shareTwitter: $('#share-twitter'),
    shareFacebook: $('#share-facebook'),
    shareLinkedin: $('#share-linkedin'),
    shareWhatsapp: $('#share-whatsapp'),
    retryBtn: $('#retry-btn'),
    scoresNavLink: $('#scores-nav-link'),
    scoresModal: $('#scores-modal'),
    radarWrap: $('#radar-wrap'),
    scoresModalClose: $('.scores-modal-close'),
    scoresModalBackdrop: $('.scores-modal-backdrop')
  };

  function showScreen(name) {
    Object.keys(screens).forEach(k => {
      screens[k].classList.toggle('active', k === name);
    });
  }

  function getQuestionsById() {
    const map = {};
    questions.forEach(q => { map[q.id] = q; });
    return map;
  }

  function getRandomQuestionId(excludeIds) {
    const available = questions
      .map(q => q.id)
      .filter(id => !excludeIds.has(id));
    if (available.length === 0) return null;
    return available[Math.floor(Math.random() * available.length)];
  }

  function addPoints(pointsObj) {
    if (!pointsObj || typeof pointsObj !== 'object') return;
    Object.entries(pointsObj).forEach(([talent, value]) => {
      const num = Number(value) || 0;
      state.points[talent] = (state.points[talent] || 0) + num;
    });
  }

  function pickNextQuestionId(chosenAnswer) {
    const asked = state.askedIds;
    const byId = getQuestionsById();
    const nextId = chosenAnswer && chosenAnswer.next;
    if (nextId && byId[nextId] && !asked.has(nextId)) {
      return nextId;
    }
    return getRandomQuestionId(asked);
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderQuestion(question) {
    elements.questionText.textContent = question.text;
    elements.answersContainer.innerHTML = '';

    const shuffledAnswers = shuffleArray(question.answers);
    shuffledAnswers.forEach((answer, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'answer-btn';
      btn.setAttribute('data-index', index);
      btn.innerHTML = `<span class="option">${answer.option}</span><span>${escapeHtml(answer.text)}</span>`;
      btn.addEventListener('click', () => handleAnswer(question, answer, btn));
      elements.answersContainer.appendChild(btn);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function handleAnswer(question, answer, btn) {
    addPoints(answer.points);
    state.askedIds.add(question.id);
    state.questionCount += 1;

    $$('.answer-btn', elements.answersContainer).forEach(b => {
      b.disabled = true;
      b.style.pointerEvents = 'none';
    });
    btn.classList.add('chosen');

    const nextId = pickNextQuestionId(answer);
    const byId = getQuestionsById();
    const nextQuestion = nextId ? byId[nextId] : null;

    if (state.questionCount >= TOTAL_QUESTIONS || !nextQuestion) {
      setTimeout(() => showResult(), 400);
      return;
    }

    state.currentQuestion = nextQuestion;
    state.askedIds.add(nextQuestion.id);

    setTimeout(() => {
      updateProgress();
      renderQuestion(nextQuestion);
    }, 350);
  }

  function updateProgress() {
    const current = state.questionCount + 1;
    const pct = Math.min(100, (current / TOTAL_QUESTIONS) * 100);
    elements.progressFill.style.width = pct + '%';
    elements.progressText.textContent = `Question ${current} of ${TOTAL_QUESTIONS}`;
    const progressBar = elements.progressFill.closest('[role="progressbar"]');
    if (progressBar) progressBar.setAttribute('aria-valuenow', current);
  }

  function getTopTalent() {
    const entries = Object.entries(state.points).filter(([, v]) => v > 0);
    if (entries.length === 0) return null;
    const maxPoints = Math.max(...entries.map(([, v]) => v));
    const tops = entries.filter(([, v]) => v === maxPoints);
    return tops[Math.floor(Math.random() * tops.length)][0];
  }

  function showResult() {
    const talentId = getTopTalent();
    const talent = talentId ? talentsMap[talentId] : null;

    if (!talent) {
      elements.resultTitle.textContent = 'Your Hidden Talent';
      elements.resultDescription.textContent = 'Your answers suggest a mix of strengths. Try the quiz again to see which talent stands out!';
      elements.resultBadge.textContent = '✨';
      elements.resultStrengths.innerHTML = '';
      elements.resultFamous.textContent = '—';
      elements.resultCareers.textContent = '—';
    } else {
      const displayName = talent.emoji ? `${talent.name} ${talent.emoji}` : talent.name;
      elements.resultBadge.textContent = talent.emoji || '✨';
      elements.resultTitle.textContent = `Your Hidden Talent: ${displayName}`;
      elements.resultDescription.textContent = talent.description;
      elements.resultStrengths.innerHTML = (talent.strengths || [])
        .map(s => `<li>${escapeHtml(s)}</li>`)
        .join('');
      elements.resultFamous.textContent = talent.famous || '—';
      elements.resultCareers.textContent = talent.careers || '—';
      updateShareLinks(talent);
    }

    showScreen('result');
    triggerRevealAnimation();
    fireConfetti();
  }

  function triggerRevealAnimation() {
    elements.resultContent.classList.remove('reveal');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => elements.resultContent.classList.add('reveal'));
    });
  }

  function fireConfetti() {
    if (typeof confetti !== 'function') return;
    const gold = '#c9a227';
    const colors = [gold, '#e8e4e0', '#fff', '#f5d547'];
    const opts = { particleCount: 80, spread: 60, origin: { y: 0.7 }, colors };
    confetti(opts);
    setTimeout(() => {
      confetti({ ...opts, particleCount: 50, spread: 100, origin: { x: 0.3, y: 0.8 } });
    }, 150);
    setTimeout(() => {
      confetti({ ...opts, particleCount: 50, spread: 100, origin: { x: 0.7, y: 0.8 } });
    }, 300);
  }

  function updateShareLinks(talent) {
    const displayName = talent.emoji ? `${talent.name} ${talent.emoji}` : talent.name;
    const text = encodeURIComponent(`My hidden talent is ${displayName}! Discover yours with Talent Reveal.`);
    const url = encodeURIComponent(window.location.href);

    elements.shareTwitter.href = `https://twitter.com/intent/tweet?text=${text}&url=${url}`;
    elements.shareFacebook.href = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
    elements.shareLinkedin.href = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
      elements.shareWhatsapp.href = `https://wa.me/?text=${encodeURIComponent(decodeURIComponent(text) + ' ' + decodeURIComponent(url))}`;
  }

  function openScoresModal() {
    const talents = Object.values(talentsMap);
    const maxScore = Math.max(1, ...Object.values(state.points), 0);
    const count = talents.length;
    const cx = 200;
    const cy = 200;
    const chartRadius = 130;
    const labelRadius = 148;

    const angleRad = (i) => ((-90 + (i * 360) / count) * Math.PI) / 180;
    const point = (r, i) => {
      const a = angleRad(i);
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    };

    const gridCircles = [0.25, 0.5, 0.75, 1].map(
      (f) => `<circle class="radar-grid-line" cx="${cx}" cy="${cy}" r="${chartRadius * f}" />`
    ).join('');

    const axes = talents.map((_, i) => {
      const [x, y] = point(chartRadius, i);
      return `<line class="radar-axis" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" />`;
    }).join('');

    const scores = talents.map((t) => (state.points[t.id] || 0) / maxScore);
    const polygonPoints = talents.map((_, i) => point(chartRadius * scores[i], i).join(',')).join(' ');
    const shape = `<polygon class="radar-shape" points="${polygonPoints}" />`;

    const labels = talents.map((t, i) => {
      const [x, y] = point(labelRadius, i);
      return `<text class="radar-label" x="${x}" y="${y}">${escapeHtml(t.name)}</text>`;
    }).join('');

    const svg = `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-label="Radar chart of your scores in 20 talent categories">
      ${gridCircles}
      ${axes}
      ${shape}
      ${labels}
    </svg>`;

    elements.radarWrap.innerHTML = svg;
    elements.scoresModal.classList.add('is-open');
    elements.scoresModal.setAttribute('aria-hidden', 'false');
  }

  function closeScoresModal() {
    elements.scoresModal.classList.remove('is-open');
    elements.scoresModal.setAttribute('aria-hidden', 'true');
  }

  function startQuiz() {
    state.askedIds = new Set();
    state.points = {};
    state.questionCount = 0;

    const byId = getQuestionsById();
    const firstId = getRandomQuestionId(state.askedIds);
    const first = firstId ? byId[firstId] : null;

    if (!first) {
      console.error('No questions available');
      return;
    }

    state.currentQuestion = first;
    state.askedIds.add(first.id);

    elements.progressFill.style.width = '0%';
    elements.progressText.textContent = 'Question 1 of 12';
    renderQuestion(first);
    updateProgress();
    showScreen('quiz');
  }

  function init() {
    Promise.all([
      fetch('questions.json').then(r => r.json()),
      fetch('talents.json').then(r => r.json())
    ]).then(([qData, tData]) => {
      questions = qData.questions || [];
      (tData.talents || []).forEach(t => {
        talentsMap[t.id] = t;
      });

      elements.startBtn.addEventListener('click', startQuiz);
      elements.retryBtn.addEventListener('click', startQuiz);
      elements.scoresNavLink.addEventListener('click', openScoresModal);
      elements.scoresModalClose.addEventListener('click', closeScoresModal);
      elements.scoresModalBackdrop.addEventListener('click', closeScoresModal);
    }).catch(err => {
      console.error('Failed to load quiz data:', err);
      alert('Could not load quiz. Make sure questions.json and talents.json are available.');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
