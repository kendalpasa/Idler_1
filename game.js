const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Assets
const assets = {
  floor: new Image(),
  mainroom_walls: new Image(),
  courtyard_floor1: new Image(),
  courtyard_floor2: new Image(),
  courtyard_wall1: new Image(),
  courtyard_wall2: new Image(),
  courtyard_wall3: new Image(),
  courtyard_wall4: new Image(),
  door1: new Image(),
  door1_open: new Image(),
  character: new Image(),
  coin1: new Image(),
  coin2: new Image(),
  coin3: new Image(),
  shop_maid: new Image(),
  shop_table: new Image(),
  wheelbarrow: new Image(),
};

assets.floor.src = "Assets/floor.png";
assets.mainroom_walls.src = "Assets/mainroom_walls.png";
assets.courtyard_floor1.src = "Assets/courtyard_floor1.png";
assets.courtyard_floor2.src = "Assets/courtyard_floor2.png";
assets.courtyard_wall1.src = "Assets/courtyard_wall1.png";
assets.courtyard_wall2.src = "Assets/courtyard_wall2.png";
assets.courtyard_wall3.src = "Assets/courtyard_wall3.png";
assets.courtyard_wall4.src = "Assets/courtyard_wall4.png";
assets.door1.src = "Assets/door1.png";
assets.door1_open.src = "Assets/door1_open.png";
assets.character.src = "Assets/character.png";
assets.coin1.src = "Assets/coin1.png";
assets.coin2.src = "Assets/coin2.png";
assets.coin3.src = "Assets/coin3.png";
assets.shop_maid.src = "Assets/shop_maid.png";
assets.shop_table.src = "Assets/shop_table.png";
assets.wheelbarrow.src = "Assets/wheelbarrow.png";

// Game State
const gameState = {
  money: GAME_CONFIG.startingMoney,
  cargo: [],
  maxCapacity: GAME_CONFIG.startingCapacity,
  playerSpeed: GAME_CONFIG.startingSpeed,
  valueMultiplier: GAME_CONFIG.startingMultiplier,
  gatherPower: GAME_CONFIG.startingGatherPower,
  roomBounds: { ...GAME_CONFIG.initialBounds },
  currentRoom: "mainHall", // "mainHall" | "courtyard"
  hasWheelbarrow: false,
  courtyardUnlocked: false,
  isPaused: false,
  isUpgradeOpen: false,
  isDevOpen: false,
};

// Player
const player = {
  x: GAME_CONFIG.playerStartX,
  y: GAME_CONFIG.playerStartY,
  baseWidth: 16,
  baseHeight: 16,
  facingLeft: false,
  get width() {
    return this.baseWidth * GAME_CONFIG.pixelScale;
  },
  get height() {
    return this.baseHeight * GAME_CONFIG.pixelScale;
  },
};

// Smooth-following Wheelbarrow Entity
const wheelbarrow = {
  x: GAME_CONFIG.playerStartX - 68,
  y: GAME_CONFIG.playerStartY,
  facingLeft: false,
  initialized: false,
};

function spawnWheelbarrowNearPlayer() {
  wheelbarrow.x = player.x - GAME_CONFIG.wheelbarrow.followDistance;
  wheelbarrow.y = player.y;
  wheelbarrow.facingLeft = player.facingLeft;
  wheelbarrow.initialized = true;
}

// 2D Camera
const camera = { x: 0, y: 0 };

// Base Zones (Fixed world coordinates & sizes)
const zones = {
  sellArea: { ...GAME_CONFIG.baseZones.sellArea },
  upgradeArea: { ...GAME_CONFIG.baseZones.upgradeArea },
};

let fieldCoins = [];
let floatingTexts = [];
const keys = {};

function clearHeldKeys() {
  Object.keys(keys).forEach((k) => (keys[k] = false));
}

