// 던전(맵) 절차적 생성

function createGrid(w, h, fill) {
  const g = [];
  for (let y = 0; y < h; y++) g.push(new Array(w).fill(fill));
  return g;
}

function rectsOverlap(a, b, pad) {
  return (
    a.x - pad < b.x + b.w &&
    a.x + a.w + pad > b.x &&
    a.y - pad < b.y + b.h &&
    a.y + a.h + pad > b.y
  );
}

function carveRoom(tiles, room) {
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      tiles[y][x] = TILE_FLOOR;
    }
  }
}

function roomCenter(room) {
  return {
    x: (room.x + room.w / 2) * TILE,
    y: (room.y + room.h / 2) * TILE,
    tx: Math.floor(room.x + room.w / 2),
    ty: Math.floor(room.y + room.h / 2),
  };
}

function widenCorridorPoint(tiles, tx, ty) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = tx + dx, ny = ty + dy;
      if (nx > 0 && nx < MAP_W - 1 && ny > 0 && ny < MAP_H - 1) {
        if (Math.abs(dx) + Math.abs(dy) <= 1) tiles[ny][nx] = TILE_FLOOR;
      }
    }
  }
}

function connectRooms(tiles, c0, c1) {
  let x = c0.tx, y = c0.ty;
  const x1 = c1.tx, y1 = c1.ty;
  while (x !== x1) {
    tiles[y][x] = TILE_FLOOR;
    widenCorridorPoint(tiles, x, y);
    x += x < x1 ? 1 : -1;
  }
  while (y !== y1) {
    tiles[y][x] = TILE_FLOOR;
    widenCorridorPoint(tiles, x, y);
    y += y < y1 ? 1 : -1;
  }
  tiles[y1][x1] = TILE_FLOOR;
}

function generateDungeon(floorNum) {
  const tiles = createGrid(MAP_W, MAP_H, TILE_WALL);
  const rooms = [];
  const roomCount = 6 + Math.floor(Math.random() * 3);
  let attempts = 0;

  while (rooms.length < roomCount && attempts < 300) {
    attempts++;
    const rw = 3 + Math.floor(Math.random() * 4);
    const rh = 3 + Math.floor(Math.random() * 4);
    const rx = 1 + Math.floor(Math.random() * (MAP_W - rw - 2));
    const ry = 1 + Math.floor(Math.random() * (MAP_H - rh - 2));
    const newRoom = { x: rx, y: ry, w: rw, h: rh };
    if (rooms.some((r) => rectsOverlap(r, newRoom, 1))) continue;
    carveRoom(tiles, newRoom);
    rooms.push(newRoom);
  }

  for (let i = 1; i < rooms.length; i++) {
    connectRooms(tiles, roomCenter(rooms[i - 1]), roomCenter(rooms[i]));
  }

  const startRoom = rooms[0];
  const stairsRoom = rooms[rooms.length - 1];
  const stairsCenter = roomCenter(stairsRoom);
  tiles[stairsCenter.ty][stairsCenter.tx] = TILE_STAIRS;

  return {
    tiles,
    rooms,
    startPos: roomCenter(startRoom),
    stairsPos: stairsCenter,
  };
}

function isWallAt(tiles, tx, ty) {
  if (tx < 0 || tx >= MAP_W || ty < 0 || ty >= MAP_H) return true;
  return tiles[ty][tx] === TILE_WALL;
}

function collides(cx, cy, size, tiles) {
  const half = size / 2;
  const corners = [
    [cx - half, cy - half],
    [cx + half, cy - half],
    [cx - half, cy + half],
    [cx + half, cy + half],
  ];
  for (const [px, py] of corners) {
    const tx = Math.floor(px / TILE);
    const ty = Math.floor(py / TILE);
    if (isWallAt(tiles, tx, ty)) return true;
  }
  return false;
}

function tryMove(entity, dx, dy, tiles) {
  if (dx !== 0) {
    const nx = entity.x + dx;
    if (!collides(nx, entity.y, entity.size, tiles)) entity.x = nx;
  }
  if (dy !== 0) {
    const ny = entity.y + dy;
    if (!collides(entity.x, ny, entity.size, tiles)) entity.y = ny;
  }
}
