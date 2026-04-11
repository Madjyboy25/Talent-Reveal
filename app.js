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

  const bookRecommendations = {
    "Visionary": { message: "If you want to turn your big ideas into real success, this book can guide you step by step.", url: "https://amzn.to/41AM050" },
    "Innovator": { message: "This book will help you turn your creative ideas into real-world results and opportunities.", url: "https://amzn.to/4sbU1ID" },
    "Strategist": { message: "Learn how to think smarter and plan better — this book can help you turn strategy into success.", url: "https://amzn.to/3PT5bo0" },
    "Leader": { message: "If you want to become a stronger leader and inspire others, this book is a great next step.", url: "https://amzn.to/4sqdSE9" },
    "Communicator": { message: "This book will help you express yourself better and influence people with confidence.", url: "https://amzn.to/4tj5Ldd" },
    "Connector": { message: "Learn how to build powerful relationships and open new opportunities with this book.", url: "https://amzn.to/4lYkTKs" },
    "Problem Solver": { message: "This book helps you solve problems faster and think more effectively in any situation.", url: "https://amzn.to/41DzSA7" },
    "Builder": { message: "Turn your ideas into real projects — this book shows you how to build and succeed.", url: "https://amzn.to/4cmzv2b" },
    "Analyzer": { message: "Improve your thinking and decision-making with this powerful guide.", url: "https://amzn.to/41AO4dg" },
    "Storyteller": { message: "This book will help you tell better stories and capture people's attention easily.", url: "https://amzn.to/4sLmx4Y" },
    "Designer": { message: "Learn how to create impactful and beautiful ideas with this helpful guide.", url: "https://amzn.to/4e1aaNk" },
    "Teacher": { message: "This book will help you explain ideas clearly and teach others more effectively.", url: "https://amzn.to/4s2EsD3" },
    "Explorer": { message: "If you want to grow through new experiences, this book will inspire your journey.", url: "https://amzn.to/4saRYVh" },
    "Negotiator": { message: "Learn how to communicate better and get what you want with confidence.", url: "https://amzn.to/4dUDnJS" },
    "Organizer": { message: "This book helps you stay focused, organized, and in control of your goals.", url: "https://amzn.to/4shyxu0" },
    "Motivator": { message: "If you want to stay driven and inspire yourself and others, this book is perfect for you.", url: "https://amzn.to/3NZRinn" },
    "Researcher": { message: "This book will help you think deeper and understand things more clearly.", url: "https://amzn.to/47Bq6SG" },
    "Entrepreneur": { message: "Learn how to turn your ideas into income and build something successful.", url: "https://amzn.to/41Jj6zy" },
    "Performer": { message: "This book will help you gain confidence and perform better in front of others.", url: "https://amzn.to/412p1j8" },
    "Mediator": { message: "Learn how to handle conflicts and bring balance to any situation with this book.", url: "https://amzn.to/4tc3d0g" }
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
    resultBook: $('#result-book'),
    shareTwitter: $('#share-twitter'),
    shareFacebook: $('#share-facebook'),
    shareLinkedin: $('#share-linkedin'),
    shareWhatsapp: $('#share-whatsapp'),
    retryBtn: $('#retry-btn')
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
      elements.resultBook.innerHTML = '';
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
      renderBookRecommendation(talentId);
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

  function renderBookRecommendation(talentId) {
    const book = bookRecommendations[talentId];
    if (!book) {
      elements.resultBook.innerHTML = '';
      return;
    }
    elements.resultBook.innerHTML = `<p>${escapeHtml(book.message)}</p><p>👉 See book: <a href="${book.url}" target="_blank" rel="noopener">${book.url}</a></p>`;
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
