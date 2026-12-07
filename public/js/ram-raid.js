// RAM RAID zaidimas

const raidCanvas = document.getElementById('raidCanvas');
const ctx = raidCanvas.getContext('2d');
const raidPower = document.getElementById('raidPower');
const raidPowerTime = document.getElementById('raidPowerTime');

const TILE_SIZE = 40;

// Labirinto struktura
const mazeTemplate = [
    '###############',
    '#P....#.#....G#',
    '#.###.#.#.###.#',
    '#.............#',
    '###.#.###.#.###',
    '#o..#..G..#..o#',
    '#.#.##.##.#.#.#',
    '#.............#',
    '#.###.#.#.###.#',
    '#G....#.#....G#',
    '###############'
];

let maze = mazeTemplate.map(row => row.split(''));

// Zaidimo veikejai
let player = null;
let ghosts = [];

// Veikeju paveiksleliai
const playerImage = new Image();
const ghostImage = new Image();

// Pradiniu poziciju nustatymas
function initializeMaze() {

    maze = mazeTemplate.map(row => row.split(''));

    ghosts = [];

    for (let y = 0; y < maze.length; y++) {

        for (let x = 0; x < maze[y].length; x++) {

            if (maze[y][x] === 'P') {

                player = {
                    x,
                    y,
                    spawnX: x,
                    spawnY: y
                };
                maze[y][x] = ' ';

            } else if (maze[y][x] === 'G') {

                ghosts.push({
                    x,
                    y,
                    spawnX: x,
                    spawnY: y,
                    type: ghosts.length % 2 === 0
                        ? 'chase'
                        : 'random',
                    previousX: null,
                    previousY: null,
                    eaten: false
                });
                maze[y][x] = ' ';
            }
        }
    }
}

// Esamos svetaines temos spalvos
function getThemeColor(variable, fallback) {

    return getComputedStyle(document.body)
        .getPropertyValue(variable)
        .trim() || fallback;
}

// Labirinto piesimas
function drawMaze() {

    const primary = getThemeColor(
        '--color-primary', '#26bd50'
    );

    const border = getThemeColor(
        '--color-border-green', '#347d48'
    );

    const panel = getThemeColor(
        '--color-panel', '#0c0f0d'
    );

    ctx.fillStyle = '#050805';

    ctx.fillRect(
        0, 0,
        raidCanvas.width,
        raidCanvas.height
    );

    for (let y = 0; y < maze.length; y++) {

        for (let x = 0; x < maze[y].length; x++) {

            const cell = maze[y][x];

            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;

            // Sienos
            if (cell === '#') {

                ctx.fillStyle = panel;

                ctx.fillRect(
                    px + 2,
                    py + 2,
                    TILE_SIZE - 4,
                    TILE_SIZE - 4
                );

                ctx.strokeStyle = border;

                ctx.strokeRect(
                    px + 2,
                    py + 2,
                    TILE_SIZE - 4,
                    TILE_SIZE - 4
                );

            // Paprasti taskai
            } else if (cell === '.') {

                ctx.fillStyle = primary;

                ctx.beginPath();

                ctx.arc(
                    px + TILE_SIZE / 2,
                    py + TILE_SIZE / 2,
                    3,
                    0,
                    Math.PI * 2
                );

                ctx.fill();

            // Specialus RAM moduliai
            } else if (cell === 'o') {

                drawRam(px, py);
            }
        }
    }
}

// RAM modulio piesimas
function drawRam(x, y) {

    ctx.fillStyle = '#26bd50';

    ctx.fillRect(x + 5, y + 12, 30, 15);

    ctx.fillStyle = '#10251a';

    for (let i = 0; i < 4; i++) {

        ctx.fillRect(
            x + 8 + i * 6,
            y + 15,
            5,
            8
        );
    }

    ctx.fillStyle = '#d4af37';

    for (let i = 0; i < 9; i++) {

        ctx.fillRect(
            x + 7 + i * 3,
            y + 27,
            2,
            3
        );
    }
}
// Sklandzios veikejo pozicijos skaiciavimas
function getRenderPosition(character) {

    if (!character.animation) {
        return {
            x: character.x,
            y: character.y
        };
    }

    const animation = character.animation;

    const progress = Math.min(
        1,
        (performance.now() - animation.startedAt) /
        animation.duration
    );

    return {
        x: animation.fromX +
            (character.x - animation.fromX) * progress,

        y: animation.fromY +
            (character.y - animation.fromY) * progress
    };
}

