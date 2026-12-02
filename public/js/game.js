const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('gameScore');
const livesDisplay = document.getElementById('gameLives');
const gameMessage = document.getElementById('gameMessage');
const restartButton = document.getElementById('restartGame');

const ramImage = new Image();
ramImage.src = '/images/ram.webp';

const samImage = new Image();
samImage.src = '/images/sam-altman.webp';

const ramWidth = 60;
const ramHeight = 27;
const startingFallSpeed = 150;
const maxFallSpeed = 340;
const samPhotoWidth = 104;
const mouthOffsetX = 48;
const samY = canvas.height - 65;

let samX = canvas.width / 2;
let ramX = (canvas.width - ramWidth) / 2;
let ramY = 30;
let score = 0;
const bestDisplay = document.getElementById('gameBest');
const bestScoreKey = 'cryptoctf-ram-best';
let bestScore = Number(localStorage.getItem(bestScoreKey)) || 0;
bestDisplay.textContent = bestScore;
let lives = 3;
let imageLoadFailed = false;

function updateGameText() {
    if (typeof translateText !== 'function') {
        return;
    }

    restartButton.textContent = lives === 0
        ? translateText('Žaisti dar kartą', 'Play again')
        : translateText('Pradėti žaidimą', 'Start game');

    if (imageLoadFailed) {
        gameMessage.textContent = translateText(
            'Nepavyko įkelti žaidimo paveikslėlių.',
            'The game images could not load.'
        );
    } else if (lives === 0) {
        gameMessage.textContent = translateText(
            `Žaidimas baigtas! Rezultatas: ${score}`,
            `Game over! Score: ${score}`
        );
    }
}

window.addEventListener('site-language-changed', updateGameText);
let previousTime;

function renderGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(
    ramImage,
    ramImage.naturalWidth * 0.014,
    ramImage.naturalHeight * 0.28,
    ramImage.naturalWidth * 0.974,
    ramImage.naturalHeight * 0.44,
    ramX, ramY, ramWidth, ramHeight
    );

    // Align Sam's mouth with the point used to catch the RAM.
    ctx.drawImage(samImage, samX - mouthOffsetX, samY - 42, samPhotoWidth, 104);
}

function resetRam() {
    ramX = Math.random() * (canvas.width - ramWidth);
    ramY = -ramHeight;
}

function moveSamTo(x) {
    const rightLimit = canvas.width - samPhotoWidth + mouthOffsetX;
    samX = Math.max(mouthOffsetX, Math.min(rightLimit, x));
}

window.addEventListener('keydown', (event) => {
    if (!restartButton.hidden || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) {
        return;
    }

    event.preventDefault();

    const step = 12;
    const direction = event.key === 'ArrowLeft' ? -1 : 1;
    moveSamTo(samX + direction * step);
});

function followPointer(event) {
    if (!restartButton.hidden) {
        return;
    }

    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
    moveSamTo(x);
}

canvas.addEventListener('pointerdown', followPointer);
canvas.addEventListener('pointermove', followPointer);

function gameLoop(time) {
    if (previousTime !== undefined) {
        const secondsElapsed = Math.min((time - previousTime) / 1000, 0.05);
        const previousRamBottom = ramY + ramHeight;

        const fallSpeed = Math.min(startingFallSpeed + score * 15, maxFallSpeed);
        ramY += fallSpeed * secondsElapsed;

        const ramBottom = ramY + ramHeight;
        const ramCenterX = ramX + ramWidth / 2;
        const mouthY = samY + 12;
        const reachedMouth = previousRamBottom < mouthY && ramBottom >= mouthY;
        const linedUp = Math.abs(samX - ramCenterX) <= ramWidth / 2 + 12;

        if (reachedMouth && linedUp) {
            score += 1;
            scoreDisplay.textContent = score;
            if (score > bestScore) {
                bestScore = score;
                bestDisplay.textContent = bestScore;
                localStorage.setItem(bestScoreKey, String(bestScore));
            }
            resetRam();
        } else if (ramY >= canvas.height) {
            lives -= 1;
            livesDisplay.textContent = lives;

            if (lives === 0) {
                updateGameText();
                restartButton.hidden = false;
                renderGame();
                return;
            }

            resetRam();
        }
    }

    previousTime = time;
    renderGame();
    requestAnimationFrame(gameLoop);
}

restartButton.addEventListener('click', () => {
    score = 0;
    lives = 3;
    samX = canvas.width / 2;
    ramX = (canvas.width - ramWidth) / 2;
    ramY = 30;
    previousTime = undefined;

    scoreDisplay.textContent = score;
    livesDisplay.textContent = lives;
    gameMessage.textContent = '';
    restartButton.hidden = true;

    requestAnimationFrame(gameLoop);
});

Promise.all([samImage.decode(), ramImage.decode()])
    .then(() => {
        renderGame();
        restartButton.disabled = false;
    })
    .catch(() => {
        imageLoadFailed = true;
        updateGameText();
    });