// Deterministic pseudo-random helper for consistent tile & wall variation
function seededTileRandom(col, row, salt = 0) {
  const n = Math.sin(col * 127.1 + row * 311.7 + salt * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

// --- SCATTERED COIN GENERATION ---
function generateFieldCoins() {
  fieldCoins = [];
  const margin = 20;
  const fieldMinY = GAME_CONFIG.fieldMinY;
  const fieldMaxY = GAME_CONFIG.fieldMaxY;
  const fieldH = fieldMaxY - fieldMinY;

  GAME_CONFIG.goldTiers.forEach((tier) => {
    const coinImg = assets[tier.assetKey];
    const baseW = (coinImg?.naturalWidth || GAME_CONFIG.baseTileSize) * GAME_CONFIG.pixelScale;
    const baseH = (coinImg?.naturalHeight || GAME_CONFIG.baseTileSize) * GAME_CONFIG.pixelScale;

    const fieldW = tier.maxX - tier.minX;
    const area = fieldW * fieldH;
    const targetCount = Math.floor(area * GAME_CONFIG.coinDensity);

    const placed = [];
    let attempts = 0;
    const maxAttempts = targetCount * 15;

    while (placed.length < targetCount && attempts < maxAttempts) {
      attempts++;
      const scaleJitter = 1 + (Math.random() * 2 - 1) * GAME_CONFIG.coinSizeVariation;
      const w = Math.round(baseW * scaleJitter);
      const h = Math.round(baseH * scaleJitter);

      const x = tier.minX + margin + Math.random() * Math.max(10, fieldW - margin * 2 - w);
      const y = fieldMinY + margin + Math.random() * Math.max(10, fieldH - margin * 2 - h);

      const tooClose = placed.some(
        (c) => Math.hypot(c.x - x, c.y - y) < GAME_CONFIG.coinMinDistance
      );

      if (!tooClose) {
        placed.push({
          tierId: tier.id,
          assetKey: tier.assetKey,
          x,
          y,
          w,
          h,
        });
      }
    }

    placed.sort((a, b) => a.y - b.y);
    fieldCoins.push(...placed);
  });
}

// --- COURTYARD GATE & ROOM TRANSITIONS ---
function getCourtyardDoorRect() {
  const gate = GAME_CONFIG.courtyardGate;
  const northFloorY = GAME_CONFIG.initialBounds.minY;
  const offsetY = gate.offsetY || 0;
  return {
    x: gate.x,
    y: northFloorY - gate.height + offsetY,
    width: gate.width,
    height: gate.height,
  };
}

function getCourtyardInteractRect() {
  const gate = GAME_CONFIG.courtyardGate;
  const northFloorY = GAME_CONFIG.initialBounds.minY;
  return {
    x: gate.x - gate.interactPaddingX,
    y: northFloorY,
    width: gate.width + gate.interactPaddingX * 2,
    height: gate.interactDepth,
  };
}

function enterCourtyard() {
  const exitZone = GAME_CONFIG.courtyard.exitZone;
  gameState.currentRoom = "courtyard";
  floatingTexts = [];
  player.x = exitZone.x + exitZone.width / 2 - player.width / 2;
  player.y = exitZone.y - player.height - 16;
  clampPlayerToBounds();
  if (gameState.hasWheelbarrow) {
    spawnWheelbarrowNearPlayer();
  }
  snapCameraToPlayer();
}

function exitCourtyardToMainHall() {
  const gate = GAME_CONFIG.courtyardGate;
  gameState.currentRoom = "mainHall";
  floatingTexts = [];
  player.x = gate.x + gate.width / 2 - player.width / 2;
  player.y = GAME_CONFIG.initialBounds.minY + 24;
  clampPlayerToBounds();
  if (gameState.hasWheelbarrow) {
    spawnWheelbarrowNearPlayer();
  }
  snapCameraToPlayer();
}

function tryUnlockCourtyardGate() {
  if (gameState.courtyardUnlocked) return;

  const cost = GAME_CONFIG.courtyardGate.cost;
  const door = getCourtyardDoorRect();
  const centerX = door.x + door.width / 2;

  if (gameState.money >= cost) {
    gameState.money -= cost;
    gameState.courtyardUnlocked = true;
    addFloatingText(centerX, door.y + 10, "COURTYARD UNLOCKED!", "#56d364");
    updateHUD();
  } else {
    addFloatingText(
      centerX,
      door.y + 10,
      `NEED ${cost.toLocaleString()} GOLD!`,
      "#ff7b7b"
    );
  }
}

// --- INPUT HANDLING ---
window.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") {
    if (e.key === "Enter") {
      applyDevConsoleValues();
      toggleDevModal(false);
    } else if (e.key === "Escape") {
      toggleDevModal(false);
    }
    return;
  }

  if (e.repeat) return;
  const key = e.key.toLowerCase();

  if (key === "escape") {
    if (gameState.isDevOpen) {
      toggleDevModal(false);
    } else if (gameState.isUpgradeOpen) {
      toggleUpgradeModal(false);
    } else {
      togglePauseModal(!gameState.isPaused);
    }
    return;
  }

  if (key === "p") {
    if (gameState.isUpgradeOpen) toggleUpgradeModal(false);
    if (gameState.isPaused) togglePauseModal(false);
    toggleDevModal(!gameState.isDevOpen);
    return;
  }

  if (key === "e" && !gameState.isPaused && !gameState.isDevOpen) {
    if (gameState.isUpgradeOpen) {
      toggleUpgradeModal(false);
      return;
    }

    if (gameState.currentRoom === "courtyard") {
      if (isPlayerInRect(GAME_CONFIG.courtyard.exitZone)) {
        exitCourtyardToMainHall();
      }
      return;
    }

    if (isPlayerInRect(zones.upgradeArea)) {
      toggleUpgradeModal(true);
    } else if (isPlayerInRect(getCourtyardInteractRect())) {
      if (!gameState.courtyardUnlocked) {
        tryUnlockCourtyardGate();
      } else {
        enterCourtyard();
      }
    } else {
      const currentField = getPlayerGoldField();
      if (currentField) {
        gatherGoldFromField(currentField, gameState.gatherPower);
      }
    }
    return;
  }

  keys[key] = true;
});

