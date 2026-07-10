/* ===== PLAN ÉTÉ MOI ET AZIZ — app.js ===== */

// ===== ÉTAT GLOBAL =====
const STATE_KEY = 'planEteAziz_v3';

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STATE_KEY)) || {};
  } catch(e) { return {}; }
}

function saveState(state) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

let state = loadState();

// Initialisation des champs manquants
if (!state.checked)    state.checked    = {};
if (!state.prayers)    state.prayers    = {};
if (!state.ayahs)      state.ayahs      = {};
if (!state.quizDone)   state.quizDone   = {};
if (!state.xp)         state.xp         = 0;
if (!state.currentDay) state.currentDay = 1;

// ===== XP SYSTÈME =====
const XP_VALUES = {
  activity:  10,
  lesson:    25,
  quiz:      15,
  ayah:      20,
  prayer:    30,
};

function addXP(type, id) {
  const key = `xp_${type}_${id}`;
  if (state.checked[key]) return; // déjà comptabilisé
  state.checked[key] = true;
  state.xp = (state.xp || 0) + (XP_VALUES[type] || 10);
  saveState(state);
  updateXPDisplay();
  showToast(`+${XP_VALUES[type] || 10} XP ⚡`, 'star');
}

function updateXPDisplay() {
  document.querySelectorAll('.xp-value').forEach(el => {
    el.textContent = state.xp + ' XP';
  });
  updateGlobalProgress();
}

// ===== PROGRESSION GLOBALE =====
function updateGlobalProgress() {
  const totalActivities = document.querySelectorAll('.activity-check-btn').length;
  const doneActivities  = document.querySelectorAll('.activity-check-btn.checked').length;
  const total   = Math.max(totalActivities, 1);
  const percent = Math.round((doneActivities / total) * 100);
  const fill    = document.getElementById('progress-bar-fill');
  const label   = document.getElementById('progress-label');
  if (fill)  fill.style.width = percent + '%';
  if (label) label.textContent = percent + '% ACCOMPLI';
}

