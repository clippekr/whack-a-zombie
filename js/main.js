let game;

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas');
  console.log('🎮 Game Canvas:', canvas);
  game = new Game(canvas);

  console.log('🎮 Game initialized');
  UI.init(game);
  game.resize();       // 캔버스 크기 확보 (오프닝 오버레이가 덮을 영역)
  UI.showOpening();    // 오프닝(타이틀) 화면 표시 — 시작 버튼 누르면 게임 시작

  window.addEventListener('resize', () => game.resize());

  // 스페이스바로 일시정지 토글
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      game.togglePause();
    }
  });
});

// 게임 상태 모니터링
window.gameDebug = () => {
  if (!game) return;
  console.log('=== GAME STATE ===');
  console.log('Graves:', game.state.graves.length);
  console.log('Zombies:', game.state.zombies.length);
  console.log('Lives:', game.state.lives);
  console.log('Progress:', game.state.progress);
  console.log('Elapsed Time:', game.state.elapsedTime);

  if (game.state.zombies.length > 0) {
    console.log('First Zombie:', {
      state: game.state.zombies[0].state,
      x: game.state.zombies[0].x,
      y: game.state.zombies[0].y,
      hits: game.state.zombies[0].hitsRemaining
    });
  }
};

// 콘솔에서 gameDebug()로 상태 확인 가능
console.log('💡 Tip: Run gameDebug() in console to check game state');

// Periodic UI update
setInterval(() => {
  if (game && game.state) {
    UI.updateSunCounter(game.state.sun);
    UI.updateLivesDisplay(game.state.lives);
    UI.updateProgressDisplay(game.state.progress);
    UI.updateScoreDisplay(game.state.score);
  }
}, 100);
