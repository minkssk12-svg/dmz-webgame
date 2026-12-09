/* 게임 설정값 — 선생님이 난이도를 고칠 때 이 파일만 보면 돼요. (ALPHA 4: 게임마다 STAGE 1~5 + 무한 도전)
   숫자를 바꾼 뒤 tools/build_single.py로 한 파일 버전을 다시 만들어요. 자세한 설명: STAGE-BALANCE.md */
'use strict';
const STAGE_NAMES = { 1: '입문', 2: '일반', 3: '숙련', 4: '고난도', 5: '극한' };
const GAME_CFG = {
  river: {
    background: 'art',      // 'art' = 선생님이 주신 새 하천 그림 · 'wide' = 물 영역이 가장 넓은 그림
    robotScale: 0.41, speedK: 1.12, feverSec: 20,
    /* time 제한 시간 · goal 목표 · bonus ⭐3 추가 도전 · maxTrash 동시에 떠 있는 쓰레기 · spawn 새 쓰레기 간격(초) · current 물살 · fish 물고기
       whirl 소용돌이 수 · whirlMove 소용돌이가 움직임 · flowFlip 물살 방향이 바뀌는 간격(초, 0=안 바뀜) · events [최소,최대] 또는 plan 고정 이벤트 목록 */
    stages: {
      1: { n: '평화로운 하천', time: 120, goal: 18, bonus: 24, maxTrash: 8, spawn: 1.9, current: 24, fish: 2, whirl: 0, school: false, item: 14, events: [0, 0], eventPower: 0.6 },
      2: { n: '오염된 하천', time: 90, goal: 36, bonus: 46, maxTrash: 12, spawn: 1.35, current: 42, fish: 4, whirl: 1, school: true, item: 13, events: [2, 3], eventPower: 1 },
      3: { n: '거센 물살', time: 90, goal: 50, bonus: 60, maxTrash: 16, spawn: 1.0, current: 52, fish: 4, whirl: 2, whirlMove: 1, flowFlip: 14, school: true, item: 12, events: [2, 2], eventPower: 1.1 },
      4: { n: '폭풍의 하천', time: 80, goal: 65, bonus: 74, maxTrash: 18, spawn: 0.85, current: 60, fish: 5, whirl: 2, whirlMove: 1, school: true, item: 11, eventPower: 1.3,
        plan: [['wave', 10], ['big', 18], ['rapid', 26], ['rapid', 35], ['wave', 44], ['big', 52]] },
      5: { n: '최후의 대청소', time: 90, goal: 80, bonus: 80, maxTrash: 18, spawn: 0.8, current: 58, fish: 5, whirl: 2, whirlMove: 1, school: true, item: 11, eventPower: 1.3, boss: { p1: 30, p2: 25, hp: 25, chunk: 12, hit: 3 } },
      E: { n: '무한 대청소', time: 60, goal: 9999, bonus: 9999, maxTrash: 10, spawn: 1.4, current: 36, fish: 3, whirl: 1, school: true, item: 12, events: [0, 0], eventPower: 1, endless: { every: 15, timeBonus: 1 } }
    }
  },
  rescue: {
    /* goal 구조할 동물 · healthy 도울 필요 없는 건강한 동물(헷갈리는 단서) · clues 발자국이 보이는 동물 수 · detect 탐지 거리 배율
       fog 시야 반지름(0=맑음) · scanCd 탐지기 재사용 대기(초, 0=늘 켜짐) · maze 숲 미로 · moving 숨은 동물이 자리를 옮기는 간격(초) · storm 폭풍(시간이 갈수록 시야가 좁아짐)
       night 야간 탐색(손전등 · 밝기는 선생님 설정) · events 긴급 구조 이벤트(선택형 보너스) · endless.add 구조할 때마다 늘어나는 시간 */
    stages: {
      1: { n: '숲속 첫 구조', time: 120, goal: 2, healthy: 0, clues: 2, detect: 1.25 },
      2: { n: '여러 갈래 발자국', time: 110, goal: 3, healthy: 2, clues: 3, detect: 1.0 },
      3: { n: '안개 낀 숲', time: 120, goal: 4, healthy: 2, clues: 2, detect: 1.0, fog: 330, scanCd: 5 },
      4: { n: '밤의 덤불 미로', time: 150, goal: 4, healthy: 2, clues: 2, detect: 1.0, maze: 1, moving: 18, night: 1, scanCd: 6, events: 1 },
      5: { n: '폭풍 전 야간 구조', time: 170, goal: 6, healthy: 3, clues: 2, detect: 0.95, scanCd: 5, maze: 1, moving: 16, storm: 1, night: 1, events: 1 },
      E: { n: '무한 구조', time: 60, goal: 9999, healthy: 1, clues: 2, detect: 1.0, endless: { add: 14, decay: 0.9, min: 2 }, events: 1 }
    }
  },
  fire: {
    /* pat 회피 패턴(A 세로 · B 가로 · C 회전 · D 추적 · E 교차 · F 안전 구역 축소): every 몇 초마다 · warn 예고 시간(초, 터치로 피할 수 있게 0.9초 아래로 내리지 않아요)
       rounds 신고할 위험 신호 · obstacles 한꺼번에 떨어지는 장애물 · smokeMove 연기가 바람 따라 움직임 · gates 막혔다 열리는 길목 · hp 로봇 내구도(0=없음) · phases 3페이즈 미션 */
    stages: {
      1: { n: '첫 번째 신호', time: 90, rounds: 1, detect: 1.3, obstacles: 0 },
      2: { n: '두 개의 신호', time: 90, rounds: 2, detect: 1.1, obstacles: 2 },
      3: { n: '바람이 부는 숲', time: 100, rounds: 3, detect: 1.0, obstacles: 2, smokeMove: 1, branches: 1, pat: { pool: ['A', 'D'], every: 9, warn: 1.6 } },
      4: { n: '움직이는 길목', time: 120, rounds: 3, detect: 1.0, obstacles: 2, smokeMove: 1, gates: 1, hp: 3, pat: { pool: ['A', 'B', 'D', 'E'], every: 7.5, warn: 1.45 } },
      5: { n: '최후의 통신', time: 130, rounds: 3, detect: 0.9, obstacles: 2, smokeMove: 1, gates: 1, hp: 4, phases: 1, pat: { pool: ['A', 'D'], every: 10, warn: 1.4 }, final: 1 },
      E: { n: '무한 산림 감시', time: 9999, rounds: 9999, detect: 1.0, obstacles: 2, smokeMove: 1, gates: 1, hp: 3, endless: 1, pat: { pool: ['A', 'D'], every: 9, warn: 1.5, grow: 1 } }
    }
  },
  race: {
    /* course: 구간 목록(flat 평지 · rock 바위 · mud 진흙 · plant 보호 식물 · gate 좁은 장애물 · boost 부스터 직선) · medal [금, 은, 동] 초 */
    terrain: { wheel: { flat: 1, rock: 0.55, mud: 0.4 }, legs: { flat: 0.75, rock: 1, mud: 0.65 }, track: { flat: 0.85, rock: 0.8, mud: 1 } },
    base: 285,
    /* ALPHA 5 AI 경쟁 로봇: 지형별 속도(1 = 기본 속도) · 부스터 사용 · 충돌 감속(작을수록 덜 느려져요) · 스킨 그림 */
    ai: {
      speed: { n: 'SPEED 질주봇', skin: 'dark-neon', move: 'wheel', flat: 1.02, rock: 0.55, mud: 0.45, boostEvery: 4.2, hit: 1, dodge: 0.5 },
      tech: { n: 'TECHNIQUE 기술봇', skin: 'forest-rescue', move: 'legs', flat: 0.84, rock: 1.0, mud: 0.68, boostEvery: 7, hit: 1, dodge: 1 },
      power: { n: 'POWER 파워봇', skin: 'aqua-cleaner', move: 'track', flat: 0.8, rock: 0.82, mud: 1.0, boostEvery: 9, hit: 0.45, dodge: 0.6 }
    },
    aiSkill: { 1: 0.7, 2: 0.82, 3: 0.88, 4: 0.92, 5: 0.96 },   // 스테이지별 AI 실력(기본 속도에 곱해요)
    jump: { t: 0.55, cd: 2.6 }, nearMiss: 30, endlessMax: 0.85,   // 점프 시간·재충전 · NEAR MISS 거리(px) · 무한 질주 최고 화면 속도(내 평지 속도의 배율)
    stages: {
      1: { n: '초록 평원', time: 70, course: ['flat', 'flat', 'boost', 'flat', 'flat', 'boost', 'flat', 'flat'], medal: [23, 29, 40] },
      2: { n: '바위 협곡', time: 100, course: ['flat', 'rock', 'gate', 'rock', 'flat', 'rock', 'boost', 'rock', 'gate', 'rock', 'flat'], narrow: 1, medal: [36, 46, 63] },
      3: { n: '진흙 습지', time: 130, course: ['flat', 'mud', 'boost', 'mud', 'gate', 'mud', 'flat', 'mud', 'boost', 'mud', 'gate', 'mud', 'flat'], movers: 1, medal: [46, 58, 80] },
      4: { n: '생태 보호 구역', time: 130, course: ['flat', 'plant', 'gate', 'plant', 'boost', 'plant', 'rock', 'plant', 'mud', 'plant', 'gate', 'plant', 'flat'], movers: 1, medal: [47, 60, 82] },
      5: { n: 'DMZ 그랑프리', time: 180, course: ['flat', 'rock', 'mud', 'plant', 'gate', 'boost', 'rock', 'gate', 'mud', 'plant', 'boost', 'rock', 'mud', 'gate', 'plant', 'rock', 'mud', 'boost', 'flat'], narrow: 1, movers: 1, medal: [66, 84, 115] },
      E: { n: '무한 질주', time: 9999, endless: { scroll: 150, accel: 6 } }
    }
  },
  path: {
    /* size 판 크기 · puzzles: js/puzzles.js의 문제 번호(스테이지마다 3개 이상, 모두 풀리는지 검증됨) · hints 힌트 수 */
    stages: {
      1: { n: '첫 번째 길', size: 4, hints: 3 }, 2: { n: '찻길 건너기', size: 5, hints: 3 }, 3: { n: '방향 조각 길', size: 6, hints: 3 },
      4: { n: '산양과 수달의 길', size: 7, hints: 2 }, 5: { n: '서식지 잇기', size: 8, hints: 2 }, E: { n: '무한 퍼즐', size: 0, hints: 1 }
    }
  }
};
