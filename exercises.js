"use strict";

const timing = Object.freeze({ rate: 0.5, repeats: 2, wait: 10, rest: 60 });

const exercises = [
  { id: "words", title: "단어 따라 말하기", domain: "언어", items: [
    "사과", "우산", "모자", "바다", "시계", "나무", "신발", "연필", "버스", "고양이"
  ] },
  { id: "phrases", title: "어구 따라 말하기", domain: "언어", items: [
    "따뜻한 물", "파란 하늘", "작은 가방", "새 신발", "하얀 구름",
    "동네 공원", "아침 식사", "깨끗한 수건", "좋은 날씨", "달콤한 사과"
  ] },
  { id: "complete", title: "낱말 완성하기", domain: "언어", items: [
    ["사□", "과", "툭", "쩍"], ["우□", "산", "깡", "릎"], ["연□", "필", "깡", "릎"],
    ["바□", "다", "쩍", "툭"], ["시□", "계", "걱", "깡"], ["수□", "건", "솜", "쩍"],
    ["신□", "발", "늘", "솜"], ["고양□", "이", "자", "오"], ["냉장□", "고", "미", "바"],
    ["자전□", "거", "노", "파"]
  ] },
  { id: "sudoku", title: "스도쿠", domain: "인지", items: [
    { clues: [1,0,0,4, 0,4,1,0, 2,0,4,0, 0,3,0,1],
      solution: [1,2,3,4, 3,4,1,2, 2,1,4,3, 4,3,2,1] }
  ] },
  { id: "math", title: "암산", domain: "인지", items: [
    ["2 + 3", "5", "4", "6"], ["7 − 2", "5", "9", "4"], ["4 + 4", "8", "7", "9"],
    ["9 − 3", "6", "5", "7"], ["6 + 2", "8", "6", "7"], ["8 − 4", "4", "3", "5"],
    ["3 + 6", "9", "8", "7"], ["10 − 2", "8", "6", "9"], ["5 + 6", "11", "10", "12"],
    ["12 − 5", "7", "6", "8"]
  ] },
  { id: "memory", title: "그림 기억하기", domain: "인지", items: [
    ["🍎 사과", "🍐 배", "🍌 바나나"],
    ["☂️ 우산", "🎩 모자", "🧤 장갑"],
    ["🚌 버스", "🚲 자전거", "🚗 자동차"],
    ["🐈 고양이", "🐕 강아지", "🐇 토끼"],
    ["🍇 포도", "🍓 딸기", "🍉 수박"]
  ] }
];
const defaultIds = exercises.map(({ id }) => id);

function sudokuBoards(level) {
  const size = [4, 6, 9, 9, 9][level];
  const boxWidth = [2, 3, 3, 3, 3][level];
  const boxHeight = size / boxWidth;
  const keep = [9, 23, 55, 48, 42][level];
  function countSolutions(grid, limit = 2) {
    let target = -1;
    let possible = [];
    for (let index = 0; index < grid.length; index += 1) {
      if (grid[index]) continue;
      const row = Math.floor(index / size);
      const column = index % size;
      const used = new Set();
      for (let offset = 0; offset < size; offset += 1) {
        used.add(grid[row * size + offset]);
        used.add(grid[offset * size + column]);
        const boxRow = row - row % boxHeight + Math.floor(offset / boxWidth);
        const boxColumn = column - column % boxWidth + offset % boxWidth;
        used.add(grid[boxRow * size + boxColumn]);
      }
      const available = Array.from({ length: size }, (_, n) => n + 1).filter(n => !used.has(n));
      if (!available.length) return 0;
      if (target < 0 || available.length < possible.length) {
        target = index;
        possible = available;
      }
    }
    if (target < 0) return 1;
    let total = 0;
    for (const value of possible) {
      grid[target] = value;
      total += countSolutions(grid, limit - total);
      if (total >= limit) break;
    }
    grid[target] = 0;
    return total;
  }
  return Array.from({ length: 5 }, (_, variant) => {
    const solution = Array.from({ length: size * size }, (_, index) => {
      const row = Math.floor(index / size);
      return (row * boxWidth + Math.floor(row / boxHeight) + index % size + variant) % size + 1;
    });
    const clues = [...solution];
    for (let offset = 0, left = clues.length; offset < clues.length && left > keep; offset += 1) {
      const index = (offset * (size + 1) + variant * 7) % clues.length;
      clues[index] = 0;
      if (countSolutions(clues) === 1) left -= 1;
      else clues[index] = solution[index];
    }
    return { clues, solution };
  });
}

const sudokuLevels = [0, 1, 2, 3, 4].map(sudokuBoards);
sudokuLevels[0][0] = exercises.find(({ id }) => id === "sudoku").items[0];

for (const exercise of exercises) {
  const { id, items } = exercise;
  exercise.kind = { words: "repeat", phrases: "repeat", complete: "blank",
    sudoku: "sudoku", math: "quiz", memory: "memory" }[id];
  exercise.levels = { words: ["초급", "한 음절", "두 음절", "세 음절", "긴 단어"],
    phrases: ["기초", "명사 + 명사", "꾸며주는 말 + 명사", "명사 + 동사"],
    complete: ["마지막 글자", "첫 글자", "중간 글자", "두 글자"],
    sudoku: ["4×4", "6×6", "9×9 초급", "9×9 중급", "9×9 고급"],
    math: ["두 자리", "한 자리", "세 자리", "혼합", "기존 문제"],
    memory: ["그림 4개", "그림 2개", "그림 3개", "그림 6개", "그림 1개"]
  }[id];
  exercise.makeItems = level => {
    if (id === "words") return [items, ["물", "꽃", "책", "손", "눈"],
      [...items.filter(word => word.length === 2), "수건"], ["자동차", "냉장고", "물고기", "자전거"], ["해바라기", "엘리베이터", "소방자동차"]][level];
    if (id === "phrases") return [items, ["사과 주스", "버스 정류장", "바다 사진"],
      ["빨간 사과", "따뜻한 물", "작은 가방"], ["물 마시기", "양말 신기", "창문 열기", "가방 들기", "공원 걷기"]][level];
    if (id === "complete") {
      if (!level) return items;
      const source = level === 1 ? items.map(([prompt, answer]) => prompt.replace("□", answer))
        : ["고양이", "자동차", "냉장고", "자전거", "해바라기", "물고기", "강아지", "우체국", "목도리", "선풍기"];
      return source.map(word => {
        const start = level === 1 ? 0 : 1;
        const length = level === 3 ? 2 : 1;
        return [word.slice(0, start) + "□".repeat(length) + word.slice(start + length),
          word.slice(start, start + length), ...(length === 1 ? ["툭", "쩍"] : ["툭툭", "쩍쩍"])];
      });
    }
    if (id === "math") {
      if (level === 4) return items;
      return items.map((_, index) => {
        const base = [24 + index, 4 + index % 6, 240 + index * 7, 6 + index * 19][level];
        const offset = [10, 1, 100, 1][level] + index % 4;
        const subtract = index % 2;
        const answer = subtract ? base - offset : base + offset;
        return [`${base} ${subtract ? "−" : "+"} ${offset}`, String(answer), String(answer + 1), String(answer - 1)];
      });
    }
    if (id === "memory") {
      if (level === 4) return items.map(item => [item[0], ...item]);
      const pictures = items.flat();
      const size = [4, 2, 3, 6][level];
      return items.map((_, index) => {
        const rotated = pictures.slice(index * 3).concat(pictures.slice(0, index * 3));
        return [rotated.slice(0, size).slice().reverse().join(" · "), rotated[0], ...rotated.slice(size, size + 3)];
      });
    }
    return sudokuLevels[level];
  };
}

// Each choice question stores the correct choice first. The player shuffles choices.
function training(id, title, kind, ...items) {
  return { id, title, kind, items, levels: ["기초"], makeItems: () => items };
}

function leveled(id, title, kind, stages) {
  return { id, title, kind, levels: stages.map(([label]) => label), makeItems: level => stages[level].slice(1) };
}

