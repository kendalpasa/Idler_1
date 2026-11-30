// Pixel-art SVG icons for Skill Tree nodes (Wheelbarrow uses Assets/wheelbarrow.png directly)
const SKILL_ICONS = {
  gatherPower: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="6" y="2" width="4" height="5" fill="#f3c69f"/>
    <rect x="4" y="5" width="8" height="6" fill="#f3c69f"/>
    <rect x="5" y="11" width="6" height="3" fill="#e0a878"/>
    <rect x="10" y="2" width="3" height="3" fill="#ffd541"/>
  </svg>`,
  capacity: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="5" y="2" width="6" height="2" fill="#8b5a2b"/>
    <rect x="3" y="4" width="10" height="9" fill="#b87333"/>
    <rect x="4" y="6" width="8" height="2" fill="#ffd541"/>
    <rect x="7" y="5" width="2" height="4" fill="#ffffff"/>
  </svg>`,
  wheelbarrow: `<img src="../Assets/wheelbarrow.png" alt="Wheelbarrow" />`,
  speed: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="5" y="3" width="4" height="6" fill="#58a6ff"/>
    <rect x="4" y="9" width="8" height="4" fill="#1f6feb"/>
    <rect x="3" y="12" width="10" height="2" fill="#ffffff"/>
    <rect x="1" y="6" width="3" height="1" fill="#79c0ff"/>
    <rect x="1" y="9" width="2" height="1" fill="#79c0ff"/>
  </svg>`,
  multiplier: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="5" y="2" width="6" height="12" fill="#ffd541"/>
    <rect x="3" y="4" width="10" height="8" fill="#ffd541"/>
    <rect x="6" y="4" width="4" height="8" fill="#fff2a6"/>
    <rect x="7" y="5" width="2" height="6" fill="#d49b00"/>
  </svg>`,
  expansion: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="2" y="2" width="12" height="12" fill="#2ea043"/>
    <rect x="4" y="4" width="8" height="8" fill="#56d364"/>
    <rect x="7" y="1" width="2" height="4" fill="#ffffff"/>
    <rect x="7" y="11" width="2" height="4" fill="#ffffff"/>
    <rect x="1" y="7" width="4" height="2" fill="#ffffff"/>
    <rect x="11" y="7" width="4" height="2" fill="#ffffff"/>
  </svg>`,
};

// Skill Tree Upgrades (Driven by GAME_CONFIG)
const UPGRADES = {
  gatherPower: {
    id: "gatherPower",
    name: GAME_CONFIG.upgrades.gatherPower.name,
    x: 60,
    y: 48,
    level: 1,
    maxLevel: GAME_CONFIG.upgrades.gatherPower.maxLevel,
    get desc() {
      return `Collects +${GAME_CONFIG.upgrades.gatherPower.addAmount} more gold per [E] press.`;
    },
    getCost() {
      const cfg = GAME_CONFIG.upgrades.gatherPower;
      return Math.floor(cfg.baseCost * Math.pow(cfg.costMultiplier, this.level - 1));
    },
    apply(state) {
      this.level++;
      state.gatherPower += GAME_CONFIG.upgrades.gatherPower.addAmount;
    },
  },
  capacity: {
    id: "capacity",
    name: GAME_CONFIG.upgrades.capacity.name,
    x: 204,
    y: 48,
    level: 1,
    maxLevel: GAME_CONFIG.upgrades.capacity.maxLevel,
    get desc() {
      return `Increases max gold you can carry by +${GAME_CONFIG.upgrades.capacity.addAmount}. Max Lv.${this.maxLevel} unlocks Wheelbarrow!`;
    },
    getCost() {
      const cfg = GAME_CONFIG.upgrades.capacity;
      return Math.floor(cfg.baseCost * Math.pow(cfg.costMultiplier, this.level - 1));
    },
    apply(state) {
      this.level++;
      state.maxCapacity += GAME_CONFIG.upgrades.capacity.addAmount;
    },
  },
  wheelbarrow: {
    id: "wheelbarrow",
    name: GAME_CONFIG.upgrades.wheelbarrow.name,
    x: 348,
    y: 204,
    level: 0,
    maxLevel: GAME_CONFIG.upgrades.wheelbarrow.maxLevel,
    requires: GAME_CONFIG.upgrades.wheelbarrow.requires,
    get desc() {
      const cfg = GAME_CONFIG.upgrades.wheelbarrow;
      return `Spawns a wheelbarrow that smoothly follows you! +${cfg.addCapacity} Bag Capacity & +${cfg.addGather} Gather Power per level.`;
    },
    getCost() {
      const cfg = GAME_CONFIG.upgrades.wheelbarrow;
      return Math.floor(cfg.baseCost * Math.pow(cfg.costMultiplier, this.level));
    },
    apply(state) {
      const cfg = GAME_CONFIG.upgrades.wheelbarrow;
      this.level++;
      state.hasWheelbarrow = true;
      state.maxCapacity += cfg.addCapacity;
      state.gatherPower += cfg.addGather;
      if (typeof spawnWheelbarrowNearPlayer === "function") {
        spawnWheelbarrowNearPlayer();
      }
    },
  },
  speed: {
    id: "speed",
    name: GAME_CONFIG.upgrades.speed.name,
    x: 348,
    y: 48,
    level: 1,
    maxLevel: GAME_CONFIG.upgrades.speed.maxLevel,
    get desc() {
      return `Increases movement speed by ${Math.round(GAME_CONFIG.upgrades.speed.percentIncrease * 100)}%.`;
    },
    getCost() {
      const cfg = GAME_CONFIG.upgrades.speed;
      return Math.floor(cfg.baseCost * Math.pow(cfg.costMultiplier, this.level - 1));
    },
    apply(state) {
      this.level++;
      state.playerSpeed = Math.round(state.playerSpeed * (1 + GAME_CONFIG.upgrades.speed.percentIncrease));
    },
  },
  multiplier: {
    id: "multiplier",
    name: GAME_CONFIG.upgrades.multiplier.name,
    x: 492,
    y: 48,
    level: 1,
    maxLevel: GAME_CONFIG.upgrades.multiplier.maxLevel,
    get desc() {
      return `Permanently increases sell value by +${Math.round(GAME_CONFIG.upgrades.multiplier.addMultiplier * 100)}%.`;
    },
    getCost() {
      const cfg = GAME_CONFIG.upgrades.multiplier;
      return Math.floor(cfg.baseCost * Math.pow(cfg.costMultiplier, this.level - 1));
    },
    apply(state) {
      this.level++;
      state.valueMultiplier += GAME_CONFIG.upgrades.multiplier.addMultiplier;
    },
  },
  expansion: {
    id: "expansion",
    name: GAME_CONFIG.upgrades.expansion.name,
    x: 636,
    y: 48,
    level: 1,
    maxLevel: GAME_CONFIG.upgrades.expansion.maxLevel,
    get desc() {
      const cfg = GAME_CONFIG.upgrades.expansion;
      return `Expands outer walking area (+${cfg.expandX}px W / +${cfg.expandY}px H) while keeping the shop back wall fixed.`;
    },
    getCost() {
      const cfg = GAME_CONFIG.upgrades.expansion;
      return Math.floor(cfg.baseCost * Math.pow(cfg.costMultiplier, this.level - 1));
    },
    apply(state) {
      const cfg = GAME_CONFIG.upgrades.expansion;
      this.level++;
      state.roomBounds.minX -= cfg.expandX;
      state.roomBounds.maxX += cfg.expandX;
      state.roomBounds.minY -= cfg.expandY;
      state.roomBounds.maxY += cfg.expandY;
    },
  },
};

// UI Elements
const moneyText = document.getElementById("moneyText");
const cargoText = document.getElementById("cargoText");
const upgradeModal = document.getElementById("upgradeModal");
const pauseModal = document.getElementById("pauseModal");
const modalMoneyText = document.getElementById("modalMoneyText");
const skillTreeBoard = document.getElementById("skillTreeBoard");

const infoTitle = document.getElementById("infoTitle");
const infoLevel = document.getElementById("infoLevel");
const infoDesc = document.getElementById("infoDesc");
const infoStatus = document.getElementById("infoStatus");
const infoCost = document.getElementById("infoCost");

let hoveredSkillId = "capacity";

// --- DRAG-TO-PAN STATE FOR SKILL TREE ---
const treePan = {
  isDown: false,
  hasDragged: false,
  startX: 0,
  startY: 0,
  scrollLeft: 0,
  scrollTop: 0,
};

skillTreeBoard.addEventListener("mousedown", (e) => {
  if (e.button !== 0) return;
  treePan.isDown = true;
  treePan.hasDragged = false;
  treePan.startX = e.clientX;
  treePan.startY = e.clientY;
  treePan.scrollLeft = skillTreeBoard.scrollLeft;
  treePan.scrollTop = skillTreeBoard.scrollTop;
  skillTreeBoard.classList.add("dragging");
});

window.addEventListener("mousemove", (e) => {
  if (!treePan.isDown) return;
  const dx = e.clientX - treePan.startX;
  const dy = e.clientY - treePan.startY;
  if (Math.hypot(dx, dy) > 5) {
    treePan.hasDragged = true;
  }
  skillTreeBoard.scrollLeft = treePan.scrollLeft - dx;
  skillTreeBoard.scrollTop = treePan.scrollTop - dy;
});

window.addEventListener("mouseup", () => {
  if (!treePan.isDown) return;
  treePan.isDown = false;
  skillTreeBoard.classList.remove("dragging");
});

const devModal = document.getElementById("devModal");
const devMoneyInput = document.getElementById("devMoney");
const devSpeedInput = document.getElementById("devSpeed");
const devCapacityInput = document.getElementById("devCapacity");
const devGatherInput = document.getElementById("devGather");
const devMultiplierInput = document.getElementById("devMultiplier");

document.getElementById("closeUpgradeBtn").addEventListener("click", () => toggleUpgradeModal(false));
document.getElementById("resumeBtn").addEventListener("click", () => togglePauseModal(false));
document.getElementById("closeDevBtn").addEventListener("click", () => toggleDevModal(false));

document.getElementById("devApplyBtn").addEventListener("click", () => {
  applyDevConsoleValues();
  toggleDevModal(false);
});

document.getElementById("devAddGoldBtn").addEventListener("click", () => {
  gameState.money += 1000;
  devMoneyInput.value = gameState.money;
  updateHUD();
});

document.getElementById("devFillBagBtn").addEventListener("click", () => {
  const bestTier = GAME_CONFIG.goldTiers[GAME_CONFIG.goldTiers.length - 1];
  while (gameState.cargo.length < gameState.maxCapacity) {
    gameState.cargo.push({ baseValue: bestTier.baseValue });
  }
  updateHUD();
});

document.getElementById("devClearBagBtn").addEventListener("click", () => {
  gameState.cargo = [];
  updateHUD();
});

const teleportTargets = [
  GAME_CONFIG.playerStartX,
  GAME_CONFIG.goldTiers[0].minX + 120,
  GAME_CONFIG.goldTiers[1].minX + 120,
  GAME_CONFIG.goldTiers[2].minX + 120,
];

document.querySelectorAll(".dev-tp-btn").forEach((btn, index) => {
  btn.addEventListener("click", () => {
    player.x = teleportTargets[index] ?? Number(btn.dataset.x);
    player.y = 0;
    clampPlayerToBounds();
    snapCameraToPlayer();
    if (gameState.hasWheelbarrow && typeof spawnWheelbarrowNearPlayer === "function") {
      spawnWheelbarrowNearPlayer();
    }
    toggleDevModal(false);
  });
});

function toggleUpgradeModal(open) {
  gameState.isUpgradeOpen = open;
  if (open) {
    clearHeldKeys();
    renderSkillTree();
    upgradeModal.classList.remove("hidden");
  } else {
    upgradeModal.classList.add("hidden");
  }
}

function togglePauseModal(paused) {
  gameState.isPaused = paused;
  if (paused) {
    clearHeldKeys();
    pauseModal.classList.remove("hidden");
  } else {
    pauseModal.classList.add("hidden");
  }
}

function toggleDevModal(open) {
  gameState.isDevOpen = open;
  if (open) {
    clearHeldKeys();
    devMoneyInput.value = gameState.money;
    devSpeedInput.value = gameState.playerSpeed;
    devCapacityInput.value = gameState.maxCapacity;
    devGatherInput.value = gameState.gatherPower;
    devMultiplierInput.value = gameState.valueMultiplier;
    devModal.classList.remove("hidden");
  } else {
    devModal.classList.add("hidden");
  }
}

function applyDevConsoleValues() {
  gameState.money = Math.max(0, Number(devMoneyInput.value) || 0);
  gameState.playerSpeed = Math.max(10, Number(devSpeedInput.value) || GAME_CONFIG.startingSpeed);
  gameState.maxCapacity = Math.max(1, Math.floor(Number(devCapacityInput.value) || 1));
  gameState.gatherPower = Math.max(1, Math.floor(Number(devGatherInput.value) || 1));
  gameState.valueMultiplier = Math.max(0.1, Number(devMultiplierInput.value) || 1);

  if (gameState.cargo.length > gameState.maxCapacity) {
    gameState.cargo.length = gameState.maxCapacity;
  }
  updateHUD();
}

function isSkillUnlocked(upg) {
  if (!upg.requires) return true;
  const parent = UPGRADES[upg.requires];
  return parent && parent.level >= parent.maxLevel;
}

function updateSkillInfoBox(upg) {
  if (!upg) return;

  const unlocked = isSkillUnlocked(upg);
  const isMaxed = upg.level >= upg.maxLevel;
  const cost = upg.getCost();
  const canAfford = gameState.money >= cost;

  infoTitle.textContent = upg.name.toUpperCase();
  infoLevel.textContent = `LV. ${upg.level} / ${upg.maxLevel}`;
  infoDesc.textContent = upg.desc;

  infoStatus.className = "info-status";
  if (!unlocked) {
    const reqSkill = UPGRADES[upg.requires];
    infoStatus.textContent = `LOCKED — Max ${reqSkill.name} (${reqSkill.level}/${reqSkill.maxLevel}) first!`;
    infoStatus.classList.add("locked");
    infoCost.textContent = "";
  } else if (isMaxed) {
    infoStatus.textContent = "MAX LEVEL REACHED";
    infoStatus.classList.add("maxed");
    infoCost.textContent = "MAXED";
  } else if (canAfford) {
    infoStatus.textContent = "Click square icon to upgrade!";
    infoStatus.classList.add("can-buy");
    infoCost.textContent = `COST: ${cost} GOLD`;
  } else {
    infoStatus.textContent = "Not enough Gold";
    infoCost.textContent = `COST: ${cost} GOLD`;
  }
}

function renderSkillTree() {
  modalMoneyText.textContent = gameState.money;
  skillTreeBoard.innerHTML = "";

  const treeCanvas = document.createElement("div");
  treeCanvas.className = "skill-tree-canvas";

  const nodeSize = 84;
  const halfNode = nodeSize / 2;

  // Draw SVG Dashed L-shaped connector from Bag Capacity down & right to Wheelbarrow
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "tree-svg");

  const capNode = UPGRADES.capacity;
  const wbNode = UPGRADES.wheelbarrow;
  const wbUnlocked = isSkillUnlocked(wbNode);

  const startX = capNode.x + halfNode;
  const startY = capNode.y + nodeSize;
  const endX = wbNode.x;
  const endY = wbNode.y + halfNode;

  const lPath = document.createElementNS(svgNS, "polyline");
  lPath.setAttribute("points", `${startX},${startY} ${startX},${endY} ${endX},${endY}`);
  lPath.setAttribute("class", wbUnlocked ? "tree-line unlocked" : "tree-line");
  svg.appendChild(lPath);

  treeCanvas.appendChild(svg);

  // Render each square skill node
  Object.values(UPGRADES).forEach((upg) => {
    const unlocked = isSkillUnlocked(upg);
    const isMaxed = upg.level >= upg.maxLevel;
    const cost = upg.getCost();
    const canAfford = unlocked && !isMaxed && gameState.money >= cost;

    const nodeEl = document.createElement("div");
    nodeEl.className = "skill-node";
    if (!unlocked) nodeEl.classList.add("locked");
    else if (isMaxed) nodeEl.classList.add("maxed");
    else if (canAfford) nodeEl.classList.add("affordable");

    nodeEl.style.left = `${upg.x}px`;
    nodeEl.style.top = `${upg.y}px`;

    nodeEl.innerHTML = `
      <div class="node-icon">${SKILL_ICONS[upg.id] || ""}</div>
      <div class="node-level-tag">${upg.level}/${upg.maxLevel}</div>
    `;

    nodeEl.addEventListener("mouseenter", () => {
      hoveredSkillId = upg.id;
      updateSkillInfoBox(upg);
    });

    nodeEl.addEventListener("click", () => {
      if (treePan.hasDragged) return;
      hoveredSkillId = upg.id;
      if (unlocked && !isMaxed && gameState.money >= cost) {
        gameState.money -= cost;
        upg.apply(gameState);
        updateHUD();
        renderSkillTree();
      } else {
        updateSkillInfoBox(upg);
      }
    });

    treeCanvas.appendChild(nodeEl);
  });

  skillTreeBoard.appendChild(treeCanvas);

  const hint = document.createElement("div");
  hint.className = "tree-drag-hint";
  hint.textContent = "Hold & drag mouse to pan Skill Tree";
  skillTreeBoard.appendChild(hint);

  updateSkillInfoBox(UPGRADES[hoveredSkillId] || UPGRADES.capacity);
}

function updateHUD() {
  moneyText.textContent = gameState.money;
  cargoText.textContent = `${gameState.cargo.length} / ${gameState.maxCapacity}`;
  cargoText.style.color = gameState.cargo.length >= gameState.maxCapacity ? "#ff7b7b" : "#ffffff";
}