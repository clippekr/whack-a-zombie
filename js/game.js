class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = window.devicePixelRatio || 1;

    this.state = this.createInitialState();
    this.graveManager = new GraveManager(this);
    this.inputManager = new InputManager(canvas, this);
    this.powerupManager = new PowerupManager(this);

    this.lastTime = null;
    this.running = false;
    this.spawnTimer = 0;
  }

  createInitialState() {
    return {
      sun: 0,
      progress: 0,
      score: 0,
      kills: 0,
      lives: CONFIG.INITIAL_LIVES,
      elapsedTime: 0,
      difficultyTier: 0,
      activeTool: null,
      frozenUntil: 0,
      status: 'playing', // 'playing' | 'won' | 'lost'
      paused: false,
      overTime: 0, // 게임오버 연출 경과 시간(초)
      graves: [],
      zombies: [],
      suns: [],
      hammers: [],
    };
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Calculate scale to fit design aspect ratio in viewport
    const designAspect = CONFIG.DESIGN_WIDTH / CONFIG.DESIGN_HEIGHT;
    const viewportAspect = w / h;

    let canvasW, canvasH;
    if (viewportAspect > designAspect) {
      canvasH = h;
      canvasW = h * designAspect;
    } else {
      canvasW = w;
      canvasH = w / designAspect;
    }

    // Set CSS size
    this.canvas.style.width = canvasW + 'px';
    this.canvas.style.height = canvasH + 'px';

    // Set backing store with DPR
    this.canvas.width = CONFIG.DESIGN_WIDTH * this.dpr;
    this.canvas.height = CONFIG.DESIGN_HEIGHT * this.dpr;

    // Reset context transformation before scaling
    this.ctx = this.canvas.getContext('2d');
    this.ctx.scale(this.dpr, this.dpr);
  }

  init() {
    this.resize();
    this.graveManager.reset();
    this.spawnTimer = CONFIG.DIFFICULTY_TIERS[0].spawnInterval * 0.5; // Half interval for first spawn
    this.running = true;
  }

  update(dt) {
    // 게임오버 후에도 연출 타이머는 계속 증가시킴
    if (this.state.status === 'lost') {
      this.state.overTime += dt;
      return;
    }
    if (this.state.status !== 'playing') return;
    if (this.state.paused) return; // 일시정지: 모든 진행 정지

    this.state.elapsedTime += dt;

    // Check if any zombie is entering door (game ending animation)
    const enteringDoorZombie = this.state.zombies.find(z => z.state === 'ENTERING_DOOR');
    if (enteringDoorZombie) {
      // Freeze all other zombies
      this.state.zombies.forEach(z => {
        if (z !== enteringDoorZombie && !z.frozen) {
          z.frozen = true;
        }
      });
    }

    // Update difficulty tier
    this.updateDifficultyTier();

    // Update frozen state
    if (this.state.frozenUntil > 0 && this.state.elapsedTime >= this.state.frozenUntil) {
      this.state.frozenUntil = 0;
    }

    // Spawn zombies
    this.spawnTimer -= dt * 1000;
    if (this.spawnTimer <= 0) {
      const tier = CONFIG.DIFFICULTY_TIERS[this.state.difficultyTier];
      this.spawnZombie();
      this.spawnTimer = tier.spawnInterval;
    }

    // Maintain grave count
    this.graveManager.maintainCount();

    // Update graves
    this.state.graves.forEach(grave => grave.update(dt));

    // Update zombies
    this.state.zombies = this.state.zombies.filter(z => {
      z.update(dt, this.state.elapsedTime);
      return z.state !== 'DEAD';
    });

    // Update suns
    this.state.suns = this.state.suns.filter(s => {
      s.update(dt, this.state.elapsedTime);
      return s.state !== 'COLLECTED' && s.state !== 'EXPIRED';
    });

    // Update hammer effects
    this.state.hammers = this.state.hammers.filter(hm => {
      hm.update(dt);
      return !hm.done;
    });

    // Check win condition
    if (this.state.progress >= CONFIG.WIN_PROGRESS_THRESHOLD) {
      this.state.status = 'won';
      UI.showOverlay('win', this.state);
    }

    // Check lose condition
    if (this.state.lives <= 0) {
      this.state.status = 'lost';
      this.state.overTime = 0;
    }
  }

  updateDifficultyTier() {
    let tier = 0;
    for (let i = CONFIG.DIFFICULTY_TIERS.length - 1; i >= 0; i--) {
      if (this.state.elapsedTime >= CONFIG.DIFFICULTY_TIERS[i].startTime) {
        tier = i;
        break;
      }
    }
    this.state.difficultyTier = tier;
  }

  spawnZombie() {
    const emptyGraves = this.state.graves.filter(g => g.state === 'EMPTY');
    if (emptyGraves.length === 0) return;

    const grave = emptyGraves[Math.floor(Math.random() * emptyGraves.length)];
    const tier = CONFIG.DIFFICULTY_TIERS[this.state.difficultyTier];
    const typeKey = Utils.randomWeighted(tier.zombieTypeWeights);
    const typeConfig = CONFIG.ZOMBIE_TYPES[typeKey];

    const zombie = new Zombie(grave, typeKey, typeConfig, tier.speedMultiplier);
    this.state.zombies.push(zombie);
    grave.state = 'OCCUPIED';
    grave.zombie = zombie;
  }

  drawHouse() {
    const ctx = this.ctx;
    const x0 = CONFIG.HOUSE_PANEL_START_X;              // 100
    const x1 = CONFIG.HOUSE_PANEL_END_X;                // 180
    const w = x1 - x0;                                  // 80
    const h = CONFIG.DESIGN_HEIGHT;                     // 600

    // ---- 벽 (가로 그라데이션 + 세로 판자) ----
    const wallGrad = ctx.createLinearGradient(x0, 0, x1, 0);
    wallGrad.addColorStop(0, '#3f2c5e');
    wallGrad.addColorStop(1, '#6b4fa3');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(x0, 0, w, h);

    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    for (let x = x0 + 14; x < x1; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 62);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // ---- 지붕 (기와, 상단) ----
    const roofH = 62;
    ctx.fillStyle = '#4a241d';
    ctx.fillRect(x0, 0, w, roofH);
    ctx.fillStyle = '#7a4038';
    for (let row = 0; row < 2; row++) {
      const ry = 16 + row * 24;
      const offset = row % 2 === 0 ? 0 : 11;
      for (let sx = x0 - 11 + offset; sx < x1; sx += 22) {
        ctx.beginPath();
        ctx.arc(sx + 11, ry, 11, Math.PI, 0, false);
        ctx.fill();
      }
    }
    // 처마 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x0, roofH - 5, w, 5);

    // ---- 창문 (길쭉하게 빛나는 창) ----
    const drawWindow = (wx, wy, ww, wh) => {
      // 빛 번짐
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(wx - 8, wy - 8, ww + 16, wh + 16);
      ctx.restore();
      // 창틀
      ctx.fillStyle = '#2f1f45';
      ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      // 유리 (따뜻한 불빛)
      const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      g.addColorStop(0, '#fff3b0');
      g.addColorStop(1, '#ffb347');
      ctx.fillStyle = g;
      ctx.fillRect(wx, wy, ww, wh);
      // 십자 창살
      ctx.strokeStyle = '#6b4a1e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh / 2);
      ctx.lineTo(wx + ww, wy + wh / 2);
      ctx.stroke();
    };
    drawWindow(x0 + 15, 96, 24, 66);
    drawWindow(x0 + 15, 392, 24, 66);

    // ---- 문 (아치형, 필드 경계쪽·세로 중앙) ----
    const doorW = 40, doorH = 96;
    const doorX = x1 - doorW - 2;                       // 138
    const doorY = h / 2 - doorH / 2;                    // 252
    ctx.fillStyle = '#3d2a15';
    ctx.fillRect(doorX - 3, doorY - 3, doorW + 6, doorH + 6);
    const dg = ctx.createLinearGradient(doorX, 0, doorX + doorW, 0);
    dg.addColorStop(0, '#6b4423');
    dg.addColorStop(1, '#8a5a2e');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.moveTo(doorX, doorY + 16);
    ctx.quadraticCurveTo(doorX, doorY, doorX + doorW / 2, doorY);
    ctx.quadraticCurveTo(doorX + doorW, doorY, doorX + doorW, doorY + 16);
    ctx.lineTo(doorX + doorW, doorY + doorH);
    ctx.lineTo(doorX, doorY + doorH);
    ctx.closePath();
    ctx.fill();
    // 판자 세로선
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(doorX + doorW / 2, doorY + 8);
    ctx.lineTo(doorX + doorW / 2, doorY + doorH);
    ctx.stroke();
    // 손잡이
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(doorX + doorW - 9, doorY + doorH / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // WELCOME 매트
    ctx.fillStyle = '#8B5A2B';
    ctx.fillRect(doorX - 2, doorY + doorH + 4, doorW + 4, 13);
    ctx.fillStyle = '#efe2b0';
    ctx.font = 'bold 8px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WELCOME', doorX + doorW / 2, doorY + doorH + 11);

    // ---- 덤불 (하단) ----
    ctx.fillStyle = '#2f6b34';
    [x0 + 14, x0 + 40, x0 + 64].forEach(bx => {
      ctx.beginPath();
      ctx.arc(bx, h - 16, 12, Math.PI, 0);
      ctx.fill();
    });
  }

  render() {
    // Clear canvas
    this.ctx.fillStyle = CONFIG.BG_COLOR;
    this.ctx.fillRect(0, 0, CONFIG.DESIGN_WIDTH, CONFIG.DESIGN_HEIGHT);

    // Draw House (왼쪽 배경)
    this.drawHouse();

    // Draw Game Field (우측)
    this.ctx.fillStyle = CONFIG.FIELD_COLOR;
    this.ctx.fillRect(CONFIG.GAME_FIELD_START_X, CONFIG.GAME_FIELD_TOP_Y,
                      CONFIG.GAME_FIELD_END_X - CONFIG.GAME_FIELD_START_X,
                      CONFIG.GAME_FIELD_BOTTOM_Y - CONFIG.GAME_FIELD_TOP_Y);

    // Draw lane dividers
    this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    this.ctx.lineWidth = 1;
    const laneHeight = (CONFIG.GAME_FIELD_BOTTOM_Y - CONFIG.GAME_FIELD_TOP_Y) / CONFIG.LANE_COUNT;
    for (let i = 1; i < CONFIG.LANE_COUNT; i++) {
      const y = CONFIG.GAME_FIELD_TOP_Y + i * laneHeight;
      this.ctx.beginPath();
      this.ctx.moveTo(CONFIG.GAME_FIELD_START_X, y);
      this.ctx.lineTo(CONFIG.GAME_FIELD_END_X, y);
      this.ctx.stroke();
    }

    // Draw all entities (only in game field area)
    this.state.graves.forEach(grave => {
      if (grave.x >= CONFIG.GAME_FIELD_START_X) grave.render(this.ctx);
    });
    this.state.suns.forEach(sun => sun.render(this.ctx));
    this.state.zombies.forEach(zombie => zombie.render(this.ctx));
    // 망치 이펙트는 좀비 위에 표시
    this.state.hammers.forEach(hm => hm.render(this.ctx));

    // Game Over Effect
    if (this.state.status === 'lost') {
      const t = this.state.overTime;
      const fadeIn = Math.min(t / 0.6, 1); // 0.6초 페이드인

      // 어두운 빨간 오버레이 (화면 전체를 덮음)
      this.ctx.fillStyle = `rgba(90, 0, 0, ${0.82 * fadeIn})`;
      this.ctx.fillRect(0, 0, CONFIG.DESIGN_WIDTH, CONFIG.DESIGN_HEIGHT);

      // 비명을 두 줄로 나눠 화면을 가득 채움
      const lines = ['NOOOOOO', 'OOOOOOO'];
      const shakeX = Math.sin(t * 47) * 28; // 가로 진동 (더 크게)
      const shakeY = Math.cos(t * 39) * 20; // 세로 진동 추가
      const targetWidth = CONFIG.DESIGN_WIDTH * 0.94;
      const cx = CONFIG.DESIGN_WIDTH / 2 + shakeX;

      this.ctx.save();
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.globalAlpha = fadeIn;
      this.ctx.shadowColor = '#000';
      this.ctx.shadowBlur = 40;
      this.ctx.lineWidth = 8;

      // 각 줄을 가로폭에 맞춰 크기 계산 후, 두 줄이 세로를 채우도록 배치
      const sizes = lines.map(line => {
        this.ctx.font = 'bold 100px Arial';
        const w = this.ctx.measureText(line).width || 1;
        return 100 * (targetWidth / w);
      });
      const lineH = Math.min(...sizes) * 1.05;
      const startY = CONFIG.DESIGN_HEIGHT / 2 - lineH / 2 + shakeY;

      lines.forEach((line, i) => {
        this.ctx.font = `bold ${sizes[i]}px Arial`;
        const y = startY + i * lineH;
        this.ctx.strokeStyle = '#000';
        this.ctx.strokeText(line, cx, y);
        this.ctx.fillStyle = '#ff1a1a';
        this.ctx.fillText(line, cx, y);
      });
      this.ctx.restore();

      // 클릭 안내 (0.8초 후 깜빡이며 등장)
      if (t > 0.8) {
        const blink = 0.55 + 0.45 * Math.sin(t * 5);
        this.ctx.save();
        this.ctx.globalAlpha = blink;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.font = 'bold 30px Arial';
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillText('화면을 클릭하세요', CONFIG.DESIGN_WIDTH / 2,
                          CONFIG.DESIGN_HEIGHT - 40);
        this.ctx.restore();
      }
    }

    // 일시정지 화면
    if (this.state.paused && this.state.status === 'playing') {
      this.ctx.save();
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      this.ctx.fillRect(0, 0, CONFIG.DESIGN_WIDTH, CONFIG.DESIGN_HEIGHT);
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 90px Arial';
      this.ctx.fillText('PAUSED', CONFIG.DESIGN_WIDTH / 2, CONFIG.DESIGN_HEIGHT / 2 - 20);
      this.ctx.font = 'bold 26px Arial';
      this.ctx.fillStyle = '#dddddd';
      this.ctx.fillText('스페이스바를 눌러 계속하기',
                        CONFIG.DESIGN_WIDTH / 2, CONFIG.DESIGN_HEIGHT / 2 + 45);
      this.ctx.restore();
    }
  }

  togglePause() {
    // 게임 진행 중일 때만 일시정지 토글
    if (this.state.status !== 'playing') return;
    this.state.paused = !this.state.paused;
  }

  reset() {
    this.state = this.createInitialState();
    this.graveManager.reset();
    this.spawnTimer = 0;
    this.inputManager.reset();
    UI.hideOverlay();
  }

  run() {
    const loop = (time) => {
      if (!this.running) return;

      if (this.lastTime === null) {
        this.lastTime = time;
      }

      const deltaMs = Math.min(time - this.lastTime, 50); // Cap at 50ms to avoid spiral of death
      this.lastTime = time;

      this.update(deltaMs / 1000);
      this.render();

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }
}