window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

// --- HELPER FUNCTIONS ---
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  ctx.imageSmoothingEnabled = false;
  clampPlayerToBounds();
}

window.addEventListener("resize", resizeCanvas);

function getActiveRoomBounds() {
  if (gameState.currentRoom === "courtyard") {
    return GAME_CONFIG.courtyard.bounds;
  }
  return gameState.roomBounds;
}

function getShopPillarBounds() {
  const pillarMaxX = GAME_CONFIG.initialBounds.minX;
  const pillarMinX = pillarMaxX - GAME_CONFIG.shop.wallWidth;
  return {
    minX: pillarMinX,
    maxX: pillarMaxX,
    minY: GAME_CONFIG.shop.wallMinY,
    maxY: GAME_CONFIG.shop.wallMaxY,
  };
}

function clampPlayerToBounds() {
  const b = getActiveRoomBounds();

  player.x = Math.max(b.minX, Math.min(player.x, b.maxX - player.width));
  player.y = Math.max(b.minY, Math.min(player.y, b.maxY - player.height));

  if (gameState.currentRoom !== "mainHall") return;

  const pillar = getShopPillarBounds();

  // Keep the 1:1 square wall behind the shop solid when expanded
  if (b.minX < pillar.maxX) {
    const solidMinX = Math.max(b.minX, pillar.minX);
    const solidMaxX = pillar.maxX;
    const solidMinY = pillar.minY;
    const solidMaxY = pillar.maxY;

    if (
      player.x + player.width > solidMinX &&
      player.x < solidMaxX &&
      player.y + player.height > solidMinY &&
      player.y < solidMaxY
    ) {
      const pushLeft = player.x + player.width - solidMinX;
      const pushRight = solidMaxX - player.x;
      const pushUp = player.y + player.height - solidMinY;
      const pushDown = solidMaxY - player.y;

      const minPush = Math.min(pushLeft, pushRight, pushUp, pushDown);
      if (minPush === pushLeft) {
        player.x = solidMinX - player.width;
      } else if (minPush === pushRight) {
        player.x = solidMaxX;
      } else if (minPush === pushUp) {
        player.y = solidMinY - player.height;
      } else {
        player.y = solidMaxY;
      }
    }
  }
}

function getMainRoomWallSize() {
  return {
    width: GAME_CONFIG.mainRoomWallWidth || 16 * GAME_CONFIG.pixelScale,
    height: GAME_CONFIG.mainRoomWallHeight || 32 * GAME_CONFIG.pixelScale,
  };
}

function getTargetCameraPosition() {
  const b = getActiveRoomBounds();
  const sidePeek = 120;
  const bottomPeek = 120;

  const rawTargetX = player.x + player.width / 2 - canvas.width / 2;
  const rawTargetY = player.y + player.height / 2 - canvas.height / 2;

  const roomW = b.maxX - b.minX + sidePeek * 2;
  let targetX;

  if (roomW <= canvas.width) {
    targetX = (b.minX + b.maxX) / 2 - canvas.width / 2;
  } else {
    targetX = Math.max(b.minX - sidePeek, Math.min(rawTargetX, b.maxX + sidePeek - canvas.width));
  }

  // Keep following player upward freely without stopping at the north border
  const targetY = Math.min(rawTargetY, b.maxY + bottomPeek - canvas.height);

  return { x: targetX, y: targetY };
}

function snapCameraToPlayer() {
  const target = getTargetCameraPosition();
  camera.x = target.x;
  camera.y = target.y;
}

function isPlayerInRect(rect) {
  const pCenterX = player.x + player.width / 2;
  const pCenterY = player.y + player.height / 2;
  return (
    pCenterX >= rect.x &&
    pCenterX <= rect.x + rect.width &&
    pCenterY >= rect.y &&
    pCenterY <= rect.y + rect.height
  );
}

function getPlayerGoldField() {
  if (gameState.currentRoom !== "mainHall") return null;

  const pCenterX = player.x + player.width / 2;
  const pCenterY = player.y + player.height / 2;

  if (pCenterY < GAME_CONFIG.fieldMinY || pCenterY > GAME_CONFIG.fieldMaxY) {
    return null;
  }

  return (
    GAME_CONFIG.goldTiers.find(
      (tier) => pCenterX >= tier.minX && pCenterX <= tier.maxX
    ) || null
  );
}

function addFloatingText(x, y, text, color = "#ffd541") {
  floatingTexts.push({ x, y, text, color, life: 1.0 });
}