// Naujos pozicijos nustatymas su animacija
function animateMovement(character, x, y, duration) {

    const position = getRenderPosition(character);

    character.animation = {
        fromX: position.x,
        fromY: position.y,
        startedAt: performance.now(),
        duration
    };

    character.x = x;
    character.y = y;
}

// Pozicijos pakeitimas be animacijos
function teleportCharacter(character, x, y) {

    character.x = x;
    character.y = y;
    character.animation = null;
}
// Veikejo piesimas
function drawCharacter(image, character, fallbackColor) {

    const size = TILE_SIZE - 4;

    const position = getRenderPosition(character);

    const x = position.x * TILE_SIZE + 2;
    const y = position.y * TILE_SIZE + 2;

    if (image.complete && image.naturalWidth > 0) {

        // Islaikome paveikslelio proporcijas
        const scale = Math.min(
            size / image.naturalWidth,
            size / image.naturalHeight
        );

        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;

        ctx.drawImage(
            image,
            x + (size - width) / 2,
            y + (size - height) / 2,
            width,
            height
        );

    } else {

        // Atsarginis vaizdas, jei paveikslelis neuzkrautas
        ctx.fillStyle = fallbackColor;

        ctx.beginPath();

        ctx.arc(
            x + size / 2,
            y + size / 2,
            size / 2,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }
}

// Visos zaidimo scenos piesimas
function drawGame() {
    // Likusios RAM galios trukmes rodymas
    raidPower.hidden = !isPowered();

    raidPowerTime.textContent = Math.max(
        0,
        Math.ceil((powerUntil - Date.now()) / 1000)
    );

    drawMaze();
    // RAM galios aura aplink zaideja
    if (isPowered()) {
        const position = getRenderPosition(player);

        ctx.save();

        ctx.strokeStyle = '#4b9eff';
        ctx.lineWidth = 3;

        ctx.shadowColor = '#4b9eff';
        ctx.shadowBlur = 12;

        ctx.beginPath();

        ctx.arc(
            position.x * TILE_SIZE + TILE_SIZE / 2,
            position.y * TILE_SIZE + TILE_SIZE / 2,
            TILE_SIZE / 2 - 2,
            0,
            Math.PI * 2
        );

        ctx.stroke();

        ctx.restore();
    }

    // Mirksintis zaidejas nelieciamumo metu
    ctx.save();

    if (Date.now() < invulnerableUntil) {

        ctx.globalAlpha =
            Math.floor(Date.now() / 120) % 2 === 0
                ? 0.3
                : 1;
    }

    drawCharacter(
        playerImage,
        player,
        '#26bd50'
    );

    ctx.restore();

    ghosts.forEach(ghost => {

        if (ghost.eaten) {
            return;
        }

        ctx.save();

        if (isPowered()) {

            ctx.globalAlpha = 0.6;
            ctx.shadowColor = '#4b9eff';
            ctx.shadowBlur = 10;
        }

        drawCharacter(
            ghostImage,
            ghost,
            '#ff6464'
        );

        ctx.restore();
    });
}
// Zaidimo valdymas

const raidStart = document.getElementById('raidStart');

let gameRunning = false;
let gameTimer = null;
let animationFrame = null;
// Zaidimo statistika
const raidScore = document.getElementById('raidScore');
const raidLives = document.getElementById('raidLives');
const raidLevel = document.getElementById('raidLevel');
const raidBest = document.getElementById('raidBest');
const raidMessage = document.getElementById('raidMessage');

let score = 0;
let lives = 3;
let level = 1;

let bestScore = 0;

// Issaugoto rekordo gavimas
try {
    bestScore = Number(localStorage.getItem('ramRaidBest')) || 0;
} catch {
    bestScore = 0;
}

const MOVE_INTERVAL = 150;
// Vaiduokliu judejimo daznis
const GHOST_BASE_INTERVAL = 300;
const GHOST_MIN_INTERVAL = 150;
const GHOST_SPEED_STEP = 30;

let ghostMoveElapsed = 0;

// Laikinas nelieciamumas praradus gyvybe
const RESPAWN_PROTECTION = 2000;

let invulnerableUntil = 0;
// RAM modulio suteikiama galia
const POWER_DURATION = 8000;
const GHOST_REWARD = 200;

let powerUntil = 0;
// Galimos judejimo kryptys
const ghostDirections = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 }
];

