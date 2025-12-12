// キャンバスとコンテキストの取得
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextCanvas');
const nextCtx = nextCanvas.getContext('2d');

// ゲーム設定
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const COLORS = [
    null,
    '#FF0D72', // I
    '#0DC2FF', // O
    '#0DFF72', // T
    '#F538FF', // S
    '#FF8E0D', // Z
    '#FFE138', // J
    '#3877FF'  // L
];

// テトリミノの形状
const SHAPES = [
    [],
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
    [[1, 1], [1, 1]], // O
    [[0, 1, 0], [1, 1, 1], [0, 0, 0]], // T
    [[0, 1, 1], [1, 1, 0], [0, 0, 0]], // S
    [[1, 1, 0], [0, 1, 1], [0, 0, 0]], // Z
    [[1, 0, 0], [1, 1, 1], [0, 0, 0]], // J
    [[0, 0, 1], [1, 1, 1], [0, 0, 0]]  // L
];

// ゲーム状態
let board = [];
let score = 0;
let level = 1;
let lines = 0;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let gameOver = false;
let currentPiece = null;
let nextPiece = null;

// ボードの初期化
function createBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

// ピースの作成
function createPiece(type) {
    return {
        type: type || Math.floor(Math.random() * 7) + 1,
        x: Math.floor(COLS / 2) - 1,
        y: 0,
        shape: SHAPES[type || Math.floor(Math.random() * 7) + 1]
    };
}

// ピースの描画
function drawPiece(ctx, piece, x, y) {
    piece.shape.forEach((row, dy) => {
        row.forEach((value, dx) => {
            if (value) {
                ctx.fillStyle = COLORS[piece.type];
                ctx.fillRect(
                    (x + dx) * BLOCK_SIZE,
                    (y + dy) * BLOCK_SIZE,
                    BLOCK_SIZE - 1,
                    BLOCK_SIZE - 1
                );
            }
        });
    });
}

// ボードの描画
function drawBoard() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    board.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                ctx.fillStyle = COLORS[value];
                ctx.fillRect(
                    x * BLOCK_SIZE,
                    y * BLOCK_SIZE,
                    BLOCK_SIZE - 1,
                    BLOCK_SIZE - 1
                );
            }
        });
    });

    if (currentPiece) {
        drawPiece(ctx, currentPiece, currentPiece.x, currentPiece.y);
    }
}

// 次のピースの描画
function drawNext() {
    nextCtx.fillStyle = '#000';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (nextPiece) {
        const offsetX = (nextCanvas.width / BLOCK_SIZE - nextPiece.shape[0].length) / 2;
        const offsetY = (nextCanvas.height / BLOCK_SIZE - nextPiece.shape.length) / 2;
        drawPiece(nextCtx, nextPiece, offsetX, offsetY);
    }
}

// 衝突判定
function collide(board, piece, x, y) {
    return piece.shape.some((row, dy) => {
        return row.some((value, dx) => {
            if (!value) return false;
            const newX = x + dx;
            const newY = y + dy;
            return (
                newX < 0 ||
                newX >= COLS ||
                newY >= ROWS ||
                (newY >= 0 && board[newY][newX])
            );
        });
    });
}

// ピースの回転
function rotate(piece) {
    const rotated = piece.shape[0].map((_, i) =>
        piece.shape.map(row => row[i]).reverse()
    );
    return {
        ...piece,
        shape: rotated
    };
}

// ピースをボードに固定
function merge(board, piece) {
    piece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                const boardY = piece.y + y;
                const boardX = piece.x + x;
                if (boardY >= 0) {
                    board[boardY][boardX] = piece.type;
                }
            }
        });
    });
}

// ラインの削除
function clearLines() {
    let linesCleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(value => value !== 0)) {
            board.splice(y, 1);
            board.unshift(Array(COLS).fill(0));
            linesCleared++;
            y++; // 同じ行を再チェック
        }
    }
    if (linesCleared > 0) {
        lines += linesCleared;
        score += linesCleared * 100 * level;
        level = Math.floor(lines / 10) + 1;
        dropInterval = Math.max(100, 1000 - (level - 1) * 100);
        updateScore();
    }
}

// スコアの更新
function updateScore() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// ゲームオーバー判定
function checkGameOver() {
    if (currentPiece && collide(board, currentPiece, currentPiece.x, currentPiece.y)) {
        return true;
    }
    return false;
}

// ピースの落下
function dropPiece() {
    if (!currentPiece) return;

    const newY = currentPiece.y + 1;
    if (!collide(board, currentPiece, currentPiece.x, newY)) {
        currentPiece.y = newY;
    } else {
        merge(board, currentPiece);
        clearLines();
        currentPiece = nextPiece;
        nextPiece = createPiece();
        if (checkGameOver()) {
            endGame();
        }
    }
}

// 即座に落下
function hardDrop() {
    if (!currentPiece) return;
    while (!collide(board, currentPiece, currentPiece.x, currentPiece.y + 1)) {
        currentPiece.y++;
        score += 2;
    }
    merge(board, currentPiece);
    clearLines();
    currentPiece = nextPiece;
    nextPiece = createPiece();
    if (checkGameOver()) {
        endGame();
    }
    updateScore();
}

// キーボード入力
document.addEventListener('keydown', (e) => {
    if (gameOver) return;

    if (e.key === 'ArrowLeft') {
        const newX = currentPiece.x - 1;
        if (!collide(board, currentPiece, newX, currentPiece.y)) {
            currentPiece.x = newX;
        }
    } else if (e.key === 'ArrowRight') {
        const newX = currentPiece.x + 1;
        if (!collide(board, currentPiece, newX, currentPiece.y)) {
            currentPiece.x = newX;
        }
    } else if (e.key === 'ArrowDown') {
        dropPiece();
        score += 1;
        updateScore();
    } else if (e.key === 'ArrowUp') {
        const rotated = rotate(currentPiece);
        if (!collide(board, rotated, rotated.x, rotated.y)) {
            currentPiece = rotated;
        }
    } else if (e.key === ' ') {
        e.preventDefault();
        hardDrop();
    }
});

// ゲームループ
function gameLoop(time = 0) {
    if (gameOver) return;

    const deltaTime = time - lastTime;
    lastTime = time;

    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        dropPiece();
        dropCounter = 0;
    }

    drawBoard();
    drawNext();
    requestAnimationFrame(gameLoop);
}

// ゲーム開始
function startGame() {
    board = createBoard();
    score = 0;
    level = 1;
    lines = 0;
    dropCounter = 0;
    dropInterval = 1000;
    lastTime = 0;
    gameOver = false;
    currentPiece = createPiece();
    nextPiece = createPiece();
    updateScore();
    document.getElementById('gameOver').classList.remove('show');
    requestAnimationFrame(gameLoop);
}

// ゲーム終了
function endGame() {
    gameOver = true;
    document.getElementById('gameOver').classList.add('show');
}

// ゲーム開始
startGame();


