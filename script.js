const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 800;
canvas.height = 600;

// UI Elements
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalSub = document.getElementById('modalSub');
const startBtn = document.getElementById('startBtn');

// Sound Effects via Web Audio API (No External Audio Files Needed!)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(freq, type, duration) {
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

// Game State
let score = 0;
let highScore = localStorage.getItem('space_high_score') || 0;
highScoreEl.innerText = highScore;
let gameActive = false;

// Player Ship
class Player {
  constructor() {
    this.x = canvas.width / 2;
    this.y = canvas.height - 60;
    this.size = 20;
    this.speed = 8;
  }

  draw() {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(this.x, this.y - this.size);
    ctx.lineTo(this.x - this.size, this.y + this.size);
    ctx.lineTo(this.x + this.size, this.y + this.size);
    ctx.closePath();
    ctx.fillStyle = '#00ffcc';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#00ffcc';
    ctx.fill();
    ctx.restore();
  }
}

// Lasers
class Bullet {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.speed = 10;
  }

  draw() {
    ctx.fillStyle = '#ff0055';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff0055';
    ctx.fillRect(this.x - 2, this.y, 4, 15);
  }

  update() {
    this.y -= this.speed;
  }
}

// Enemies
class Enemy {
  constructor() {
    this.x = Math.random() * (canvas.width - 40) + 20;
    this.y = -30;
    this.size = Math.random() * 15 + 15;
    this.speed = Math.random() * 2 + 2;
    this.color = `hsl(${Math.random() * 360}, 100%, 50%)`;
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.color;
    ctx.fillRect(this.x - this.size/2, this.y - this.size/2, this.size, this.size);
  }

  update() {
    this.y += this.speed;
  }
}

// Explosions
class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.vx = (Math.random() - 0.5) * 6;
    this.vy = (Math.random() - 0.5) * 6;
    this.alpha = 1;
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, 3, 3);
    ctx.restore();
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= 0.02;
  }
}

let player = new Player();
let bullets = [];
let enemies = [];
let particles = [];
let keys = {};

// Event Listeners
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space' && gameActive) {
    bullets.push(new Bullet(player.x, player.y));
    playSound(600, 'square', 0.1);
  }
});

window.addEventListener('keyup', e => keys[e.code] = false);

canvas.addEventListener('mousemove', e => {
  if (gameActive) {
    const rect = canvas.getBoundingClientRect();
    player.x = e.clientX - rect.left;
  }
});

canvas.addEventListener('click', () => {
  if (gameActive) {
    bullets.push(new Bullet(player.x, player.y));
    playSound(600, 'square', 0.1);
  }
});

// Spawn Enemies
setInterval(() => {
  if (gameActive) {
    enemies.push(new Enemy());
  }
}, 800);

// Game Loop
function animate() {
  requestAnimationFrame(animate);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!gameActive) return;

  // Player Movement
  if (keys['ArrowLeft'] && player.x > 30) player.x -= player.speed;
  if (keys['ArrowRight'] && player.x < canvas.width - 30) player.x += player.speed;

  player.draw();

  // Handle Bullets
  bullets.forEach((bullet, index) => {
    bullet.update();
    bullet.draw();
    if (bullet.y < 0) bullets.splice(index, 1);
  });

  // Handle Particles
  particles.forEach((particle, index) => {
    if (particle.alpha <= 0) particles.splice(index, 1);
    else {
      particle.update();
      particle.draw();
    }
  });

  // Handle Enemies
  enemies.forEach((enemy, eIndex) => {
    enemy.update();
    enemy.draw();

    // Check Player Collision
    const dist = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    if (dist < player.size + enemy.size / 2) {
      endGame();
    }

    // Check Bullet Collision
    bullets.forEach((bullet, bIndex) => {
      const bDist = Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y);
      if (bDist < enemy.size) {
        // Explosion Effect
        for (let i = 0; i < 15; i++) {
          particles.push(new Particle(enemy.x, enemy.y, enemy.color));
        }
        playSound(150, 'sawtooth', 0.2);

        score += 100;
        scoreEl.innerText = score;

        enemies.splice(eIndex, 1);
        bullets.splice(bIndex, 1);
      }
    });

    if (enemy.y > canvas.height) enemies.splice(eIndex, 1);
  });
}

function endGame() {
  gameActive = false;
  playSound(100, 'sawtooth', 0.5);
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('space_high_score', highScore);
    highScoreEl.innerText = highScore;
  }
  modalTitle.innerText = "GAME OVER";
  modalSub.innerText = `FINAL SCORE: ${score}`;
  startBtn.innerText = "PLAY AGAIN";
  modal.style.display = 'block';
}

startBtn.addEventListener('click', () => {
  score = 0;
  scoreEl.innerText = score;
  bullets = [];
  enemies = [];
  particles = [];
  player.x = canvas.width / 2;
  gameActive = true;
  modal.style.display = 'none';
  audioCtx.resume();
});

animate();