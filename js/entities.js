// 플레이어 / 적 / 전투 로직

function createPlayer(startPos) {
  return {
    x: startPos.x,
    y: startPos.y,
    size: 24,
    speed: 200,
    facing: 'down',
    baseHp: 60,
    hp: 60,
    baseAtk: 8,
    baseDef: 2,
    baseCrit: 0.08,
    equipment: { weapon: null, armor: null, accessory: null },
    inventory: [],
    inventoryCapacity: 20,
    attackCooldownMax: 0.4,
    attackCooldown: 0,
    attackAnimTimer: 0,
    isAttacking: false,
    invulnTimer: 0,
    alive: true,
  };
}

function getPlayerStats(player) {
  let atk = player.baseAtk;
  let def = player.baseDef;
  let maxHp = player.baseHp;
  let crit = player.baseCrit;
  for (const slot of ['weapon', 'armor', 'accessory']) {
    const it = player.equipment[slot];
    if (!it) continue;
    atk += it.stats.atk || 0;
    def += it.stats.def || 0;
    maxHp += it.stats.hp || 0;
    crit += it.stats.crit || 0;
  }
  return { atk, def, maxHp, crit };
}

function pickEnemyType(floorNum) {
  const available = ENEMY_TYPES.filter((t) => t.minFloor <= floorNum);
  return available[Math.floor(Math.random() * available.length)];
}

function createEnemy(typeDef, x, y, floorNum) {
  const scale = 1 + (floorNum - 1) * 0.18;
  return {
    type: typeDef.key,
    name: typeDef.name,
    color: typeDef.color,
    x,
    y,
    size: typeDef.size,
    hp: Math.round(typeDef.hp * scale),
    maxHp: Math.round(typeDef.hp * scale),
    atk: Math.round(typeDef.atk * scale),
    def: typeDef.def + Math.floor((floorNum - 1) / 3),
    speed: typeDef.speed,
    aggro: typeDef.aggro,
    attackCooldownMax: 0.8,
    attackCooldown: 0,
    wanderTimer: 0,
    wanderDir: { x: 0, y: 0 },
  };
}

function updateEnemy(enemy, player, dt, tiles, onAttackPlayer) {
  enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.hypot(dx, dy);

  if (dist < enemy.aggro) {
    const meleeRange = enemy.size / 2 + player.size / 2 + 6;
    if (dist > meleeRange) {
      const nx = dx / dist;
      const ny = dy / dist;
      tryMove(enemy, nx * enemy.speed * dt, ny * enemy.speed * dt, tiles);
    } else if (enemy.attackCooldown <= 0) {
      onAttackPlayer(enemy);
      enemy.attackCooldown = enemy.attackCooldownMax;
    }
  } else {
    enemy.wanderTimer -= dt;
    if (enemy.wanderTimer <= 0) {
      enemy.wanderTimer = 1 + Math.random() * 2;
      const ang = Math.random() * Math.PI * 2;
      enemy.wanderDir = { x: Math.cos(ang), y: Math.sin(ang) };
    }
    tryMove(enemy, enemy.wanderDir.x * enemy.speed * 0.3 * dt, enemy.wanderDir.y * enemy.speed * 0.3 * dt, tiles);
  }
}

function computeDamage(atk, def, critChance) {
  let dmg = Math.max(1, Math.round(atk - def));
  const isCrit = Math.random() < critChance;
  if (isCrit) dmg = Math.round(dmg * 1.8);
  return { dmg, isCrit };
}

function getAttackBox(player) {
  const range = TILE * 0.85;
  const width = player.size + 14;
  switch (player.facing) {
    case 'up':
      return { x: player.x - width / 2, y: player.y - range, w: width, h: range };
    case 'down':
      return { x: player.x - width / 2, y: player.y, w: width, h: range };
    case 'left':
      return { x: player.x - range, y: player.y - width / 2, w: range, h: width };
    case 'right':
    default:
      return { x: player.x, y: player.y - width / 2, w: range, h: width };
  }
}

function rectsIntersect(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function enemyBoundingBox(enemy) {
  return { x: enemy.x - enemy.size / 2, y: enemy.y - enemy.size / 2, w: enemy.size, h: enemy.size };
}