class GraveManager {
  constructor(game) {
    this.game = game;
    this.slots = this.generateSlots();
    this.spawnQueue = [];
  }

  generateSlots() {
    const slots = [];
    const cols = CONFIG.GRAVE_SLOT_COLS;
    const rows = CONFIG.GRAVE_SLOT_ROWS;
    const spawnStartCol = CONFIG.GRAVE_SPAWN_START_COL;

    const fieldWidth = CONFIG.GAME_FIELD_END_X - CONFIG.GAME_FIELD_START_X;
    const fieldHeight = CONFIG.GAME_FIELD_BOTTOM_Y - CONFIG.GAME_FIELD_TOP_Y;

    const laneHeight = fieldHeight / rows;
    const slotWidth = fieldWidth / cols;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = CONFIG.GAME_FIELD_START_X + col * slotWidth + slotWidth / 2;
        const y = CONFIG.GAME_FIELD_TOP_Y + row * laneHeight + laneHeight / 2;

        // 오른쪽 4칸(col 8-11)에만 무덤 슬롯 생성
        if (col >= spawnStartCol) {
          slots.push({
            x: x,
            y: y,
            laneIndex: row,
            used: false
          });
        }
      }
    }
    return slots;
  }

  reset() {
    this.game.state.graves = [];
    this.slots.forEach(s => s.used = false);
    this.spawnQueue = [];
    this.maintainCount();
  }

  maintainCount() {
    // 20마리 잡을 때마다 무덤 목표가 1개씩 늘어남 (슬롯 수 한도 내)
    const kills = this.game.state.kills || 0;
    const target = Math.min(
      CONFIG.GRAVE_TARGET_COUNT + Math.floor(kills / CONFIG.KILLS_PER_GRAVE),
      this.slots.length
    );
    const count = this.game.state.graves.length;
    const queued = this.spawnQueue.length;
    // 이미 대기열에 있는 무덤까지 합산해서 목표를 초과 예약하지 않도록 함
    if (count + queued < target) {
      const toSpawn = target - count - queued;
      for (let i = 0; i < toSpawn; i++) {
        this.spawnQueue.push(Date.now() + i * CONFIG.GRAVE_SPAWN_STAGGER_MS);
      }
    }

    // Process spawn queue
    const now = Date.now();
    this.spawnQueue = this.spawnQueue.filter(spawnTime => {
      if (now >= spawnTime) {
        this.spawnGrave();
        return false;
      }
      return true;
    });
  }

  spawnGrave() {
    const availableSlots = this.slots.filter(s => !s.used);
    if (availableSlots.length === 0) return;

    const slot = availableSlots[Math.floor(Math.random() * availableSlots.length)];
    slot.used = true;

    // 슬롯 내에서 랜덤 오프셋을 줘서 격자처럼 보이지 않게 함
    const jitterX = (Math.random() - 0.5) * 44;
    const jitterY = (Math.random() - 0.5) * 32;
    const gx = slot.x + jitterX;
    const gy = slot.y + jitterY;

    const grave = new Grave(gx, gy, slot.laneIndex, this.game);
    this.game.state.graves.push(grave);
  }
}
