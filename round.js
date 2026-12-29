// Очередь вопросов. Буква с ошибкой возвращается, когда между показами
// прошло от 2 до 4 других вопросов.
const GAP_MIN = 2;
const GAP_MAX = 4;

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// kind: "lesson", "random", "mistakes" или "hard".
// pool — буквы, которыми можно заполнить промежуток до возвращения (не меньше четырёх).
function createRound(kind, letters, pool, lesson = 0) {
  const round = { kind, lesson, pool, queue: [...letters], returning: [], current: null, asked: 0, right: 0, mistakes: [] };
  nextQuestion(round);
  return round;
}

function nextQuestion(round) {
  const { queue, returning, current } = round;
  const now = round.asked;
  if (queue.length === 0 && returning.length === 0) {
    round.current = null;
    return;
  }

  // Первой возвращается буква, которая ждёт дольше: так никто не ждёт больше четырёх вопросов.
  const ready = returning.find((entry) => entry.from <= now);
  const isTime = returning.some((entry) => entry.at <= now);
  const isFree = (item) => item !== current && !returning.some((entry) => entry.item === item);
  const queued = queue.findIndex(isFree);

  if (ready && (isTime || queued === -1)) {
    returning.splice(returning.indexOf(ready), 1);
    round.current = ready.item;
  } else if (queued !== -1) {
    [round.current] = queue.splice(queued, 1);
  } else {
    [round.current] = shuffle(round.pool.filter(isFree));
  }
}

// Записывает ответ и, если нужно, назначает букве возвращение.
// record — куда записать ответ: по умолчанию в прогресс буквы.
function answerQuestion(round, chosen, record = recordAnswer) {
  const item = round.current;
  const isRight = chosen === item;
  record(item, isRight);

  if (isRight) round.right += 1;
  else if (!round.mistakes.some((mistake) => mistake.item === item)) round.mistakes.push({ item, chosen });

  if (!isRight || (round.kind === "hard" && isHard(item))) {
    const gap = GAP_MIN + Math.floor(Math.random() * (GAP_MAX - GAP_MIN + 1));
    round.queue = round.queue.filter((other) => other !== item);
    round.returning.push({ item, from: round.asked + GAP_MIN + 1, at: round.asked + gap + 1 });
  }
  round.asked += 1;
  return isRight;
}

function questionsLeft(round) {
  return round.queue.length + round.returning.length;
}
