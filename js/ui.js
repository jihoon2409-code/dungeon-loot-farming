// DOM 기반 UI 렌더링 (HUD, 인벤토리, 장비, 메시지 로그)
// 이 파일은 main.js 에서 정의되는 전역 `state` 를 참조한다 (실행 시점에는 존재).

function renderHUD() {
  const player = state.player;
  const stats = getPlayerStats(player);
  document.getElementById('floorLabel').textContent = `지하 ${state.floor}층`;
  const hpPct = Math.max(0, (player.hp / stats.maxHp) * 100);
  document.getElementById('hpBarInner').style.width = hpPct + '%';
  document.getElementById('hpText').textContent = `${Math.max(0, Math.round(player.hp))} / ${stats.maxHp}`;
}

function renderEquipment() {
  const player = state.player;
  ['weapon', 'armor', 'accessory'].forEach((slot) => {
    const el = document.querySelector(`.equip-slot[data-slot="${slot}"] .slot-item`);
    const item = player.equipment[slot];
    if (item) {
      el.textContent = `${item.name} (${statsToText(item.stats)})`;
      el.classList.remove('empty');
      el.style.borderColor = item.rarity.color;
      el.onclick = () => {
        if (unequipToInventory(player, slot)) {
          addMessage(`${item.name}을(를) 해제했습니다.`);
          renderAll();
        } else {
          addMessage('인벤토리가 가득 찼습니다.');
        }
      };
    } else {
      el.textContent = '비어있음';
      el.classList.add('empty');
      el.style.borderColor = '';
      el.onclick = null;
    }
  });
}

function renderInventory() {
  const player = state.player;
  const grid = document.getElementById('inventoryGrid');
  grid.innerHTML = '';
  for (let i = 0; i < player.inventoryCapacity; i++) {
    const slotDiv = document.createElement('div');
    slotDiv.className = 'inv-slot';
    const item = player.inventory[i];
    if (item) {
      slotDiv.classList.add(`rarity-${item.rarity.key}`);
      slotDiv.textContent = item.name;
      slotDiv.title = `${item.name}\n${statsToText(item.stats)}`;
      slotDiv.onclick = () => {
        if (item.type === 'potion') {
          consumePotionFromInventory(player, i);
          addMessage(`${item.name}을(를) 마셔 체력을 회복했습니다.`);
        } else {
          equipItemFromInventory(player, i);
          addMessage(`${item.name}을(를) 장착했습니다.`);
        }
        renderAll();
      };
    }
    grid.appendChild(slotDiv);
  }
}

function addMessage(text) {
  state.messages.push(text);
  if (state.messages.length > 40) state.messages.shift();
  renderMessageLog();
}

function renderMessageLog() {
  const log = document.getElementById('messageLog');
  log.innerHTML = '';
  const recent = state.messages.slice(-8);
  for (const m of recent) {
    const div = document.createElement('div');
    div.textContent = m;
    log.appendChild(div);
  }
}

function renderAll() {
  renderHUD();
  renderEquipment();
  renderInventory();
}

function showGameOverScreen() {
  document.getElementById('gameOverOverlay').classList.remove('hidden');
  document.getElementById('gameOverStats').textContent = `도달 층수: 지하 ${state.floor}층`;
}

function hideGameOverScreen() {
  document.getElementById('gameOverOverlay').classList.add('hidden');
}

const ROULETTE_SLOT_WIDTH = 90;
const ROULETTE_TOTAL_SLOTS = 28;
const ROULETTE_TARGET_INDEX = 22;

function openChestModal(chest, floorNum) {
  state.chestModalOpen = true;
  const item = generateChestItem(floorNum);

  const overlay = document.getElementById('chestOverlay');
  const viewport = document.getElementById('rouletteViewport');
  const track = document.getElementById('rouletteTrack');
  const resultPanel = document.getElementById('chestResult');

  resultPanel.classList.add('hidden');
  track.style.transition = 'none';
  track.style.transform = 'translateX(0)';
  track.innerHTML = '';

  for (let i = 0; i < ROULETTE_TOTAL_SLOTS; i++) {
    const slotDiv = document.createElement('div');
    if (i === ROULETTE_TARGET_INDEX) {
      slotDiv.className = `roulette-slot rarity-${item.rarity.key}`;
      slotDiv.textContent = item.name;
    } else {
      const fillerRarity = RARITIES[Math.floor(Math.random() * RARITIES.length)];
      slotDiv.className = `roulette-slot rarity-${fillerRarity.key}`;
      slotDiv.textContent = fillerRarity.label;
    }
    track.appendChild(slotDiv);
  }

  overlay.classList.remove('hidden');

  const targetCenter = ROULETTE_TARGET_INDEX * ROULETTE_SLOT_WIDTH + ROULETTE_SLOT_WIDTH / 2;
  const finalOffset = targetCenter - viewport.clientWidth / 2;

  // Force the reset transform to paint before switching to the animated one,
  // otherwise the browser can coalesce both style changes into a single frame.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      track.style.transition = 'transform 3.2s cubic-bezier(0.1, 0.7, 0.15, 1)';
      track.style.transform = `translateX(-${finalOffset}px)`;
    });
  });

  const onSpinEnd = () => {
    track.removeEventListener('transitionend', onSpinEnd);
    resultPanel.classList.remove('hidden');
    document.getElementById('chestResultText').textContent = `${item.name} (${statsToText(item.stats)})`;
    document.getElementById('chestClaimBtn').onclick = () => {
      if (addItemToInventory(state.player, item)) {
        addMessage(`보물상자에서 ${item.name}을(를) 획득했습니다.`);
      } else {
        addMessage('인벤토리가 가득 차 보물상자 아이템을 놓쳤습니다.');
      }
      overlay.classList.add('hidden');
      state.chestModalOpen = false;
      renderAll();
    };
  };
  track.addEventListener('transitionend', onSpinEnd);
}