// --- MODULAR GATHERING & SELLING ---
function gatherGoldFromField(tier, amount) {
  const remainingSpace = gameState.maxCapacity - gameState.cargo.length;

  if (remainingSpace <= 0) {
    addFloatingText(
      player.x + player.width / 2,
      player.y - 10,
      "BAG FULL!",
      "#ff7b7b"
    );
    return 0;
  }

  const collected = Math.min(amount, remainingSpace);
  for (let i = 0; i < collected; i++) {
    gameState.cargo.push({ baseValue: tier.baseValue });
  }

  const isFull = gameState.cargo.length >= gameState.maxCapacity;
  addFloatingText(
    player.x + player.width / 2,
    player.y - 10,
    isFull ? `+${collected} (FULL!)` : `+${collected}`,
    isFull ? "#ffd541" : "#ffffff"
  );

  updateHUD();
  return collected;
}

function handleSelling() {
  if (gameState.currentRoom !== "mainHall") return;
  if (gameState.cargo.length === 0) return;

  if (isPlayerInRect(zones.sellArea)) {
    let totalEarned = 0;
    gameState.cargo.forEach((item) => {
      totalEarned += Math.round(item.baseValue * gameState.valueMultiplier);
    });

    gameState.money += totalEarned;
    gameState.cargo = [];

    addFloatingText(
      zones.sellArea.x + zones.sellArea.width / 2,
      zones.sellArea.y,
      `+${totalEarned} GOLD!`,
      "#56d364"
    );
    updateHUD();
  }
}

// --- WHEELBARROW UPDATE ---
function updateWheelbarrow(dt) {
  if (!gameState.hasWheelbarrow) return;

  if (!wheelbarrow.initialized) {
    spawnWheelbarrowNearPlayer();
  }

  const wbCfg = GAME_CONFIG.wheelbarrow;
  const sideOffset = player.facingLeft ? wbCfg.followDistance : -wbCfg.followDistance;
  const targetX = player.x + sideOffset;
  const targetY = player.y + 8;

  const smooth = 1 - Math.exp(-wbCfg.followSmoothness * dt);
  wheelbarrow.x += (targetX - wheelbarrow.x) * smooth;
  wheelbarrow.y += (targetY - wheelbarrow.y) * smooth;

  if (Math.abs(player.x - wheelbarrow.x) > 6) {
    wheelbarrow.facingLeft = player.x < wheelbarrow.x;
  }
}

// --- MAIN UPDATE LOOP ---
function update(dt) {
  if (gameState.isPaused || gameState.isUpgradeOpen || gameState.isDevOpen) return;

  let moveX = 0;
  let moveY = 0;

  if (keys["w"] || keys["arrowup"]) moveY -= 1;
  if (keys["s"] || keys["arrowdown"]) moveY += 1;
  if (keys["a"] || keys["arrowleft"]) moveX -= 1;
  if (keys["d"] || keys["arrowright"]) moveX += 1;

  if (moveX < 0) player.facingLeft = true;
  if (moveX > 0) player.facingLeft = false;

  if (moveX !== 0 && moveY !== 0) {
    const len = Math.hypot(moveX, moveY);
    moveX /= len;
    moveY /= len;
  }

  player.x += moveX * gameState.playerSpeed * dt;
  player.y += moveY * gameState.playerSpeed * dt;
  clampPlayerToBounds();

  updateWheelbarrow(dt);

  const targetCam = getTargetCameraPosition();
  const smoothFactor = 1 - Math.exp(-GAME_CONFIG.cameraSmoothness * dt);
  camera.x += (targetCam.x - camera.x) * smoothFactor;
  camera.y += (targetCam.y - camera.y) * smoothFactor;

  handleSelling();
  updateHUD();

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    floatingTexts[i].y -= 35 * dt;
    floatingTexts[i].life -= dt;
    if (floatingTexts[i].life <= 0) {
      floatingTexts.splice(i, 1);
    }
  }
}

// --- RENDER FUNCTIONS ---
function drawMainRoomNorthWall() {
  if (!assets.mainroom_walls.complete || assets.mainroom_walls.naturalWidth === 0) return;

  const b = gameState.roomBounds;
  const wallSize = getMainRoomWallSize();
  const wallWorldY = b.minY - wallSize.height;
  const wallScreenY = Math.round(wallWorldY - camera.y);

  if (wallScreenY + wallSize.height < 0 || wallScreenY > canvas.height) return;

  const roomSX = Math.round(b.minX - camera.x);
  const roomSW = b.maxX - b.minX;

  ctx.save();
  ctx.beginPath();
  ctx.rect(roomSX, wallScreenY, roomSW, wallSize.height);
  ctx.clip();

  const visibleMinX = Math.max(b.minX, camera.x);
  const visibleMaxX = Math.min(b.maxX, camera.x + canvas.width);

  const startCol = Math.floor((visibleMinX - b.minX) / wallSize.width);
  const endCol = Math.ceil((visibleMaxX - b.minX) / wallSize.width);

  for (let col = startCol; col <= endCol; col++) {
    const tileWorldX = b.minX + col * wallSize.width;
    ctx.drawImage(
      assets.mainroom_walls,
      Math.round(tileWorldX - camera.x),
      wallScreenY,
      wallSize.width,
      wallSize.height
    );
  }

  ctx.restore();
}

