const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;

const GRAVITY = 0.15;
const JUMP_FORCE = -4.5;
const TERMINAL_VELOCITY = 4.0;

const PIPE_WIDTH = 52;
const PIPE_GAP = 150;
const PIPE_SPEED = 1.5;
const PIPE_SPACING = 220;
const PIPE_MIN_Y = 120;
const PIPE_MAX_Y = CANVAS_HEIGHT - 120;

const BIRD_X = CANVAS_WIDTH * 0.2;
const BIRD_WIDTH = 34;
const BIRD_HEIGHT = 24;
const HITBOX_SHRINK = 3;

const GROUND_HEIGHT = 60;

let gameState = 'LOGIN';
let canvas, ctx;
let bird = {};
let pipes = [];
let score = 0;
let groundOffset = 0;
let lastFrameTime = 0;
let bobTimer = 0;

function init() {
  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');

  canvas.addEventListener('click', handleInput);
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space') {
      e.preventDefault();
      handleInput();
    }
  });
  canvas.addEventListener('touchstart', function (e) {
    e.preventDefault();
    handleInput();
  });

  document.getElementById('btn-login').addEventListener('click', doLogin);
  document.getElementById('btn-register').addEventListener('click', doRegister);
  document.getElementById('btn-play').addEventListener('click', startGame);
  document.getElementById('btn-leaderboard').addEventListener('click', showLeaderboard);
  document.getElementById('btn-logout').addEventListener('click', doLogout);
  document.getElementById('btn-retry').addEventListener('click', startGame);
  document.getElementById('btn-menu').addEventListener('click', showMenu);
  document.getElementById('btn-back').addEventListener('click', showMenu);

  document.getElementById('password').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') doLogin();
  });

  if (AuthManager.init()) {
    showMenu();
  } else {
    showScreen('login-screen');
  }

  lastFrameTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function showScreen(screenId) {
  document.querySelectorAll('.overlay').forEach(function (el) {
    el.classList.add('hidden');
  });
  if (screenId) {
    document.getElementById(screenId).classList.remove('hidden');
  }
}

function showMenu() {
  gameState = 'MENU';
  var user = AuthManager.getCurrentUser();
  document.getElementById('greeting').textContent = 'שלום, ' + user + '!';
  document.getElementById('best-score').textContent = 'שיא אישי: ' + AuthManager.getBestScore();
  showScreen('menu-screen');
}

function showGameOver() {
  gameState = 'GAMEOVER';
  var result = AuthManager.updateScore(score);
  document.getElementById('final-score').textContent = 'ניקוד: ' + score;
  var newBestEl = document.getElementById('new-best');
  if (result.newBest) {
    newBestEl.classList.remove('hidden');
  } else {
    newBestEl.classList.add('hidden');
  }
  showScreen('gameover-screen');
}

function showLeaderboard() {
  gameState = 'LEADERBOARD';
  var data = AuthManager.getLeaderboard();
  var currentUser = AuthManager.getCurrentUser();
  var tbody = document.getElementById('leaderboard-body');
  tbody.innerHTML = '';
  if (data.length === 0) {
    var tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="3">אין תוצאות עדיין</td>';
    tbody.appendChild(tr);
  } else {
    data.forEach(function (entry, i) {
      var tr = document.createElement('tr');
      if (entry.username === currentUser) tr.classList.add('current-user-row');
      tr.innerHTML = '<td>' + (i + 1) + '</td><td>' + entry.username + '</td><td>' + entry.bestScore + '</td>';
      tbody.appendChild(tr);
    });
  }
  showScreen('leaderboard-screen');
}

function doLogin() {
  var user = document.getElementById('username').value.trim();
  var pass = document.getElementById('password').value;
  var result = AuthManager.login(user, pass);
  if (result.ok) {
    document.getElementById('auth-error').textContent = '';
    showMenu();
  } else {
    document.getElementById('auth-error').textContent = result.error;
  }
}

function doRegister() {
  var user = document.getElementById('username').value.trim();
  var pass = document.getElementById('password').value;
  var result = AuthManager.register(user, pass);
  if (result.ok) {
    document.getElementById('auth-error').textContent = '';
    showMenu();
  } else {
    document.getElementById('auth-error').textContent = result.error;
  }
}

