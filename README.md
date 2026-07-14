# Whack a Zombie - 모바일 터치 게임

Plants vs. Zombies의 "Whack a Zombie" 미니게임을 기반으로 한 독립적인 HTML5 캔버스 게임입니다.

## 실행 방법

### 1. 로컬 서버 실행
```bash
cd 좀비두더지
python3 -m http.server 8000
# 또는
npx serve .
```

그 후 브라우저에서 `http://localhost:8000` 열기.

### 2. 직접 열기 (파일:// 프로토콜)
- `index.html`을 브라우저에서 직접 열 수 있습니다.

## 게임 플레이

**목표**: 
- 화면을 탭/클릭해 좀비를 처치하세요.
- 진행도 바를 100까지 채우면 승리합니다.
- 생명(❤️)이 0이 되면 게임 오버입니다.

**조작**:
- 좀비 클릭 : 망치로 타격 (좀비 타입별 타격 횟수: 일반 1회, 콘헤드 2회, 양동이 3회)
- 햇빛 클릭 : 재화 수집 (다양한 아이템 구매에 사용)
- 하단 버튼 : 파워업 아이템 사용
  - 🥔 감자지뢰 (25): 무덤에 설치 → 다음 좀비 즉사
  - ❄️ 얼음버섯 (75): 모든 좀비 일시 정지 (5초)
  - ⚒️ 무덤버스터 (150): 무덤 파괴

**게임 진행**:
- 시간이 지날수록 좀비 스폰 빈도/속도 증가
- 약 100초 후부터 최고 난이도에 도달

## 파일 구조

```
좀비두더지/
├── index.html              # 메인 HTML 파일
├── style.css               # 스타일시트
├── js/
│   ├── config.js           # 게임 설정값 (상수)
│   ├── utils.js            # 유틸리티 함수
│   ├── game.js             # 게임 로직 (Game, GraveManager)
│   ├── input.js            # 입력 처리 (InputManager)
│   ├── ui.js               # UI/HUD 관리
│   ├── main.js             # 엔트리 포인트
│   └── entities/
│       ├── grave.js        # 무덤 클래스
│       ├── zombie.js       # 좀비 클래스
│       ├── sun.js          # 햇빛(재화) 클래스
│       └── powerups.js     # 파워업 매니저
├── assets/images/          # 스프라이트 이미지 폴더 (현재 비어있음)
└── README.md               # 이 파일
```

## 난이도 조정

`js/config.js`의 `DIFFICULTY_TIERS` 배열을 수정해서 게임 난이도를 조정할 수 있습니다:
- `spawnInterval`: 좀비 스폰 간격 (ms)
- `speedMultiplier`: 좀비 속도 배수 (높을수록 빠름)
- `zombieTypeWeights`: 각 좀비 타입 등장 확률

## 스프라이트 이미지 교체

현재는 플레이스홀더(도형+이모지)로 렌더링됩니다. 다음과 같은 PNG 파일을 `assets/images/` 폴더에 추가하면 자동으로 적용됩니다:

```
assets/images/
├── zombie_normal.png       # 일반 좀비
├── zombie_conehead.png     # 콘헤드 좀비
├── zombie_buckethead.png   # 양동이 좀비
├── grave.png               # 무덤
├── sun.png                 # 햇빛
├── mallet.png              # 망치
└── icon_*.png              # 파워업 아이콘들
```

이미지를 추가한 후 `js/assets.js`에서 매니페스트를 업데이트하면 이미지 파일이 있을 시 자동으로 플레이스홀더 대신 실제 이미지를 사용합니다.

## 기술 스택

- **언어**: Vanilla JavaScript (ES6+) + HTML5 + CSS3
- **렌더링**: Canvas 2D API
- **입력**: Pointer Events API (마우스/터치/펜 지원)
- **빌드**: 없음 (단순 정적 파일)

## 브라우저 지원

- Chrome 60+
- Safari 11+
- Firefox 55+
- Edge 79+
- 모바일: iOS Safari 11+, Chrome Android 60+

## 개발 계획 (마일스톤)

- ✅ M0: 게임 골격 (캔버스, rAF 루프)
- ✅ M1: 정적 무덤 렌더링 및 슬롯 관리
- 🔄 M2: 좀비 스폰/솟아오름/타격 기본 루프
- 🔲 M3: 좀비 타입 다양화 (콘헤드, 양동이)
- 🔲 M4: 햇빛 경제 시스템
- 🔲 M5: 난이도 + 생명/진행도 시스템
- 🔲 M6: 파워업 툴바 기능
- 🔲 M7: 에셋 매니페스트 + 폴리시
- 🔲 M8: 스트레치 목표 (체리폭탄, 사운드)

## 라이선스

개인 프로젝트입니다. 자유롭게 수정/배포 가능합니다.
