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
  third: {
    name: "Desenho 3",
    src: "imagem 3 colorida.png",
    width: 1448,
    height: 1086,
    maxWidth: 1040,
    stars: [
      [17, 20],
      [39, 25],
      [68, 19],
      [25, 62],
      [57, 58],
      [83, 72],
    ],
  },
  fourth: {
    name: "Desenho 4",
    src: "yasmin 2 colorido.png",
    width: 1448,
    height: 1086,
    maxWidth: 1040,
    stars: [
      [14, 24],
      [35, 18],
      [62, 24],
      [82, 34],
      [27, 68],
      [72, 72],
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
  reveal: document.querySelector('[data-screen="reveal"]'),
};

const puzzleBoard = document.querySelector("[data-puzzle-board]");
const huntBoard = document.querySelector("[data-hunt-board]");
const phaseLabel = document.querySelector("[data-phase-label]");
const score = document.querySelector("[data-score]");
const winTitle = document.querySelector("[data-win-title]");
const winCopy = document.querySelector("[data-win-copy]");
const revealImage = document.querySelector("[data-reveal-image]");
const revealTitle = document.querySelector("[data-reveal-title]");
const topbar = document.querySelector(".topbar");

let currentPhotoKey = "portrait";
let currentOrder = [];
let selectedIndex = null;
let foundStars = 0;
let audioContext = null;
let activeDrag = null;

window.addEventListener("resize", () => {
  if (!screens.game.classList.contains("hidden")) {
    applyBoardSize();
  }
});

document.addEventListener("pointerdown", prepareAudio, { once: true });

document.querySelectorAll("[data-photo]").forEach((button) => {
  button.addEventListener("click", () => {
    playSound("start");
    startGame(button.dataset.photo);
  });
});

document.querySelectorAll("[data-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;

    if (action === "home" || action === "choose") {
      playSound("select");
      showScreen("start");
    }
    if (action === "shuffle") {
      playSound("start");
      buildPuzzle();
    }
    if (action === "replay") {
      playSound("start");
      startGame(currentPhotoKey);
    }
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
  const photoUrl = `url("${encodeURI(photo.src)}")`;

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
  activeDrag = null;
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
  const isLandscape = window.innerWidth > window.innerHeight;
  const safePadding = window.innerWidth <= 720 ? 20 : 36;
  const frameChrome = window.innerWidth <= 720 ? 24 : 40;
  const topbarHeight = topbar ? topbar.getBoundingClientRect().height : 76;
  const sideBarWidth = isLandscape && topbar ? topbar.getBoundingClientRect().width : 0;
  const verticalChrome = isLandscape ? 18 : 54;
  const availableWidth = Math.max(260, window.innerWidth - safePadding - frameChrome - sideBarWidth);
  const availableHeight = Math.max(
    230,
    window.innerHeight - (isLandscape ? verticalChrome : topbarHeight + verticalChrome) - frameChrome,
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
    piece.draggable = false;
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
  piece.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    startPieceDrag(event, piece);
  });
}

function startPieceDrag(event, piece) {
  const index = Number(piece.dataset.index);
  const rect = piece.getBoundingClientRect();

  activeDrag = {
    index,
    piece,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top,
    moved: false,
    ghost: null,
  };

  piece.setPointerCapture(event.pointerId);
  piece.classList.add("pressed");
  piece.addEventListener("pointermove", movePieceDrag);
  piece.addEventListener("pointerup", finishPieceDrag);
  piece.addEventListener("pointercancel", cancelPieceDrag);
}

function movePieceDrag(event) {
  if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;

  const deltaX = event.clientX - activeDrag.startX;
  const deltaY = event.clientY - activeDrag.startY;

  if (!activeDrag.moved && Math.hypot(deltaX, deltaY) < 8) return;

  if (!activeDrag.ghost) {
    activeDrag.moved = true;
    activeDrag.ghost = activeDrag.piece.cloneNode(true);
    activeDrag.ghost.className = "puzzle-piece drag-ghost";
    activeDrag.ghost.style.width = `${activeDrag.piece.offsetWidth}px`;
    activeDrag.ghost.style.height = `${activeDrag.piece.offsetHeight}px`;
    activeDrag.ghost.style.backgroundPosition = activeDrag.piece.style.backgroundPosition;
    document.body.appendChild(activeDrag.ghost);
    activeDrag.piece.classList.add("drag-source");
    playSound("lift");
  }

  activeDrag.ghost.style.left = `${event.clientX - activeDrag.offsetX}px`;
  activeDrag.ghost.style.top = `${event.clientY - activeDrag.offsetY}px`;
  updateDropTarget(event.clientX, event.clientY);
}

