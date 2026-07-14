class Sun {
  constructor(x, y, game) {
    this.game = game;
    this.x = x + (Math.random() - 0.5) * 30;
    this.y = y;
    this.startY = y;

    this.state = 'FALLING'; // FALLING | ACTIVE | COLLECTED | EXPIRED
    this.spawnTime = game.state.elapsedTime;
    this.elapsedTime = 0;
  }

  update(dt, gameElapsedTime) {
    this.elapsedTime = gameElapsedTime - this.spawnTime;

    if (this.state === 'FALLING') {
      // Simple fall animation with bob
      const fallDuration = CONFIG.SUN_DROP_ANIMATION_DURATION / 1000;
      if (this.elapsedTime >= fallDuration) {
        this.state = 'ACTIVE';
      } else {
        const progress = this.elapsedTime / fallDuration;
        this.y = this.startY + progress * 30; // Fall 30px
      }
    }

    if (this.state === 'ACTIVE' || this.state === 'FALLING') {
      const lifespan = CONFIG.SUN_LIFETIME / 1000;
      if (this.elapsedTime >= lifespan) {
        this.state = 'EXPIRED';
      }
    }
  }

  collect() {
    if (this.state === 'ACTIVE' || this.state === 'FALLING') {
      this.state = 'COLLECTED';
      this.game.state.sun += 1;
      UI.updateSunCounter(this.game.state.sun);
    }
  }

  render(ctx) {
    if (this.state === 'COLLECTED' || this.state === 'EXPIRED') return;

    // Fade in/out effect
    const lifespan = CONFIG.SUN_LIFETIME / 1000;
    let alpha = 1;
    if (this.elapsedTime < 0.3) {
      alpha = this.elapsedTime / 0.3;
    } else if (this.elapsedTime > lifespan - 0.5) {
      alpha = (lifespan - this.elapsedTime) / 0.5;
    }

    ctx.globalAlpha = alpha;

    // Draw sun emoji only (simple image style)
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('☀️', this.x, this.y);

    ctx.globalAlpha = 1;
  }
}
