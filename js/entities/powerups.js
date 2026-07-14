class PowerupManager {
  constructor(game) {
    this.game = game;
    this.items = [
      {
        key: 'potatoMine',
        name: 'Potato Mine',
        cost: CONFIG.POWERUPS.potatoMine.cost,
        targetMode: CONFIG.POWERUPS.potatoMine.targetMode,
        icon: '🥔',
        activate: this.activatePotatoMine.bind(this),
      },
      {
        key: 'iceShroom',
        name: 'Ice-shroom',
        cost: CONFIG.POWERUPS.iceShroom.cost,
        targetMode: CONFIG.POWERUPS.iceShroom.targetMode,
        icon: '❄️',
        activate: this.activateIceShroom.bind(this),
      },
      {
        key: 'graveBuster',
        name: 'Grave Buster',
        cost: CONFIG.POWERUPS.graveBuster.cost,
        targetMode: CONFIG.POWERUPS.graveBuster.targetMode,
        icon: '⚒️',
        activate: this.activateGraveBuster.bind(this),
      },
    ];
  }

  tryActivate(x, y) {
    const tool = this.game.state.activeTool;
    if (!tool) return;

    const item = this.items.find(i => i.key === tool);
    if (!item) return;

    // Check if affordable (double-check)
    if (this.game.state.sun < item.cost) return;

    // Deduct cost
    this.game.state.sun -= item.cost;
    UI.updateSunCounter(this.game.state.sun);

    // Activate effect
    item.activate(x, y);

    // Clear active tool
    this.game.state.activeTool = null;
    UI.clearActiveToolHighlight();
  }

  activatePotatoMine(x, y) {
    // Find closest empty grave within tap distance
    const graveHitbox = 60;
    for (const grave of this.game.state.graves) {
      if (grave.state === 'EMPTY' && Utils.circleHit(x, y, 30, grave.x, grave.y, CONFIG.GRAVE_SIZE / 2)) {
        grave.armMine();
        break;
      }
    }
  }

  activateIceShroom(x, y) {
    // Instant global effect
    this.game.state.frozenUntil = this.game.state.elapsedTime + CONFIG.FREEZE_DURATION / 1000;
  }

  activateGraveBuster(x, y) {
    // Find closest grave within tap distance
    for (const grave of this.game.state.graves) {
      if (Utils.circleHit(x, y, 30, grave.x, grave.y, CONFIG.GRAVE_SIZE / 2)) {
        // Kill occupant if any
        if (grave.zombie) {
          grave.zombie.state = 'DEAD';
        }
        // Remove grave from list
        this.game.state.graves = this.game.state.graves.filter(g => g !== grave);
        break;
      }
    }
  }
}
