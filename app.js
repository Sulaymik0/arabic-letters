const TATWEEL = "ـ";
const SWIPE_MIN = 50;

const $ = (id) => document.getElementById(id);
const TABS = ["cards", "quiz", "words", "progress"];
const card = $("card");
let index = 0;
let mode = "cards";

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeArabic(text, className) {
  const element = make("span", className, text);
  element.lang = "ar";
  element.dir = "rtl";
  return element;
}

// Показывает один экран и отмечает вкладку, к которой он относится.
function showScreen(id, tab) {
  mode = tab;
  document.querySelectorAll(".screen").forEach((screen) => { screen.hidden = screen.id !== id; });
  TABS.forEach((name) => $(`mode-${name}`).setAttribute("aria-pressed", String(name === tab)));
  window.scrollTo(0, 0);
}

function setProgress(done, total, text) {
  $("progress-row").hidden = false;
  $("counter").textContent = text;
  $("bar").style.width = `${(done / total) * 100}%`;
}

function hideProgress() {
  $("progress-row").hidden = true;
}

// --- Карточки ---

function getForms({ letter, joinsNext }) {
  if (!joinsNext) {
    return [
      ["отдельный", letter],
      ["конечный", TATWEEL + letter],
    ];
  }
  return [
    ["начальный", letter + TATWEEL],
    ["срединный", TATWEEL + letter + TATWEEL],
    ["конечный", TATWEEL + letter],
  ];
}

function createForm([label, text]) {
  const form = make("span", "form");
  form.append(makeArabic(text), make("span", "form-label", label));
  return form;
}

function openCards() {
  showScreen("cards-screen", "cards");
  setProgress(index + 1, LETTERS.length, `${index + 1} из ${LETTERS.length}`);
}

function renderCard() {
  const item = LETTERS[index];
  card.setAttribute("aria-expanded", "false");
  $("letter").textContent = item.letter;
  $("name").textContent = item.name;
  $("forms").replaceChildren(...getForms(item).map(createForm));
  $("prev").disabled = index === 0;
  $("next").disabled = index === LETTERS.length - 1;
}

function go(step) {
  const target = index + step;
  if (target < 0 || target >= LETTERS.length) return;
  index = target;
  stopSound();
  renderCard();
  openCards();
}

// Нажатие открывает и закрывает карточку, свайп влево — следующая, вправо — предыдущая.
function makeSwipeCard(element, move) {
  let start = null;
  let swiped = false;

  element.addEventListener("pointerdown", (event) => {
    start = { x: event.clientX, y: event.clientY };
    swiped = false;
  });
  element.addEventListener("pointercancel", () => { start = null; });
  element.addEventListener("pointerup", (event) => {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy)) return;
    swiped = true;
    move(dx < 0 ? 1 : -1);
  });
  element.addEventListener("click", (event) => {
    // После свайпа браузер может прислать click — карточку он открывать не должен.
    // У нажатия с клавиатуры detail === 0, его не пропускаем.
    if (swiped && event.detail !== 0) {
      swiped = false;
      return;
    }
    const open = element.getAttribute("aria-expanded") === "true";
    element.setAttribute("aria-expanded", String(!open));
  });
}

makeSwipeCard(card, go);
$("prev").addEventListener("click", () => go(-1));
$("next").addEventListener("click", () => go(1));
$("mode-cards").addEventListener("click", openCards);

document.addEventListener("keydown", (event) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step) return;
  if (mode === "cards") go(step);
  if (mode === "words") goWord(step);
});

renderCard();
openCards();
