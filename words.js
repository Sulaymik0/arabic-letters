const wordCard = $("word-card");
let wordIndex = 0;
let wordsView = "cards"; // cards, gap или gap-result

function openWords() {
  wordsView = "cards";
  showScreen("words-screen", "words");
  setProgress(wordIndex + 1, WORDS.length, `${wordIndex + 1} из ${WORDS.length}`);
}

function renderWord() {
  const { word, reading, translation } = WORDS[wordIndex];
  wordCard.setAttribute("aria-expanded", "false");
  $("word").textContent = word;
  // Каждая буква в своём элементе, поэтому показана отдельным видом.
  $("word-letters").replaceChildren(...[...word].map((letter) => make("span", "", letter)));
  $("reading").textContent = reading;
  $("translation").textContent = translation;
  $("word-prev").disabled = wordIndex === 0;
  $("word-next").disabled = wordIndex === WORDS.length - 1;
}

function goWord(step) {
  const target = wordIndex + step;
  if (wordsView !== "cards" || target < 0 || target >= WORDS.length) return;
  wordIndex = target;
  stopSound();
  renderWord();
  openWords();
}

makeSwipeCard(wordCard, goWord);
$("word-prev").addEventListener("click", () => goWord(-1));
$("word-next").addEventListener("click", () => goWord(1));

renderWord();
