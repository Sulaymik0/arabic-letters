const ROUND_SIZE = 10;
const HARD_ROUND_SIZE = 5;
const OPTION_COUNT = 4;
const SIMILAR_OPTIONS = 2;

let round = null;
let quizView = "lessons"; // lessons, lesson, hard, quiz или result
let lessonNumber = 1;

const QUIZ_VIEWS = { lessons: openLessons, lesson: openLesson, hard: openHard, quiz: openQuestion, result: openResult };

function lessonLetters(number) {
  return LETTERS.slice((number - 1) * LESSON_SIZE, number * LESSON_SIZE);
}

// --- Уроки ---

function openLessons() {
  quizView = "lessons";
  round = null;
  $("lessons").replaceChildren(...Array.from({ length: LESSON_COUNT }, (_, i) => createLessonRow(i + 1)));
  const hardCount = LETTERS.filter(isHard).length;
  $("open-hard").textContent = `Повторить трудные: ${hardCount}`;
  $("open-hard").disabled = hardCount === 0;
  showScreen("lessons-screen", "quiz");
  hideProgress();
}

function createLessonRow(number) {
  const isDone = number <= progress.lessonsDone;
  const isOpen = number <= progress.lessonsDone + 1;
  const row = make("button", "lesson-row");
  row.type = "button";
  row.disabled = !isOpen;

  const title = make("span", "lesson-title", `Урок ${number}`);
  title.append(make("small", "", isDone ? "пройден" : isOpen ? "открыт" : "закрыт"));
  const letters = makeArabic("", "lesson-letters");
  letters.append(...lessonLetters(number).map(({ letter }) => make("span", "", letter)));

  row.append(title, letters);
  row.addEventListener("click", () => {
    lessonNumber = number;
    openLesson();
  });
  return row;
}

function openLesson() {
  quizView = "lesson";
  $("lesson-heading").textContent = `Урок ${lessonNumber}`;
  $("lesson-tiles").replaceChildren(...lessonLetters(lessonNumber).map((item) => {
    const tile = make("button", "tile");
    tile.type = "button";
    tile.append(makeArabic(item.letter), make("span", "tile-name", item.name));
    tile.addEventListener("click", () => playLetter(item.letter));
    return tile;
  }));
  showScreen("lesson-screen", "quiz");
  hideProgress();
}

// --- Трудные ---

function createHardRow(item) {
  const { errors, streak } = progress.letters[item.letter];
  return createLetterRow(item, `ошибок: ${errors}, верно подряд: ${streak} из ${LEARNED_STREAK}`);
}

function openHard() {
  quizView = "hard";
  const hard = LETTERS.filter(isHard);
  $("hard-note").textContent = hard.length
    ? "Буква уйдёт отсюда после трёх верных ответов подряд."
    : "Трудных букв нет.";
  $("hard-list").replaceChildren(...hard.map(createHardRow));
  $("start-hard").disabled = hard.length === 0;
  showScreen("hard-screen", "quiz");
  hideProgress();
}

// --- Вопросы ---

function startRound(kind, letters, pool, lesson) {
  round = createRound(kind, letters, pool, lesson);
  round.goal = hardAnswersLeft();
  renderQuestion();
  openQuestion();
}

function startLesson() {
  const letters = lessonLetters(lessonNumber);
  startRound("lesson", [...shuffle(letters), ...shuffle(letters)], letters, lessonNumber);
}

function startRandom() {
  startRound("random", shuffle(LETTERS).slice(0, ROUND_SIZE), LETTERS);
}

function startMistakes() {
  startRound("mistakes", shuffle(round.mistakes.map(({ item }) => item)), round.pool);
}

function startHard() {
  // Промежутки заполняем уже знакомыми буквами, а если их мало — первыми по алфавиту.
  const known = LETTERS.filter(({ letter }) => progress.letters[letter].errors + progress.letters[letter].streak > 0);
  const pool = [...new Set([...known, ...LETTERS.slice(0, OPTION_COUNT)])];
  startRound("hard", shuffle(LETTERS.filter(isHard)).slice(0, HARD_ROUND_SIZE), pool);
}

function hardAnswersLeft() {
  const waiting = new Set([round.current, ...round.queue, ...round.returning.map(({ item }) => item)]);
  return [...waiting]
    .filter((item) => item && isHard(item))
    .reduce((sum, { letter }) => sum + LEARNED_STREAK - progress.letters[letter].streak, 0);
}

function openQuestion() {
  quizView = "quiz";
  showScreen("quiz-screen", "quiz");
  showRoundProgress();
}

