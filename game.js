const photos = {
  portrait: {
    name: "Desenho 1",
    src: "IMG_4685_colorido.png",
    width: 1086,
    height: 1448,
    maxWidth: 680,
    stars: [
      [18, 18],
      [79, 19],
      [28, 43],
      [70, 48],
      [22, 73],
      [77, 78],
    ],
  },
  landscape: {
    name: "Desenho 2",
    src: "IMG_4686_colorido.png",
    width: 1448,
    height: 1086,
    maxWidth: 1040,
    stars: [
      [15, 22],
      [43, 18],
      [76, 24],
      [28, 61],
      [58, 56],
      [85, 74],
    ],
  },
};

const cols = 5;
const rows = 4;
const totalPieces = cols * rows;

const screens = {
  start: document.querySelector('[data-screen="start"]'),
  game: document.querySelector('[data-screen="game"]'),
  win: document.querySelector('[data-screen="win"]'),
};

const puzzleBoard = document.querySelector("[data-puzzle-board]");
const huntBoard = document.querySelector("[data-hunt-board]");
const phaseLabel = document.querySelector("[data-phase-label]");
const score = document.querySelector("[data-score]");
const winTitle = document.querySelector("[data-win-title]");
const winCopy = document.querySelector("[data-win-copy]");
const topbar = document.querySelector(".topbar");

let currentPhotoKey = "portrait";
let currentOrder = [];
let selectedIndex = null;
let draggedIndex = null;
let foundStars = 0;
let suppressNextClick = false;
let audioContext = null;

window.addEventListener("resize", () => {
  if (!screens.game.classList.contains("hidden")) {
    applyBoardSize();
  }
});

document.addEventListener("pointerdown", prepareAudio, { once: true });

document.querySelectorAll("[data-photo]").forEach((button) => {
  button.addEventListener("click", () => startGame(button.dataset.photo));
});

document.querySelectorAll("[data-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;

    if (action === "home" || action === "choose") showScreen("start");
    if (action === "shuffle") buildPuzzle();
    if (action === "replay") startGame(currentPhotoKey);
  });
});

function showScreen(screenName) {
  Object.entries(screens).forEach(([name, screen]) => {
    screen.classList.toggle("hidden", name !== screenName);
  });
}

function startGame(photoKey) {
  currentPhotoKey = photoKey;
  const photo = photos[photoKey];
  const photoUrl = `url("${photo.src}")`;

  puzzleBoard.style.setProperty("--photo", photoUrl);
  huntBoard.style.setProperty("--photo", photoUrl);

  huntBoard.classList.add("hidden");
  puzzleBoard.classList.remove("hidden");
  phaseLabel.textContent = "Quebra-cabeca";
  score.textContent = "20 pecas";
  showScreen("game");
  requestAnimationFrame(applyBoardSize);
  buildPuzzle();
}

function buildPuzzle() {
  selectedIndex = null;
  draggedIndex = null;
  currentOrder = shuffledOrder();
  renderPuzzle();
  applyBoardSize();
  phaseLabel.textContent = "Quebra-cabeca";
  score.textContent = "20 pecas";
  huntBoard.classList.add("hidden");
  puzzleBoard.classList.remove("hidden");
}

function applyBoardSize() {
  const photo = photos[currentPhotoKey];
  const ratio = `${photo.width} / ${photo.height}`;
  const isShortLandscape = window.innerWidth > window.innerHeight && window.innerHeight <= 560;
  const safePadding = window.innerWidth <= 720 ? 20 : 36;
  const frameChrome = window.innerWidth <= 720 ? 24 : 40;
  const topbarHeight = topbar ? topbar.getBoundingClientRect().height : 76;
  const sideBarWidth = isShortLandscape && topbar ? topbar.getBoundingClientRect().width : 0;
  const verticalChrome = window.innerWidth > window.innerHeight ? 40 : 54;
  const availableWidth = Math.max(260, window.innerWidth - safePadding - frameChrome - sideBarWidth);
  const availableHeight = Math.max(
    230,
    window.innerHeight - (isShortLandscape ? 18 : topbarHeight + verticalChrome) - frameChrome,
  );
  const maxByHeight = availableHeight * (photo.width / photo.height);
  const targetWidth = Math.floor(Math.min(availableWidth, maxByHeight, photo.maxWidth));

  [puzzleBoard, huntBoard].forEach((board) => {
    board.style.setProperty("--ratio", ratio);
    board.style.setProperty("--board-width", `${targetWidth}px`);
  });
}

function shuffledOrder() {
  const order = Array.from({ length: totalPieces }, (_, index) => index);

  do {
    for (let index = order.length - 1; index > 0; index -= 1) {
      const otherIndex = Math.floor(Math.random() * (index + 1));
      [order[index], order[otherIndex]] = [order[otherIndex], order[index]];
    }
  } while (order.every((piece, index) => piece === index));

  return order;
}

function renderPuzzle() {
  puzzleBoard.innerHTML = "";

  currentOrder.forEach((pieceNumber, boardIndex) => {
    const piece = document.createElement("button");
    piece.className = "puzzle-piece";
    piece.type = "button";
    piece.draggable = true;
    piece.dataset.index = String(boardIndex);
    piece.dataset.piece = String(pieceNumber);
    piece.setAttribute("aria-label", `Peca ${boardIndex + 1}`);
    setPieceBackground(piece, pieceNumber);
    bindPieceEvents(piece);
    puzzleBoard.appendChild(piece);
  });
}