function doLogout() {
  AuthManager.logout();
  document.getElementById('username').value = '';
  document.getElementById('password').value = '';
  gameState = 'LOGIN';
  showScreen('login-screen');
}

function startGame() {
  bird = {
    x: BIRD_X,
    y: CANVAS_HEIGHT / 2,
    velocity: 0,
    rotation: 0
  };
  pipes = [];
  score = 0;
  groundOffset = 0;
  bobTimer = 0;
  gameState = 'READY';
  showScreen(null);
}

function handleInput() {
  if (gameState === 'READY') {
    gameState = 'PLAYING';
    bird.velocity = JUMP_FORCE;
  } else if (gameState === 'PLAYING') {
    bird.velocity = JUMP_FORCE;
  }
}

function gameLoop(timestamp) {
  var deltaTime = timestamp - lastFrameTime;
  lastFrameTime = timestamp;
  if (deltaTime > 33) deltaTime = 33;
  var dt = deltaTime / 16.667;

  drawBackground();

  switch (gameState) {
    case 'READY':
      updateReady(dt);
      drawBird();
      drawGround(dt);
      drawReadyText();
      drawScore();
      break;
    case 'PLAYING':
      updatePlaying(dt);
      drawPipes();
      drawBird();
      drawGround(dt);
      drawScore();
      break;
    case 'GAMEOVER':
      drawPipes();
      drawBird();
      drawGround(0);
      drawScore();
      break;
    default:
      drawGround(dt);
      break;
  }

  requestAnimationFrame(gameLoop);
}

function updateReady(dt) {
  bobTimer += dt * 0.05;
  bird.y = CANVAS_HEIGHT / 2 + Math.sin(bobTimer) * 10;
  bird.rotation = 0;
}

function updatePlaying(dt) {
  bird.velocity += GRAVITY * dt;
  if (bird.velocity > TERMINAL_VELOCITY) bird.velocity = TERMINAL_VELOCITY;
  bird.y += bird.velocity * dt;
  bird.rotation = Math.max(-30, Math.min(70, bird.velocity * 3));

  for (var i = pipes.length - 1; i >= 0; i--) {
    pipes[i].x -= PIPE_SPEED * dt;
    if (!pipes[i].scored && pipes[i].x + PIPE_WIDTH < bird.x) {
      pipes[i].scored = true;
      score++;
    }
    if (pipes[i].x + PIPE_WIDTH < -10) {
      pipes.splice(i, 1);
    }
  }

  if (pipes.length === 0 || pipes[pipes.length - 1].x < CANVAS_WIDTH - PIPE_SPACING) {
    spawnPipe();
  }

  groundOffset = (groundOffset + PIPE_SPEED * dt) % 24;

  if (checkCollision()) {
    showGameOver();
  }
}

function spawnPipe() {
  var gapY = PIPE_MIN_Y + Math.random() * (PIPE_MAX_Y - PIPE_MIN_Y);
  pipes.push({ x: CANVAS_WIDTH + 10, gapY: gapY, scored: false });
}

function checkCollision() {
  var bx = bird.x - BIRD_WIDTH / 2 + HITBOX_SHRINK;
  var by = bird.y - BIRD_HEIGHT / 2 + HITBOX_SHRINK;
  var bw = BIRD_WIDTH - HITBOX_SHRINK * 2;
  var bh = BIRD_HEIGHT - HITBOX_SHRINK * 2;

  if (bird.y + BIRD_HEIGHT / 2 >= CANVAS_HEIGHT - GROUND_HEIGHT) {
    return true;
  }

  if (bird.y - BIRD_HEIGHT / 2 <= 0) {
    bird.y = BIRD_HEIGHT / 2;
    bird.velocity = 0;
  }

  for (var i = 0; i < pipes.length; i++) {
    var pipe = pipes[i];
    if (pipe.x > bird.x + BIRD_WIDTH / 2 || pipe.x + PIPE_WIDTH < bird.x - BIRD_WIDTH / 2) {
      continue;
    }
    var gapTop = pipe.gapY - PIPE_GAP / 2;
    var gapBottom = pipe.gapY + PIPE_GAP / 2;
    if (by < gapTop || by + bh > gapBottom) {
      return true;
    }
  }

  return false;
}

