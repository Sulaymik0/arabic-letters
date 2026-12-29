function openStats() {
  const hard = LETTERS.filter(isHard);
  $("stat-learned").textContent = `${LETTERS.filter(isLearned).length} из ${LETTERS.length}`;
  $("stat-hard").textContent = hard.length;
  $("stat-days").textContent = currentDays();
  $("stats-hard-title").textContent = hard.length ? "Трудные буквы" : "Трудных букв нет";
  $("stats-hard-list").replaceChildren(...hard.map(createHardRow));
  $("stats-hard").hidden = hard.length === 0;
  $("save-warning").hidden = canSave || cloudReady;
  showScreen("stats-screen", "progress");
  hideProgress();
}

function startOver() {
  resetProgress();
  round = null;
  quizView = "lessons";
  lessonNumber = 1;
  index = 0;
  wordIndex = 0;
  wordsView = "cards";
  renderCard();
  renderWord();
  openStats();
}

$("mode-progress").addEventListener("click", openStats);
$("stats-hard").addEventListener("click", openHard);
$("reset").addEventListener("click", () => $("reset-dialog").showModal());
$("reset-cancel").addEventListener("click", () => $("reset-dialog").close());
$("reset-confirm").addEventListener("click", () => {
  $("reset-dialog").close();
  startOver();
});

// Приложение открыто в двух вкладках: берём то, что сохранила другая.
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  progress = loadProgress();
  if (mode === "progress") openStats();
});

// Вернулись в приложение, возможно, уже на другой день: обновляем счёт дней.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && mode === "progress") openStats();
});
