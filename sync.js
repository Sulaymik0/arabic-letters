// Прогресс в аккаунте Claude: работает только на опубликованной странице.
// При открытии файлом с диска window.claude нет, и остаётся одна localStorage.
const SYNC_KEY = "arabic-letters-sync";
const SYNC_RETRY = 5000;

// base — отметка последней версии, общей с аккаунтом; changedAt — когда менялись
// несохранённые ответы, 0 — всё сохранено.
let sync = loadSync();
let cloudDoc = null;
let cloudReady = false;
let isWriting = false;
let changes = 0;

function loadSync() {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(SYNC_KEY));
  } catch (error) {
    // Нет доступа к памяти или она испорчена: считаем, что ничего не сохранено.
  }
  return { base: toCount(raw?.base), changedAt: toCount(raw?.changedAt) };
}

function storeSync() {
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify(sync));
  } catch (error) {
    // Без localStorage прогресс всё равно хранится в аккаунте.
  }
}

async function pushProgress() {
  if (!cloudReady || isWriting) return;
  isWriting = true;
  while (sync.changedAt) {
    const saved = changes;
    const savedAt = Math.max(Date.now(), sync.base + 1);
    try {
      await cloudDoc.set({ progress: JSON.parse(JSON.stringify(progress)), savedAt });
    } catch (error) {
      // Гостю страницы писать в неё нельзя: его прогресс остаётся в браузере.
      if (error?.code === "unavailable") setTimeout(pushProgress, SYNC_RETRY);
      else cloudReady = false;
      break;
    }
    sync.base = savedAt;
    if (saved === changes) sync.changedAt = 0;
    storeSync();
  }
  isWriting = false;
}

function refreshScreen() {
  if (mode === "progress") openStats();
  if (mode === "quiz" && quizView === "lessons") openLessons();
  if (mode === "words" && wordsView === "cards") openWords();
}

function receiveProgress(snapshot) {
  if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
  cloudReady = true;
  if (isWriting) return;
  const remote = snapshot.exists ? snapshot.data() : null;
  const isNew = remote && toCount(remote.savedAt) !== sync.base;
  // Ответы без связи берём, только если это устройство уже знало прежний прогресс:
  // иначе пустая память телефона стёрла бы сохранённое.
  const keepLocal = sync.changedAt && sync.base && sync.changedAt > toCount(remote?.savedAt);
  if (isNew && !keepLocal) {
    progress = cleanProgress(remote.progress);
    storeProgress();
    sync = { base: toCount(remote.savedAt), changedAt: 0 };
    storeSync();
  }
  refreshScreen();
  pushProgress();
}

async function connectCloud() {
  try {
    const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
    const id = await user?.id();
    if (!db || !id) return;
    const slow = setTimeout(() => showNotice("Сохранённый прогресс пока не загрузился. Проверьте интернет."), 10000);
    cloudDoc = db.doc(`data/users/${id}/progress`);
    cloudDoc.onSnapshot((snapshot) => {
      if (!snapshot.metadata.fromCache) clearTimeout(slow);
      receiveProgress(snapshot);
    }, () => { cloudReady = false; });
  } catch (error) {
    cloudReady = false;
  }
}

onProgressSaved = () => {
  changes += 1;
  sync.changedAt = Date.now();
  storeSync();
  pushProgress();
};
if (window.claude?.use) connectCloud();