// Dabartine ir norima judejimo kryptis
let direction = { x: 0, y: 0 };
let nextDirection = { x: 0, y: 0 };

// Valdymo klavisai
const directions = {
    ArrowUp:    { x: 0, y: -1 },
    ArrowDown:  { x: 0, y: 1 },
    ArrowLeft:  { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },

    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 }
};

// Tikriname, ar langelis yra praeinamas
function canMove(x, y) {

    return y >= 0 &&
        y < maze.length &&
        x >= 0 &&
        x < maze[y].length &&
        maze[y][x] !== '#';
}
// Zaidėjo judejimas
function movePlayer() {

    // Bandome pakeisti judejimo krypti
    if (canMove(
        player.x + nextDirection.x,
        player.y + nextDirection.y
    )) {
        direction = { ...nextDirection };
    }

    // Apskaiciuojame kita pozicija
    const nextX = player.x + direction.x;
    const nextY = player.y + direction.y;

    // Judame tik jei nera sienos
    if (canMove(nextX, nextY) &&
        (nextX !== player.x || nextY !== player.y)) {

        animateMovement(
            player,
            nextX,
            nextY,
            MOVE_INTERVAL
        );
    }
}
// Klaviaturos valdymas
document.addEventListener('keydown', event => {

    const key = event.key.length === 1
        ? event.key.toLowerCase()
        : event.key;

    const selectedDirection = directions[key];

    if (!selectedDirection || !gameRunning) {
        return;
    }

    // Neleidziame rodyklems slinkti puslapio
    event.preventDefault();

    nextDirection = { ...selectedDirection };
});
// Mobiliojo valdymo mygtukai
document.querySelectorAll('.raid-direction')
    .forEach(button => {

        button.addEventListener('click', () => {

            if (!gameRunning) {
                return;
            }

            const key = button.dataset.direction;
            const selectedDirection = directions[key];

            if (selectedDirection) {

                nextDirection = {
                    ...selectedDirection
                };
            }
        });
    });
    // Valdymas braukiant pirstu

let touchStartX = 0;
let touchStartY = 0;

const MIN_SWIPE_DISTANCE = 20;

raidCanvas.addEventListener('touchstart', event => {

    if (!gameRunning || event.touches.length !== 1) {
        return;
    }

    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;

}, { passive: true });

raidCanvas.addEventListener('touchmove', event => {

    if (!gameRunning || event.touches.length !== 1) {
        return;
    }

    event.preventDefault();

    const touch = event.touches[0];

    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;

    if (Math.max(
        Math.abs(deltaX),
        Math.abs(deltaY)
    ) < MIN_SWIPE_DISTANCE) {

        return;
    }

    // Nustatoma pagrindine braukimo kryptis
    if (Math.abs(deltaX) > Math.abs(deltaY)) {

        nextDirection = {
            x: deltaX > 0 ? 1 : -1,
            y: 0
        };

    } else {

        nextDirection = {
            x: 0,
            y: deltaY > 0 ? 1 : -1
        };
    }

    touchStartX = touch.clientX;
    touchStartY = touch.clientY;

}, { passive: false });
// Zaidimo statistikos atnaujinimas
function updateStats() {

    raidScore.textContent = score;
    raidLives.textContent = lives;
    raidLevel.textContent = level;
    raidBest.textContent = bestScore;
}