function drawCourtyardDoor() {
  const doorImg = gameState.courtyardUnlocked ? assets.door1_open : assets.door1;
  if (!doorImg.complete || doorImg.naturalWidth === 0) return;

  const door = getCourtyardDoorRect();
  const interactRect = getCourtyardInteractRect();
  const nearDoor = isPlayerInRect(interactRect);

  const sx = Math.round(door.x - camera.x);
  const sy = Math.round(door.y - camera.y);

  if (sx + door.width < 0 || sx > canvas.width || sy + door.height < 0 || sy > canvas.height) {
    return;
  }

  // Subtle floor interaction pad in front of the door
  const padSX = Math.round(interactRect.x - camera.x);
  const padSY = Math.round(interactRect.y - camera.y);

  ctx.save();
  ctx.fillStyle = nearDoor ? "rgba(255, 213, 65, 0.25)" : "rgba(255, 255, 255, 0.07)";
  ctx.fillRect(padSX, padSY, interactRect.width, interactRect.height);

  ctx.strokeStyle = nearDoor ? "#ffd541" : "rgba(255, 255, 255, 0.22)";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.strokeRect(padSX, padSY, interactRect.width, interactRect.height);
  ctx.restore();

  // Draw door1.png or door1_open.png on the north wall
  ctx.drawImage(doorImg, sx, sy, door.width, door.height);

  // Label & [E] prompt with clean vertical spacing so lines never overlap
  ctx.save();
  ctx.textAlign = "center";
  const centerX = sx + door.width / 2;

  if (!gameState.courtyardUnlocked) {
    const cost = GAME_CONFIG.courtyardGate.cost;
    const canAfford = gameState.money >= cost;

    ctx.font = `bold 15px "${GAME_CONFIG.uiFontFamily}", monospace`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(GAME_CONFIG.courtyardGate.label, centerX, sy - 34);

    ctx.font = `bold 15px "${GAME_CONFIG.uiFontFamily}", monospace`;
    ctx.fillStyle = nearDoor ? (canAfford ? "#56d364" : "#ffd541") : "#cbd5e1";
    ctx.fillText(`[E] ${cost.toLocaleString()} GOLD`, centerX, sy - 10);
  } else {
    ctx.font = `bold 15px "${GAME_CONFIG.uiFontFamily}", monospace`;
    ctx.fillStyle = nearDoor ? "#56d364" : "#cbd5e1";
    ctx.fillText(nearDoor ? "[E] ENTER COURTYARD" : "COURTYARD", centerX, sy - 12);
  }
  ctx.restore();
}

function drawCourtyardRoom() {
  const cfg = GAME_CONFIG.courtyard;
  const b = cfg.bounds;

  ctx.fillStyle = "#0d0f14";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tileW = GAME_CONFIG.baseTileSize * GAME_CONFIG.pixelScale;
  const tileH = GAME_CONFIG.baseTileSize * GAME_CONFIG.pixelScale;

  const roomSX = Math.round(b.minX - camera.x);
  const roomSY = Math.round(b.minY - camera.y);
  const roomSW = b.maxX - b.minX;
  const roomSH = b.maxY - b.minY;

  // 1. Floor tiles: 90% courtyard_floor1, 10% courtyard_floor2
  ctx.save();
  ctx.beginPath();
  ctx.rect(roomSX, roomSY, roomSW, roomSH);
  ctx.clip();

  const cols = Math.ceil(roomSW / tileW);
  const rows = Math.ceil(roomSH / tileH);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const r = seededTileRandom(col, row, 11);
      const floorImg = r < cfg.floor1Weight ? assets.courtyard_floor1 : assets.courtyard_floor2;
      if (!floorImg.complete || floorImg.naturalWidth === 0) continue;

      ctx.drawImage(
        floorImg,
        Math.round(b.minX + col * tileW - camera.x),
        Math.round(b.minY + row * tileH - camera.y),
        tileW,
        tileH
      );
    }
  }
  ctx.restore();

  // 2. North wall only (16x48 -> 64x192px): 70% wall4, 10% wall1, 10% wall2, 10% wall3
  const wallW = cfg.wallWidth;
  const wallH = cfg.wallHeight;
  const wallScreenY = Math.round(b.minY - wallH - camera.y);

  ctx.save();
  ctx.beginPath();
  ctx.rect(roomSX, wallScreenY, roomSW, wallH);
  ctx.clip();

  const wallCols = Math.ceil(roomSW / wallW);
  const otherWeight = (1 - cfg.wall4Weight) / 3;

  for (let col = 0; col < wallCols; col++) {
    const r = seededTileRandom(col, 0, 29);
    let wallImg = assets.courtyard_wall4;

    if (r >= cfg.wall4Weight) {
      const rem = r - cfg.wall4Weight;
      if (rem < otherWeight) {
        wallImg = assets.courtyard_wall1;
      } else if (rem < otherWeight * 2) {
        wallImg = assets.courtyard_wall2;
      } else {
        wallImg = assets.courtyard_wall3;
      }
    }

    if (!wallImg.complete || wallImg.naturalWidth === 0) continue;

    ctx.drawImage(
      wallImg,
      Math.round(b.minX + col * wallW - camera.x),
      wallScreenY,
      wallW,
      wallH
    );
  }
  ctx.restore();

  // 3. Left, bottom, and right borders (no horizontal line between floor and north wall)
  const wallTopSY = Math.round(b.minY - wallH - camera.y);
  ctx.strokeStyle = "#4a5162";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(roomSX, wallTopSY);
  ctx.lineTo(roomSX, roomSY + roomSH);
  ctx.lineTo(roomSX + roomSW, roomSY + roomSH);
  ctx.lineTo(roomSX + roomSW, wallTopSY);
  ctx.stroke();

  // 4. Return exit zone to Main Hall
  const nearExit = isPlayerInRect(cfg.exitZone);
  drawZoneBox(
    cfg.exitZone,
    nearExit ? "rgba(255, 213, 65, 0.35)" : "rgba(56, 139, 253, 0.25)",
    nearExit ? "#ffd541" : "#58a6ff"
  );
}

