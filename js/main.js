// 게임 루프 / 입력 / 상태 관리

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let state = null;
let lastTime = 0;

function initGame() {
  state = {
    floor: 1,
    player: null,
    dungeon: null,
    enemies: [],
    groundItems: [],
    chests: [],
    chestModalOpen: false,
    keys: {},
    messages: [],
    gameOver: false,
  };
  loadFloor(1, true);
  hideGameOverScreen();
  renderAll();
  addMessage('던전에 입장했습니다.');
}

function loadFloor(floorNum, isNewGame) {
  const dungeon = generateDungeon(floorNum);
  state.floor = floorNum;
  state.dungeon = dungeon;
  state.groundItems = [];

  if (isNewGame) {
    state.player = createPlayer(dungeon.startPos);
  } else {
    state.player.x = dungeon.startPos.x;
    state.player.y = dungeon.startPos.y;
    const stats = getPlayerStats(state.player);
    state.player.hp = Math.min(stats.maxHp, state.player.hp + stats.maxHp * 0.25);
  }

  state.enemies = spawnEnemiesForFloor(dungeon, floorNum);
  state.chests = spawnChestsForFloor(dungeon, floorNum);
}

function spawnEnemiesForFloor(dungeon, floorNum) {
  const enemies = [];
  const count = Math.min(4 + floorNum, 14);
  const startRoom = dungeon.rooms[0];
  const spawnRooms = dungeon.rooms.filter((r) => r !== startRoom);

  for (let i = 0; i < count; i++) {
    const room = spawnRooms.length
      ? spawnRooms[Math.floor(Math.random() * spawnRooms.length)]
      : dungeon.rooms[0];
    const tx = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
    const ty = room.y + 1 + Math.floor(Math.random() * Math.max(1, room.h - 2));
    const typeDef = pickEnemyType(floorNum);
    const x = tx * TILE + TILE / 2;
    const y = ty * TILE + TILE / 2;
    enemies.push(createEnemy(typeDef, x, y, floorNum));
  }
  return enemies;
}

function spawnChestsForFloor(dungeon, floorNum) {
  if (floorNum % 5 !== 0) return [];
  const rooms = dungeon.rooms;
  const startRoom = rooms[0];
  const stairsRoom = rooms[rooms.length - 1];
  const candidates = rooms.filter((r) => r !== startRoom && r !== stairsRoom);
  const pool = candidates.length ? candidates : rooms.filter((r) => r !== startRoom);
  const room = pool.length ? pool[Math.floor(Math.random() * pool.length)] : rooms[0];
  const tx = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
  const ty = room.y + 1 + Math.floor(Math.random() * Math.max(1, room.h - 2));
  return [{ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2, opened: false }];
}

// --- 입력 처리 ---
const MOVE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'];

window.addEventListener('keydown', (e) => {
  if (MOVE_KEYS.includes(e.code)) e.preventDefault();
  state.keys[e.code] = true;
  if (e.code === 'Space' && !e.repeat) tryPlayerAttack();
});

window.addEventListener('keyup', (e) => {
  state.keys[e.code] = false;
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0) tryPlayerAttack();
});

document.getElementById('restartBtn').addEventListener('click', initGame);
document.getElementById('gameOverRestartBtn').addEventListener('click', initGame);

// --- 전투 ---
function tryPlayerAttack() {
  if (!state || state.gameOver || state.chestModalOpen) return;
  const player = state.player;
  if (player.attackCooldown > 0) return;
  player.attackCooldown = player.attackCooldownMax;
  player.attackAnimTimer = 0.15;

  const stats = getPlayerStats(player);
  const box = getAttackBox(player);

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const enemy = state.enemies[i];
    if (!rectsIntersect(box, enemyBoundingBox(enemy))) continue;
    const { dmg, isCrit } = computeDamage(stats.atk, enemy.def, stats.crit);
    enemy.hp -= dmg;
    addMessage(`${enemy.name}에게 ${dmg}${isCrit ? ' (치명타!)' : ''} 피해를 입혔습니다.`);
    if (enemy.hp <= 0) {
      state.enemies.splice(i, 1);
      onEnemyDeath(enemy);
    }
  }
}

function onEnemyDeath(enemy) {
  addMessage(`${enemy.name}을(를) 처치했습니다.`);
  if (Math.random() < 0.55) {
    const item = generateItem(state.floor);
    state.groundItems.push({ item, x: enemy.x, y: enemy.y });
    addMessage(`${item.name} 아이템이 떨어졌습니다.`);
  }
  renderAll();
}

function onEnemyAttackPlayer(enemy) {
  const player = state.player;
  if (player.invulnTimer > 0) return;
  const stats = getPlayerStats(player);
  const { dmg, isCrit } = computeDamage(enemy.atk, stats.def, 0.05);
  player.hp -= dmg;
  player.invulnTimer = 0.5;
  addMessage(`${enemy.name}에게 ${dmg}${isCrit ? ' (치명타!)' : ''} 피해를 받았습니다.`);
  if (player.hp <= 0) {
    player.hp = 0;
    triggerGameOver();
  }
}

function triggerGameOver() {
  state.gameOver = true;
  renderHUD();
  showGameOverScreen();
}

