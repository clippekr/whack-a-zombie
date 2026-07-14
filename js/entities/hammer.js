// 클릭/터치 위치에 나타나는 망치 내려치기 이펙트
// 클릭 지점 = 망치가 내려치는 임팩트 중앙
class HammerEffect {
  constructor(x, y) {
    this.cx = x;              // 클릭 위치 = 임팩트 중앙
    this.cy = y;
    this.elapsed = 0;
    this.duration = 0.18;     // 전체 지속(초) - 아주 빠르게
    this.impactTime = 0.07;   // 내려쳐서 부딪히는 시점
    this.done = false;

    this.startAngle = -32 * Math.PI / 180; // 살짝 뒤로 서 있음
    this.endAngle = 98 * Math.PI / 180;    // 오른쪽으로 쓰러져 내려침
    this.headDist = 52;                     // 회전축에서 머리까지 거리

    // 망치 머리가 클릭 지점(cx, cy)에 떨어지도록 회전축을 역산
    this.pivotX = this.cx - Math.sin(this.endAngle) * this.headDist;
    this.pivotY = this.cy + Math.cos(this.endAngle) * this.headDist;
  }

  update(dt) {
    this.elapsed += dt;
    if (this.elapsed >= this.duration) this.done = true;
  }

  render(ctx) {
    const t = this.elapsed;

    // ---- 스윙 각도 ----
    let angle;
    if (t <= this.impactTime) {
      const p = t / this.impactTime;
      const eased = p * p; // 가속하며 내려침
      angle = this.startAngle + (this.endAngle - this.startAngle) * eased;
    } else {
      // 부딪힌 뒤 살짝 반동
      const p = Math.min((t - this.impactTime) / 0.05, 1);
      const bounce = Math.sin(p * Math.PI) * (-11 * Math.PI / 180);
      angle = this.endAngle + bounce;
    }

    // ---- 끝부분 페이드아웃 ----
    let hammerAlpha = 1;
    const fadeStart = this.duration - 0.05;
    if (t > fadeStart) hammerAlpha = Math.max(0, 1 - (t - fadeStart) / 0.05);

    // ---- 망치 그리기 (회전축 pivot, 손잡이 아래→머리 위) ----
    ctx.save();
    ctx.globalAlpha = hammerAlpha;
    ctx.translate(this.pivotX, this.pivotY);
    ctx.rotate(angle);
    const handleLen = 44, handleW = 8;
    // 손잡이
    ctx.fillStyle = '#9b6a34';
    ctx.fillRect(-handleW / 2, -handleLen, handleW, handleLen);
    ctx.strokeStyle = '#6f4a22';
    ctx.lineWidth = 1;
    ctx.strokeRect(-handleW / 2, -handleLen, handleW, handleLen);
    // 머리
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(-18, -handleLen - 14, 36, 22);
    ctx.fillStyle = '#6e6e6e';
    ctx.fillRect(-18, -handleLen - 14, 36, 7);
    ctx.strokeStyle = '#2f2f2f';
    ctx.strokeRect(-18, -handleLen - 14, 36, 22);
    ctx.restore();

    // ---- 임팩트 효과 (별 폭발 + POW!) — 클릭 지점 중앙 ----
    if (t >= this.impactTime) {
      const it = (t - this.impactTime) / (this.duration - this.impactTime); // 0~1
      const scale = 0.5 + it * 1.1;
      const alpha = 1 - it;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(this.cx, this.cy);
      ctx.scale(scale, scale);
      // 노란 별 폭발
      ctx.fillStyle = '#ffd94a';
      ctx.strokeStyle = '#ff9800';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const spikes = 9, outer = 20, inner = 9;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // POW! 텍스트
      ctx.fillStyle = '#e53935';
      ctx.font = 'bold 15px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('POW!', 0, 1);
      ctx.restore();
    }
  }
}
