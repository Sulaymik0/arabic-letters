// Буквы и слова записаны в папке sounds, путь к файлу указан в data.js.
const player = new Audio();
let noticeTimer = 0;

function showNotice(text) {
  clearTimeout(noticeTimer);
  $("notice").textContent = text;
  noticeTimer = setTimeout(() => { $("notice").textContent = ""; }, 6000);
}

async function playSound(file) {
  showNotice("");
  player.src = file;
  try {
    await player.play();
  } catch (error) {
    // AbortError — просто нажали ещё раз, пока звук загружался.
    if (error.name !== "AbortError") {
      showNotice("Звук не открылся. Проверьте интернет, а на компьютере — папку sounds рядом с index.html.");
    }
  }
}

// Другая карточка, вопрос или вкладка: прошлый звук больше не нужен.
function stopSound() {
  player.pause();
}

function playLetter(letter) {
  playSound(LETTERS.find((item) => item.letter === letter).sound);
}

[...TABS.map((name) => `mode-${name}`), "quiz-exit", "gap-exit", "start-lesson", "lesson-back"].forEach((id) => $(id).addEventListener("click", stopSound));
$("card-sound").addEventListener("click", () => playLetter($("letter").textContent));
$("quiz-sound").addEventListener("click", () => playLetter($("quiz-letter").textContent));
$("gap-sound").addEventListener("click", () => playSound(gapRound.current.word.sound));
$("word-sound").addEventListener("click", () => playSound(WORDS[wordIndex].sound));