// --- 이동 ---
function updatePlayerMovement(dt) {
  const player = state.player;
  const keys = state.keys;
  let dx = 0;
  let dy = 0;
  if (keys.ArrowUp || keys.KeyW) dy -= 1;
  if (keys.ArrowDown || keys.KeyS) dy += 1;
  if (keys.ArrowLeft || keys.KeyA) dx -= 1;
  if (keys.ArrowRight || keys.KeyD) dx += 1;

  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    player.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    tryMove(player, dx * player.speed * dt, dy * player.speed * dt, state.dungeon.tiles);
  }
}

function checkItemPickup() {
  const player = state.player;
  for (let i = state.groundItems.length - 1; i >= 0; i--) {
    const gi = state.groundItems[i];
    const dist = Math.hypot(player.x - gi.x, player.y - gi.y);
    if (dist < player.size / 2 + 14) {
      if (addItemToInventory(player, gi.item)) {
        addMessage(`${gi.item.name}을(를) 획득했습니다.`);
        state.groundItems.splice(i, 1);
        renderInventory();
      } else {
        addMessage('인벤토리가 가득 찼습니다.');
      }
    }
  }
}

function checkChests() {
  const player = state.player;
  for (const chest of state.chests) {
    if (chest.opened) continue;
    const dist = Math.hypot(player.x - chest.x, player.y - chest.y);
    if (dist < player.size / 2 + 16) {
      chest.opened = true;
      openChestModal(chest, state.floor);
      break;
    }
  }
}

function checkStairs() {
  const player = state.player;
  const stairs = state.dungeon.stairsPos;
  const dist = Math.hypot(player.x - stairs.x, player.y - stairs.y);
  if (dist < TILE * 0.6) {
    const nextFloor = state.floor + 1;
    addMessage(`지하 ${nextFloor}층으로 내려갑니다.`);
    loadFloor(nextFloor, false);
    renderAll();
  }
}

// --- 업데이트 / 렌더 ---
function update(dt) {
  if (state.gameOver || state.chestModalOpen) return;

  updatePlayerMovement(dt);
  const player = state.player;
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.attackAnimTimer = Math.max(0, player.attackAnimTimer - dt);
  player.invulnTimer = Math.max(0, player.invulnTimer - dt);

  for (const enemy of state.enemies) {
    updateEnemy(enemy, player, dt, state.dungeon.tiles, onEnemyAttackPlayer);
  }

  checkItemPickup();
  checkChests();
  if (!state.chestModalOpen) checkStairs();
  renderHUD();
}

function drawTiles() {
  const tiles = state.dungeon.tiles;
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const t = tiles[y][x];
      ctx.fillStyle = t === TILE_WALL ? '#241d1a' : t === TILE_STAIRS ? '#4a3d1e' : '#2e2622';
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.strokeRect(x * TILE, y * TILE, TILE, TILE);
      if (t === TILE_STAIRS) {
        ctx.fillStyle = '#e0b25c';
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('▼', x * TILE + TILE / 2, y * TILE + TILE / 2);
      }
    }
  }
}

function drawGroundItems() {
  for (const gi of state.groundItems) {
    ctx.fillStyle = gi.item.rarity.color;
    ctx.beginPath();
    ctx.moveTo(gi.x, gi.y - 8);
    ctx.lineTo(gi.x + 8, gi.y);
    ctx.lineTo(gi.x, gi.y + 8);
    ctx.lineTo(gi.x - 8, gi.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.stroke();
  }
}

function drawChests() {
  for (const chest of state.chests) {
    if (chest.opened) continue;
    const w = 28;
    const h = 22;
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(chest.x - w / 2, chest.y - h / 2, w, h);
    ctx.fillStyle = '#e0b25c';
    ctx.fillRect(chest.x - w / 2, chest.y - 3, w, 4);
    ctx.strokeStyle = '#3a2410';
    ctx.strokeRect(chest.x - w / 2, chest.y - h / 2, w, h);
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(chest.x, chest.y - 1, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEnemies() {
  for (const enemy of state.enemies) {
    ctx.fillStyle = enemy.color;
    ctx.fillRect(enemy.x - enemy.size / 2, enemy.y - enemy.size / 2, enemy.size, enemy.size);
    const barW = enemy.size;
    const hpPct = Math.max(0, enemy.hp / enemy.maxHp);
    ctx.fillStyle = '#3a2020';
    ctx.fillRect(enemy.x - barW / 2, enemy.y - enemy.size / 2 - 8, barW, 4);
    ctx.fillStyle = '#e05a5a';
    ctx.fillRect(enemy.x - barW / 2, enemy.y - enemy.size / 2 - 8, barW * hpPct, 4);
  }
}

function drawPlayer() {
  const player = state.player;
  ctx.fillStyle = player.invulnTimer > 0 ? '#ffffff' : '#4da6ff';
  ctx.fillRect(player.x - player.size / 2, player.y - player.size / 2, player.size, player.size);

  ctx.fillStyle = '#ffffff';
  const fx = player.facing === 'left' ? -1 : player.facing === 'right' ? 1 : 0;
  const fy = player.facing === 'up' ? -1 : player.facing === 'down' ? 1 : 0;
  ctx.fillRect(player.x + (fx * player.size) / 2 - 3, player.y + (fy * player.size) / 2 - 3, 6, 6);

  if (player.attackAnimTimer > 0) {
    const box = getAttackBox(player);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
}

function render() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawTiles();
  drawChests();
  drawGroundItems();
  drawEnemies();
  drawPlayer();
}

function loop(ts) {
  if (!lastTime) lastTime = ts;
  let dt = (ts - lastTime) / 1000;
  lastTime = ts;
  if (dt > 0.05) dt = 0.05;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
