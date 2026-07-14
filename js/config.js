const CONFIG = {
  // Canvas & Display
  DESIGN_WIDTH: 1200,
  DESIGN_HEIGHT: 600,
  BG_COLOR: '#1a1a2e',
  FIELD_COLOR: '#2d5a2d',

  // UI Panel (스킬+점수 - 가장 왼쪽)
  UI_PANEL_WIDTH: 100,

  // House Panel (집 - 중앙 왼쪽)
  HOUSE_PANEL_START_X: 100,
  HOUSE_PANEL_END_X: 180,

  // Game Field (우측) - 5 lanes (행)
  GAME_FIELD_START_X: 180,
  GAME_FIELD_END_X: 1200,
  GAME_FIELD_TOP_Y: 0,  // 상단 타이틀바 제거
  GAME_FIELD_BOTTOM_Y: 600,
  LANE_COUNT: 5,

  // Grave System (12 cols total, but only rightmost 4 cols have graves)
  GRAVE_SLOT_ROWS: 5,
  GRAVE_SLOT_COLS: 12,
  GRAVE_SPAWN_START_COL: 8, // 오른쪽 4칸만 (col 8-11)
  GRAVE_TARGET_COUNT: 5,
  GRAVE_REGROW_THRESHOLD: 4,
  GRAVE_SPAWN_STAGGER_MS: 150,
  GRAVE_SIZE: 40,

  // Zombie Types
  ZOMBIE_TYPES: {
    normal: {
      hitsRequired: 1,
      color: '#4a7c59',
      speedMultiplierBase: 1.0,
    },
    conehead: {
      hitsRequired: 2,
      color: '#4a7c59',
      speedMultiplierBase: 1.0,
    },
    buckethead: {
      hitsRequired: 3,
      color: '#4a7c59',
      speedMultiplierBase: 1.0,
    },
  },
  ZOMBIE_SIZE: 45,
  ZOMBIE_SPAWN_DURATION: 400, // ms to appear
  ZOMBIE_WALK_SPEED: 60, // pixels per second (낮춤)
  ZOMBIE_DYING_DURATION: 300, // ms

  // Difficulty Tiers (by elapsed time in seconds)
  DIFFICULTY_TIERS: [
    { startTime: 0, spawnInterval: 2200, speedMultiplier: 1.0, zombieTypeWeights: { normal: 1.0, conehead: 0, buckethead: 0 } },
    { startTime: 20, spawnInterval: 1900, speedMultiplier: 1.15, zombieTypeWeights: { normal: 0.8, conehead: 0.2, buckethead: 0 } },
    { startTime: 40, spawnInterval: 1600, speedMultiplier: 1.3, zombieTypeWeights: { normal: 0.6, conehead: 0.25, buckethead: 0.15 } },
    { startTime: 70, spawnInterval: 1300, speedMultiplier: 1.5, zombieTypeWeights: { normal: 0.45, conehead: 0.3, buckethead: 0.25 } },
    { startTime: 100, spawnInterval: 900, speedMultiplier: 2.0, zombieTypeWeights: { normal: 0.4, conehead: 0.35, buckethead: 0.25 } },
  ],

  // Sun (currency)
  SUN_SIZE: 24,
  SUN_LIFETIME: 6000, // ms
  SUN_DROP_CHANCE: 0.6,
  SUN_DROP_ANIMATION_DURATION: 400,

  // Power-ups
  POWERUPS: {
    potatoMine: { cost: 25, targetMode: 'grave' },
    iceShroom: { cost: 75, targetMode: 'global' },
    graveBuster: { cost: 150, targetMode: 'grave' },
  },
  POTATO_MINE_ARM_TIME: 1500, // ms
  FREEZE_DURATION: 5000, // ms

  // Game States
  INITIAL_LIVES: 1,  // 하나의 생명: 집의 문을 통과하면 게임 오버
  WIN_PROGRESS_THRESHOLD: 100,
  PROGRESS_PER_KILL: {
    normal: 2,
    conehead: 3,
    buckethead: 4,
  },
  // 좀비 종류별 점수 (최고점수용)
  SCORE_PER_KILL: {
    normal: 1,
    conehead: 2,
    buckethead: 3,
  },
  // 잡은 수 기반 난이도
  KILLS_PER_SPEEDUP: 10,  // 10마리마다
  KILL_SPEED_STEP: 0.10,  // 좀비 속도 +10%
  KILLS_PER_GRAVE: 20,    // 20마리마다 무덤 +1

  // Input
  TAP_PADDING: 14, // extra hitbox padding for mobile tap forgiveness

  // UI
  HUD_FONT: '16px Arial, sans-serif',
  BUTTON_SIZE: 50,
  BUTTON_PADDING: 8,
};