function drawBackground() {
  var gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT - GROUND_HEIGHT);
  gradient.addColorStop(0, '#87CEEB');
  gradient.addColorStop(0.5, '#4EC0CA');
  gradient.addColorStop(1, '#87CEEB');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_HEIGHT);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  drawEllipse(80, 80, 60, 20);
  drawEllipse(280, 120, 50, 15);
  drawEllipse(180, 50, 70, 22);
  drawEllipse(350, 70, 40, 14);
}

function drawEllipse(cx, cy, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGround(dt) {
  ctx.fillStyle = '#8B6914';
  ctx.fillRect(0, CANVAS_HEIGHT - GROUND_HEIGHT, CANVAS_WIDTH, GROUND_HEIGHT);

  ctx.fillStyle = '#4CAF50';
  ctx.fillRect(0, CANVAS_HEIGHT - GROUND_HEIGHT, CANVAS_WIDTH, 10);

  ctx.fillStyle = '#6d9b3a';
  for (var x = -groundOffset; x < CANVAS_WIDTH; x += 24) {
    ctx.fillRect(x, CANVAS_HEIGHT - GROUND_HEIGHT + 2, 6, 8);
  }

  ctx.fillStyle = '#7A5B10';
  for (var x2 = -groundOffset; x2 < CANVAS_WIDTH; x2 += 24) {
    ctx.fillRect(x2, CANVAS_HEIGHT - GROUND_HEIGHT + 14, 12, 4);
  }
}

function drawPipes() {
  for (var i = 0; i < pipes.length; i++) {
    var pipe = pipes[i];
    var gapTop = pipe.gapY - PIPE_GAP / 2;
    var gapBottom = pipe.gapY + PIPE_GAP / 2;

    ctx.fillStyle = '#2E7D32';
    ctx.fillRect(pipe.x, 0, PIPE_WIDTH, gapTop);

    ctx.fillStyle = '#1B5E20';
    ctx.fillRect(pipe.x - 3, gapTop - 26, PIPE_WIDTH + 6, 26);

    ctx.strokeStyle = '#1B5E20';
    ctx.lineWidth = 2;
    ctx.strokeRect(pipe.x, 0, PIPE_WIDTH, gapTop);

    ctx.fillStyle = '#43A047';
    ctx.fillRect(pipe.x + 6, 0, 8, gapTop - 26);

    ctx.fillStyle = '#2E7D32';
    ctx.fillRect(pipe.x, gapBottom, PIPE_WIDTH, CANVAS_HEIGHT - GROUND_HEIGHT - gapBottom);

    ctx.fillStyle = '#1B5E20';
    ctx.fillRect(pipe.x - 3, gapBottom, PIPE_WIDTH + 6, 26);

    ctx.strokeRect(pipe.x, gapBottom, PIPE_WIDTH, CANVAS_HEIGHT - GROUND_HEIGHT - gapBottom);

    ctx.fillStyle = '#43A047';
    ctx.fillRect(pipe.x + 6, gapBottom + 26, 8, CANVAS_HEIGHT - GROUND_HEIGHT - gapBottom - 26);
  }
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rotation * Math.PI / 180);

  ctx.fillStyle = '#FFD700';
  ctx.beginPath();
  ctx.ellipse(0, 0, BIRD_WIDTH / 2, BIRD_HEIGHT / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E6A800';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#FFA000';
  ctx.beginPath();
  var wingOffset = gameState === 'PLAYING' ? Math.sin(performance.now() / 80) * 4 : 0;
  ctx.ellipse(-2, 3 + wingOffset, 10, 7, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(8, -4, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(10, -4, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FF5722';
  ctx.beginPath();
  ctx.moveTo(14, -2);
  ctx.lineTo(22, 2);
  ctx.lineTo(14, 5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawScore() {
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 48px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;
  ctx.fillText(score.toString(), CANVAS_WIDTH / 2, 20);
  ctx.shadowColor = 'transparent';
  ctx.restore();
}

function drawReadyText() {
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px Arial';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 1;
  ctx.fillText('לחץ או הקש לתחילת משחק', CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.7);
  ctx.shadowColor = 'transparent';
  ctx.restore();
}

document.addEventListener('DOMContentLoaded', init);