// Rekordo atnaujinimas
function updateBestScore() {

    if (score > bestScore) {

        bestScore = score;

        try {
            localStorage.setItem(
                'ramRaidBest',
                String(bestScore)
            );
        } catch {
            // Zaidimas veikia ir be localStorage
        }
    }
}
// Tasku ir RAM moduliu rinkimas
function collectItems() {

    const cell = maze[player.y][player.x];

    // Paprastas taskas
    if (cell === '.') {

        score += 10;
        maze[player.y][player.x] = ' ';

    // Specialus RAM modulis
    } else if (cell === 'o') {

        score += 50;
        maze[player.y][player.x] = ' ';

        // Aktyvuojama RAM galia
        powerUntil = Date.now() + POWER_DURATION;
    } else {

        return;
    }

    updateBestScore();
    updateStats();
}
// Trumpiausiu atstumu iki zaidejo skaiciavimas
function getPlayerDistances() {

    const distances = maze.map(row =>
        row.map(() => Infinity)
    );

    const queue = [
        { x: player.x, y: player.y }
    ];

    distances[player.y][player.x] = 0;

    let head = 0;

    while (head < queue.length) {

        const current = queue[head++];

        for (const dir of ghostDirections) {

            const x = current.x + dir.x;
            const y = current.y + dir.y;

            if (!canMove(x, y)) {
                continue;
            }

            if (distances[y][x] !== Infinity) {
                continue;
            }

            distances[y][x] =
                distances[current.y][current.x] + 1;

            queue.push({ x, y });
        }
    }

    return distances;
}
// Vaiduokliu greitis pagal zaidimo lygi
function getGhostInterval() {

    return Math.max(
        GHOST_MIN_INTERVAL,
        GHOST_BASE_INTERVAL -
        (level - 1) * GHOST_SPEED_STEP
    );
}
// Vaiduokliu judejimas
function moveGhosts() {

    const distances = getPlayerDistances();

    for (const ghost of ghosts) {
        // Pagauti vaiduokliai laikinai nejuda
        if (ghost.eaten) {
            continue;
        }

        // Visos galimos kryptys
        let possibleMoves = ghostDirections
            .map(dir => ({
                x: ghost.x + dir.x,
                y: ghost.y + dir.y
            }))
            .filter(pos => canMove(pos.x, pos.y));

        if (possibleMoves.length === 0) {
            continue;
        }

        let nextMove;

        // Zaidejo persekiojimas
        // Vaiduokliai bega nuo sustiprejusio zaidejo
        if (isPowered()) {

            possibleMoves.sort((a, b) =>
                distances[b.y][b.x] -
                distances[a.y][a.x]
            );

            nextMove = possibleMoves[0];

        // Iprastas zaidejo persekiojimas
        } else if (ghost.type === 'chase') {

            possibleMoves.sort((a, b) =>
                distances[a.y][a.x] -
                distances[b.y][b.x]
            );

            nextMove = possibleMoves[0];

        // Atsitiktinis judejimas
        } else {

            // Vengiame nuolatinio vaiksciojimo pirmyn ir atgal
            const forwardMoves = possibleMoves.filter(pos =>
                pos.x !== ghost.previousX ||
                pos.y !== ghost.previousY
            );

            if (forwardMoves.length > 0) {
                possibleMoves = forwardMoves;
            }

            const randomIndex = Math.floor(
                Math.random() * possibleMoves.length
            );

            nextMove = possibleMoves[randomIndex];
        }

        // Ankstesnes pozicijos issaugojimas
        ghost.previousX = ghost.x;
        ghost.previousY = ghost.y;

        // Nauja vaiduoklio pozicija su animacija
        animateMovement(
            ghost,
            nextMove.x,
            nextMove.y,
            Math.floor(getGhostInterval() / MOVE_INTERVAL)
                * MOVE_INTERVAL
        );
    }
}
// Veikeju grazinimas i pradines pozicijas
function resetCharacters() {

    teleportCharacter(
        player,
        player.spawnX,
        player.spawnY
    );

    direction = { x: 0, y: 0 };
    nextDirection = { x: 0, y: 0 };

    for (const ghost of ghosts) {

        teleportCharacter(
            ghost,
            ghost.spawnX,
            ghost.spawnY
        );

        ghost.previousX = null;
        ghost.previousY = null;
    }
}

// Zaidimo pabaiga
function endGame() {

    gameRunning = false;

    clearInterval(gameTimer);
    gameTimer = null;
    cancelAnimationFrame(animationFrame);
    animationFrame = null;

    updateBestScore();
    updateStats();

    raidMessage.hidden = false;

    drawGame();
}

