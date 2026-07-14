class Grave {
  constructor(x, y, laneIndex, game) {
    this.x = x;
    this.y = y;
    this.laneIndex = laneIndex;
    this.game = game;
    this.state = 'EMPTY'; // EMPTY | ARMED | OCCUPIED
    this.zombie = null;
    this.armedMineTime = 0;
  }

  armMine() {
    this.state = 'ARMED';
    this.armedMineTime = this.game.state.elapsedTime + CONFIG.POTATO_MINE_ARM_TIME / 1000;
  }

  update(dt) {
    if (this.state === 'ARMED') {
      if (this.game.state.elapsedTime >= this.armedMineTime && this.zombie) {
        // Mine detonates when zombie rises
        if (this.zombie.state === 'SPAWNING' || this.zombie.state === 'ACTIVE') {
          this.zombie.state = 'DEAD';
          this.zombie.hitsRemaining = 0;
          this.state = 'EMPTY';
          this.zombie = null;
        }
      }
    }
  }

  render(ctx) {
    const size = CONFIG.GRAVE_SIZE;

    // Simple rounded rectangle grave
    const cornerRadius = 4;
    ctx.fillStyle = '#7a7a7a';
    ctx.beginPath();
    ctx.moveTo(this.x - size / 2 + cornerRadius, this.y - size / 2);
    ctx.lineTo(this.x + size / 2 - cornerRadius, this.y - size / 2);
    ctx.quadraticCurveTo(this.x + size / 2, this.y - size / 2, this.x + size / 2, this.y - size / 2 + cornerRadius);
    ctx.lineTo(this.x + size / 2, this.y + size / 2 - cornerRadius);
    ctx.quadraticCurveTo(this.x + size / 2, this.y + size / 2, this.x + size / 2 - cornerRadius, this.y + size / 2);
    ctx.lineTo(this.x - size / 2 + cornerRadius, this.y + size / 2);
    ctx.quadraticCurveTo(this.x - size / 2, this.y + size / 2, this.x - size / 2, this.y + size / 2 - cornerRadius);
    ctx.lineTo(this.x - size / 2, this.y - size / 2 + cornerRadius);
    ctx.quadraticCurveTo(this.x - size / 2, this.y - size / 2, this.x - size / 2 + cornerRadius, this.y - size / 2);
    ctx.fill();

    // Outline
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Grave cross
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x - size / 3, this.y - size / 4);
    ctx.lineTo(this.x + size / 3, this.y + size / 4);
    ctx.stroke();

    // Armed mine indicator
    if (this.state === 'ARMED') {
      ctx.fillStyle = 'rgba(200, 100, 0, 0.7)';
      ctx.fillRect(this.x - size / 3, this.y + size / 3, size / 1.5, 8);
      ctx.fillStyle = '#ff6600';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('⚡', this.x, this.y + size / 3 + 14);
    }
  }
}