// ===== NAVIGATION TABS =====
function switchTab(tabId) {
  document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  const section = document.getElementById('tab-' + tabId);
  const tab     = document.querySelector(`.nav-tab[data-tab="${tabId}"]`);
  if (section) section.classList.add('active');
  if (tab)     tab.classList.add('active');
  // Scroll top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== ACTIVITÉ COCHÉE =====
function toggleActivity(id, btn) {
  const block = btn.closest('.activity-block');
  if (state.checked[id]) return; // déjà fait, on ne décoche pas

  state.checked[id] = true;
  saveState(state);

  btn.classList.add('checked');
  btn.textContent = '✓';
  block.classList.add('done');

  // Trouver le bouton FAIT correspondant
  const bfait = block.querySelector('.btn-fait');
  if (bfait) {
    bfait.classList.add('done');
    bfait.textContent = '✓ FAIT !';
  }

  addXP('activity', id);
  launchConfetti();
  showToast('Activité complétée ! 🎉', 'success');
}

function initActivities() {
  document.querySelectorAll('.activity-check-btn').forEach(btn => {
    const id = btn.dataset.id;
    if (state.checked[id]) {
      btn.classList.add('checked');
      btn.textContent = '✓';
      const block = btn.closest('.activity-block');
      if (block) block.classList.add('done');
      const bfait = block ? block.querySelector('.btn-fait') : null;
      if (bfait) { bfait.classList.add('done'); bfait.textContent = '✓ FAIT !'; }
    }
    btn.addEventListener('click', () => toggleActivity(id, btn));
  });

  // Boutons FAIT alternatifs
  document.querySelectorAll('.btn-fait[data-id]').forEach(btn => {
    const id = btn.dataset.id;
    if (!btn.closest('.activity-block')) { // autonome (pas dans un block avec check-btn)
      if (state.checked[id]) {
        btn.classList.add('done');
        btn.textContent = '✓ FAIT !';
      }
      btn.addEventListener('click', () => {
        if (state.checked[id]) return;
        state.checked[id] = true;
        saveState(state);
        btn.classList.add('done');
        btn.textContent = '✓ FAIT !';
        addXP('activity', id);
        launchConfetti();
        showToast('Super ! 🌟', 'success');
      });
    }
  });
}

// ===== LEÇONS ACCORDÉON =====
function initLessons() {
  document.querySelectorAll('.lesson-card').forEach(card => {
    const header = card.querySelector('.lesson-header');
    if (!header) return;
    header.addEventListener('click', () => {
      const wasOpen = card.classList.contains('open');
      document.querySelectorAll('.lesson-card.open').forEach(c => c.classList.remove('open'));
      if (!wasOpen) card.classList.add('open');
    });
  });
}

// ===== QUIZ =====
function initQuiz() {
  document.querySelectorAll('.quiz-option').forEach(opt => {
    opt.addEventListener('click', function() {
      const quizId   = this.dataset.quiz;
      const correct  = this.dataset.correct === 'true';
      const container = this.closest('.exercise-box');

      if (state.quizDone[quizId]) return;

      // Désactiver toutes les options
      container.querySelectorAll('.quiz-option').forEach(o => {
        o.style.pointerEvents = 'none';
        if (o.dataset.correct === 'true') o.classList.add('correct');
      });

      const feedback = container.querySelector('.quiz-feedback');

      if (correct) {
        this.classList.add('correct');
        if (feedback) {
          feedback.textContent = '✓ Exact ! Bravo Aziz ! 🌟';
          feedback.classList.add('show', 'correct');
        }
        state.quizDone[quizId] = true;
        saveState(state);
        addXP('quiz', quizId);
      } else {
        this.classList.add('wrong');
        if (feedback) {
          const correctOpt = container.querySelector('.quiz-option[data-correct="true"]');
          const correctText = correctOpt ? correctOpt.textContent : '';
          feedback.textContent = `✗ Pas tout à fait… La bonne réponse : "${correctText}"`;
          feedback.classList.add('show', 'wrong');
        }
      }
    });
  });
}

// ===== PRIÈRES =====
const PRAYER_TIMES = {
  Fajr:    '05:15',
  Dhuhr:   '13:30',
  Asr:     '17:00',
  Maghrib: '21:15',
  Isha:    '23:00',
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function initPrayers() {
  if (!state.prayers[todayKey()]) state.prayers[todayKey()] = {};

  document.querySelectorAll('.prayer-btn').forEach(btn => {
    const prayer = btn.dataset.prayer;
    const key    = todayKey();

    if (state.prayers[key] && state.prayers[key][prayer]) {
      btn.textContent = '✓ Prié';
      btn.classList.add('prayed-btn');
      btn.closest('.prayer-card').classList.add('prayed');
    }

    btn.addEventListener('click', () => {
      if (state.prayers[key] && state.prayers[key][prayer]) return;
      if (!state.prayers[key]) state.prayers[key] = {};
      state.prayers[key][prayer] = true;
      saveState(state);

      btn.textContent = '✓ Prié';
      btn.classList.add('prayed-btn');
      btn.closest('.prayer-card').classList.add('prayed');

      addXP('prayer', key + '_' + prayer);
      showToast(`${prayer} accomplie ! 🤲 +30 XP`, 'success');
      launchConfetti(20);
    });
  });

  updatePrayerCountdowns();
  setInterval(updatePrayerCountdowns, 30000);
}

function updatePrayerCountdowns() {
  const now   = new Date();
  const hhmm  = now.getHours().toString().padStart(2,'0') + ':' + now.getMinutes().toString().padStart(2,'0');

  Object.entries(PRAYER_TIMES).forEach(([name, time]) => {
    const el = document.getElementById('countdown-' + name);
    if (!el) return;

    if (hhmm >= time) {
      const [h, m] = time.split(':').map(Number);
      const next   = new Date();
      next.setDate(next.getDate() + 1);
      next.setHours(h, m, 0, 0);
      const diff   = Math.round((next - now) / 60000);
      const hrs    = Math.floor(diff / 60);
      const mins   = diff % 60;
      el.textContent = `Demain dans ${hrs}h${mins.toString().padStart(2,'0')}`;
    } else {
      const [ph, pm] = time.split(':').map(Number);
      const [nh, nm] = hhmm.split(':').map(Number);
      const diff = (ph * 60 + pm) - (nh * 60 + nm);
      const hrs  = Math.floor(diff / 60);
      const mins = diff % 60;
      el.textContent = `Dans ${hrs}h${mins.toString().padStart(2,'0')}`;
    }
  });
}

// ===== AYAHS CORAN =====
function initAyahs() {
  document.querySelectorAll('.ayah-check').forEach(btn => {
    const id = btn.dataset.ayah;
    if (state.ayahs[id]) {
      btn.classList.add('checked');
      btn.textContent = '✓';
      btn.closest('.surah-ayah').classList.add('memorized');
    }

    btn.addEventListener('click', () => {
      if (state.ayahs[id]) return;
      state.ayahs[id] = true;
      saveState(state);
      btn.classList.add('checked');
      btn.textContent = '✓';
      btn.closest('.surah-ayah').classList.add('memorized');
      addXP('ayah', id);
      showToast('Verset mémorisé ! 📖 +20 XP', 'success');
      launchConfetti(15);
    });
  });
}

// ===== JOUR SELECTOR =====
function initDaySelector() {
  const btns = document.querySelectorAll('.day-btn');
  btns.forEach(btn => {
    const day = parseInt(btn.dataset.day);
    btn.addEventListener('click', () => {
      state.currentDay = day;
      saveState(state);
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Afficher/masquer les blocs selon le jour
      document.querySelectorAll('.day-content').forEach(div => {
        div.style.display = parseInt(div.dataset.day) === day ? 'block' : 'none';
      });
    });

    if (day === state.currentDay) {
      btn.classList.add('active');
    }
  });

  // Afficher le jour actuel
  document.querySelectorAll('.day-content').forEach(div => {
    div.style.display = parseInt(div.dataset.day) === state.currentDay ? 'block' : 'none';
  });
}

// ===== TOAST NOTIFICATIONS =====
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => toast.remove(), 3200);
}