function showRoundProgress() {
  const isAnswered = $("quiz-screen").classList.contains("answered");
  const number = isAnswered ? round.asked : round.asked + 1;
  if (round.kind === "hard") {
    // Число вопросов заранее неизвестно, поэтому полоска показывает путь к трём верным подряд.
    const left = hardAnswersLeft();
    round.goal = Math.max(round.goal, left);
    setProgress(round.goal - left, round.goal, `Вопрос ${number}`);
    return;
  }
  const total = number + questionsLeft(round);
  setProgress(number, total, `${number} из ${total}`);
}

// До двух неверных вариантов — похожие буквы, остальные случайные.
function chooseWrong(item) {
  const isSimilar = (other) => SIMILAR_LETTERS.some((group) => group.includes(item.letter) && group.includes(other.letter));
  const others = shuffle(LETTERS.filter((other) => other !== item));
  const similar = others.filter(isSimilar).slice(0, SIMILAR_OPTIONS);
  const rest = others.filter((other) => !similar.includes(other));
  return [...similar, ...rest].slice(0, OPTION_COUNT - 1);
}

function renderQuestion() {
  const item = round.current;
  const wrong = chooseWrong(item);

  $("quiz-screen").classList.remove("answered");
  $("quiz-letter").textContent = item.letter;
  $("quiz-forms").replaceChildren(...getForms(item).map(createForm));
  $("options").replaceChildren(...shuffle([item, ...wrong]).map(createOption));
  $("quiz-status").textContent = "";
  $("quiz-next").disabled = true;
  $("quiz-next").textContent = "Дальше";
}

function createOption(option) {
  const button = make("button", "option");
  button.type = "button";
  button.dataset.name = option.name;
  button.append(make("span", "", option.name), make("span", "option-note"));
  button.addEventListener("click", () => answer(option, button));
  return button;
}

function mark(button, className, text) {
  button.classList.add(className);
  button.querySelector(".option-note").textContent = text;
}

function answer(chosen, chosenButton) {
  const item = round.current;
  const buttons = [...$("options").children];
  const isRight = answerQuestion(round, chosen);

  buttons.forEach((button) => { button.disabled = true; });
  mark(buttons.find((button) => button.dataset.name === item.name), "right", isRight ? "Верно" : "Правильный ответ");
  if (!isRight) mark(chosenButton, "wrong", "Ваш ответ");

  $("quiz-screen").classList.add("answered");
  $("quiz-status").textContent = isRight ? "Верно" : `Правильный ответ: ${item.name}`;
  $("quiz-next").disabled = false;
  if (questionsLeft(round) === 0) $("quiz-next").textContent = "Результат";
  $("quiz-next").focus();
  showRoundProgress();
}

function next() {
  stopSound();
  nextQuestion(round);
  if (round.current) {
    renderQuestion();
    showRoundProgress();
    return;
  }
  finishRound();
}

// --- Итог ---

function createLetterRow(item, text) {
  const row = make("li");
  const label = make("span");
  label.append(make("strong", "", item.name), make("small", "", text));
  row.append(makeArabic(item.letter), label);
  return row;
}

function finishRound() {
  const { kind, lesson, mistakes, right, asked } = round;
  const isNewLesson = kind === "lesson" && lesson === progress.lessonsDone + 1;
  if (isNewLesson) {
    progress.lessonsDone = lesson;
    saveProgress();
  }

  $("score").textContent = `Верно ${right} из ${asked}`;
  $("result-note").hidden = !isNewLesson;
  $("result-note").textContent = lesson === LESSON_COUNT
    ? "Все уроки пройдены. Открыты слова!"
    : `Открыт урок ${lesson + 1}.`;
  $("congrats").hidden = kind !== "lesson";
  $("mistakes-title").textContent = mistakes.length ? "Стоит повторить:" : "Ошибок нет";
  $("mistakes").replaceChildren(...mistakes.map(({ item, chosen }) => createLetterRow(item, `вы выбрали: ${chosen.name}`)));
  $("retry").hidden = mistakes.length === 0;
  openResult();
  $(kind === "lesson" ? "congrats" : "score").focus();
}

function openResult() {
  quizView = "result";
  showScreen("result-screen", "quiz");
  hideProgress();
}

$("mode-quiz").addEventListener("click", () => {
  // Повторное нажатие на вкладку возвращает к урокам, но не обрывает вопросы.
  if (mode === "quiz" && quizView !== "quiz") openLessons();
  else QUIZ_VIEWS[quizView]();
});
$("quiz-next").addEventListener("click", next);
$("quiz-exit").addEventListener("click", openLessons);
$("start-lesson").addEventListener("click", startLesson);
$("start-random").addEventListener("click", startRandom);
$("start-hard").addEventListener("click", startHard);
$("open-hard").addEventListener("click", openHard);
$("retry").addEventListener("click", startMistakes);
["lesson-back", "hard-back", "result-back"].forEach((id) => $(id).addEventListener("click", openLessons));