// Susidurimu su vaiduokliais tikrinimas
function checkCollisions() {

    for (const ghost of ghosts) {

        if (ghost.eaten) {
            continue;
        }

        if (player.x !== ghost.x ||
            player.y !== ghost.y) {

            continue;
        }

        // Zaidejas turi RAM galia
        if (isPowered()) {

            ghost.eaten = true;

            score += GHOST_REWARD;

            updateBestScore();
            updateStats();

            continue;
        }

        // Laikinas nelieciamumas
        if (Date.now() < invulnerableUntil) {
            continue;
        }

        // Gyvybes praradimas
        lives--;

        updateStats();

        if (lives <= 0) {

            endGame();

        } else {

            resetCharacters();

            invulnerableUntil =
                Date.now() + RESPAWN_PROTECTION;
        }

        return true;
    }

    return false;
}
// Tikriname, ar RAM galia aktyvi
function isPowered() {

    return Date.now() < powerUntil;
}

// RAM galios pabaiga
function updatePowerState() {

    if (powerUntil !== 0 && !isPowered()) {

        powerUntil = 0;

        for (const ghost of ghosts) {

            if (ghost.eaten) {

                teleportCharacter(
                    ghost,
                    ghost.spawnX,
                    ghost.spawnY
                );

                ghost.previousX = null;
                ghost.previousY = null;

                ghost.eaten = false;
            }
        }
    }
}
// Tikriname, ar visi taskai surinkti
function isLevelCompleted() {

    return !maze.some(row =>
        row.some(cell =>
            cell === '.' || cell === 'o'
        )
    );
}
// Perejimas i kita lygi
function nextLevel() {

    level++;

    // Atkuriamas labirintas ir veikejai
    initializeMaze();

    // Atstatomos judejimo kryptys
    direction = { x: 0, y: 0 };
    nextDirection = { x: 0, y: 0 };

    // Atstatomi laikmaciai
    ghostMoveElapsed = 0;
    powerUntil = 0;
    invulnerableUntil = 0;

    updateStats();

    drawGame();
}
// Pagrindinis zaidimo ciklas
function gameLoop() {

    if (!gameRunning) {
        return;
    }

    updatePowerState();

    // Laukiame pirmojo zaidejo judesio
    if (direction.x === 0 &&
        direction.y === 0 &&
        nextDirection.x === 0 &&
        nextDirection.y === 0) {

        drawGame();
        return;
    }

    movePlayer();

    collectItems();

    // Tikriname, ar lygis uzbaigtas
    if (isLevelCompleted()) {

        nextLevel();
        return;
    }

    // Susidurimas po zaidejo judesio
    if (checkCollisions()) {

        drawGame();
        return;
    }

    // Vaiduokliu judejimo laikmatis
    ghostMoveElapsed += MOVE_INTERVAL;

    const ghostInterval = getGhostInterval();

    if (ghostMoveElapsed >= ghostInterval) {

        ghostMoveElapsed -= ghostInterval;

        moveGhosts();

        // Susidurimas po vaiduokliu judesio
        if (checkCollisions()) {

            drawGame();
            return;
        }
    }

    drawGame();
}
// Sklandaus zaidimo atvaizdavimo ciklas
function renderLoop() {

    if (!gameRunning) {

        animationFrame = null;
        return;
    }

    drawGame();

    animationFrame =
        requestAnimationFrame(renderLoop);
}

// Naujo zaidimo pradzia
function startGame() {

    clearInterval(gameTimer);
    cancelAnimationFrame(animationFrame);

    initializeMaze();

    // Pradine zaidimo statistika
    score = 0;
    lives = 3;
    level = 1;
    ghostMoveElapsed = 0;
    invulnerableUntil = 0;
    powerUntil = 0;

    raidMessage.hidden = true;

    direction = { x: 0, y: 0 };
    nextDirection = { x: 0, y: 0 };

    gameRunning = true;

    updateStats();

    gameTimer = setInterval(
        gameLoop,
        MOVE_INTERVAL
    );

    drawGame();
    animationFrame =
        requestAnimationFrame(renderLoop);
}

// Zaidimo paleidimo mygtukas
raidStart.addEventListener('click', startGame);

raidStart.disabled = false;
// Zaidimo inicializavimas
initializeMaze();

// Pers piesimas uzkrovus paveikslelius
playerImage.onload = drawGame;
ghostImage.onload = drawGame;

playerImage.src = '/images/ceo.png';
ghostImage.src = '/images/vaiduoklis.png';

// Temos pasikeitimo stebejimas
const themeObserver = new MutationObserver(drawGame);

themeObserver.observe(document.documentElement, {
    attributes: true
});

// Pradinis vaizdas ir statistika
updateStats();
drawGame();