const operationLevels = ["기초", "초급", "중급", "고급"];
const operations = [["add", "덧셈"], ["subtract", "뺄셈"], ["multiply", "곱셈"], ["divide", "나눗셈"], ["mixed", "혼합 계산"]];

function randomNumber(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function calculation(operation, level) {
  const a = randomNumber([2, 21, 201, 201][level], [9, 89, 899, 899][level]);
  const b = randomNumber([1, 11, 101, 101][level], [9, 89, 899, 899][level]);
  const c = randomNumber(2, 9);
  let prompt, result;
  if (operation === "add") {
    prompt = level === 3 ? `${a} + ${b} + ${c}` : `${a} + ${b}`;
    result = a + b + (level === 3 ? c : 0);
  } else if (operation === "subtract") {
    const [larger, smaller] = [Math.max(a, b), Math.min(a, b)];
    prompt = level === 3 ? `(${larger} + ${c}) − ${smaller}` : `${larger} − ${smaller}`;
    result = larger - smaller + (level === 3 ? c : 0);
  } else if (operation === "multiply") {
    const factor = level < 2 ? c : level === 2 ? randomNumber(11, 39) : randomNumber(101, 199);
    const left = level === 2 ? randomNumber(21, 89) : a;
    prompt = `${left} × ${factor}`;
    result = left * factor;
  } else if (operation === "divide") {
    const divisor = level < 2 ? c : randomNumber(11, 22);
    const quotient = randomNumber([1, 5, 12, 12][level], [8, 11, 40, 40][level]);
    const remainder = level === 3 ? randomNumber(1, divisor - 1) : 0;
    prompt = `${divisor * quotient + remainder} ÷ ${divisor}${remainder ? " (몫과 나머지)" : ""}`;
    if (remainder) return [prompt, `${quotient} 나머지 ${remainder}`, `${quotient + 1} 나머지 ${remainder}`,
      `${quotient} 나머지 ${remainder - 1}`, `${quotient - 1} 나머지 ${remainder}`];
    result = quotient;
  } else {
    const factor = randomNumber(2, level === 0 ? 4 : 9);
    const offset = randomNumber(1, 9);
    prompt = level === 3 ? `(${a} + ${offset}) × ${factor} − ${c}` : `${a} + ${c} × ${factor}`;
    result = level === 3 ? (a + offset) * factor - c : a + c * factor;
  }
  return [prompt, ...[result, result + 1, result + 2, result > 0 ? result - 1 : 3].map(String)];
}

const arithmetic = operations.map(([operation, name]) => ({
  id: `arithmetic-${operation}`, title: name, kind: "quiz", levels: operationLevels,
  makeItems: (level, count = 10) => Array.from({ length: count }, () => calculation(operation, level))
}));

// Each row contains a pair of words and optional visual cues for each meaning.
const adjectivePairs = [
  ["뜨겁다", "차갑다", "♨️☕", "🧊🥛"], ["기쁘다", "슬프다", "😊", "😢"], ["크다", "작다", "🐘", "🐁"],
  ["길다", "짧다", "━━━━━━", "━━"], ["무겁다", "가볍다", "🏋️", "🪶"], ["빠르다", "느리다", "🚄", "🐌"],
  ["밝다", "어둡다", "☀️", "🌑"], ["깨끗하다", "더럽다", "plate-clean", "plate-dirty"], ["많다", "적다", "●●●●●", "●●"],
  ["높다", "낮다", "▇", "▂"]
];
const verbPairs = [
  ["열다", "닫다", "door-open", "door-closed"], ["오르다", "내려가다", "↗", "↘"],
  ["앉다", "일어서다", "sit", "stand"], ["넣다", "빼다", "put-in", "take-out"],
  ["밀다", "당기다", "push", "pull"], ["웃다", "울다", "😄", "😭"], ["켜다", "끄다", "light-on", "light-off"],
  ["입다", "벗다", "wear", "remove"], ["시작하다", "끝내다", "▶", "■"], ["들어가다", "나오다", "enter", "exit"]
];
const oppositeSentences = [
  ["차는 뜨겁지만 얼음은 차갑다.", "차갑다", "뜨겁다"],
  ["산은 높지만 이 언덕은 낮다.", "낮다", "높다"],
  ["아침에는 문을 열고 저녁에는 닫는다.", "닫는다", "연다"],
  ["출발할 때 일어서고 도착하면 앉는다.", "앉는다", "일어선다"]
];
const oppositeLevels = ["그림 · 2개 선택", "그림 · 3개 선택", "그림 · 4개 선택",
  "낱말 선택", "스스로 말하기", "직접 쓰기", "문장 속 반대말"];
const oppositeExercises = [
  ["opposite-mixed", "반대말 찾기", [...adjectivePairs, ...verbPairs]],
  ["opposite-adjective", "반대말 찾기 · 형용사", adjectivePairs],
  ["opposite-verb", "반대말 찾기 · 동사", verbPairs]
].map(([id, title, pairs]) => ({
  id, title, kind: "opposite", levels: oppositeLevels,
  makeItems: level => {
    if (level === 6) {
      const sentences = id === "opposite-adjective" ? oppositeSentences.slice(0, 2)
        : id === "opposite-verb" ? oppositeSentences.slice(2) : oppositeSentences;
      return sentences.map(([prompt, correct, target]) => ({
        prompt, target, mode: "sentence", options: [[correct], [target], ["않는다"]]
      }));
    }
    return pairs.map(([prompt, correct, picture, answerPicture], index) => ({
      prompt, picture, mode: ["picture", "picture", "picture", "word", "say", "write"][level],
      options: [[correct, answerPicture], ...Array.from({ length: Math.min(level + 1, 3) }, (_, offset) => {
        const [, label, , cue] = pairs[(index + offset + 1) % pairs.length];
        return [label, cue];
      })]
    }));
  }
}));

const menus = [
  { title: "언어 훈련", groups: [
    ["말하기", "words", "phrases",
      leveled("sentences", "문장 따라 말하기", "repeat", [
        ["두 어절", "물을 마셔요.", "버스를 타요."],
        ["세 어절", "차가운 물을 마셔요.", "아침에 공원을 걸어요."],
        ["네 어절", "아침에 차가운 물을 마셔요.", "동생과 공원에서 사진을 찍어요."],
        ["긴 문장", "오늘 아침에 동생과 공원에 가서 사진을 찍었어요."],
        ["일상 대화", "어서 오세요. 무엇을 도와드릴까요?", "따뜻한 차 한 잔 주세요. 고맙습니다."]
      ]),
      training("expand", "단계별 문장 확장", "repeat", "물", "차가운 물", "물을 마셔요.", "차가운 물을 마셔요.", "아침에 차가운 물을 마셔요."),
      training("name", "그림 이름대기", "open", ["🍎 이름을 말해 보세요.", "사로 시작해요. 사과"], ["☂️ 이름을 말해 보세요.", "우로 시작해요. 우산"]),
      training("describe", "그림 보고 문장 말하기", "open", ["🐕 🏃 어떤 일이 일어나고 있나요?", "강아지가 달려요."]),
      training("category", "범주별 단어 말하기", "open", ["과일을 두 가지 말해 보세요.", "예시: 사과, 바나나"]),
      training("opposites", "반대말·유의어 말하기", "open", ["‘크다’의 반대말을 말해 보세요.", "작다"], ["‘기쁘다’와 비슷한 말을 말해 보세요.", "즐겁다"]),
      ...oppositeExercises,
      training("respond", "질문에 대답하기", "open", ["오늘 아침에 무엇을 먹었나요?", "예시: 밥과 달걀을 먹었어요."])],
    ["듣기",
      training("listen-picture", "듣고 그림 찾기", "listen", ["사과", "🍎", "🚌", "🧤"], ["우산", "☂️", "🍇", "🐈"]),
      training("listen-action", "듣고 행동 찾기", "listen", ["물 마시기", "🥤 마시기", "🚶 걷기", "📖 읽기"]),
      training("listen-meaning", "단어·어구·문장 이해", "listen", ["빨간 사과", "🍎", "🍏", "🍌"], ["고양이가 잠을 자요.", "잠자는 고양이", "달리는 고양이", "밥 먹는 고양이"]),
      training("listen-instruction", "지시 듣고 수행하기", "listen", ["별을 먼저 누르세요.", "★", "●", "■"]),
      training("listen-story", "짧은 이야기 듣고 대답하기", "listen", ["민수는 마트에서 우유를 샀어요. 무엇을 샀나요?", "우유", "사과", "두부"])],
    ["읽기",
      training("letters", "자음·모음 익히기", "quiz", ["‘가’의 첫 자음을 고르세요.", "ㄱ", "ㄴ", "ㄷ"], ["‘나’의 모음을 고르세요.", "ㅏ", "ㅗ", "ㅜ"]),
      training("read", "글자·단어·어구·문장 읽기", "open", ...["물", "사과", "빨간 사과", "빨간 사과를 먹어요."].map(value => [value, value])),
      training("match-word", "단어와 그림 연결", "quiz", ["우산", "☂️", "🚌", "🧤"], ["고양이", "🐈", "🐇", "🐕"]),
      training("match-sentence", "문장과 그림 연결", "quiz", ["버스를 타요.", "🚌", "🚲", "🚆"]),
      training("read-meaning", "읽고 내용 이해", "quiz", ["지우가 아침에 우유를 마셨어요. 언제 마셨나요?", "아침", "점심", "저녁"])],
    ["쓰기", "complete",
      training("letter-order", "글자 순서 맞추기", "quiz", ["🍎 올바른 글자 순서를 골라 주세요.", "사 → 과", "과 → 사", "과 → 과"]),
      training("dictation", "듣고 낱말 만들기", "write-listen", ["우산", "우산"], ["가방", "가방"]),
      training("write-opposite", "반대말 쓰기", "write", ["‘크다’의 반대말", "작다"], ["‘길다’의 반대말", "짧다"]),
      training("copy", "글자 따라 쓰기", "write", ["보고 입력해 보세요. ‘물’", "물"], ["보고 입력해 보세요. ‘책’", "책"]),
      training("write-picture", "그림 보고 직접 쓰기", "write", ["🍎", "사과"], ["☂️", "우산"]),
      training("sentence-blank", "문장 빈칸 완성", "blank", ["비가 와서 □□을 써요.", "우산", "신발", "가방"]),
      training("write-sentence", "문장 쓰기", "write-open", ["아침에 한 일을 한 문장으로 적어 보세요.", "예시: 아침에 물을 마셨어요."]),
      "손가락·터치펜 손글씨"]
  ] },
  { title: "인지 훈련", groups: [
    ["기억력", "memory",
      leveled("memory-number", "숫자 기억", "memory", [
        ["2자리", ["3 8", "38", "83", "36"]],
        ["3자리", ["4 7 2", "472", "427", "742"]],
        ["4자리", ["5 2 8 1", "5281", "5218", "5821"]],
        ["5자리", ["6 3 7 2 9", "63729", "63279", "63792"]]
      ]),
      training("memory-word", "단어 기억", "memory", ["우산 · 수건", "우산", "연필", "신발"]),
      training("memory-place", "위치 기억", "memory", ["●  □  □", "왼쪽", "가운데", "오른쪽"]),
      training("memory-order", "순서 기억", "memory", ["🍎 → 🍌 → 🍇", "🍎 → 🍌 → 🍇", "🍌 → 🍎 → 🍇", "🍇 → 🍎 → 🍌"])],
    ["주의집중력",
      training("same-picture", "같은 그림 찾기", "quiz", ["🐈와 같은 그림", "🐈", "🐕", "🐇"]),
      training("different-picture", "다른 그림 찾기", "quiz", ["🍎 🍎 🍌 🍎 중 다른 그림", "🍌", "🍎"]),
      training("target-symbol", "특정 숫자·글자 찾기", "quiz", ["‘7’이 있는 줄을 고르세요.", "3 7 4", "3 1 4", "3 2 4"], ["‘가’가 있는 줄을 고르세요.", "나 가 다", "나 라 다", "나 마 다"]),
      training("same-shape", "같은 도형 찾기", "quiz", ["▲와 같은 도형", "▲", "●", "■"]),
      training("missing-part", "빠진 부분 찾기", "quiz", ["신발 한 짝만 있어요. 무엇이 더 필요한가요?", "나머지 신발", "모자", "우산"])],
    ["계산력", "math",
      training("compare", "숫자 크기 비교", "quiz", ["더 큰 수를 고르세요.", "24", "18", "13"]),
      training("operations", "사칙연산·혼합 계산", "quiz", ["13 + 8", "21", "20", "22"], ["19 − 7", "12", "11", "13"], ["4 × 3", "12", "7", "16"], ["15 ÷ 3", "5", "3", "6"], ["2 + 3 × 4", "14", "20", "10"]),
      ...arithmetic,
      leveled("money", "돈 계산·거스름돈", "quiz", [
        ["동전", ["500원 동전 2개는 얼마인가요?", "1,000원", "500원", "2,000원"]],
        ["지폐", ["1,000원 지폐 3장은 얼마인가요?", "3,000원", "2,000원", "4,000원"]],
        ["합산", ["1,000원 지폐 1장과 500원 동전 3개는 얼마인가요?", "2,500원", "1,500원", "4,000원"]],
        ["거스름돈", ["5,000원으로 3,000원 물건을 사면?", "2,000원", "3,000원", "1,000원"]]
      ])],
    ["논리적 사고 / 추론", "sudoku",
      leveled("patterns", "숫자·그림 규칙", "quiz", [
        ["색상", ["🔵 🟡 🔵 🟡 □", "🔵", "🟡", "🔴"]],
        ["도형", ["● ▲ ▲ ● ▲ □", "▲", "●", "■"]],
        ["숫자", ["2, 4, 6, □", "8", "7", "10"]],
        ["복합", ["●1 ▲2 ●3 ▲4 □", "●5", "▲5", "●4"]]
      ]),
      training("related", "공통점·관련 있는 것 찾기", "quiz", ["사과와 바나나의 공통점은?", "과일", "가구", "옷"], ["열쇠와 관련 있는 물건은?", "자물쇠", "수건", "연필"]),
      training("classify", "분류", "quiz", ["옷에 속하는 것을 고르세요.", "바지", "접시", "바나나"])],
    ["시공간 능력",
      training("shapes", "도형 맞추기", "quiz", ["변이 세 개인 도형", "▲", "■", "●"]),
      training("direction", "방향 구별", "quiz", ["오른쪽을 가리키는 화살표", "→", "←", "↑"]),
      training("position", "위치 찾기", "quiz", ["□  ●  □ — 동그라미는 어디에 있나요?", "가운데", "왼쪽", "오른쪽"]),
      training("rotation", "회전 도형", "quiz", ["↑를 오른쪽으로 90도 돌리면?", "→", "←", "↓"]),
      training("picture-puzzle", "그림 퍼즐", "puzzle", ["🌤️", "☁️", "🌳", "🏠"]),
      training("maze", "미로", "maze", ["..#.", "#.#.", "...G", ".##."])],
    ["시간·지남력",
      leveled("clock", "시계 읽기·시간 계산", "quiz", [
        ["정각", ["🕒", "3시", "6시", "9시"]],
        ["30분", ["🕟", "4시 30분", "5시 30분", "4시"]],
        ["5분", ["짧은 바늘은 2를 조금 지났고 긴 바늘은 1을 가리켜요.", "2시 5분", "2시 10분", "1시 10분"]],
        ["시간 계산", ["2시에서 한 시간 뒤는?", "3시", "1시", "4시"]]
      ]),
      training("calendar", "날짜·요일·달력·계절", "quiz", ["화요일 다음 날은?", "수요일", "월요일", "목요일"], ["4월 다음 달은?", "5월", "3월", "6월"], ["봄 다음 계절은?", "여름", "겨울", "가을"]),
      { ...training("today-date", "오늘 날짜", "open", ["오늘은 몇 월 며칠인가요?", ""]), makeItems: () => [
        ["오늘은 몇 월 며칠인가요?", new Intl.DateTimeFormat("ko-KR", { dateStyle: "full" }).format(new Date())]
      ] },
      training("current-place", "현재 장소 말하기", "open", ["지금 어디에 있나요?", "주변을 살펴보고 장소를 말해 보세요."])],
    ["계획·순서 / 집행 기능",
      training("sort-sequence", "숫자·그림 순서 배열", "quiz", ["작은 수부터 바르게 배열한 것은?", "2 → 5 → 8", "5 → 2 → 8", "8 → 5 → 2"], ["꽃이 피는 순서는?", "🌰 → 🌱 → 🌷", "🌷 → 🌱 → 🌰", "🌱 → 🌷 → 🌰"]),
      training("daily-order", "일상 행동 순서·하루 일정", "quiz", ["손을 씻는 순서는?", "적시기 → 비누칠 → 헹구기", "비누칠 → 헹구기 → 적시기", "헹구기 → 적시기 → 비누칠"],
        ["오전 9시 병원, 오후 1시 점심. 먼저 할 일은?", "병원 가기", "점심 먹기"]),
      training("prepare", "필요한 물건 선택·조건별 분류", "quiz", ["비가 올 때 필요한 물건은?", "우산", "선풍기", "수저"], ["냉장 보관할 것을 골라 주세요.", "우유", "신문", "수건"])],
    ["상황 판단 / 문제 해결",
      training("situations", "적절한 행동·위험 구별", "quiz", ["보행 신호가 빨간불이에요. 어떻게 할까요?", "기다려요.", "바로 건너요.", "뛰어가요."], ["바닥에 물이 쏟아졌어요.", "미끄러지지 않게 닦아요.", "그 위에서 뛰어요.", "그대로 두고 뛰어가요."]),
      training("purpose", "일상 문제 해결·물건 용도·원인과 결과", "quiz", ["글씨를 쓸 때 쓰는 물건은?", "연필", "우산", "접시"], ["방이 어두워요. 어떻게 할까요?", "불을 켜요.", "창문을 닫아요.", "신발을 신어요."], ["얼음을 따뜻한 곳에 두면?", "녹아요.", "커져요.", "얼어요."])]
  ] },
  { title: "생활 대화", groups: [
    ["상황별 말하기", ...[
      ["greeting", "인사", "이웃을 만났어요.", "안녕하세요."],
      ["family", "가정", "가족에게 물을 부탁해요.", "물 한 잔 주세요."],
      ["hospital", "병원", "접수처에서 예약을 확인해요.", "진료 예약을 확인해 주세요."],
      ["therapy", "재활치료", "잠깐 쉬고 싶어요.", "잠깐 쉬어도 될까요?"],
      ["cafe", "카페·식당", "카페에서 주문해요.", "따뜻한 차 한 잔 주세요."],
      ["shop", "마트·장보기", "우유가 어디 있는지 물어봐요.", "우유는 어디에 있나요?"],
      ["transit", "외출·교통", "버스가 역에 가는지 물어봐요.", "이 버스가 역에 가나요?"],
      ["feeling", "감정", "오늘 기분을 말해요.", "오늘 기분이 좋아요."],
      ["health", "통증·건강 표현", "아픈 곳을 말해요.", "오른쪽 무릎이 아파요."],
      ["help", "도움 요청", "문 열기가 어려워요.", "문 여는 것을 도와주세요."]
    ].map(([id, title, prompt, example]) => training(id, title, "open", [prompt, example]))]
  ] }
];

for (const { title, groups } of menus) {
  for (const [, ...entries] of groups) {
    for (const entry of entries) {
      if (typeof entry === "object") exercises.push({ ...entry, domain: title });
    }
  }
}

const reviewGroups = [
  ["wrong", "틀린 문제"], ["hint", "힌트 사용 문제"], ["hard", "어려웠던 낱말"],
  ["favorite", "즐겨찾기"], ["assigned", "보호자 지정 문제"]
];

// Add one natural expression per separator. Array positions match the existing levels.
const repetitionAdditions = {
  words: [
    "컵|숟가락|젓가락|접시|그릇|냄비|수저|물병|행주|비누|치약|칫솔|거울|베개|이불|수건|양말|안경|가방|지갑|열쇠|현관|창문|의자|식탁|달력|신문|전화|약국|병원|은행|시장|공원|감자|당근|두부|우유|국수|계란|포도",
    "밥|국|차|빵|떡|김|쌀|콩|밤|귤|배|잣|꿀|손|발|팔|입|코|귀|목|등|허리|빗|옷|컵|병|칼|솥|문|방|집|길|창|벽|책|펜|돈|약|표|역|층|꽃|숲|산|강|섬|별|달|해|비|눈".split("|").filter(word => word.length === 1).join("|"),
    "수건|컵받침|비누|치약|칫솔|거울|이불|베개|양말|안경|가방|지갑|열쇠|현관|창문|의자|식탁|달력|신문|전화|약국|병원|은행|시장|공원|감자|당근|두부|우유|국수|계란|포도|오이|버섯|소금|설탕|물병|냄비|접시|그릇|행주|우편|상자|봉투|택배|교통|정류|동전|지폐|매표|계단|단추|장갑|셔츠|바지|외투|수저|농구|상추|배추|대파".split("|").filter(word => word.length === 2).join("|"),
    "숟가락|젓가락|냉장고|세탁기|청소기|선풍기|우체국|자전거|계산기|안내문|영수증|손수건|휴대폰|신호등|횡단로|안마기|전화기|수납장|서랍장|손잡이|양배추|토마토|바나나|도마뱀|강아지|고양이|물고기|도서관|편의점|우편함|재활실|보호자|정류장|운동화|손목띠|쓰레기|물티슈|사이다|비빔밥|김치전|미역국|조끼옷|인절미|호박죽|고구마|무릎뼈|발가락|손가락|미끄럼|방울꽃|세면대|비눗물",
    "전자레인지|엘리베이터|에스컬레이터|전기밥솥|전기장판|식기세척기|의류건조기|공기청정기|휴대전화|보조배터리|무선이어폰|휴지케이스|종이봉투|쓰레기봉투|분리수거함|주민센터|버스정류장|지하철역|횡단보도|고속도로|고속버스|기차표예매|건강보험증|진료예약표|혈압측정기|보행보조기|실내운동화|보리차주전자|보온물병|커피포트|장바구니|과일주스|방울토마토|식용유통|된장찌개|김치찌개|달걀프라이|물수건통|정수기필터|베란다창문"
  ],
  phrases: [
    "따뜻한 차|시원한 바람|넓은 거실|조용한 골목|낮은 의자|편한 신발|깨끗한 컵|새 칫솔|가벼운 가방|무거운 냄비|얇은 양말|두꺼운 이불|익은 바나나|신선한 채소|맑은 국물|고소한 빵|작은 그릇|둥근 접시|검은 우산|흰 셔츠|밝은 현관|넓은 공원|젖은 수건|마른 행주|아침 산책|오후 약속|버스 요금|진료 시간|물 한 잔|빵 한 조각|휴대폰 충전|약국 방문|은행 업무|오늘 일정|책 한 권|가까운 시장|느린 걸음|즐거운 대화|오랜 친구|짧은 휴식",
    "된장 국물|김치 냉장고|종이 봉투|유리 컵|고무 장갑|커피 잔|나무 의자|철제 선반|버스 요금|기차 시간|지하철 노선|택시 승강장|병원 접수|진료 예약|약국 방문|은행 창구|우편 봉투|시장 입구|공원 벤치|마트 주차장|현관 손잡이|창문 틈|주방 수건|화장실 거울|책상 서랍|신발 상자|안경 케이스|가스 밸브|물병 뚜껑|냄비 받침|냉장고 문|휴대전화 충전기|과일 상자|수저 통|거실 조명|화분 받침|세탁기 필터|비누 받침|우산 꽂이|신발 끈",
    "잘 익은 배|싱싱한 오이|뜨거운 국|부드러운 두부|맑은 하늘|따스한 햇살|차가운 물|편안한 의자|정겨운 목소리|익숙한 거리|반가운 얼굴|느린 걸음|막힌 길|새로 산 신발|깨끗한 접시|조용한 도서관|새하얀 수건|누런 봉투|묵직한 가방|얇은 종이|짙은 색|연한 맛|고요한 아침|한적한 공원|밝은 창가|어두운 골목|시원한 거실|부드러운 베개|촉촉한 수건|마른 옷|차분한 말투|부드러운 빵|쉬운 문제|짧은 문장|긴 안내문|작은 화분|큰 우산|튼튼한 손잡이|깨끗한 안경|편한 바지",
    "차 끓이기|컵 헹구기|행주 빨기|이불 개기|신발 벗기|안경 닦기|문 잠그기|열쇠 찾기|가방 챙기기|약 먹기|밥 데우기|반찬 꺼내기|국 떠먹기|사과 깎기|우유 따르기|수건 널기|화분 물 주기|신문 읽기|달력 보기|전화 걸기|알람 맞추기|사진 찍기|영수증 받기|길 묻기|버스 타기|기차표 사기|병원 예약하기|카드 내기|손 씻기|머리 빗기|의자 옮기기|창문 닫기|전등 켜기|불 끄기|쓰레기 버리기|편지 쓰기|책 빌리기|자리 앉기|물병 채우기|신발 닦기"
  ],
  sentences: [
    "밥을 먹어요.|약을 챙겨요.|차를 마셔요.|문을 닫아요.|문을 열어요.|불을 켜요.|옷을 입어요.|손을 씻어요.|창문을 열어요.|가방을 들어요.|신발을 신어요.|우산을 펴요.|의자에 앉아요.|버스에서 내려요.|길을 건너요.|잠깐 쉬어요.|천천히 걸어요.|밥이 따뜻해요.|바람이 시원해요.|전화가 왔어요.|내일 만나요.|오늘 출발해요.|병원에 가요.|시장에 가요.|시간을 확인해요.|공원에 도착했어요.|이불을 개어요.|비누를 써요.|거울을 봐요.|물병을 채워요.|신문을 읽어요.|사진을 찍어요.|전등을 꺼요.|수건을 널어요.|신발을 벗어요.",
    "따뜻한 차를 마셔요.|조용한 방에서 쉬어요.|깨끗한 수건을 꺼내요.|새 양말을 신어요.|큰 우산을 펴요.|현관 문을 잠가요.|거실 불을 켜요.|주방 창문을 열어요.|옆 가게에 들러요.|오늘 약을 챙겨요.|버스 요금을 내요.|안경을 깨끗이 닦아요.|물을 한잔 마셔요.|시장에 함께 가요.|오후에 시장을 봐요.|저녁에 약을 먹어요.|천천히 길을 건너요.|천천히 신발을 신어요.|아침에 신문을 읽어요.|냄비에 물을 부어요.|내일 일찍 일어나요.|여기 잠깐 앉아요.|밝은 곳에서 읽어요.|유리 컵을 헹궈요.|공원에서 친구를 만나요.|달력을 같이 봐요.|조금 더 기다려요.|가방에 우산을 넣어요.|밖에 비가 내려요.|냉장고에서 우유를 꺼내요.|식탁에 그릇을 놓아요.|아침에 이불을 개어요.|휴대전화로 사진을 찍어요.|아픈 곳을 알려주세요.|현관에 신발을 놓아요.",
    "아침에 따뜻한 차를 마셔요.|오후에 가까운 공원을 걸어요.|외출하기 전에 문을 잠가요.|저녁에 식탁 위를 닦아요.|오늘은 가벼운 가방을 들어요.|내일 아침에 병원에 가요.|오늘 시장에서 두부를 샀어요.|냉장고에서 시원한 물을 꺼내요.|아침 약을 물과 먹어요.|전화가 오면 천천히 받아요.|마트에서 산 영수증을 챙겨요.|눈이 오면 천천히 걸어요.|비가 오면 우산을 써요.|입구 앞에서 친구를 기다려요.|버스에서 내리기 전에 준비해요.|오후에는 거실에서 잠깐 쉬어요.|집에 오자마자 손을 씻어요.|선반 위에 컵을 넣어요.|주머니에서 작은 열쇠를 꺼내요.|창가에서 따뜻한 햇빛을 쬐어요.|저녁에는 안경을 깨끗이 닦아요.|빈 컵을 식탁에 놓아요.|잠들기 전에 알람을 맞춰요.|오늘은 병원에서 재활을 해요.|기차가 오면 천천히 타요.|찻잔에 따뜻한 물을 부어요.|공원에서 잠깐 사진을 찍어요.|환한 곳에서 안내문을 읽어요.|아침에 깨끗한 수건을 널어요.|늦기 전에 가족에게 전화해요.|시장 입구에서 잠깐 기다려요.|현관 의자에 앉아 쉬어요.|식탁에서 가족과 저녁을 먹어요.|약속 시간에 맞춰 출발해요.|돌아오는 길에 약국에 들러요.",
    "아침에 일어나면 창문을 열고 방에 신선한 공기를 들여요.|외출하기 전에 휴대전화와 지갑이 가방에 있는지 확인해요.|비가 그치면 우산을 접고 현관 옆에 세워 두어요.|버스를 기다리는 동안 의자에 앉아서 다음 차가 오는 시간을 봐요.|시장에서 신선한 채소를 골라 저녁에 먹을 반찬을 만들어요.|진료실 앞에 도착하면 접수표를 챙겨 의자에서 기다려요.|공원 한 바퀴를 천천히 걸은 다음 벤치에서 잠시 쉬어요.|아침 식사를 마치면 컵과 그릇을 물로 깨끗이 헹궈요.|택배가 오면 이름을 확인하고 물건을 조심스럽게 꺼내요.|오늘 해야 할 일을 달력에 적어 두고 하나씩 확인해요.|저녁에 가족이 돌아오면 함께 앉아 오늘 있었던 일을 이야기해요.|주방에서 물을 끓인 다음 따뜻한 보리차를 한잔 따라요.|안경이 흐리면 천으로 닦아서 케이스 안에 잘 넣어 둬요.|세탁이 끝나면 젖은 수건을 꺼내 햇빛이 드는 곳에 널어요.|예약 시간이 바뀌면 달력에 적은 시간을 다시 고쳐 놓아요.|복도를 걸을 때는 앞을 보고 한 걸음씩 천천히 걸어요.|장바구니가 무거우면 잠깐 내려놓고 손을 쉬게 해요.|도서관에서 빌린 책을 읽고 가방에 넣어서 돌려주러 가요.|갑자기 바람이 불어서 모자를 쓰고 창문을 닫았어요.|편의점에 들러 우유를 사고 계산한 뒤 영수증을 받았어요.|버스에서 내린 뒤 신호등 앞에서 초록불이 켜질 때까지 기다려요.|저녁을 준비하기 전에 냉장고 문을 열고 반찬을 확인해요.|미끄러운 곳을 지나갈 때는 손잡이를 잡고 천천히 움직여요.|아침에 휴대전화를 충전하고 오늘 출발할 시간을 확인해요.|가까운 사람에게 전화를 걸어 주말에 만날 장소를 정해요.|길을 잘 모르겠으면 가게에 들어가서 정류장이 어디인지 물어봐요.|산책을 마치고 집에 돌아오면 편한 옷으로 갈아입어요.|새로 산 신발이 발에 잘 맞는지 집 안에서 걸어 보았어요.|휴식을 마치고 다시 앉아서 다음 훈련을 천천히 시작해요.|정류장에 도착했지만 버스가 늦어서 의자에 앉아 쉬었어요.",
    "안녕하세요. 오늘 몇 시에 문을 닫나요?|예약한 이름을 말씀해 주시겠어요? 김민수입니다.|왜 전화하셨어요? 약속 시간을 확인하려고요.|어디에서 만날까요? 시장 입구에서 만나요.|물 한 잔 부탁드려요. 차갑지 않은 물로 주세요.|천천히 다시 말씀해 주세요. 잘 듣고 있어요.|오늘은 걸어서 오셨어요? 버스를 타고 왔어요.|이 물건은 어디에 있나요? 오른쪽 선반에 있어요.|지금 출발하면 늦지 않을까요? 조금 일찍 나가요.|잠깐 앉아도 될까요? 여기 앉으세요.|봉투가 필요하세요? 네, 작은 봉투 하나 주세요.|이 버스는 시장에 가나요? 두 정거장만 가면 돼요.|오늘 무엇을 드셨어요? 국과 밥을 먹었어요.|영수증도 주세요. 네, 여기 있습니다.|오늘은 몇 번째 문제예요? 지금 다섯 번째예요.|얼마나 기다려야 하나요? 잠시만 기다려 주세요.|현관 앞에 우산이 있어요. 나갈 때 챙겨 갈게요.|도움이 필요하세요? 문을 잠깐 잡아 주세요.|이 옷을 입어 봐도 될까요? 저쪽에서 입어 보세요.|오늘은 여기까지 할까요? 네, 내일 이어서 해요."
  ]
};

for (const exercise of exercises) {
  const additions = repetitionAdditions[exercise.id];
  if (!additions) continue;
  const original = exercise.makeItems;
  exercise.repetitionBank = additions.map((line, level) =>
    [...new Set([...original(level), ...line.split("|")])]);
  exercise.makeItems = level => exercise.repetitionBank[level];
}

// Expanded banks keep the original item first so old review references still work.
const everydayObjects = [
  ["사과","🍎"],["바나나","🍌"],["포도","🍇"],["배","🍐"],["딸기","🍓"],["수박","🍉"],
  ["당근","🥕"],["오이","🥒"],["감자","🥔"],["양파","🧅"],["토마토","🍅"],["옥수수","🌽"],
  ["빵","🍞"],["우유","🥛"],["달걀","🥚"],["커피","☕"],["우산","☂️"],["안경","👓"],
  ["모자","🧢"],["장갑","🧤"],["신발","👟"],["양말","🧦"],["시계","⌚"],["전화","☎️"],
  ["열쇠","🔑"],["연필","✏️"],["책","📕"],["가위","✂️"],["버스","🚌"],["기차","🚆"]
];
const everydayActions = [
  ["물을 마셔요","🥤","물 마시기"],["신문을 읽어요","📰","신문 읽기"],["전화를 받아요","☎️","전화 받기"],
  ["사진을 찍어요","📷","사진 찍기"],["장바구니를 들어요","🛒","장바구니 들기"],["책을 읽어요","📖","책 읽기"],
  ["손을 씻어요","🧼","손 씻기"],["이를 닦아요","🪥","이 닦기"],["머리를 빗어요","💇","머리 빗기"],
  ["차를 마셔요","🍵","차 마시기"],["밥을 먹어요","🍚","밥 먹기"],["우산을 써요","☂️","우산 쓰기"],
  ["신발을 신어요","👟","신발 신기"],["장갑을 껴요","🧤","장갑 끼기"],["안경을 써요","👓","안경 쓰기"],
  ["모자를 써요","🧢","모자 쓰기"],["버스를 타요","🚌","버스 타기"],["기차를 타요","🚆","기차 타기"],
  ["자전거를 타요","🚲","자전거 타기"],["길을 걸어요","🚶","걷기"],["정류장에서 기다려요","🚏","버스 기다리기"],
  ["편지를 써요","✉️","편지 쓰기"],["노래를 불러요","🎤","노래 부르기"],["텔레비전을 봐요","📺","텔레비전 보기"],
  ["시계를 봐요","⌚","시간 확인하기"],["가위로 종이를 잘라요","✂️","종이 자르기"],["꽃에 물을 줘요","🪴","화분에 물 주기"],
  ["빨래를 해요","🧺","빨래하기"],["바닥을 쓸어요","🧹","바닥 쓸기"],["침대에 누워요","🛏️","침대에 눕기"]
];
const conversationPractice = {
  greeting: [["이웃을 만났을 때","안녕하세요."],["친구와 헤어질 때","다음에 또 봐요."],["처음 만난 사람에게","만나서 반갑습니다."],["오랜 친구를 만났을 때","오랜만이에요."],["도움을 받은 뒤","도와주셔서 감사합니다."],["길에서 부딪혔을 때","죄송합니다. 괜찮으세요?"]],
  family: [["물을 부탁할 때","물 한 잔 주세요."],["거실이 더울 때","창문을 열어 줄래요?"],["함께 밥을 먹자고 할 때","같이 저녁 먹어요."],["전화의 글씨가 작을 때","이 문자를 읽어 줄래요?"],["외출 전에","몇 시에 출발해요?"],["집에 돌아와서","저 왔어요."]],
  hospital: [["접수할 때","진료 예약을 확인해 주세요."],["진료실을 찾을 때","진료실이 어디에 있나요?"],["기다리는 시간을 물을 때","얼마나 더 기다려야 하나요?"],["다음 방문을 잡을 때","다음 예약은 언제인가요?"],["안내를 잘 못 들었을 때","천천히 다시 말씀해 주세요."],["병원에서 나가기 전에","수납하는 곳이 어디인가요?"]],
  therapy: [["잠깐 쉬고 싶을 때","잠깐 쉬어도 될까요?"],["동작이 어려울 때","한 번 더 보여 주세요."],["속도가 빠를 때","조금 천천히 해 주세요."],["연습이 끝났을 때","오늘 훈련을 마쳤어요."],["준비가 되었을 때","이제 시작할 수 있어요."],["설명을 다시 듣고 싶을 때","어떻게 하는지 다시 알려 주세요."]],
  cafe: [["음료를 주문할 때","따뜻한 차 한 잔 주세요."],["포장을 요청할 때","포장해 주세요."],["메뉴를 보고 싶을 때","메뉴판을 보여 주세요."],["계산할 때","카드로 결제할게요."],["얼음 없이 마시고 싶을 때","얼음은 빼 주세요."],["조용한 자리를 찾을 때","조용한 자리가 있나요?"]],
  shop: [["우유를 찾을 때","우유는 어디에 있나요?"],["가격을 물을 때","이건 얼마인가요?"],["봉투를 요청할 때","봉투 하나 주세요."],["물건을 교환할 때","이 물건을 교환할 수 있나요?"],["수량을 말할 때","이걸 두 개 주세요."],["계산을 마친 뒤","영수증 주세요."]],
  transit: [["버스 노선을 물을 때","이 버스가 역에 가나요?"],["정류장을 찾을 때","버스 정류장이 어디에 있나요?"],["갈아타야 할 때","어디에서 갈아타나요?"],["택시에서 목적지를 말할 때","시청 앞에 내려 주세요."],["열차 시간을 확인할 때","기차가 몇 시에 출발하나요?"],["하차를 준비할 때","다음 정류장에서 내릴게요."]],
  feeling: [["기분이 좋을 때","오늘 기분이 좋아요."],["걱정이 될 때","조금 걱정돼요."],["오랜 친구를 만났을 때","다시 만나서 반가워요."],["기대와 달랐을 때","조금 아쉬워요."],["몸과 마음이 편할 때","마음이 편안해요."],["기다리기 힘들 때","조금 답답해요."]],
  health: [["무릎이 아플 때","오른쪽 무릎이 아파요."],["목이 마를 때","목이 말라요."],["어지러울 때","어지러워서 잠깐 앉고 싶어요."],["배가 불편할 때","아침부터 배가 불편해요."],["피곤할 때","지금은 조금 쉬고 싶어요."],["손이 저릴 때","왼손이 저려요."]],
  help: [["문을 열기 어려울 때","문 여는 것을 도와주세요."],["선반이 높을 때","저 위에 있는 물건을 내려 주세요."],["길을 잃었을 때","이 주소로 가는 길을 알려 주세요."],["봉지를 열기 어려울 때","이 봉지를 열어 주실래요?"],["표지판이 잘 안 보일 때","저 안내문을 읽어 주세요."],["짐이 무거울 때","가방을 잠깐 들어 주세요."]]
};

const bankLocations = ["집", "공원", "시장", "도서관", "병원", "카페"];
const shapeSet = ["▲","■","●","◆","★","⬟","⬢","□","◇","△"];
const arrows = ["↑","→","↓","←"];
const directionsForBank = ["위쪽","오른쪽","아래쪽","왼쪽"];
const alphabet = ["가","나","다","라","마","바","사","아","자","차"];
const bankMoney = value => value.toLocaleString("ko-KR") + "원";
const bankExamples = {
  describe: index => {
    const [line, icon] = everydayActions[index];
    return [`${icon} 어떤 행동인가요? 문장으로 말해 보세요.`, line + "."];
  },
  category: index => {
    const groups = [
      ["과일","사과, 배"],["채소","당근, 양파"],["옷","바지, 셔츠"],["주방 도구","국자, 냄비"],["가구","의자, 식탁"],
      ["교통수단","버스, 기차"],["계절","봄, 겨울"],["운동","걷기, 수영"],["바다 동물","고래, 문어"],["가전제품","세탁기, 냉장고"],
      ["욕실 물건","비누, 수건"],["음료","물, 차"],["문구","연필, 가위"],["악기","피아노, 기타"],["새","참새, 까치"]
    ];
    const [name, examples] = groups[index % groups.length];
    return [index < 15 ? `${name}의 예를 두 가지 말해 보세요.` : `${name}의 예를 한 가지 말하고 무엇을 골랐는지 설명해 보세요.`, `예시: ${examples}`];
  },
  respond: index => {
    const topics = ["무엇을 보았나요?", "어떤 소리를 들었나요?", "누구와 함께 있었나요?", "무슨 일을 했나요?", "어떤 기분이었나요?"];
    return [`${bankLocations[index % 6]}에 갔을 때 ${topics[Math.floor(index / 6)]}`, "기억나는 일을 한 문장으로 말해 보세요."];
  },
  "write-sentence": index => {
    const [line, icon, action] = everydayActions[index];
    return [`${icon} ‘${action}’에 대해 한 문장으로 적어 보세요.`, `예시: ${line}.`];
  },
  "listen-action": index => {
    const [line, icon, action] = everydayActions[index];
    return [line, `${icon} ${action}`, ...[7, 14].map(offset => {
      const [, otherIcon, otherAction] = everydayActions[(index + offset) % 30];
      return `${otherIcon} ${otherAction}`;
    })];
  },
  "listen-instruction": index => {
    const names = ["별","세모","네모","동그라미","마름모","하트"];
    const symbols = ["★","▲","■","●","◆","♥"];
    return [`‘${names[index % 6]}’ 뒤에 숫자 ${1 + Math.floor(index / 6)}가 붙은 것을 누르세요.`,
      `${symbols[index % 6]} ${1 + Math.floor(index / 6)}`, `${symbols[(index + 1) % 6]} ${1 + Math.floor(index / 6)}`,
      `${symbols[index % 6]} ${2 + Math.floor(index / 6)}`];
  },
  "listen-story": index => {
    const [word] = everydayObjects[index];
    return [`민수가 가방에서 물건을 하나 꺼냈어요. 꺼낸 물건은 바로 ${word}. 가방 속에 무엇이 있었나요?`, word,
      everydayObjects[(index + 7) % 30][0], everydayObjects[(index + 14) % 30][0]];
  },
  "match-sentence": index => [everydayActions[index][0] + ".", ...[0, 7, 14].map(offset => everydayActions[(index + offset) % 30][1])],
  "read-meaning": index => {
    const [line] = everydayActions[index];
    const periods = ["아침에","점심에","저녁에"];
    return [`지우는 ${periods[index % 3]} ${line}. 언제 했나요?`, ...[0, 1, 2].map(offset => periods[(index + offset) % 3])];
  },
  "letter-order": index => {
    const [object] = everydayObjects[index];
    const [word, icon] = { 배:["복숭아","🍑"], 책:["공책","📓"] }[object] ?? everydayObjects[index];
    const letters = [...word];
    const reversed = letters.slice().reverse().join("");
    const wrongLetter = letters.at(-1) === "가" ? "나" : "가";
    return [`${icon} 올바른 글자 순서를 골라 주세요.`, letters.join(" → "),
      (reversed === word ? [...letters.slice(1), "나"] : [...reversed]).join(" → "),
      [...letters.slice(0, -1), wrongLetter].join(" → ")];
  },
  "sentence-blank": index => {
    const [word, icon] = everydayObjects[index];
    const blanks = "□".repeat(word.length);
    return [`${icon} 그림 속 물건 이름은 ${blanks}.`, word, ...[7, 14].map(offset => everydayObjects[(index + offset) % 30][0])];
  },
  "memory-number": (index, level) => {
    const size = level + 2;
    const code = String(10 ** (size - 1) + (index * 7919 + 641) % (9 * 10 ** (size - 1)));
    const rotate = shift => code.slice(shift) + code.slice(0, shift);
    const alternatives = [...new Set([rotate(1), rotate(2), code.slice(0, -1) + ((Number(code.at(-1)) + 1) % 10),
      code.slice(0, -1) + ((Number(code.at(-1)) + 2) % 10)])].filter(value => value !== code).slice(0, 2);
    return [[...code].join(" "), code, ...alternatives];
  },
  "memory-word": index => [`${everydayObjects[index][0]} · ${everydayObjects[(index + 1) % 30][0]}`, ...[0, 7, 14].map(offset => everydayObjects[(index + offset) % 30][0])],
  "memory-place": index => {
    const here = index % 6;
    const marker = ["●","★","▲","◆","♥"][Math.floor(index / 6)];
    const places = ["위 왼쪽","위 가운데","위 오른쪽","아래 왼쪽","아래 가운데","아래 오른쪽"];
    const cells = places.map((_, slot) => slot === here ? marker : "□");
    return [cells.slice(0, 3).join(" ") + " ｜ " + cells.slice(3).join(" "), ...[0, 2, 4].map(offset => places[(here + offset) % 6])];
  },
  "memory-order": index => {
    const icons = [0,7,14].map(offset => everydayObjects[(index + offset) % 30][1]);
    return [[0,1,2].map(i => icons[i]).join(" → "), ...[[0,1,2],[1,0,2],[2,1,0]].map(order => order.map(i => icons[i]).join(" → "))];
  },
  "same-picture": index => [`${everydayObjects[index][1]}와 같은 그림을 고르세요.`, ...[0,7,14].map(offset => everydayObjects[(index + offset) % 30][1])],
  "different-picture": index => {
    const same = everydayObjects[(index + 7) % 30][1];
    const other = everydayObjects[index][1];
    return [`${Array.from({length:4}, (_, slot) => slot === index % 4 ? other : same).join(" ")} 중 다른 그림`, other, same];
  },
  "same-shape": index => {
    const end = 5 + Math.floor(index / 10);
    const row = [0, 3, end].map(offset => shapeSet[(index + offset) % 10]).join(" ");
    return [`‘${row}’와 같은 순서의 줄을 고르세요.`, row, row.split(" ").reverse().join(" "),
      [0, 3, end + 1].map(offset => shapeSet[(index + offset) % 10]).join(" ")];
  },
  "missing-part": index => {
    const pairs = [["신발","신발 한 짝"],["양말","양말 한 짝"],["장갑","장갑 한 짝"],["냄비","냄비 뚜껑"],["우유병","병뚜껑"],
      ["연필","지우개"],["자물쇠","열쇠"],["그림 액자","액자 받침"],["손전등","건전지"],["휴대전화","충전기"],
      ["전기 콘센트","전원 플러그"],["주전자","주전자 뚜껑"],["셔츠","단추"],["운동화","신발 끈"],["침대","매트리스"],
      ["이불","이불 커버"],["베개","베갯잇"],["붓","물감"],["재봉 바늘","실"],["빨래 건조대","빨래집게"],
      ["세탁기","세탁 세제"],["칫솔","치약"],["화분","흙"],["프린터","종이"],["자전거","자전거 펌프"],
      ["벽걸이 시계","고정 나사"],["우편 봉투","우표"],["안경","안경집"],["카메라","메모리 카드"],["만년필","잉크"]];
    const [object, part] = pairs[index];
    return [`‘${object}’에 필요한 물건을 고르세요.`, part, "신문", "사과"];
  },
  compare: index => [`${13 + index}, ${4 + index}, ${7 + index} 중 가장 큰 수는?`, String(13 + index), String(4 + index), String(7 + index)],
  money: (index, level) => {
    const denomination = [100,500][index % 2];
    const count = 2 + Math.floor(index / 2);
    const bills = 1 + index % 5;
    const coinCount = 1 + Math.floor(index / 5);
    const price = 1000 + (index + 1) * 100;
    const base = [denomination * count, 1000 * (index + 2), bills * 1000 + coinCount * 100, 5000 - price][level];
    const prompt = [`${denomination}원 동전 ${count}개는 얼마인가요?`, `1,000원 지폐 ${index + 2}장은 얼마인가요?`,
      `1,000원 지폐 ${bills}장과 100원 동전 ${coinCount}개는 얼마인가요?`, `${bankMoney(price)}에 5,000원을 냈어요. 거스름돈은?`][level];
    return [prompt, ...[base, base + 100, base - 100].map(bankMoney)];
  },
  patterns: (index, level) => {
    const colors = ["🔴","🔵","🟡","🟢","🟣","🟠"];
    const set = level === 0 ? colors : shapeSet;
    const a = set[index % set.length], b = set[(index + 1 + Math.floor(index / set.length)) % set.length];
    const c = set.find(value => value !== a && value !== b);
    if (level === 2) {
      const step = 2 + index % 5;
      return [`${index + 1}, ${index + 1 + step}, ${index + 1 + 2 * step}, □`, ...[3 * step, 3 * step + 1, 2 * step + 1].map(value => String(index + 1 + value))];
    }
    if (level === 3) return [`${a}${index + 1} ${b}${index + 2} ${a}${index + 3} ${b}${index + 4} □`, `${a}${index + 5}`, `${b}${index + 5}`, `${a}${index + 4}`];
    return [`${a} ${b} ${a} ${b} □`, a, b, c];
  },
  classify: index => {
    const [word, icon] = everydayObjects[index];
    const groups = ["과일","채소","음식·음료","옷과 소품","생활 도구","교통수단"];
    const group = index < 6 ? 0 : index < 12 ? 1 : index < 16 ? 2 : index < 22 ? 3 : index < 28 ? 4 : 5;
    return [`${icon} ${word}는 어느 종류인가요?`, ...[0,2,4].map(offset => groups[(group + offset) % 6])];
  },
  shapes: index => {
    const [symbol, name] = [["▲","삼각형"],["■","사각형"],["●","원"],["◆","마름모"],["★","별"]][index % 5];
    const others = shapeSet.filter(value => value !== symbol);
    return [`${others[Math.floor(index / 5)]} 말고 ${name}을 찾으세요.`, symbol, others[Math.floor(index / 5)], others[Math.floor(index / 5) + 1]];
  },
  direction: index => {
    const direction = index % 4;
    const symbol = alphabet[Math.floor(index / 4)];
    return [`${directionsForBank[direction]}을 가리키는 ‘${symbol}’ 화살표를 고르세요.`,
      ...[0,1,2].map(offset => `${symbol} ${arrows[(direction + offset) % 4]}`)];
  },
  position: index => {
    const options = ["왼쪽","가운데","오른쪽"];
    const spot = index % 3;
    const marker = shapeSet[Math.floor(index / 3)];
    return [`${options.map((_, slot) => slot === spot ? marker : "·").join("  ")} — ${marker}는 어디에 있나요?`,
      ...[0,1,2].map(offset => options[(spot + offset) % 3])];
  },
  rotation: index => {
    const origin = index % 4;
    const clockwise = Math.floor(index / 4) % 2 === 0;
    const quarter = [1,2,3,1][Math.floor(index / 8)];
    const result = (origin + (clockwise ? quarter : 4 - quarter)) % 4;
    return [`${index < 24 ? "" : "종이에 그린 "}${arrows[origin]}를 ${clockwise ? "시계" : "반시계"} 방향으로 ${quarter * 90}도 돌리면?`,
      ...[0,1,2].map(offset => arrows[(result + offset) % 4])];
  },
  "picture-puzzle": index => [0,3,8,15].map(offset => everydayObjects[(index + offset) % 30][1]),
  clock: (index, level) => {
    const hour = index % 12 + 1;
    const minute = 5 * (1 + Math.floor(index / 12) + index % 3);
    const hourText = value => `${(value - 1) % 12 + 1}시`;
    const clockFace = String.fromCodePoint((level === 0 ? 0x1f550 : 0x1f55c) + hour - 1);
    if (level < 2) {
      const scene = ["벽시계","탁상시계","손목시계"][Math.floor(index / 12)];
      const suffix = level === 1 ? " 30분" : "";
      return [`${scene} ${clockFace} — 몇 시인가요?`, ...[0,1,2].map(offset => hourText(hour + offset) + suffix)];
    }
    if (level === 2) return [`짧은 바늘은 ${hour}를 조금 지났고 긴 바늘은 ${minute / 5}을 가리켜요.`,
      `${hour}시 ${minute}분`, `${hour}시 ${minute + 5}분`, `${hourText(hour + 1)} ${minute}분`];
    const hoursLater = 1 + Math.floor(index / 12);
    return [`${hour}시에서 ${hoursLater}시간 뒤는?`, ...[0,1,2].map(offset => hourText(hour + hoursLater + offset))];
  },
  "today-date": index => {
    const daysAgo = index % 15 + 1;
    const future = index >= 15;
    const date = new Date();
    date.setDate(date.getDate() + (future ? daysAgo : -daysAgo));
    const format = new Intl.DateTimeFormat("ko-KR", {dateStyle:"full"});
    return [`${format.format(new Date())}을 기준으로 ${daysAgo}일 ${future ? "뒤" : "전"}은 몇 월 며칠인가요?`, format.format(date)];
  },
  "current-place": index => {
    const prompts = ["창문이나 문이 있나요?", "가까이에 무엇이 있나요?", "어떤 소리가 들리나요?", "가까이에 누구와 함께 있나요?", "앉아 있나요, 서 있나요?"];
    const focus = ["지금 있는 곳 이름", "지금 있는 곳의 종류", "지금 있는 곳을 찾는 방법", "지금 있는 곳의 특징", "여기에 온 이유", "주변에서 보이는 것"];
    return [`${prompts[Math.floor(index / 6)]} ‘${focus[index % 6]}’에 대해 말해 보세요.`, "주변을 살펴보고 지금 있는 곳을 설명해 보세요."];
  }
};

function mazeBank() {
  const mazes = [];
  // Keep a guaranteed path open and vary connected side corridors and dead ends.
  const path = new Set([0,1,5,9,10,11]);
  const walls = [2,3,4,6,7,8,12,13,14,15];
  for (let index = 0; index < 30; index += 1) {
    const mask = (index * 37 + 26) % 1024;
    const cells = Array.from({length:16}, (_, slot) => slot === 11 ? "G" :
      path.has(slot) || !(mask & (1 << walls.indexOf(slot))) ? "." : "#");
    mazes.push(Array.from({length:4}, (_, row) => Array.from({length:4}, (_, column) =>
      cells[index % 2 ? column * 4 + row : row * 4 + column]).join("")));
  }
  return mazes;
}

const expandedMazes = mazeBank();
bankExamples.maze = index => expandedMazes[index];

for (const exercise of exercises) {
  const conversation = conversationPractice[exercise.id];
  const generate = conversation ? index => {
    const [situation, sample] = conversation[index % conversation.length];
    const prompts = ["어떻게 말할까요?", "짧게 부탁해 보세요.", "정중하게 한 문장으로 말해 보세요.",
      "먼저 무슨 말을 할지 연습해 보세요.", "상대에게 필요한 말을 직접 해 보세요."];
    return [`${situation} ${prompts[Math.floor(index / 6)]}`, sample];
  } : bankExamples[exercise.id];
  if (!generate) continue;
  const original = exercise.makeItems;
  exercise.variedBank = true;
  exercise.makeItems = level => {
    const source = original(level);
    const items = [...source];
    const keyFor = item => ["maze", "puzzle"].includes(exercise.kind) ? JSON.stringify(item) : item[0];
    const keys = new Set(source.map(keyFor));
    for (let index = 0; index < 30 && items.length < 30; index += 1) {
      const item = generate(index, level);
      const key = keyFor(item);
      if (!keys.has(key)) { keys.add(key); items.push(item); }
    }
    return items;
  };
}