// ===== CONFETTI =====
function launchConfetti(count = 40) {
  const colors = ['#ffdc00','#2ecc40','#0074d9','#ff851b','#ff4136','#7fdbff','#b10dc9'];
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.cssText = `
        left: ${Math.random() * 100}vw;
        top: -20px;
        background: ${colors[Math.floor(Math.random() * colors.length)]};
        width: ${6 + Math.random() * 10}px;
        height: ${6 + Math.random() * 10}px;
        animation-duration: ${1.5 + Math.random() * 1.5}s;
        animation-delay: ${Math.random() * 0.5}s;
      `;
      document.body.appendChild(piece);
      setTimeout(() => piece.remove(), 3000);
    }, i * 30);
  }
}

// ===== SCORES & BONUS ADAPTATIF (Anglais/Catalan) =====
function saveQuizScore(lessonId, score, total) {
  const scores = JSON.parse(localStorage.getItem('aziz-scores') || '{}');
  scores[lessonId] = { score, total, date: new Date().toISOString() };
  localStorage.setItem('aziz-scores', JSON.stringify(scores));
  checkUnlockBonus(lessonId, score, total);
}

function checkUnlockBonus(lessonId, score, total) {
  if (total > 0 && score / total >= 0.8) {
    const unlocked = JSON.parse(localStorage.getItem('aziz-unlocked') || '{}');
    if (!unlocked[lessonId + '-bonus']) {
      unlocked[lessonId + '-bonus'] = true;
      localStorage.setItem('aziz-unlocked', JSON.stringify(unlocked));
      showToast('🔓 Niveau Bonus débloqué !', 'success');
    }
    if (typeof refreshBonusBadges === 'function') refreshBonusBadges();
  }
}

// ===== WEB SPEECH (Anglais/Catalan uniquement, fallback silencieux) =====
function speakWord(text, lang) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = 0.85;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

// ===== LESSON COMPLETE TRACKER =====
function trackLessonOpen(lessonId) {
  // On donne l'XP une seule fois
  if (!state.checked['lesson_' + lessonId]) {
    state.checked['lesson_' + lessonId] = true;
    saveState(state);
    addXP('lesson', lessonId);
    showToast('Leçon ouverte ! 📚 +25 XP', 'info');
  }
}

// ===== INIT GÉNÉRAL =====
document.addEventListener('DOMContentLoaded', () => {
  // Tabs
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // Afficher le premier tab par défaut
  const firstTab = document.querySelector('.nav-tab');
  if (firstTab) switchTab(firstTab.dataset.tab);

  initActivities();
  initLessons();
  initQuiz();
  initPrayers();
  initAyahs();
  initDaySelector();
  updateXPDisplay();
  updateGlobalProgress();

  // Lesson XP tracking
  document.querySelectorAll('.lesson-card').forEach(card => {
    const header = card.querySelector('.lesson-header');
    const lessonId = card.dataset.lesson;
    if (header && lessonId) {
      header.addEventListener('click', () => trackLessonOpen(lessonId));
    }
  });

  // Welcome toast
  setTimeout(() => showToast('Bienvenue Aziz ! 🎮 Let\'s go !', 'star'), 800);
});
