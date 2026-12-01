// ============================================================================
//  GAME SETTINGS & VARIABLES (EDIT ALL BALANCING VALUES HERE)
// ============================================================================
const GAME_CONFIG = {
  // Visual & World Settings
  pixelScale: 4,              // Scale multiplier for 16x16 assets (4 = 64px)
  baseTileSize: 16,           // Base tile size (px)
  uiFontFamily: "ThinSans",   // Font family used on Canvas
  cameraSmoothness: 8,        // Camera follow smoothness (higher = faster, lower = floatier)
  mainRoomWallWidth: 64,      // Rendered width of mainroom_walls.png (16px * 4 = 64px)
  mainRoomWallHeight: 128,    // Rendered height of mainroom_walls.png (32px * 4 = 128px)

  // Initial Playable Floor Bounds (Expands outward with Territory Expansion upgrade)
  initialBounds: {
    minX: -280,               // Left wall starting position
    maxX: 4500,               // Right wall starting position
    minY: -520,               // Top wall starting position
    maxY: 520,                // Bottom wall starting position
  },

  // Fixed Gold Field Height (Zones stay this size even when outer room expands)
  fieldMinY: -240,
  fieldMaxY: 240,

  // Scattered Coin Field Settings
  coinDensity: 0.00025,       // Coins per square pixel
  coinMinDistance: 36,        // Minimum distance between scattered coins (px)
  coinSizeVariation: 0.15,    // Random size variation (+/- 15%) for natural look

  // Starting Player Stats
  startingMoney: 0,           // Starting gold
  startingCapacity: 5,        // Starting bag capacity (items)
  startingSpeed: 240,         // Starting movement speed (px/sec)
  startingMultiplier: 1.0,    // Starting sell multiplier (1.0 = 100%)
  startingGatherPower: 1,     // Coins gathered per [E] press
  playerStartX: 380,          // Starting X position
  playerStartY: 0,            // Starting Y position

  // Wheelbarrow Follower Settings
  wheelbarrow: {
    scale: 4,                 // Scale multiplier for wheelbarrow.png
    followDistance: 68,       // Target trailing distance behind player (px)
    followSmoothness: 5.5,    // Smooth follow speed (lower = floatier, higher = tighter)
  },

  // Shop Counter & Maid Placement (1:1 Square Pillar Behind Upgrader)
  shop: {
    tableX: -280,             // Flush against right edge of the 1:1 shop wall (-280)
    tableCenterY: 0,          // Vertical center of the shop table
    tableScale: 4,            // Scale multiplier for shop_table.png
    maidOffsetX: 12,          // Maid X offset inside the table from wall
    maidOffsetY: 0,           // Maid Y offset from table center
    maidScale: 4,             // Scale multiplier for shop_maid.png
    wallWidth: 260,           // 1:1 width matching wall height (260px)
    wallMinY: -130,           // Top edge of the 1:1 shop wall
    wallMaxY: 130,            // Bottom edge of the 1:1 shop wall
  },

  // Courtyard Gate (North Wall Doorway)
  courtyardGate: {
    x: 180,                   // Door left X position on the north wall
    offsetY: 16,              // Vertical offset downward so door sits flush on floor line
    width: 128,               // Rendered width of door1.png / door1_open.png (32px * 4)
    height: 128,              // Rendered height of door1.png / door1_open.png (32px * 4)
    cost: 30000,              // Gold required to unlock the Courtyard gate
    interactPaddingX: 20,     // Extra horizontal interaction reach in front of door
    interactDepth: 110,       // Interaction zone depth on the floor in front of door
    label: "COURTYARD GATE",
  },

  // Courtyard Room (Compact Outdoor Area Beyond the Gate)
  courtyard: {
    bounds: {
      minX: 0,
      maxX: 896,              // 14 tiles * 64px = 896px wide
      minY: 0,
      maxY: 640,              // 10 tiles * 64px = 640px tall
    },
    wallWidth: 64,            // Rendered width of courtyard_wall1..4.png (16px * 4 = 64px)
    wallHeight: 192,          // Rendered height of courtyard_wall1..4.png (48px * 4 = 192px)
    floor1Weight: 0.90,       // 90% courtyard_floor1, 10% courtyard_floor2
    wall4Weight: 0.70,        // 70% courtyard_wall4, 10% each for wall1, wall2, wall3
    exitZone: {
      x: 368,                 // Centered along bottom edge (896/2 - 160/2)
      y: 550,
      width: 160,
      height: 90,
      label: "MAIN HALL [E]",
    },
  },

  // Base Zones (Fixed World Coordinates & Sizes)
  baseZones: {
    sellArea: { x: 60, y: -90, width: 150, height: 180, label: "SELL ZONE" },
    upgradeArea: { x: -170, y: -80, width: 140, height: 160, label: "UPGRADE [E]" },
  },

  // Map Gold Fields (Fixed Sizes, Left to Right)
  goldTiers: [
    {
      id: "tier1",
      name: "Gold Field I",
      assetKey: "coin1",      // Uses Assets/coin1.png
      minX: 720,
      maxX: 1720,
      baseValue: 5,
      tintOverlay: "rgba(255, 215, 0, 0.07)",
    },
    {
      id: "tier2",
      name: "Gold Field II",
      assetKey: "coin2",      // Uses Assets/coin2.png
      minX: 1960,
      maxX: 2960,
      baseValue: 18,
      tintOverlay: "rgba(180, 220, 255, 0.09)",
    },
    {
      id: "tier3",
      name: "Gold Field III",
      assetKey: "coin3",      // Uses Assets/coin3.png
      minX: 3200,
      maxX: 4160,
      baseValue: 55,
      tintOverlay: "rgba(255, 140, 240, 0.09)",
    },
  ],

  // Skill Tree Upgrades (Costs, Max Levels & Scaling)
  upgrades: {
    gatherPower: {
      name: "Hand Gathering",
      baseCost: 15,           // Level 1 cost
      costMultiplier: 1.45,   // Cost multiplier per level
      maxLevel: 10,
      addAmount: 1,           // +Coins gathered per [E] press
    },
    capacity: {
      name: "Bag Capacity",
      baseCost: 15,
      costMultiplier: 1.45,
      maxLevel: 10,           // Reach Lv. 10 to unlock Wheelbarrow
      addAmount: 3,           // +Capacity added per level
    },
    wheelbarrow: {
      name: "Wheelbarrow",
      baseCost: 250,          // Unlock cost after Bag Capacity Lv. 10
      costMultiplier: 1.75,   // Cost multiplier per level
      maxLevel: 10,           // Max level for Wheelbarrow
      requires: "capacity",   // Must max Bag Capacity first
      addCapacity: 12,        // +Capacity added per level
      addGather: 2,           // +Extra coins gathered per level
    },
    speed: {
      name: "Movement Speed",
      baseCost: 20,
      costMultiplier: 1.6,
      maxLevel: 10,
      percentIncrease: 0.12,  // +12% speed increase per level
    },
    multiplier: {
      name: "Gold Value",
      baseCost: 30,
      costMultiplier: 1.7,
      maxLevel: 10,
      addMultiplier: 0.25,    // +25% sell value per level
    },
    expansion: {
      name: "Territory Expansion",
      baseCost: 500,          // Expensive starting price
      costMultiplier: 2.5,    // Steep price scaling
      maxLevel: 5,
      expandX: 260,           // Expands outer walls outward by +260px
      expandY: 200,           // Expands top & bottom walls outward by +200px each
    },
  },
};
// ============================================================================