function setPieceBackground(piece, pieceNumber) {
  const col = pieceNumber % cols;
  const row = Math.floor(pieceNumber / cols);
  const x = cols === 1 ? 0 : (col / (cols - 1)) * 100;
  const y = rows === 1 ? 0 : (row / (rows - 1)) * 100;

  piece.style.backgroundPosition = `${x}% ${y}%`;
}

function bindPieceEvents(piece) {
  piece.addEventListener("click", () => {
    if (suppressNextClick) {
      suppressNextClick = false;
      return;
    }

    selectOrSwap(Number(piece.dataset.index));
  });

  piece.addEventListener("pointerup", (event) => {
    if (event.pointerType === "touch" || event.pointerType === "pen") {
      event.preventDefault();
      suppressNextClick = true;
      selectOrSwap(Number(piece.dataset.index));
    }
  });

  piece.addEventListener("dragstart", (event) => {
    draggedIndex = Number(piece.dataset.index);
    piece.classList.add("dragging");
    event.dataTransfer.effectAllowed = "move";
  });

  piece.addEventListener("dragend", () => {
    piece.classList.remove("dragging");
    draggedIndex = null;
  });

  piece.addEventListener("dragover", (event) => {
    event.preventDefault();
  });

  piece.addEventListener("drop", (event) => {
    event.preventDefault();
    const targetIndex = Number(piece.dataset.index);
    if (draggedIndex !== null && draggedIndex !== targetIndex) {
      swapPieces(draggedIndex, targetIndex);
    }
  });
}

function selectOrSwap(index) {
  if (selectedIndex === null) {
    selectedIndex = index;
    updateSelectedPiece();
    playSound("select");
    return;
  }

  if (selectedIndex === index) {
    selectedIndex = null;
    updateSelectedPiece();
    playSound("select");
    return;
  }

  swapPieces(selectedIndex, index);
}

function swapPieces(firstIndex, secondIndex) {
  [currentOrder[firstIndex], currentOrder[secondIndex]] = [
    currentOrder[secondIndex],
    currentOrder[firstIndex],
  ];

  selectedIndex = null;
  renderPuzzle();
  playSound("swap");
  if (isSolved()) {
    playSound("complete");
    setTimeout(startHunt, 420);
  }
}

function updateSelectedPiece() {
  puzzleBoard.querySelectorAll(".puzzle-piece").forEach((piece) => {
    piece.classList.toggle("selected", Number(piece.dataset.index) === selectedIndex);
  });
}

function isSolved() {
  return currentOrder.every((pieceNumber, index) => pieceNumber === index);
}

function startHunt() {
  const photo = photos[currentPhotoKey];

  foundStars = 0;
  huntBoard.innerHTML = "";
  photo.stars.forEach(([x, y], index) => {
    const star = document.createElement("button");
    star.className = "star";
    star.type = "button";
    star.style.setProperty("--x", `${x}%`);
    star.style.setProperty("--y", `${y}%`);
    star.setAttribute("aria-label", `Estrela ${index + 1}`);
    star.addEventListener("click", () => collectStar(star));
    huntBoard.appendChild(star);
  });

  puzzleBoard.classList.add("hidden");
  huntBoard.classList.remove("hidden");
  phaseLabel.textContent = "Caca as estrelas";
  updateHuntScore();
}

function collectStar(star) {
  if (star.classList.contains("found")) return;

  createSparkleBurst(star);
  star.classList.add("found");
  foundStars += 1;
  playSound("star");
  updateHuntScore();

  if (foundStars === photos[currentPhotoKey].stars.length) {
    playSound("win");
    setTimeout(showWin, 520);
  }
}

function createSparkleBurst(star) {
  const burst = document.createElement("span");
  const x = star.style.getPropertyValue("--x");
  const y = star.style.getPropertyValue("--y");
  const colors = ["#ffd34d", "#ffffff", "#ff5d73", "#7b61ff", "#20a9a1", "#ffb703"];

  burst.className = "sparkle-burst";
  burst.style.setProperty("--x", x);
  burst.style.setProperty("--y", y);

  for (let index = 0; index < 12; index += 1) {
    const spark = document.createElement("span");
    spark.style.setProperty("--angle", `${index * 30}deg`);
    spark.style.setProperty("--spark", colors[index % colors.length]);
    burst.appendChild(spark);
  }

  huntBoard.appendChild(burst);
  setTimeout(() => burst.remove(), 760);
}

function updateHuntScore() {
  const total = photos[currentPhotoKey].stars.length;
  score.textContent = `${foundStars} de ${total} estrelas`;
}

function showWin() {
  const photo = photos[currentPhotoKey];

  winTitle.textContent = "Voce conseguiu!";
  winCopy.textContent = `A ${photo.name} foi montada e todas as estrelinhas foram encontradas.`;
  showScreen("win");
}

function prepareAudio() {
  if (!audioContext) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioContext = new AudioContext();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
}

function playSound(type) {
  prepareAudio();
  if (!audioContext) return;

  const patterns = {
    select: [520],
    swap: [420, 620],
    star: [740, 980, 1240],
    complete: [523, 659, 784],
    win: [659, 784, 988, 1319],
  };
  const notes = patterns[type] || patterns.select;

  notes.forEach((frequency, index) => {
    const start = audioContext.currentTime + index * 0.075;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type === "star" || type === "win" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(type === "win" ? 0.12 : 0.08, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.2);
  });
}