function drawFloorAndWalls() {
  if (gameState.currentRoom === "courtyard") {
    drawCourtyardRoom();
    return;
  }

  const b = gameState.roomBounds;
  const pillar = getShopPillarBounds();

  ctx.fillStyle = "#0d0f14";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (!assets.floor.complete || assets.floor.naturalWidth === 0) return;

  const tileW = (assets.floor.naturalWidth || GAME_CONFIG.baseTileSize) * GAME_CONFIG.pixelScale;
  const tileH = (assets.floor.naturalHeight || GAME_CONFIG.baseTileSize) * GAME_CONFIG.pixelScale;

  const roomSX = Math.round(b.minX - camera.x);
  const roomSY = Math.round(b.minY - camera.y);
  const roomSW = b.maxX - b.minX;
  const roomSH = b.maxY - b.minY;

  ctx.save();
  ctx.beginPath();
  ctx.rect(roomSX, roomSY, roomSW, roomSH);

  // Subtract the 1:1 square wall behind the upgrader when room expands past it
  if (b.minX < pillar.maxX) {
    const cutMinX = Math.max(b.minX, pillar.minX);
    const cutSX = Math.round(cutMinX - camera.x);
    const cutSY = Math.round(pillar.minY - camera.y);
    const cutSW = pillar.maxX - cutMinX;
    const cutSH = pillar.maxY - pillar.minY;
    ctx.rect(cutSX, cutSY, cutSW, cutSH);
  }
  ctx.clip("evenodd");

  const visibleMinX = Math.max(b.minX, camera.x);
  const visibleMaxX = Math.min(b.maxX, camera.x + canvas.width);
  const visibleMinY = Math.max(b.minY, camera.y);
  const visibleMaxY = Math.min(b.maxY, camera.y + canvas.height);

  const startCol = Math.floor(visibleMinX / tileW);
  const endCol = Math.ceil(visibleMaxX / tileW);
  const startRow = Math.floor(visibleMinY / tileH);
  const endRow = Math.ceil(visibleMaxY / tileH);

  for (let row = startRow; row <= endRow; row++) {
    for (let col = startCol; col <= endCol; col++) {
      ctx.drawImage(
        assets.floor,
        Math.round(col * tileW - camera.x),
        Math.round(row * tileH - camera.y),
        tileW,
        tileH
      );
    }
  }
  ctx.restore();

  // Draw top 2.5D pixel-art wall along the north edge of the main room
  drawMainRoomNorthWall();

  // Draw Courtyard gate on the north wall
  drawCourtyardDoor();

  // Draw left, bottom, and right borders (no horizontal border between floor and north wall)
  const wallSize = getMainRoomWallSize();
  const wallTopSY = Math.round(b.minY - wallSize.height - camera.y);

  ctx.strokeStyle = "#4a5162";
  ctx.lineWidth = 4;

  if (b.minX >= pillar.maxX) {
    ctx.beginPath();
    ctx.moveTo(roomSX, wallTopSY);
    ctx.lineTo(roomSX, roomSY + roomSH);
    ctx.lineTo(roomSX + roomSW, roomSY + roomSH);
    ctx.lineTo(roomSX + roomSW, wallTopSY);
    ctx.stroke();
  } else if (b.minX >= pillar.minX) {
    ctx.beginPath();
    ctx.moveTo(roomSX, wallTopSY);
    ctx.lineTo(roomSX, Math.round(pillar.minY - camera.y));
    ctx.lineTo(Math.round(pillar.maxX - camera.x), Math.round(pillar.minY - camera.y));
    ctx.lineTo(Math.round(pillar.maxX - camera.x), Math.round(pillar.maxY - camera.y));
    ctx.lineTo(roomSX, Math.round(pillar.maxY - camera.y));
    ctx.lineTo(roomSX, roomSY + roomSH);
    ctx.lineTo(roomSX + roomSW, roomSY + roomSH);
    ctx.lineTo(roomSX + roomSW, wallTopSY);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(roomSX, wallTopSY);
    ctx.lineTo(roomSX, roomSY + roomSH);
    ctx.lineTo(roomSX + roomSW, roomSY + roomSH);
    ctx.lineTo(roomSX + roomSW, wallTopSY);
    ctx.stroke();

    ctx.strokeRect(
      Math.round(pillar.minX - camera.x),
      Math.round(pillar.minY - camera.y),
      pillar.maxX - pillar.minX,
      pillar.maxY - pillar.minY
    );
  }
}

