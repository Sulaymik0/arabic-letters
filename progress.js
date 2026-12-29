// Прогресс ученика: хранится в localStorage, испорченные поля заменяются нулевыми.
const STORAGE_KEY = "arabic-letters-progress";
const LEARNED_STREAK = 3;
const LESSON_COUNT = Math.ceil(LETTERS.length / LESSON_SIZE);

let canSave = true;
let progress = loadProgress();
let onProgressSaved = () => {}; // подключает sync.js

function toCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

// Собирает прогресс из чего угодно: берёт только годные поля.
function cleanProgress(raw) {
  const letters = {};
  LETTERS.forEach(({ letter }) => {
    const saved = raw?.letters?.[letter];
    letters[letter] = { errors: toCount(saved?.errors), streak: toCount(saved?.streak) };
  });
  const hasDay = dayNumber(raw?.lastDay) !== null;
  return {
    letters,
    lessonsDone: Math.min(toCount(raw?.lessonsDone), LESSON_COUNT),
    lastDay: hasDay ? raw.lastDay : "",
    days: hasDay ? toCount(raw.days) : 0,
  };
}

function loadProgress() {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (error) {
    // Испорченный JSON или закрытое хранилище: начинаем с чистого прогресса.
  }
  return cleanProgress(raw);
}

function storeProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    canSave = true;
  } catch (error) {
    canSave = false;
  }
}

function saveProgress() {
  storeProgress();
  onProgressSaved();
}

function resetProgress() {
  progress = cleanProgress(null);
  saveProgress();
}

// --- Буквы ---

function isLearned({ letter }) {
  return progress.letters[letter].streak >= LEARNED_STREAK;
}

function isHard({ letter }) {
  const { errors, streak } = progress.letters[letter];
  return errors > 0 && streak < LEARNED_STREAK;
}

function recordAnswer({ letter }, isRight) {
  const saved = progress.letters[letter];
  if (isRight) {
    saved.streak += 1;
  } else {
    saved.errors += 1;
    saved.streak = 0;
  }
  markDay();
  saveProgress();
}

// --- Дни подряд, по часам телефона ---

function localDay(date) {
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Порядковый номер дня. Date.UTC здесь только считает дни между датами,
// сама дата уже взята по местному времени.
function dayNumber(day) {
  const match = /^(\d{4})-(\d\d)-(\d\d)$/.exec(typeof day === "string" ? day : "");
  if (!match) return null;
  const [, year, month, date] = match.map(Number);
  const time = new Date(Date.UTC(year, month - 1, date));
  const isReal = time.getUTCMonth() === month - 1 && time.getUTCDate() === date;
  return isReal ? time.getTime() / 86400000 : null;
}

function daysSinceLast(now) {
  const last = dayNumber(progress.lastDay);
  return last === null ? Infinity : dayNumber(localDay(now)) - last;
}

function markDay(now = new Date()) {
  const passed = daysSinceLast(now);
  // -1 бывает при перелёте на запад: день уже засчитан.
  if (passed === 0 || passed === -1) return;
  progress.days = passed === 1 ? progress.days + 1 : 1;
  progress.lastDay = localDay(now);
}

// Упражнение со словами засчитывает только день, счёт букв оно не меняет.
function recordDay() {
  const { lastDay } = progress;
  markDay();
  if (progress.lastDay !== lastDay) saveProgress();
}

function currentDays(now = new Date()) {
  const passed = daysSinceLast(now);
  return passed >= -1 && passed <= 1 ? progress.days : 0;
}
