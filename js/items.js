// 아이템/희귀도/드롭 로직

let __itemIdCounter = 1;

function rollRarity() {
  const total = RARITIES.reduce((s, r) => s + r.weight, 0);
  let roll = Math.random() * total;
  for (const r of RARITIES) {
    if (roll < r.weight) return r;
    roll -= r.weight;
  }
  return RARITIES[0];
}

function rollItemType() {
  const total = ITEM_TYPES.reduce((s, t) => s + t.weight, 0);
  let roll = Math.random() * total;
  for (const t of ITEM_TYPES) {
    if (roll < t.weight) return t;
    roll -= t.weight;
  }
  return ITEM_TYPES[0];
}

function rollChestRarity() {
  const pool = RARITIES.filter((r) => r.key in CHEST_RARITY_WEIGHTS);
  const total = pool.reduce((s, r) => s + CHEST_RARITY_WEIGHTS[r.key], 0);
  let roll = Math.random() * total;
  for (const r of pool) {
    const w = CHEST_RARITY_WEIGHTS[r.key];
    if (roll < w) return r;
    roll -= w;
  }
  return pool[0];
}

function buildItemFromRarityAndType(rarity, typeDef, floorNum) {
  const base = 1 + floorNum * 0.5;
  const stats = {};

  if (typeDef.key === 'weapon') {
    stats.atk = Math.round((3 + base * 2) * rarity.mult);
    stats.crit = +(0.01 * rarity.mult).toFixed(2);
  } else if (typeDef.key === 'armor') {
    stats.def = Math.round((2 + base) * rarity.mult);
    stats.hp = Math.round((5 + base * 3) * rarity.mult);
  } else if (typeDef.key === 'accessory') {
    stats.hp = Math.round((3 + base * 2) * rarity.mult);
    stats.crit = +(0.015 * rarity.mult).toFixed(2);
  } else {
    stats.heal = Math.round((15 + base * 6) * rarity.mult);
  }

  return {
    id: __itemIdCounter++,
    type: typeDef.key,
    rarity,
    name: `${rarity.label} ${typeDef.label}`,
    stats,
    floor: floorNum,
  };
}

function generateItem(floorNum) {
  return buildItemFromRarityAndType(rollRarity(), rollItemType(), floorNum);
}

function generateChestItem(floorNum) {
  return buildItemFromRarityAndType(rollChestRarity(), rollItemType(), floorNum);
}

function statsToText(stats) {
  const parts = [];
  if (stats.atk) parts.push(`공격력 +${stats.atk}`);
  if (stats.def) parts.push(`방어력 +${stats.def}`);
  if (stats.hp) parts.push(`체력 +${stats.hp}`);
  if (stats.crit) parts.push(`치명타 +${Math.round(stats.crit * 100)}%`);
  if (stats.heal) parts.push(`체력 회복 +${stats.heal}`);
  return parts.join(', ');
}

function addItemToInventory(player, item) {
  if (player.inventory.length >= player.inventoryCapacity) return false;
  player.inventory.push(item);
  return true;
}

function equipItemFromInventory(player, invIndex) {
  const item = player.inventory[invIndex];
  if (!item) return;
  const slot = item.type;
  const prev = player.equipment[slot];
  player.equipment[slot] = item;
  if (prev) {
    player.inventory.splice(invIndex, 1, prev);
  } else {
    player.inventory.splice(invIndex, 1);
  }
}

function consumePotionFromInventory(player, invIndex) {
  const item = player.inventory[invIndex];
  if (!item || item.type !== 'potion') return false;
  const stats = getPlayerStats(player);
  player.hp = Math.min(stats.maxHp, player.hp + item.stats.heal);
  player.inventory.splice(invIndex, 1);
  return true;
}

function unequipToInventory(player, slot) {
  const item = player.equipment[slot];
  if (!item) return false;
  if (player.inventory.length >= player.inventoryCapacity) return false;
  player.equipment[slot] = null;
  player.inventory.push(item);
  return true;
}
