// 전역 상수 정의
const TILE = 32;
const MAP_W = 25;
const MAP_H = 18;
const CANVAS_W = MAP_W * TILE;
const CANVAS_H = MAP_H * TILE;

const TILE_WALL = 0;
const TILE_FLOOR = 1;
const TILE_STAIRS = 2;

const RARITIES = [
  { key: 'common',    label: '일반', color: '#b0b0b0', weight: 60, mult: 1.0 },
  { key: 'rare',      label: '레어', color: '#4da6ff', weight: 25, mult: 1.4 },
  { key: 'epic',      label: '에픽', color: '#b366ff', weight: 12, mult: 1.9 },
  { key: 'legendary', label: '전설', color: '#ffb347', weight: 3,  mult: 2.6 },
];

// 보물상자는 일반 등급 없이, 더 좋은 등급 위주로 나오도록 별도 가중치를 둔다.
const CHEST_RARITY_WEIGHTS = { rare: 45, epic: 40, legendary: 15 };

const ITEM_TYPES = [
  { key: 'weapon',    label: '검',   weight: 30 },
  { key: 'armor',     label: '갑옷', weight: 30 },
  { key: 'accessory', label: '반지', weight: 15 },
  { key: 'potion',    label: '포션', weight: 25 },
];

const ENEMY_TYPES = [
  { key: 'slime',    name: '슬라임',   color: '#5cd65c', hp: 18, atk: 4, def: 0, speed: 60, aggro: 140, size: 22, minFloor: 1 },
  { key: 'goblin',   name: '고블린',   color: '#3fae3f', hp: 26, atk: 6, def: 1, speed: 90, aggro: 170, size: 24, minFloor: 1 },
  { key: 'skeleton', name: '스켈레톤', color: '#dcdcdc', hp: 22, atk: 7, def: 0, speed: 80, aggro: 180, size: 24, minFloor: 2 },
  { key: 'orc',      name: '오크',     color: '#a0522d', hp: 42, atk: 9, def: 3, speed: 55, aggro: 150, size: 28, minFloor: 3 },
];
