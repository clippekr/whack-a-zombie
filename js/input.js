class InputManager {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;

    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', this.onPointerDown.bind(this));
    canvas.addEventListener('pointermove', this.onPointerMove.bind(this));

    this.pointerX = 0;
    this.pointerY = 0;
  }

  toLogicalCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const logicalX = (clientX - rect.left) * (CONFIG.DESIGN_WIDTH / rect.width);
    const logicalY = (clientY - rect.top) * (CONFIG.DESIGN_HEIGHT / rect.height);
    return { x: logicalX, y: logicalY };
  }

  onPointerDown(evt) {
    evt.preventDefault();

    const { x, y } = this.toLogicalCoords(evt.clientX, evt.clientY);
    this.pointerX = x;
    this.pointerY = y;

    // 게임오버 상태: 연출을 잠깐 본 뒤(0.8초) 클릭하면 재시작 화면 표시
    if (this.game.state.status === 'lost') {
      if (this.game.state.overTime > 0.8) {
        UI.showOverlay('lose', this.game.state);
      }
      return;
    }

    if (this.game.state.status !== 'playing') return;
    if (this.game.state.paused) return;

    // If a tool is selected, route to powerup system
    if (this.game.state.activeTool) {
      this.game.powerupManager.tryActivate(x, y);
      return;
    }

    // 때리기 모드: 클릭한 위치에 망치 이펙트 표시
    this.game.state.hammers.push(new HammerEffect(x, y));

    // Otherwise, hit test zombies first, then suns
    const zombieHit = this.hitTestZombies(x, y);
    if (zombieHit) {
      zombieHit.hit();
      return;
    }

    const sunHit = this.hitTestSuns(x, y);
    if (sunHit) {
      sunHit.collect();
    }
  }

  onPointerMove(evt) {
    const { x, y } = this.toLogicalCoords(evt.clientX, evt.clientY);
    this.pointerX = x;
    this.pointerY = y;
  }

  hitTestZombies(x, y) {
    const padding = CONFIG.TAP_PADDING;
    // 역순으로 순회 (위에 있는 좀비를 먼저 감지)
    for (let i = this.game.state.zombies.length - 1; i >= 0; i--) {
      const z = this.game.state.zombies[i];
      // WALKING, SPAWNING, HIT 상태에서만 클릭 가능
      if ((z.state === 'WALKING' || z.state === 'SPAWNING' || z.state === 'HIT') &&
          Math.abs(z.x - x) < CONFIG.ZOMBIE_SIZE / 2 + padding &&
          Math.abs(z.y - y) < CONFIG.ZOMBIE_SIZE / 2 + padding) {
        return z;
      }
    }
    return null;
  }

  hitTestSuns(x, y) {
    const padding = CONFIG.TAP_PADDING;
    for (let i = this.game.state.suns.length - 1; i >= 0; i--) {
      const s = this.game.state.suns[i];
      if (s.state === 'ACTIVE' || s.state === 'FALLING') {
        if (Utils.circleHit(x, y, padding, s.x, s.y, CONFIG.SUN_SIZE / 2)) {
          return s;
        }
      }
    }
    return null;
  }

  reset() {
    this.pointerX = 0;
    this.pointerY = 0;
  }
}
