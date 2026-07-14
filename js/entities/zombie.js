class Zombie {
  constructor(grave, typeKey, typeConfig, speedMultiplier) {
    this.grave = grave;
    this.typeKey = typeKey;
    this.typeConfig = typeConfig;
    this.speedMultiplier = speedMultiplier;

    this.laneIndex = grave.laneIndex;
    this.y = grave.y; // Lane 내의 y 위치 고정

    this.state = 'SPAWNING'; // SPAWNING | WALKING | HIT | DYING | DEAD | ENTERING_DOOR
    this.hitsRemaining = typeConfig.hitsRequired;

    this.spawnDuration = CONFIG.ZOMBIE_SPAWN_DURATION / speedMultiplier;
    this.walkSpeed = CONFIG.ZOMBIE_WALK_SPEED * speedMultiplier; // pixels per second
    this.dyingDuration = CONFIG.ZOMBIE_DYING_DURATION;

    this.elapsedInState = 0;
    this.frozen = false;

    // 무덤 위치에서 시작
    this.x = grave.x;

    // Y축: 무덤 아래에서 무덤 위로 올라옴
    this.spawnStartY = grave.y + 40; // 무덤 아래
    this.spawnEndY = grave.y - 20;   // 무덤 위
    this.y = this.spawnStartY;

    // 왼쪽으로 이동할 때의 종료 위치 (게임필드 끝)
    this.walkExitX = CONFIG.GAME_FIELD_START_X - 5;
  }

  update(dt, gameElapsedTime) {
    // Check frozen status
    this.frozen = gameElapsedTime < this.grave.game.state.frozenUntil;

    // Update time in state (only if not frozen, except for DYING)
    if (!this.frozen || this.state === 'DYING') {
      this.elapsedInState += dt;
    }

    switch (this.state) {
      case 'SPAWNING':
        if (this.elapsedInState >= this.spawnDuration / 1000) {
          // 솟아올림 완료 → 왼쪽으로 이동 시작
          this.state = 'WALKING';
          this.elapsedInState = 0;
          this.y = this.spawnEndY; // 무덤 위로 올림
        } else {
          // 무덤에서 위로 솟아올라오는 애니메이션 (y축만 변화)
          const progress = this.elapsedInState / (this.spawnDuration / 1000);
          this.y = Utils.lerp(this.spawnStartY, this.spawnEndY, progress);
          this.x = this.grave.x; // x축은 무덤 위치에 고정
        }
        break;

      case 'WALKING':
        if (!this.frozen) {
          // 10마리 잡을 때마다 속도가 점점 빨라짐
          const kills = this.grave.game.state.kills || 0;
          const killSpeedFactor = 1 + Math.floor(kills / CONFIG.KILLS_PER_SPEEDUP) * CONFIG.KILL_SPEED_STEP;
          this.x -= this.walkSpeed * killSpeedFactor * dt;
        }
        // If reached door entrance
        if (this.x <= this.walkExitX) {
          this.state = 'ENTERING_DOOR';
          this.elapsedInState = 0;
          this.doorEnterStartX = this.x;
          this.doorEnterStartY = this.y;
          // 문 앞에서 진입 애니메이션 (같은 x 위치에서)
          this.doorTargetX = this.doorEnterStartX;
          this.doorTargetY = CONFIG.DESIGN_HEIGHT / 2;
        }
        break;

      case 'ENTERING_DOOR':
        // 문으로 들어가는 애니메이션 (1초)
        const doorDuration = 1.0;
        if (this.elapsedInState >= doorDuration) {
          this.grave.game.state.lives--;
          this.state = 'DEAD';
        } else {
          const progress = this.elapsedInState / doorDuration;
          this.x = Utils.lerp(this.doorEnterStartX, this.doorTargetX, progress);
          this.y = Utils.lerp(this.doorEnterStartY, this.doorTargetY, progress);
        }
        break;

      case 'HIT':
        if (this.elapsedInState >= 0.1) {
          // Flash ends, check if dead
          if (this.hitsRemaining <= 0) {
            this.state = 'DYING';
            this.elapsedInState = 0;
          } else {
            this.state = 'WALKING';
            this.elapsedInState = 0;
          }
        }
        break;

      case 'DYING':
        if (this.elapsedInState >= this.dyingDuration / 1000) {
          this.state = 'DEAD';
          // Spawn sun
          if (Math.random() < CONFIG.SUN_DROP_CHANCE) {
            const sun = new Sun(this.x, this.y, this.grave.game);
            this.grave.game.state.suns.push(sun);
          }
          // Award progress
          const progress = CONFIG.PROGRESS_PER_KILL[this.typeKey];
          this.grave.game.state.progress = Math.min(
            this.grave.game.state.progress + progress,
            CONFIG.WIN_PROGRESS_THRESHOLD
          );
          // Award score (좀비 종류별 차등 점수) + 잡은 수 카운트
          this.grave.game.state.score += (CONFIG.SCORE_PER_KILL[this.typeKey] || 1);
          this.grave.game.state.kills += 1;
          // Clear grave
          this.grave.state = 'EMPTY';
          this.grave.zombie = null;
        }
        break;
    }
  }

  hit() {
    if (this.state === 'WALKING' || (this.state === 'SPAWNING' && this.elapsedInState > 0.3)) {
      this.hitsRemaining--;
      this.state = 'HIT';
      this.elapsedInState = 0;
      return true;
    }
    return false;
  }

  render(ctx) {
    // 걷기 애니메이션
    let walkPhase = 0;
    if (this.state === 'WALKING') walkPhase = (this.elapsedInState * 7) % (Math.PI * 2);
    else if (this.state === 'SPAWNING') walkPhase = (this.elapsedInState * 4) % (Math.PI * 2);
    const swing = Math.sin(walkPhase);
    const bob = Math.abs(Math.cos(walkPhase)) * 1.6;

    const x = this.x;
    const y = this.y + bob;

    const skin = '#7d9b4e';
    const skinDark = '#566d34';

    ctx.save();
    ctx.lineCap = 'round';
    if (this.state === 'HIT') ctx.globalAlpha = 0.55;

    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(x, this.y + 25, 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // ---- 다리 (비틀거림) ----
    ctx.strokeStyle = '#3d3348';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 12);
    ctx.lineTo(x - 6 + swing * 4, y + 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 12);
    ctx.lineTo(x + 6 - swing * 4, y + 24);
    ctx.stroke();

    // ---- 뒤쪽 팔 (앞으로 뻗음) ----
    ctx.strokeStyle = skinDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 1);
    ctx.lineTo(x - 9, y + 3 + swing * 2);
    ctx.lineTo(x - 17, y + 2 - swing * 2);
    ctx.stroke();

    // ---- 몸통 (너덜너덜한 옷) ----
    const bodyGrad = ctx.createLinearGradient(x - 9, 0, x + 9, 0);
    bodyGrad.addColorStop(0, '#463a54');
    bodyGrad.addColorStop(1, '#2c2438');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 3);
    ctx.lineTo(x + 9, y - 3);
    ctx.lineTo(x + 7, y + 13);
    ctx.lineTo(x + 4, y + 10);
    ctx.lineTo(x + 1, y + 14);
    ctx.lineTo(x - 2, y + 10);
    ctx.lineTo(x - 5, y + 14);
    ctx.lineTo(x - 7, y + 13);
    ctx.closePath();
    ctx.fill();
    // 찢긴 옷 사이 살점 + 핏자국
    ctx.fillStyle = 'rgba(130,20,20,0.65)';
    ctx.beginPath(); ctx.arc(x + 2, y + 3, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x - 6, y + 1, 2, 8);

    // ---- 머리 (앞으로 기운, 튀어나온 턱) ----
    const hx = x - 2, hy = y - 15;
    const headGrad = ctx.createRadialGradient(hx - 3, hy - 4, 2, hx, hy, 13);
    headGrad.addColorStop(0, '#93b268');
    headGrad.addColorStop(1, skinDark);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(hx, hy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); // 턱
    ctx.ellipse(hx - 4, hy + 6, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 찡그린 눈썹 그늘
    ctx.strokeStyle = '#3a4a24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(hx - 10, hy - 7); ctx.lineTo(hx - 2, hy - 3);
    ctx.moveTo(hx + 8, hy - 6); ctx.lineTo(hx, hy - 3);
    ctx.stroke();

    // 움푹 팬 눈 소켓 + 빛나는 빨간 눈
    ctx.fillStyle = '#26301a';
    ctx.beginPath(); ctx.arc(hx - 6, hy - 1, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 4, hy - 1, 4, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = '#ff2d1a';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#ff2d1a';
    ctx.beginPath(); ctx.arc(hx - 6, hy - 1, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 4, hy - 1, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    // 벌린 입 + 이빨
    ctx.fillStyle = '#160808';
    ctx.beginPath();
    ctx.ellipse(hx - 2, hy + 6, 5.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9d0a4';
    ctx.fillRect(hx - 6, hy + 3.5, 1.7, 3);
    ctx.fillRect(hx - 3, hy + 3.5, 1.7, 3.6);
    ctx.fillRect(hx, hy + 3.5, 1.7, 3);
    ctx.fillRect(hx - 4.5, hy + 7, 1.6, 2.4);
    ctx.fillRect(hx - 1.5, hy + 7, 1.6, 2.4);

    // 머리 꿰맨 상처
    ctx.strokeStyle = '#3a4a24';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hx + 6, hy - 8); ctx.lineTo(hx + 7, hy + 3);
    ctx.moveTo(hx + 4, hy - 6); ctx.lineTo(hx + 9, hy - 6);
    ctx.moveTo(hx + 4.5, hy - 2); ctx.lineTo(hx + 8.5, hy - 2);
    ctx.stroke();

    // ---- 앞쪽 팔 (앞으로 쭉 뻗은 손) ----
    ctx.strokeStyle = skin;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 1, y - 1);
    ctx.lineTo(x - 12, y - 1 - swing * 2);
    ctx.lineTo(x - 21, y - 2 + swing * 2);
    ctx.stroke();
    // 손가락
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 21, y - 2 + swing * 2); ctx.lineTo(x - 25, y - 4 + swing * 2);
    ctx.moveTo(x - 21, y - 2 + swing * 2); ctx.lineTo(x - 25, y - 1 + swing * 2);
    ctx.stroke();

    // 콘헤드 / 양동이
    if (this.typeKey === 'conehead') {
      ctx.fillStyle = '#ff9800';
      ctx.beginPath();
      ctx.moveTo(hx - 11, hy - 8);
      ctx.lineTo(hx + 11, hy - 8);
      ctx.lineTo(hx, hy - 24);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c76b00';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (this.typeKey === 'buckethead') {
      ctx.fillStyle = '#9aa4ad';
      ctx.fillRect(hx - 12, hy - 22, 24, 15);
      ctx.fillStyle = '#7c868f';
      ctx.fillRect(hx - 12, hy - 22, 24, 4);
      ctx.strokeStyle = '#5c646b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx - 12, hy - 22, 24, 15);
    }

    ctx.restore();
  }
}