function drawGoldFields() {
  if (gameState.currentRoom !== "mainHall") return;

  const fieldTopY = GAME_CONFIG.fieldMinY;
  const fieldHeight = GAME_CONFIG.fieldMaxY - GAME_CONFIG.fieldMinY;
  const screenTopY = Math.round(fieldTopY - camera.y);

  if (screenTopY + fieldHeight < 0 || screenTopY > canvas.height) return;

  GAME_CONFIG.goldTiers.forEach((tier) => {
    const fieldStartX = tier.minX;
    const fieldEndX = tier.maxX;
    if (fieldEndX < camera.x || fieldStartX > camera.x + canvas.width) return;

    const screenStartX = Math.round(fieldStartX - camera.x);
    const fieldWidth = fieldEndX - fieldStartX;

    ctx.fillStyle = tier.tintOverlay;
    ctx.fillRect(screenStartX, screenTopY, fieldWidth, fieldHeight);

    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.strokeRect(screenStartX, screenTopY, fieldWidth, fieldHeight);
    ctx.restore();
  });

  for (let i = 0; i < fieldCoins.length; i++) {
    const coin = fieldCoins[i];
    const sx = Math.round(coin.x - camera.x);
    const sy = Math.round(coin.y - camera.y);
    if (sx + coin.w < 0 || sx > canvas.width || sy + coin.h < 0 || sy > canvas.height) continue;

    const coinImg = assets[coin.assetKey];
    if (coinImg && coinImg.complete && coinImg.naturalWidth > 0) {
      ctx.drawImage(coinImg, sx, sy, coin.w, coin.h);
    }
  }

  GAME_CONFIG.goldTiers.forEach((tier) => {
    if (tier.maxX < camera.x || tier.minX > camera.x + canvas.width) return;
    const screenStartX = Math.round(tier.minX - camera.x);

    ctx.save();
    ctx.font = `bold 16px "${GAME_CONFIG.uiFontFamily}", monospace`;
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.fillText(`${tier.name} (Value: ${tier.baseValue})`, screenStartX + 12, screenTopY - 10);
    ctx.restore();
  });
}

function drawShop() {
  if (gameState.currentRoom !== "mainHall") return;

  const shopCfg = GAME_CONFIG.shop;

  if (assets.shop_maid.complete && assets.shop_maid.naturalWidth > 0) {
    const maidW = assets.shop_maid.naturalWidth * shopCfg.maidScale;
    const maidH = assets.shop_maid.naturalHeight * shopCfg.maidScale;
    const maidWorldX = shopCfg.tableX + shopCfg.maidOffsetX;
    const maidWorldY = shopCfg.tableCenterY + shopCfg.maidOffsetY - maidH / 2;

    ctx.drawImage(
      assets.shop_maid,
      Math.round(maidWorldX - camera.x),
      Math.round(maidWorldY - camera.y),
      maidW,
      maidH
    );
  }

  if (assets.shop_table.complete && assets.shop_table.naturalWidth > 0) {
    const tableW = assets.shop_table.naturalWidth * shopCfg.tableScale;
    const tableH = assets.shop_table.naturalHeight * shopCfg.tableScale;
    const tableWorldX = shopCfg.tableX;
    const tableWorldY = shopCfg.tableCenterY - tableH / 2;

    ctx.drawImage(
      assets.shop_table,
      Math.round(tableWorldX - camera.x),
      Math.round(tableWorldY - camera.y),
      tableW,
      tableH
    );
  }
}