function finishPieceDrag(event) {
  if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;

  const drag = activeDrag;
  const targetPiece = getPieceAtPoint(event.clientX, event.clientY);
  const targetIndex = targetPiece ? Number(targetPiece.dataset.index) : null;

  cleanupDrag();

  if (drag.moved && targetIndex !== null && targetIndex !== drag.index) {
    swapPieces(drag.index, targetIndex);
    return;
  }

  selectOrSwap(drag.index);
}

function cancelPieceDrag() {
  cleanupDrag();
}

function cleanupDrag() {
  if (!activeDrag) return;

  activeDrag.piece.classList.remove("pressed", "drag-source");
  try {
    activeDrag.piece.releasePointerCapture(activeDrag.pointerId);
  } catch {
    // Some mobile browsers release capture automatically on pointer cancel.
  }
  activeDrag.piece.removeEventListener("pointermove", movePieceDrag);
  activeDrag.piece.removeEventListener("pointerup", finishPieceDrag);
  activeDrag.piece.removeEventListener("pointercancel", cancelPieceDrag);
  activeDrag.ghost?.remove();
  puzzleBoard.querySelectorAll(".drop-target").forEach((piece) => piece.classList.remove("drop-target"));
  activeDrag = null;
}

function updateDropTarget(clientX, clientY) {
  const targetPiece = getPieceAtPoint(clientX, clientY);

  puzzleBoard.querySelectorAll(".drop-target").forEach((piece) => {
    piece.classList.toggle("drop-target", piece === targetPiece);
  });
}

function getPieceAtPoint(clientX, clientY) {
  const ghost = activeDrag?.ghost;
  if (ghost) ghost.style.pointerEvents = "none";
  const element = document.elementFromPoint(clientX, clientY);
  if (ghost) ghost.style.pointerEvents = "";
  return element?.closest?.(".puzzle-piece:not(.drag-ghost)");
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
  const firstPiece = currentOrder[firstIndex];
  const secondPiece = currentOrder[secondIndex];

  [currentOrder[firstIndex], currentOrder[secondIndex]] = [
    currentOrder[secondIndex],
    currentOrder[firstIndex],
  ];

  selectedIndex = null;
  renderPuzzle();
  playPlacementSound([
    pieceDistance(firstPiece, secondIndex),
    pieceDistance(secondPiece, firstIndex),
  ]);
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

function pieceDistance(pieceNumber, boardIndex) {
  const correctCol = pieceNumber % cols;
  const correctRow = Math.floor(pieceNumber / cols);
  const boardCol = boardIndex % cols;
  const boardRow = Math.floor(boardIndex / cols);
  return Math.abs(correctCol - boardCol) + Math.abs(correctRow - boardRow);
}

function playPlacementSound(distances) {
  const bestDistance = Math.min(...distances);

  if (bestDistance === 0) {
    playSound("correct");
    return;
  }

  if (bestDistance === 1) {
    playSound("close");
    return;
  }

  playSound(bestDistance <= 3 ? "medium" : "far");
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
  winCopy.textContent = `O ${photo.name} foi montado e todas as estrelinhas foram encontradas.`;
  showReveal();
}

function showReveal() {
  const photo = photos[currentPhotoKey];

  revealImage.src = photo.src;
  revealTitle.textContent = photo.name;
  showScreen("reveal");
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
    start: [440, 660, 880],
    select: [520],
    lift: [360],
    far: [220, 196],
    medium: [360, 420],
    close: [620, 760],
    correct: [784, 988, 1175],
    star: [740, 980, 1240],
    complete: [523, 659, 784],
    win: [659, 784, 988, 1319],
  };
  const notes = patterns[type] || patterns.select;

  notes.forEach((frequency, index) => {
    const start = audioContext.currentTime + index * 0.075;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = ["star", "win", "correct", "start"].includes(type) ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(type === "win" ? 0.12 : 0.075, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.22);
  });
}
