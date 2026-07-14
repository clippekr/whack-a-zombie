const UI = {
  HIGHSCORE_KEY: 'whackzombie_highscore',

  init(game) {
    this.game = game;
    this.createHUD();
    this.createToolbar();
    this.createOverlays();
    this.createOpening();
  },

  getHighScore() {
    const v = parseInt(localStorage.getItem(this.HIGHSCORE_KEY) || '0', 10);
    return isNaN(v) ? 0 : v;
  },

  saveHighScore(score) {
    try { localStorage.setItem(this.HIGHSCORE_KEY, String(score)); } catch (e) {}
  },

  createHUD() {
    const container = document.getElementById('gameContainer');

    // 점수판 (왼쪽 최상단 - 진행도만)
    const scoreBoard = document.createElement('div');
    scoreBoard.id = 'score-board';
    scoreBoard.style.cssText = `
      position: absolute;
      top: 5px;
      left: 5px;
      width: ${CONFIG.UI_PANEL_WIDTH - 10}px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 5px;
      background: rgba(26, 26, 46, 0.9);
      color: white;
      font-family: Arial, sans-serif;
      z-index: 10;
      border-radius: 5px;
    `;

    this.hudProgressEl = document.createElement('div');
    this.hudProgressEl.id = 'hud-progress';
    this.hudProgressEl.textContent = 'Progress: 0/100';
    this.hudProgressEl.style.cssText = `
      font-weight: bold;
      font-size: 11px;
      text-align: center;
      color: #4CAF50;
    `;
    scoreBoard.appendChild(this.hudProgressEl);

    this.hudScoreEl = document.createElement('div');
    this.hudScoreEl.id = 'hud-score';
    this.hudScoreEl.textContent = '점수: 0';
    this.hudScoreEl.style.cssText = `
      font-weight: bold;
      font-size: 11px;
      text-align: center;
      color: #FFD700;
    `;
    scoreBoard.appendChild(this.hudScoreEl);

    container.appendChild(scoreBoard);

    // 햇빛 (스킬 위에 배치)
    const sunDisplay = document.createElement('div');
    sunDisplay.id = 'sun-display';
    sunDisplay.style.cssText = `
      position: absolute;
      top: 130px;
      left: 5px;
      width: ${CONFIG.UI_PANEL_WIDTH - 10}px;
      padding: 8px;
      background: rgba(26, 26, 46, 0.9);
      color: white;
      font-family: Arial, sans-serif;
      z-index: 10;
      border-radius: 5px;
      text-align: center;
    `;

    this.hudSunEl = document.createElement('div');
    this.hudSunEl.id = 'hud-sun';
    this.hudSunEl.textContent = '☀️ 0';
    this.hudSunEl.style.cssText = `
      font-weight: bold;
      font-size: 14px;
    `;
    sunDisplay.appendChild(this.hudSunEl);

    container.appendChild(sunDisplay);
  },

  createToolbar() {
    const container = document.getElementById('gameContainer');
    const toolbar = document.createElement('div');
    toolbar.id = 'toolbar';
    toolbar.style.cssText = `
      position: absolute;
      top: 160px;
      left: 0;
      width: ${CONFIG.UI_PANEL_WIDTH}px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 4px;
      z-index: 10;
    `;

    const powerupManager = this.game.powerupManager;
    powerupManager.items.forEach(item => {
      const button = document.createElement('button');
      button.className = 'powerup-btn';
      button.dataset.tool = item.key;
      button.style.cssText = `
        flex: 1;
        border-radius: 6px;
        border: 1px solid #333;
        background: #4caf50;
        color: white;
        font-size: 14px;
        cursor: pointer;
        transition: opacity 0.2s;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        font-family: Arial, sans-serif;
        padding: 5px 0;
        box-sizing: border-box;
      `;

      button.innerHTML = `<span style="font-size: 20px;">${item.icon}</span><span style="font-size: 11px;">${item.cost}</span>`;

      button.addEventListener('click', () => this.selectTool(item.key));
      toolbar.appendChild(button);
    });

    container.appendChild(toolbar);
    this.updateToolbarState();
  },

  createOverlays() {
    // Win overlay
    const winOverlay = document.createElement('div');
    winOverlay.id = 'overlay-win';
    winOverlay.style.cssText = `
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.8);
      z-index: 100;
      justify-content: center;
      align-items: center;
    `;
    winOverlay.innerHTML = `
      <div style="background: white; padding: 30px; border-radius: 10px; text-align: center;">
        <h2 style="margin: 0 0 10px 0;">🎉 You Won!</h2>
        <p id="win-stats" style="margin: 10px 0;"></p>
        <button onclick="location.reload()" style="padding: 10px 20px; margin: 10px; cursor: pointer; background: #4caf50; color: white; border: none; border-radius: 5px;">Play Again</button>
      </div>
    `;
    document.body.appendChild(winOverlay);

    // Lose overlay
    const loseOverlay = document.createElement('div');
    loseOverlay.id = 'overlay-lose';
    loseOverlay.style.cssText = `
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.8);
      z-index: 100;
      justify-content: center;
      align-items: center;
    `;
    loseOverlay.innerHTML = `
      <div style="background: white; padding: 30px; border-radius: 10px; text-align: center;">
        <h2 style="margin: 0 0 10px 0;">💀 Game Over</h2>
        <p id="lose-stats" style="margin: 10px 0;"></p>
        <button onclick="location.reload()" style="padding: 10px 20px; margin: 10px; cursor: pointer; background: #f44336; color: white; border: none; border-radius: 5px;">Play Again</button>
      </div>
    `;
    document.body.appendChild(loseOverlay);
  },

  selectTool(toolKey) {
    if (this.game.state.status !== 'playing') return;

    const item = this.game.powerupManager.items.find(i => i.key === toolKey);
    if (this.game.state.sun >= item.cost) {
      this.game.state.activeTool = toolKey;
      this.updateToolbarState();
    }
  },

  updateToolbarState() {
    if (!this.game || !this.game.state) return;

    const buttons = document.querySelectorAll('.powerup-btn');
    buttons.forEach(btn => {
      const toolKey = btn.dataset.tool;
      const item = this.game.powerupManager.items.find(i => i.key === toolKey);
      const affordable = this.game.state.sun >= item.cost;
      const active = this.game.state.activeTool === toolKey;

      btn.disabled = !affordable;
      btn.style.opacity = affordable ? '1' : '0.5';
      btn.style.boxShadow = active ? '0 0 10px rgba(255, 255, 0, 0.8)' : 'none';
      btn.style.background = active ? '#ffeb3b' : '#4caf50';
      btn.style.color = active ? '#000' : '#fff';
    });
  },

  updateSunCounter(amount) {
    if (this.hudSunEl) {
      this.hudSunEl.textContent = `☀️ ${amount}`;
    }
    this.updateToolbarState();
  },

  updateLivesDisplay(lives) {
    if (this.hudLivesEl) {
      this.hudLivesEl.textContent = '❤️ '.repeat(Math.max(0, lives));
    }
  },

  updateProgressDisplay(progress) {
    if (this.hudProgressEl) {
      this.hudProgressEl.textContent = `Progress: ${progress}/100`;
    }
  },

  clearActiveToolHighlight() {
    this.game.state.activeTool = null;
    this.updateToolbarState();
  },

  showOverlay(type, gameState) {
    const overlay = document.getElementById(`overlay-${type}`);
    if (!overlay) return;
    overlay.style.display = 'flex';

    const score = gameState.score || 0;
    const prevHigh = this.getHighScore();
    const isNew = score > prevHigh;
    if (isNew) this.saveHighScore(score);
    const best = Math.max(score, prevHigh);

    const statsEl = document.getElementById(`${type}-stats`);
    if (statsEl) {
      statsEl.innerHTML =
        `점수: <b style="font-size:22px;color:#333">${score}</b>점<br>` +
        `🏆 최고점수: ${best}점` +
        (isNew ? `<br><span style="color:#e53935;font-weight:bold">🎉 신기록 달성!</span>` : '');
    }
  },

  updateScoreDisplay(score) {
    if (this.hudScoreEl) {
      this.hudScoreEl.textContent = `점수: ${score}`;
    }
  },

  createOpening() {
    const container = document.getElementById('gameContainer');

    // 별
    let stars = '';
    const starPos = [[80,60],[160,120],[240,50],[350,90],[120,180],[420,150],
      [520,70],[300,160],[620,110],[720,60],[820,130],[900,80],[1050,150],
      [1120,70],[980,190],[1150,230],[60,260],[700,200]];
    starPos.forEach(([sx, sy], i) => {
      const r = (i % 3 === 0) ? 2.2 : 1.4;
      stars += `<circle cx="${sx}" cy="${sy}" r="${r}" fill="#fff" opacity="${0.45 + (i % 3) * 0.2}"/>`;
    });

    // 집 주변 울타리 (검은 실루엣)
    let fence = '';
    const fL = 233, fR = 367, fTopY = 263, fBaseY = 281, fW = 4, fGap = 13;
    fence += `<rect x="${fL}" y="${fTopY + 8}" width="${fR - fL}" height="3" fill="#0c0a16"/>`;
    for (let px = fL; px <= fR; px += fGap) {
      fence += `<path d="M${px},${fBaseY} L${px},${fTopY + 3} L${px + fW / 2},${fTopY} L${px + fW},${fTopY + 3} L${px + fW},${fBaseY} Z" fill="#0c0a16"/>`;
    }

    const svg = `
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice"
         style="position:absolute;inset:0;width:100%;height:100%">
      <defs>
        <linearGradient id="op-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0a0e2a"/><stop offset="1" stop-color="#2a1f52"/>
        </linearGradient>
        <linearGradient id="op-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3a7d3f"/><stop offset="1" stop-color="#245127"/>
        </linearGradient>
        <radialGradient id="op-moon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stop-color="#fff9d6"/><stop offset="1" stop-color="#e9e0a0"/>
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="1200" height="600" fill="url(#op-sky)"/>
      ${stars}
      <circle cx="530" cy="105" r="72" fill="#fff7cf" opacity="0.08"/>
      <circle cx="530" cy="105" r="44" fill="url(#op-moon)"/>
      <path d="M0,300 Q300,220 1200,320 L1200,600 L0,600 Z" fill="#1f3d40" opacity="0.7"/>
      <path d="M0,440 Q600,340 1200,440 L1200,600 L0,600 Z" fill="url(#op-hill)"/>
      <g transform="translate(300,202) scale(0.46)">
        <!-- 멀리 있는 집: 검은 실루엣 -->
        <polygon points="-100,22 0,-45 100,22" fill="#0c0a16"/>
        <rect x="-85" y="20" width="170" height="120" fill="#0c0a16"/>
        <!-- 창문 하나만 불빛 (작게, 왼쪽) -->
        <rect x="-52" y="58" width="21" height="27" fill="#ffd970"/>
      </g>
      ${fence}
    </svg>`;

    const opening = document.createElement('div');
    opening.id = 'opening-screen';
    opening.style.cssText = `
      display:none; position:absolute; inset:0;
      align-items:center; justify-content:flex-end;
      overflow:hidden; z-index:200;`;
    opening.innerHTML = svg + `
      <div style="position:relative; z-index:2; width:46%; max-width:480px; margin-right:5%; text-align:center;
                  color:#fff; background:rgba(10,8,24,0.62);
                  border:2px solid rgba(255,255,255,0.15); border-radius:16px; padding:26px 24px;">
        <h1 style="margin:0 0 6px; font-size:34px; letter-spacing:1px;
                   color:#ffd94a; text-shadow:0 3px 0 #7a3b00;">WHACK A ZOMBIE</h1>
        <div style="font-size:13px; color:#c9b6ff; margin-bottom:16px;">망치로 좀비를 때려잡아라!</div>
        <p style="font-size:15px; line-height:1.7; margin:0 0 18px; color:#eee;">
          어느 날 당신의 집에 좀비가 쳐들어왔습니다.<br>
          당신은 <b style="color:#ffd94a;">망치</b>로 좀비와 싸워야 합니다.<br>
          그렇지 않으면 좀비가 당신의 집 안으로 들어가…
        </p>
        <div style="font-size:15px; margin-bottom:18px; color:#ffd94a;">
          🏆 최고점수: <span id="opening-highscore">0</span>점
        </div>
        <button id="start-btn" style="
          font-size:20px; font-weight:bold; padding:12px 40px; cursor:pointer;
          border:none; border-radius:30px; color:#fff;
          background:linear-gradient(#5cba5c,#3c9a3c); box-shadow:0 4px 0 #2a6e2a;">
          게임 시작</button>
      </div>`;

    container.appendChild(opening);
    document.getElementById('start-btn').addEventListener('click', () => this.startGame());
  },

  showOpening() {
    const el = document.getElementById('opening-screen');
    if (el) el.style.display = 'flex';
    const hs = document.getElementById('opening-highscore');
    if (hs) hs.textContent = this.getHighScore();
  },

  hideOpening() {
    const el = document.getElementById('opening-screen');
    if (el) el.style.display = 'none';
  },

  startGame() {
    this.hideOpening();
    this.game.init();
    this.game.run();
  },

  hideOverlay() {
    document.getElementById('overlay-win').style.display = 'none';
    document.getElementById('overlay-lose').style.display = 'none';
  },
};
