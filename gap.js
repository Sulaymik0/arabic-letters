// Упражнение «Пропущенная буква»: слово без одной буквы и четыре варианта.
// Слово с ошибкой возвращается по тем же правилам, что и буквы в уроках (round.js).
const GAP_ROUND_SIZE = 10;
// Невидимый знак: соседняя буква остаётся в соединённом виде рядом с пропуском.
const JOINER = "\u200D";

let gapRound = null;

function findLetter(char) {
  return LETTERS.find(({ letter }) => letter === char);
}

// Пропустить можно только одну из 28 букв: أ, ة, ى и ء в карточках нет.
function createGap(word) {
  const places = [...word.word].map((char, place) => ({ word, place, missing: findLetter(char) }));
  return shuffle(places.filter(({ missing }) => missing))[0];
}

function createGapWord({ word, place, missing }) {
  const chars = [...word.word];
  const before = chars.slice(0, place).join("");
  const after = chars.slice(place + 1).join("");
  const joinsGap = findLetter(chars[place - 1])?.joinsNext;
  const joinsAfter = missing.joinsNext && after && !after.startsWith("ء");

  const gap = make("span", "gap");
  gap.setAttribute("role", "img");
  gap.setAttribute("aria-label", "пропущенная буква");
  return [before + (joinsGap ? JOINER : ""), gap, (joinsAfter ? JOINER : "") + after];
}

function startGap(questions, pool) {
  gapRound = createRound("gap", questions, pool);
  renderGap();
  openGap();
}

function startGapWords() {
  const questions = shuffle(WORDS).map(createGap);
  startGap(questions.slice(0, GAP_ROUND_SIZE), questions);
}

function retryGap() {
  startGap(shuffle(gapRound.mistakes.map(({ item }) => item)), gapRound.pool);
}

function openGap() {
  wordsView = "gap";
  showScreen("gap-screen", "words");
  showGapProgress();
}

function showGapProgress() {
  const isAnswered = $("gap-screen").classList.contains("answered");
  const number = isAnswered ? gapRound.asked : gapRound.asked + 1;
  const total = number + questionsLeft(gapRound);
  setProgress(number, total, `${number} из ${total}`);
}

function renderGap() {
  const item = gapRound.current;
  $("gap-screen").classList.remove("answered");
  $("gap-word").replaceChildren(...createGapWord(item));
  $("gap-reading").textContent = item.word.reading;
  $("gap-translation").textContent = item.word.translation;
  $("gap-options").replaceChildren(...shuffle([item.missing, ...chooseWrong(item.missing)]).map(createGapOption));
  $("gap-status").textContent = "";
  $("gap-next").disabled = true;
  $("gap-next").textContent = "Дальше";
}

function createGapOption(option) {
  const button = make("button", "option gap-option");
  button.type = "button";
  button.dataset.name = option.name;
  button.append(makeArabic(option.letter), make("span", "option-note"));
  button.addEventListener("click", () => answerGap(option, button));
  return button;
}

function answerGap(chosen, chosenButton) {
  const item = gapRound.current;
  const { word, missing } = item;
  const buttons = [...$("gap-options").children];
  const isRight = answerQuestion(gapRound, chosen === missing ? item : chosen, recordDay);

  buttons.forEach((button) => { button.disabled = true; });
  mark(buttons.find((button) => button.dataset.name === missing.name), "right", `${isRight ? "Верно" : "Правильно"}: ${missing.name}`);
  if (!isRight) mark(chosenButton, "wrong", `Ваш ответ: ${chosen.name}`);

  $("gap-word").textContent = word.word;
  $("gap-screen").classList.add("answered");
  $("gap-status").textContent = isRight ? "Верно" : `Правильный ответ: ${missing.name}`;
  $("gap-next").disabled = false;
  if (questionsLeft(gapRound) === 0) $("gap-next").textContent = "Результат";
  $("gap-next").focus();
  showGapProgress();
}

function nextGap() {
  stopSound();
  nextQuestion(gapRound);
  if (gapRound.current) {
    renderGap();
    showGapProgress();
    return;
  }
  finishGap();
}

function createGapRow({ item: { word, missing }, chosen }) {
  const row = make("li");
  const label = make("span");
  label.append(make("strong", "", word.translation), make("small", "", `пропущена ${missing.name}, вы выбрали: ${chosen.name}`));
  row.append(makeArabic(word.word, "gap-row-word"), label);
  return row;
}

function finishGap() {
  const { right, asked, mistakes } = gapRound;
  $("gap-score").textContent = `Верно ${right} из ${asked}`;
  $("gap-mistakes-title").textContent = mistakes.length ? "Стоит повторить:" : "Ошибок нет";
  $("gap-mistakes").replaceChildren(...mistakes.map(createGapRow));
  $("gap-retry").hidden = mistakes.length === 0;
  openGapResult();
  $("gap-score").focus();
}

function openGapResult() {
  wordsView = "gap-result";
  showScreen("gap-result-screen", "words");
  hideProgress();
}

$("open-gap").addEventListener("click", startGapWords);
$("gap-next").addEventListener("click", nextGap);
$("gap-exit").addEventListener("click", openWords);
$("gap-retry").addEventListener("click", retryGap);
$("gap-again").addEventListener("click", startGapWords);
$("gap-back").addEventListener("click", openWords);
$("mode-words").addEventListener("click", () => {
  // Как в «Проверке»: повторное нажатие на вкладку не обрывает вопросы.
  if (wordsView === "gap") openGap();
  else if (wordsView === "gap-result" && mode !== "words") openGapResult();
  else openWords();
});