function drawBaseZones() {
  if (gameState.currentRoom !== "mainHall") return;

  drawZoneBox(zones.sellArea, "rgba(46, 160, 67, 0.25)", "#56d364");

  const nearUpgrade = isPlayerInRect(zones.upgradeArea);
  drawZoneBox(
    zones.upgradeArea,
    nearUpgrade ? "rgba(255, 213, 65, 0.35)" : "rgba(56, 139, 253, 0.25)",
    nearUpgrade ? "#ffd541" : "#58a6ff"
  );
}

function drawZoneBox(rect, fillColor, borderColor) {
  const sx = Math.round(rect.x - camera.x);
  const sy = Math.round(rect.y - camera.y);

  ctx.fillStyle = fillColor;
  ctx.fillRect(sx, sy, rect.width, rect.height);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(sx, sy, rect.width, rect.height);

  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 16px "${GAME_CONFIG.uiFontFamily}", monospace`;
  ctx.textAlign = "center";
  ctx.fillText(rect.label, sx + rect.width / 2, sy + rect.height / 2 + 5);
}

function drawWheelbarrow() {
  if (!gameState.hasWheelbarrow) return;
  if (!assets.wheelbarrow.complete || assets.wheelbarrow.naturalWidth === 0) return;

  const wbW = assets.wheelbarrow.naturalWidth * GAME_CONFIG.wheelbarrow.scale;
  const wbH = assets.wheelbarrow.naturalHeight * GAME_CONFIG.wheelbarrow.scale;
  const sx = Math.round(wheelbarrow.x - camera.x);
  const sy = Math.round(wheelbarrow.y - camera.y);

  ctx.save();
  if (wheelbarrow.facingLeft) {
    ctx.translate(sx + wbW, sy);
    ctx.scale(-1, 1);
    ctx.drawImage(assets.wheelbarrow, 0, 0, wbW, wbH);
  } else {
    ctx.drawImage(assets.wheelbarrow, sx, sy, wbW, wbH);
  }
  ctx.restore();
}

function drawPlayer() {
  if (!assets.character.complete || assets.character.naturalWidth === 0) return;

  player.baseWidth = assets.character.naturalWidth;
  player.baseHeight = assets.character.naturalHeight;

  const sx = Math.round(player.x - camera.x);
  const sy = Math.round(player.y - camera.y);

  ctx.save();
  if (player.facingLeft) {
    ctx.translate(sx + player.width, sy);
    ctx.scale(-1, 1);
    ctx.drawImage(assets.character, 0, 0, player.width, player.height);
  } else {
    ctx.drawImage(assets.character, sx, sy, player.width, player.height);
  }
  ctx.restore();

  ctx.font = `bold 15px "${GAME_CONFIG.uiFontFamily}", monospace`;
  ctx.textAlign = "center";

  if (gameState.currentRoom === "mainHall") {
    if (gameState.cargo.length >= gameState.maxCapacity) {
      ctx.fillStyle = "#ff7b7b";
      ctx.fillText("FULL!", sx + player.width / 2, sy - 8);
    } else if (getPlayerGoldField()) {
      ctx.fillStyle = "#ffd541";
      ctx.fillText(`[E] +${gameState.gatherPower}`, sx + player.width / 2, sy - 8);
    }
  }
}

function drawFloatingTexts() {
  floatingTexts.forEach((ft) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.fillStyle = ft.color;
    ctx.font = `bold 17px "${GAME_CONFIG.uiFontFamily}", monospace`;
    ctx.textAlign = "center";
    ctx.fillText(ft.text, Math.round(ft.x - camera.x), Math.round(ft.y - camera.y));
    ctx.restore();
  });
}

// --- GAME LOOP ---
let lastTime = 0;
function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(dt);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawFloorAndWalls();
  drawGoldFields();
  drawShop();
  drawBaseZones();
  drawWheelbarrow();
  drawPlayer();
  drawFloatingTexts();

  requestAnimationFrame(gameLoop);
}

// --- INITIALIZATION ---
let loadedCount = 0;
const totalAssets = Object.keys(assets).length;

function checkAllAssetsDone() {
  loadedCount++;
  if (loadedCount === totalAssets) {
    player.baseWidth = assets.character.naturalWidth || 16;
    player.baseHeight = assets.character.naturalHeight || 16;

    resizeCanvas();
    generateFieldCoins();
    player.x = GAME_CONFIG.playerStartX;
    player.y = GAME_CONFIG.playerStartY;
    clampPlayerToBounds();
    snapCameraToPlayer();
    updateHUD();

    document.fonts.ready.then(() => {
      requestAnimationFrame((timestamp) => {
        lastTime = timestamp;
        gameLoop(timestamp);
      });
    });
  }
}

Object.entries(assets).forEach(([key, img]) => {
  img.onload = checkAllAssetsDone;
  img.onerror = () => {
    console.error(`Görsel yüklenemedi (${key}): ${img.src}`);
    checkAllAssetsDone();
  };
});