
const { useState, useEffect, useReducer, useContext, createContext, useMemo, useRef, useCallback } = React;

/* =====================================================================
 * 0. ICON (Lucide UMD → React)
 * ===================================================================== */
function Icon({ name, size = 18, className = '', strokeWidth = 2, fill = 'none', style }) {
  const lib = window.lucide && (window.lucide.icons || window.lucide);
  const node = lib && lib[name];
  if (!node || !Array.isArray(node)) {
    return <span className={className} style={{ display: 'inline-block', width: size, height: size, ...style }} />;
  }
  const children = node[0] === 'svg' ? node[2] || [] : node;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill={fill}
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      className={`shrink-0 ${className}`} style={style} aria-hidden="true">
      {children.map((c, i) => {
        const [tag, attrs] = c;
        const { key, ...rest } = attrs || {};
        return React.createElement(tag, { ...rest, key: i });
      })}
    </svg>
  );
}

function BallLogo({ size = 40, className = '' }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
      <circle cx="32" cy="32" r="29" fill="#FF5500" />
      <g fill="none" stroke="#121212" strokeWidth="3.2" strokeLinecap="round">
        <circle cx="32" cy="32" r="29" />
        <path d="M3 32h58" /><path d="M32 3v58" />
        <path d="M11 11c8 6 12 13 12 21s-4 15-12 21" />
        <path d="M53 11c-8 6-12 13-12 21s4 15 12 21" />
      </g>
    </svg>
  );
}

/* =====================================================================
 * 1. DOMAIN CONSTANTS
 * ===================================================================== */
const STORAGE_KEY = 'garbagetime_state_v1';
const ADMIN_PIN = '1234';
const DAY = 86400000;

const STAT_KEYS = ['pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'pf'];
const STAT_LABEL = { pts: 'PTS', reb: 'REB', ast: 'AST', stl: 'STL', blk: 'BLK', tov: 'TOV', pf: 'PF' };
const STAT_KO = { pts: '득점', reb: '리바운드', ast: '어시스트', stl: '스틸', blk: '블록', tov: '턴오버', pf: '파울' };
const emptyStats = () => ({ pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0 });
const emptyTotals = () => ({ gp: 0, wins: 0, losses: 0, draws: 0, abei: 0, ...emptyStats() });

const POSITIONS = {
  G: { id: 'G', name: '가드', en: 'GUARD', desc: '볼 핸들링 · 경기 운영 · 외곽슛', icon: 'Zap', color: '#FFB020' },
  F: { id: 'F', name: '포워드', en: 'FORWARD', desc: '돌파 · 미드레인지 · 다재다능', icon: 'Flame', color: '#00FF66' },
  C: { id: 'C', name: '센터', en: 'CENTER', desc: '골밑 장악 · 리바운드 · 블록', icon: 'Shield', color: '#A78BFA' },
};

const TIERS = [
  { id: 'rookie', name: '루키', en: 'ROOKIE', min: 0, color: '#A3A3A3' },
  { id: 'beginner', name: '비기너', en: 'BEGINNER', min: 1030, color: '#38BDF8' },
  { id: 'amateur', name: '아마추어', en: 'AMATEUR', min: 1150, color: '#00FF66' },
  { id: 'pro', name: '프로', en: 'PRO', min: 1300, color: '#FF5500' },
  { id: 'master', name: '마스터', en: 'MASTER', min: 1500, color: '#E879F9' },
];
const getTier = (r) => [...TIERS].reverse().find((t) => r >= t.min) || TIERS[0];
const getNextTier = (r) => TIERS.find((t) => t.min > r) || null;
const tierIndex = (id) => TIERS.findIndex((t) => t.id === id);

const REGIONS = {
  '서울특별시': ['강남구', '마포구', '송파구', '성동구', '관악구', '노원구', '영등포구'],
  '세종특별자치시': ['조치원읍', '보람동', '나성동', '도담동', '아름동', '고운동'],
  '대전광역시': ['유성구', '서구', '중구', '동구', '대덕구'],
  '경기도': ['성남시 분당구', '수원시 영통구', '고양시 일산동구', '용인시 수지구', '화성시'],
  '부산광역시': ['해운대구', '수영구', '부산진구', '남구'],
  '인천광역시': ['연수구', '남동구', '부평구'],
};

const COURTS = [
  { name: '고려대 세종캠퍼스 체육관', city: '세종특별자치시' },
  { name: '세종 보람동 실내체육관', city: '세종특별자치시' },
  { name: '대전 유성구 국민체육센터', city: '대전광역시' },
  { name: '서울 성수 언더스탠드에비뉴 코트', city: '서울특별시' },
  { name: '서울 반포 한강공원 농구장', city: '서울특별시' },
  { name: '분당 탄천종합운동장 보조체육관', city: '경기도' },
  { name: '부산 사직실내체육관 보조경기장', city: '부산광역시' },
];
const MANAGERS = ['김가비 매니저', '박타임 매니저', '이농구 매니저', '최덩크 매니저'];
const REC_TIERS = ['전체 티어', '루키 ~ 비기너', '비기너 ~ 아마추어', '아마추어 ~ 프로', '프로 이상'];
const FORMATS = {
  '5vs5 풀코트': { onCourt: 5, min: 10, max: 15, def: 12 },
  '3vs3 하프코트': { onCourt: 3, min: 6, max: 10, def: 8 },
};
const JERSEYS = [0, 1, 3, 7, 8, 11, 13, 23, 24, 30, 33, 35, 77];

const BADGES = {
  commander: { label: '🎯 코트 위의 지휘자', desc: '경기당 어시스트 4개 이상', color: '#38BDF8' },
  thief: { label: '⚡ 코트 위의 대도', desc: '경기당 스틸 2개 이상', color: '#FACC15' },
  rebounder: { label: '🦍 골밑의 지배자', desc: '경기당 리바운드 7개 이상', color: '#A78BFA' },
  rim: { label: '🧱 림 프로텍터', desc: '경기당 블록 1.5개 이상', color: '#94A3B8' },
  scorer: { label: '🔥 득점 기계', desc: '경기당 15득점 이상', color: '#FF5500' },
  fighter: { label: '🥊 코트 위의 파이터', desc: '경기당 파울 3.5개 이상', color: '#EF4444' },
  allround: { label: '👑 육각형 올라운더', desc: '득점·패스·리바운드·수비·안정성 모두 50점 이상', color: '#00FF66' },
};

/* =====================================================================
 * 2. UTILS
 * ===================================================================== */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const genId = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}`;
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const pad2 = (n) => String(n).padStart(2, '0');
const fmtShort = (ts) => { const d = new Date(ts); return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`; };
const fmtTime = (ts) => { const d = new Date(ts); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const fmtDateFull = (ts) => { const d = new Date(ts); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]}) ${fmtTime(ts)}`; };
const fmtWon = (n) => `${Number(n).toLocaleString('ko-KR')}원`;
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);
const vibrate = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* =====================================================================
 * 3. CORE ALGORITHM ENGINE  (ABEi + TrueSkill-style dynamic rating)
 * ===================================================================== */
// [1] ABEi = PTS + 1.5*REB + 2.0*AST + 2.0*STL + 2.0*BLK - 2.0*TOV - 1.0*PF
const calcABEi = (s) => s.pts + 1.5 * s.reb + 2.0 * s.ast + 2.0 * s.stl + 2.0 * s.blk - 2.0 * s.tov - 1.0 * s.pf;

// [2] weight = 개인 ABEi / 팀 평균 ABEi  (0.5 ~ 1.5 클리핑)
function calcWeight(abei, teamAvg) {
  if (teamAvg > 0) return clamp(abei / teamAvg, 0.5, 1.5);
  // 팀 평균이 0 이하인 극단 케이스(전원 부진) → 평균 대비 차이 기반 보정
  return clamp(1 + (abei - teamAvg) / 10, 0.5, 1.5);
}

// [3] 레이팅 변동: 승리 = +25 × weight / 패배 = -20 ÷ weight / 무승부 = (weight-1)×10
const BASE_WIN = 25, BASE_LOSS = 20;
function calcDelta(result, weight) {
  if (result === 'W') return Math.round(BASE_WIN * weight);
  if (result === 'L') return -Math.round(BASE_LOSS / weight);
  return Math.round((weight - 1) * 10);
}

// 레이더 차트 6축 (0~100 정규화)
const RADAR_AXES = ['득점력', '패스', '리바운드', '수비력', '안정성', '효율(ABEi)'];
function radarScores(t) {
  if (!t || !t.gp) return [0, 0, 0, 0, 0, 0];
  const a = (k) => t[k] / t.gp;
  return [
    clamp((a('pts') / 20) * 100, 0, 100),
    clamp((a('ast') / 6) * 100, 0, 100),
    clamp((a('reb') / 10) * 100, 0, 100),
    clamp(((a('stl') + a('blk')) / 4) * 100, 0, 100),
    clamp(100 - ((a('tov') + a('pf')) / 8) * 100, 0, 100),
    clamp((t.abei / t.gp / 30) * 100, 0, 100),
  ].map((v) => Math.round(v));
}

// [4] 동적 칭호 부여
function computeBadges(t) {
  if (!t || !t.gp) return [];
  const a = (k) => t[k] / t.gp;
  const b = [];
  if (a('ast') >= 4) b.push('commander');
  if (a('stl') >= 2) b.push('thief');
  if (a('reb') >= 7) b.push('rebounder');
  if (a('blk') >= 1.5) b.push('rim');
  if (a('pts') >= 15) b.push('scorer');
  if (a('pf') >= 3.5) b.push('fighter');
  const r = radarScores(t);
  if (r.slice(0, 5).every((v) => v >= 50)) b.unshift('allround');
  return b;
}

// 경기 종료 → 전체 파이프라인 실행
function runEngine(state, matchId) {
  const m = state.matches.find((x) => x.id === matchId);
  if (!m || !m.live) return state;
  const { teams, stats } = m.live;
  const teamScore = (t) => teams[t].reduce((s, id) => s + stats[id].pts, 0);
  const scoreA = teamScore('A'), scoreB = teamScore('B');
  const winner = scoreA > scoreB ? 'A' : scoreB > scoreA ? 'B' : 'D';
  const users = { ...state.users };
  const rows = [];
  const teamAvgs = {};

  ['A', 'B'].forEach((t) => {
    const ids = teams[t];
    const abeis = ids.map((id) => calcABEi(stats[id]));
    // 유동 인원 대응: 실제 출전 팀 인원수(team_players.length)로 나눔
    const teamAvg = abeis.reduce((a, b) => a + b, 0) / ids.length;
    teamAvgs[t] = teamAvg;
    ids.forEach((id, i) => {
      const u = users[id];
      if (!u) return;
      const abei = abeis[i];
      const weight = calcWeight(abei, teamAvg);
      const result = winner === 'D' ? 'D' : winner === t ? 'W' : 'L';
      const delta = calcDelta(result, weight);
      const before = u.rating;
      const after = Math.max(0, before + delta);
      const totals = { ...emptyTotals(), ...u.totals };
      totals.gp += 1;
      if (result === 'W') totals.wins += 1; else if (result === 'L') totals.losses += 1; else totals.draws += 1;
      STAT_KEYS.forEach((k) => (totals[k] += stats[id][k]));
      totals.abei += abei;
      const game = {
        matchId, title: m.title, court: m.court, date: m.datetime, team: t, result,
        stats: { ...stats[id] }, abei, teamAvg, weight, delta, before, after,
        score: { A: scoreA, B: scoreB }, teamSize: ids.length,
      };
      users[id] = {
        ...u,
        rating: after,
        lastDelta: delta,
        sigma: Math.max(1.5, +(u.sigma * 0.92).toFixed(2)),
        totals,
        badges: computeBadges(totals),
        history: [...u.history, { label: fmtShort(m.datetime), rating: after, delta, matchId }],
        games: [game, ...(u.games || [])].slice(0, 40),
      };
      rows.push({ id, nickname: u.nickname, position: u.position, ...game, tierBefore: getTier(before).id, tierAfter: getTier(after).id });
    });
  });

  const result = { scoreA, scoreB, winner, rows, teamAvgs, submittedAt: Date.now() };
  const inMatch = teams.A.includes(state.meId) || teams.B.includes(state.meId);
  return {
    ...state,
    users,
    matches: state.matches.map((x) => (x.id === matchId ? { ...x, status: 'finished', result } : x)),
    reveal: inMatch ? { matchId, at: Date.now() } : state.reveal,
  };
}

/* =====================================================================
 * 4. SEED DATA
 * ===================================================================== */
function createSeed() {
  const rnd = mulberry32(20261016);
  const R = (a, b) => a + rnd() * (b - a);
  const RI = (a, b) => Math.round(R(a, b));
  const now = Date.now();
  const names = ['덩크왕민수', '세종조던', '골밑청소부', '야간슈터', '픽앤롤장인', '3점난사범', '코트의여우', '블록장인',
    '허슬플레이어', '미드레인지킹', '패스마스터', '풀코트프레스', '캐치앤슛', '포스트업장인', '스텝백요정', '리바운드머신', '앤드원헌터', '노룩패스'];
  const prof = {
    G: { pts: 12, reb: 3, ast: 5, stl: 1.9, blk: 0.3, tov: 2.2, pf: 2.1 },
    F: { pts: 13, reb: 6, ast: 2.6, stl: 1.2, blk: 0.8, tov: 1.8, pf: 2.6 },
    C: { pts: 10, reb: 8.5, ast: 1.5, stl: 0.6, blk: 1.8, tov: 1.6, pf: 3.2 },
  };
  const cities = Object.keys(REGIONS);
  const users = {};
  names.forEach((n, i) => {
    const pos = ['G', 'F', 'C'][i % 3];
    const id = `bot_${i + 1}`;
    const gp = RI(4, 14);
    const totals = emptyTotals();
    totals.gp = gp;
    totals.wins = RI(Math.floor(gp * 0.3), Math.ceil(gp * 0.7));
    totals.losses = gp - totals.wins;
    STAT_KEYS.forEach((k) => (totals[k] = Math.round(prof[pos][k] * R(0.55, 1.45) * gp)));
    totals.abei = calcABEi(totals);
    const rating = RI(985, 1430);
    const n = Math.min(gp, 9);
    const deltas = Array.from({ length: n }, () => RI(-22, 36));
    let r = rating - deltas.reduce((a, b) => a + b, 0);
    const history = [{ label: '시작', rating: r, delta: 0 }];
    deltas.forEach((d, j) => { r += d; history.push({ label: fmtShort(now - (n - j) * 3 * DAY), rating: r, delta: d }); });
    const city = i % 2 === 0 ? '세종특별자치시' : cities[RI(0, cities.length - 1)];
    users[id] = {
      id, nickname: n, position: pos, isBot: true,
      height: pos === 'C' ? RI(186, 199) : pos === 'F' ? RI(180, 191) : RI(169, 183),
      weight: pos === 'C' ? RI(85, 102) : pos === 'F' ? RI(74, 88) : RI(63, 78),
      city, district: REGIONS[city][RI(0, REGIONS[city].length - 1)],
      rating, sigma: +Math.max(1.5, 8.33 * Math.pow(0.92, gp)).toFixed(2),
      totals, history, lastDelta: deltas[n - 1] || 0, badges: computeBadges(totals), games: [],
    };
  });
  const at = (dayOffset, h, m) => { const d = new Date(now + dayOffset * DAY); d.setHours(h, m, 0, 0); return d.getTime(); };
  const bots = Object.keys(users);
  const pick = (start, count) => bots.slice(start, start + count);
  const matches = [
    { id: 'm_1', title: '[세종] 금요 나이트 풀코트 매치', datetime: at(0, 20, 0), court: '고려대 세종캠퍼스 체육관', region: '세종특별자치시',
      format: '5vs5 풀코트', maxPlayers: 12, recTier: '루키 ~ 아마추어', manager: '김가비 매니저', fee: 10000, participants: pick(0, 9), status: 'open', createdAt: now },
    { id: 'm_2', title: '[대전] 유성 주말 밸런스 매치', datetime: at(1, 19, 0), court: '대전 유성구 국민체육센터', region: '대전광역시',
      format: '5vs5 풀코트', maxPlayers: 12, recTier: '전체 티어', manager: '박타임 매니저', fee: 12000, participants: pick(6, 10), status: 'open', createdAt: now },
    { id: 'm_3', title: '[서울] 성수 3vs3 하프코트 스트릿', datetime: at(1, 21, 30), court: '서울 성수 언더스탠드에비뉴 코트', region: '서울특별시',
      format: '3vs3 하프코트', maxPlayers: 8, recTier: '비기너 ~ 아마추어', manager: '이농구 매니저', fee: 8000, participants: pick(10, 3), status: 'open', createdAt: now },
    { id: 'm_4', title: '[세종] 일요 모닝 런앤건', datetime: at(3, 9, 30), court: '세종 보람동 실내체육관', region: '세종특별자치시',
      format: '5vs5 풀코트', maxPlayers: 12, recTier: '전체 티어', manager: '김가비 매니저', fee: 10000, participants: pick(3, 6), status: 'open', createdAt: now },
  ];
  return { version: 1, auth: null, meId: null, users, matches, reveal: null, seenMatchId: null };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.version === 1 && s.users && s.matches) return s;
    }
  } catch (e) {}
  return createSeed();
}

/* =====================================================================
 * 5. GLOBAL STATE (Reducer + LocalStorage)
 * ===================================================================== */
const mapMatch = (state, id, fn) => ({ ...state, matches: state.matches.map((m) => (m.id === id ? fn(m) : m)) });

function reducer(state, a) {
  switch (a.type) {
    case 'LOGIN':
      return { ...state, auth: { provider: a.provider, email: a.email, at: Date.now() } };
    case 'LOGOUT':
      return { ...state, auth: null };
    case 'ONBOARD': {
      const id = 'me';
      const u = {
        id, ...a.profile, isBot: false, rating: 1000, sigma: 8.33, totals: emptyTotals(),
        history: [{ label: '가입', rating: 1000, delta: 0 }], lastDelta: 0, badges: [], games: [], joinedAt: Date.now(),
      };
      return { ...state, meId: id, users: { ...state.users, [id]: u } };
    }
    case 'APPLY':
      return mapMatch(state, a.matchId, (m) =>
        m.status === 'open' && m.participants.length < m.maxPlayers && !m.participants.includes(state.meId)
          ? { ...m, participants: [...m.participants, state.meId] } : m);
    case 'CANCEL':
      return mapMatch(state, a.matchId, (m) => (m.status === 'open' ? { ...m, participants: m.participants.filter((x) => x !== state.meId) } : m));
    case 'CREATE_MATCH':
      return { ...state, matches: [a.match, ...state.matches] };
    case 'DELETE_MATCH':
      return { ...state, matches: state.matches.filter((m) => m.id !== a.matchId) };
    case 'FILL_BOTS':
      return mapMatch(state, a.matchId, (m) => {
        const pool = Object.values(state.users).filter((u) => u.isBot && !m.participants.includes(u.id)).map((u) => u.id);
        pool.sort(() => Math.random() - 0.5);
        const target = Math.min(m.maxPlayers, a.upTo || m.maxPlayers);
        const need = Math.max(0, target - m.participants.length);
        return { ...m, participants: [...m.participants, ...pool.slice(0, need)] };
      });
    case 'START_GAME':
      return mapMatch(state, a.matchId, (m) => ({
        ...m, status: 'live',
        live: {
          teams: a.teams, onCourt: a.starters,
          stats: Object.fromEntries([...a.teams.A, ...a.teams.B].map((id) => [id, emptyStats()])),
          undo: [], startedAt: Date.now(),
        },
      }));
    case 'STAT':
      return mapMatch(state, a.matchId, (m) => {
        if (!m.live) return m;
        const s = { ...m.live.stats[a.uid] };
        s[a.key] += a.amount;
        return { ...m, live: { ...m.live, stats: { ...m.live.stats, [a.uid]: s }, undo: [...m.live.undo, { uid: a.uid, key: a.key, amount: a.amount, t: Date.now() }].slice(-300) } };
      });
    case 'UNDO':
      return mapMatch(state, a.matchId, (m) => {
        if (!m.live || !m.live.undo.length) return m;
        const undo = [...m.live.undo];
        const last = undo.pop();
        const s = { ...m.live.stats[last.uid] };
        s[last.key] = Math.max(0, s[last.key] - last.amount);
        return { ...m, live: { ...m.live, undo, stats: { ...m.live.stats, [last.uid]: s } } };
      });
    case 'SUB':
      return mapMatch(state, a.matchId, (m) => {
        if (!m.live) return m;
        const court = m.live.onCourt[a.team].map((id) => (id === a.outId ? a.inId : id));
        return { ...m, live: { ...m.live, onCourt: { ...m.live.onCourt, [a.team]: court } } };
      });
    case 'SUBMIT':
      return runEngine(state, a.matchId);
    case 'CLEAR_REVEAL':
      return { ...state, reveal: null };
    case 'SEEN':
      return state.seenMatchId === a.matchId ? state : { ...state, seenMatchId: a.matchId };
    case 'RESET':
      return createSeed();
    default:
      return state;
  }
}

const Store = createContext(null);
const useStore = () => useContext(Store);

/* =====================================================================
 * 6. SHARED UI
 * ===================================================================== */
function TierEmblem({ rating, size = 56, glow = false }) {
  const t = getTier(rating);
  return (
    <div style={{ width: size, height: size, filter: glow ? `drop-shadow(0 0 12px ${t.color}88)` : 'none' }} className="relative shrink-0">
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <defs>
          <linearGradient id={`tg-${t.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={t.color} />
            <stop offset="1" stopColor="#151515" />
          </linearGradient>
        </defs>
        <polygon points="50,3 93,27 93,73 50,97 7,73 7,27" fill={`url(#tg-${t.id})`} stroke={t.color} strokeWidth="3" />
        <polygon points="50,16 81,34 81,66 50,84 19,66 19,34" fill="#121212" opacity=".72" />
        <text x="50" y="63" textAnchor="middle" fontSize="34" fontFamily="Bebas Neue" fill={t.color}>{t.en[0]}</text>
      </svg>
    </div>
  );
}

function TierChip({ rating, className = '' }) {
  const t = getTier(rating);
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide ${className}`}
      style={{ color: t.color, background: `${t.color}1A`, border: `1px solid ${t.color}44` }}>
      {t.en}
    </span>
  );
}

function Avatar({ user, size = 36, ring = false }) {
  if (!user) return null;
  const p = POSITIONS[user.position] || POSITIONS.G;
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-full font-black ${ring ? 'ring-2 ring-neon ring-offset-2 ring-offset-[#1E1E1E]' : ''}`}
      style={{ width: size, height: size, background: `${p.color}1F`, color: p.color, border: `1px solid ${p.color}55`, fontSize: size * 0.42 }}>
      {user.nickname.slice(0, 1)}
    </div>
  );
}

function PosChip({ pos }) {
  const p = POSITIONS[pos];
  if (!p) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold" style={{ color: p.color, background: `${p.color}18` }}>
      <Icon name={p.icon} size={10} /> {p.name}
    </span>
  );
}

function DeltaChip({ delta, size = 'sm' }) {
  const big = size === 'lg';
  if (!delta) return <span className={`font-bebas text-white/40 ${big ? 'text-xl' : 'text-sm'}`}>— 0 PT</span>;
  const up = delta > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-md font-bebas ${big ? 'px-2 py-0.5 text-2xl' : 'px-1.5 text-base'} ${up ? 'bg-neon/10 text-neon' : 'bg-red-500/10 text-red-400'}`}>
      {up ? '▲' : '▼'} {up ? '+' : ''}{delta} PT
    </span>
  );
}

function Card({ children, className = '', ...rest }) {
  return <div className={`rounded-2xl border border-white/[.06] bg-panel ${className}`} {...rest}>{children}</div>;
}

function SectionTitle({ icon, title, sub, right }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-2">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-base font-extrabold">
          {icon && <Icon name={icon} size={17} className="text-brand" />}{title}
        </h2>
        {sub && <p className="mt-0.5 text-xs text-white/40">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

function Modal({ open, onClose, children, wide = false, title }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fade-in fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
        className={`slide-up max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-panel sm:rounded-3xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-md'}`}>
        {title && (
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/5 bg-panel/95 px-5 py-3.5 backdrop-blur">
            <h3 className="font-extrabold">{title}</h3>
            <button onClick={onClose} className="rounded-full p-1.5 text-white/50 hover:bg-white/10 hover:text-white"><Icon name="X" size={18} /></button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function Btn({ children, variant = 'primary', className = '', ...rest }) {
  const v = {
    primary: 'bg-brand text-black hover:brightness-110 glow-orange',
    neon: 'bg-neon text-black hover:brightness-110 glow-neon',
    ghost: 'bg-white/5 text-white hover:bg-white/10 border border-white/10',
    danger: 'bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20',
    outline: 'border border-brand/50 text-brand hover:bg-brand/10',
  }[variant];
  return (
    <button className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold transition active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none ${v} ${className}`} {...rest}>
      {children}
    </button>
  );
}

function Toasts({ items }) {
  return (
    <div className="pointer-events-none fixed left-1/2 top-16 z-[80] flex w-[92%] max-w-sm -translate-x-1/2 flex-col gap-2">
      {items.map((t) => (
        <div key={t.id} className={`slide-up flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold shadow-2xl backdrop-blur-xl ${
          t.type === 'success' ? 'border-neon/40 bg-[#0d2417]/95 text-neon' : t.type === 'error' ? 'border-red-500/40 bg-[#2a1010]/95 text-red-300' : t.type === 'admin' ? 'border-brand/40 bg-[#2a1508]/95 text-brand' : 'border-white/10 bg-[#222]/95 text-white'}`}>
          <Icon name={t.type === 'success' ? 'CircleCheck' : t.type === 'error' ? 'TriangleAlert' : t.type === 'admin' ? 'ShieldCheck' : 'Info'} size={16} />
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}

/* =====================================================================
 * 7. CHARTS (Chart.js)
 * ===================================================================== */
function RadarChart({ values, compare, height = 290 }) {
  const ref = useRef(null);
  const chart = useRef(null);
  useEffect(() => {
    if (!window.Chart || !ref.current) return;
    chart.current && chart.current.destroy();
    chart.current = new Chart(ref.current.getContext('2d'), {
      type: 'radar',
      data: {
        labels: RADAR_AXES,
        datasets: [
          { label: '나의 플레이 스타일', data: values, backgroundColor: 'rgba(255,85,0,0.28)', borderColor: '#FF5500', borderWidth: 2.5,
            pointBackgroundColor: '#00FF66', pointBorderColor: '#121212', pointBorderWidth: 2, pointRadius: 4.5, pointHoverRadius: 6 },
          ...(compare ? [{ label: '플랫폼 평균', data: compare, backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.35)',
            borderDash: [4, 4], borderWidth: 1.2, pointRadius: 0 }] : []),
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: { duration: 1000, easing: 'easeOutQuart' },
        scales: {
          r: {
            min: 0, max: 100, ticks: { display: false, stepSize: 25 },
            grid: { color: 'rgba(255,255,255,0.08)' }, angleLines: { color: 'rgba(255,255,255,0.1)' },
            pointLabels: { color: 'rgba(255,255,255,0.85)', font: { size: 12, weight: '700', family: 'Pretendard Variable' } },
          },
        },
        plugins: {
          legend: { display: !!compare, position: 'bottom', labels: { color: 'rgba(255,255,255,.6)', boxWidth: 10, boxHeight: 10, font: { size: 11 } } },
          tooltip: { backgroundColor: '#121212', borderColor: '#333', borderWidth: 1, callbacks: { label: (c) => ` ${c.dataset.label}: ${Math.round(c.raw)}점` } },
        },
      },
    });
    return () => chart.current && chart.current.destroy();
  }, [JSON.stringify(values), JSON.stringify(compare)]);
  return <div style={{ height }} className="relative"><canvas ref={ref} /></div>;
}

const tierLinesPlugin = {
  id: 'tierLines',
  beforeDatasetsDraw(chart) {
    const { ctx, chartArea, scales } = chart;
    if (!chartArea || !scales.y) return;
    TIERS.slice(1).forEach((t) => {
      const py = scales.y.getPixelForValue(t.min);
      if (py < chartArea.top || py > chartArea.bottom) return;
      ctx.save();
      ctx.strokeStyle = `${t.color}55`;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(chartArea.left, py); ctx.lineTo(chartArea.right, py); ctx.stroke();
      ctx.fillStyle = t.color; ctx.font = '700 10px Pretendard Variable'; ctx.textAlign = 'right';
      ctx.fillText(`${t.name} ${t.min}`, chartArea.right - 4, py - 4);
      ctx.restore();
    });
  },
};

function MomentumChart({ history, height = 230 }) {
  const ref = useRef(null);
  const chart = useRef(null);
  const data = history.slice(-10);
  useEffect(() => {
    if (!window.Chart || !ref.current) return;
    chart.current && chart.current.destroy();
    const ctx = ref.current.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, 'rgba(255,85,0,0.35)');
    grad.addColorStop(1, 'rgba(255,85,0,0)');
    const ratings = data.map((d) => d.rating);
    const last = data.length - 1;
    chart.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.map((d) => d.label),
        datasets: [{
          label: '레이팅', data: ratings, fill: true, backgroundColor: grad, borderColor: '#FF5500', borderWidth: 2.5, tension: 0.4,
          pointBackgroundColor: data.map((d, i) => (i === last ? '#00FF66' : d.delta > 0 ? '#00FF66' : d.delta < 0 ? '#EF4444' : '#888')),
          pointBorderColor: '#121212', pointBorderWidth: 2,
          pointRadius: data.map((_, i) => (i === last ? 7 : 4)), pointHoverRadius: 8,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: { duration: 900, easing: 'easeOutQuart' },
        interaction: { intersect: false, mode: 'index' },
        scales: {
          x: { grid: { display: false }, ticks: { color: 'rgba(255,255,255,.45)', font: { size: 10 } } },
          y: {
            suggestedMin: Math.min(...ratings) - 30, suggestedMax: Math.max(...ratings) + 30,
            grid: { color: 'rgba(255,255,255,.05)' }, ticks: { color: 'rgba(255,255,255,.45)', font: { size: 10 }, maxTicksLimit: 5 },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#121212', borderColor: '#333', borderWidth: 1, displayColors: false,
            callbacks: { label: (c) => { const d = data[c.dataIndex]; return [`레이팅 ${d.rating} PT`, d.delta ? `변동 ${signed(d.delta)} PT` : '기준점']; } },
          },
        },
      },
      plugins: [tierLinesPlugin],
    });
    return () => chart.current && chart.current.destroy();
  }, [JSON.stringify(data)]);
  return <div style={{ height }} className="relative"><canvas ref={ref} /></div>;
}

/* =====================================================================
 * 8. AUTH & ONBOARDING
 * ===================================================================== */
function LoginScreen() {
  const { dispatch, toast } = useStore();
  const [showEmail, setShowEmail] = useState(false);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [loading, setLoading] = useState(null);

  const kakao = () => {
    setLoading('kakao');
    setTimeout(() => dispatch({ type: 'LOGIN', provider: 'kakao', email: 'baller@kakao.com' }), 900);
  };
  const emailLogin = (e) => {
    e.preventDefault();
    if (!/\S+@\S+\.\S+/.test(email)) return toast('올바른 이메일 형식을 입력해주세요', 'error');
    if (pw.length < 4) return toast('비밀번호는 4자 이상 입력해주세요', 'error');
    setLoading('email');
    setTimeout(() => dispatch({ type: 'LOGIN', provider: 'email', email }), 700);
  };

  return (
    <div className="court-bg relative flex min-h-[100dvh] flex-col overflow-hidden">
      {/* court lines decoration */}
      <svg className="pointer-events-none absolute -bottom-24 left-1/2 w-[720px] -translate-x-1/2 opacity-[.07]" viewBox="0 0 400 300" fill="none" stroke="#fff" strokeWidth="2">
        <rect x="10" y="10" width="380" height="280" /><circle cx="200" cy="10" r="60" /><rect x="140" y="150" width="120" height="140" />
        <circle cx="200" cy="150" r="60" /><path d="M40 290 V230 A160 160 0 0 1 360 230 V290" />
      </svg>
      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-10 pt-16">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-brand/40 blur-3xl" />
            <BallLogo size={92} className="relative pop-in" />
          </div>
          <div className="mt-6 font-bebas text-6xl leading-none tracking-wider">
            GARBAGE<span className="text-brand text-glow-orange"> TIME</span>
          </div>
          <div className="mt-1 font-hans text-2xl text-white/90">가비지타임</div>
          <p className="mt-4 text-sm leading-relaxed text-white/55">
            동네 농구도 기록이 되면 <b className="text-white">티어</b>가 된다.<br />
            공식 매니저가 기록하는 아마추어 농구 소셜 매칭
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-[11px] font-bold">
            {[['Users', '소셜 매치'], ['Gauge', '실시간 스탯'], ['Trophy', '데이터 티어']].map(([ic, t]) => (
              <span key={t} className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-white/70">
                <Icon name={ic} size={12} className="text-neon" /> {t}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-10 space-y-3">
          <button onClick={kakao} disabled={!!loading}
            className="relative flex w-full items-center justify-center gap-2 rounded-xl bg-[#FEE500] py-4 text-[15px] font-extrabold text-[#191919] transition hover:brightness-95 active:scale-[.98] disabled:opacity-70">
            {loading === 'kakao' ? <Icon name="LoaderCircle" size={18} className="spin-slow" /> : <Icon name="MessageCircle" size={20} fill="#191919" />}
            카카오톡으로 3초 만에 시작하기
          </button>

          {!showEmail ? (
            <button onClick={() => setShowEmail(true)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-4 text-sm font-bold text-white/80 hover:bg-white/10">
              <Icon name="Mail" size={17} /> 이메일로 로그인
            </button>
          ) : (
            <form onSubmit={emailLogin} className="slide-up space-y-2 rounded-2xl border border-white/10 bg-panel p-4">
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="이메일 주소"
                className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm outline-none focus:border-brand" />
              <input value={pw} onChange={(e) => setPw(e.target.value)} type="password" placeholder="비밀번호 (4자 이상)"
                className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm outline-none focus:border-brand" />
              <Btn type="submit" className="w-full" disabled={!!loading}>
                {loading === 'email' ? <Icon name="LoaderCircle" size={16} className="spin-slow" /> : <Icon name="LogIn" size={16} />} 로그인 / 회원가입
              </Btn>
            </form>
          )}
          <p className="pt-2 text-center text-[11px] text-white/30">시작하면 서비스 이용약관 및 개인정보 처리방침에 동의하게 됩니다.</p>
        </div>
      </div>
    </div>
  );
}

function Onboarding() {
  const { state, dispatch, toast } = useStore();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ nickname: '', height: 178, weight: 72, city: '세종특별자치시', district: '조치원읍', position: '' });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const steps = ['닉네임', '신체 · 지역', '포지션'];

  const next = () => {
    if (step === 0) {
      const n = f.nickname.trim();
      if (n.length < 2 || n.length > 10) return toast('닉네임은 2~10자로 입력해주세요', 'error');
      if (Object.values(state.users).some((u) => u.nickname === n)) return toast('이미 사용 중인 닉네임입니다', 'error');
    }
    if (step === 1 && (f.height < 140 || f.height > 230 || f.weight < 35 || f.weight > 160)) return toast('신체 정보를 확인해주세요', 'error');
    if (step === 2 && !f.position) return toast('주 포지션을 선택해주세요', 'error');
    setStep(step + 1);
  };
  const finish = () => dispatch({ type: 'ONBOARD', profile: { ...f, nickname: f.nickname.trim(), height: +f.height, weight: +f.weight } });

  if (step === 3) {
    return (
      <div className="court-bg flex min-h-[100dvh] items-center justify-center px-6">
        <div className="w-full max-w-sm text-center">
          <div className="pop-in mx-auto w-fit"><TierEmblem rating={1000} size={132} glow /></div>
          <div className="mt-5 text-xs font-bold tracking-[.3em] text-white/40">INITIAL PLACEMENT</div>
          <div className="mt-1 font-hans text-3xl">루키 티어 배정 완료!</div>
          <div className="mt-2 font-bebas text-5xl text-brand text-glow-orange">1000 PT</div>
          <p className="mt-3 text-sm text-white/55">{f.nickname}님, 가비지타임에 오신 걸 환영해요.<br />공식 매치에서 기록을 쌓아 티어를 올려보세요!</p>
          <Card className="mt-6 grid grid-cols-3 divide-x divide-white/5 py-3 text-sm">
            <div><div className="text-[10px] text-white/40">포지션</div><div className="font-bold">{POSITIONS[f.position].name}</div></div>
            <div><div className="text-[10px] text-white/40">신체</div><div className="font-bold">{f.height}cm · {f.weight}kg</div></div>
            <div><div className="text-[10px] text-white/40">지역</div><div className="truncate px-1 font-bold">{f.district}</div></div>
          </Card>
          <Btn className="mt-6 w-full py-4 text-base" onClick={finish}>메인 로비 입장하기 <Icon name="ArrowRight" size={18} /></Btn>
        </div>
      </div>
    );
  }

  return (
    <div className="court-bg min-h-[100dvh]">
      <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pb-8 pt-6">
        <div className="flex items-center justify-between">
          <button onClick={() => (step === 0 ? dispatch({ type: 'LOGOUT' }) : setStep(step - 1))} className="rounded-full p-2 text-white/60 hover:bg-white/10">
            <Icon name="ChevronLeft" size={22} />
          </button>
          <div className="text-xs font-bold text-white/40">{step + 1} / 3</div>
        </div>
        <div className="mt-3 flex gap-1.5">
          {steps.map((s, i) => <div key={s} className={`h-1 flex-1 rounded-full transition-all ${i <= step ? 'bg-brand' : 'bg-white/10'}`} />)}
        </div>

        <div key={step} className="slide-up mt-8 flex-1">
          {step === 0 && (
            <>
              <div className="text-xs font-bold tracking-widest text-brand">STEP 1 · PROFILE</div>
              <h1 className="mt-2 text-2xl font-extrabold leading-snug">코트에서 불릴<br />닉네임을 정해주세요</h1>
              <p className="mt-2 text-sm text-white/45">매치 명단과 랭킹 보드에 표시됩니다.</p>
              <div className="relative mt-8">
                <input autoFocus value={f.nickname} maxLength={10} onChange={(e) => set('nickname', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && next()}
                  placeholder="예) 세종의커리" className="w-full rounded-2xl border border-white/10 bg-panel px-5 py-4 text-lg font-bold outline-none focus:border-brand" />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-white/30">{f.nickname.length}/10</span>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="text-xs font-bold tracking-widest text-brand">STEP 2 · BODY & REGION</div>
              <h1 className="mt-2 text-2xl font-extrabold leading-snug">신체 프로필과<br />주 활동 지역을 알려주세요</h1>
              <div className="mt-7 space-y-4">
                {[['height', '신장', 'cm', 150, 210, 'Ruler'], ['weight', '체중', 'kg', 45, 130, 'Dumbbell']].map(([k, label, unit, mn, mx, ic]) => (
                  <Card key={k} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-white/70"><Icon name={ic} size={16} className="text-brand" />{label}</div>
                      <div className="flex items-baseline gap-1">
                        <input type="number" value={f[k]} onChange={(e) => set(k, e.target.value)}
                          className="w-20 rounded-lg bg-ink px-2 py-1 text-right font-bebas text-3xl text-brand outline-none" />
                        <span className="text-sm text-white/40">{unit}</span>
                      </div>
                    </div>
                    <input type="range" min={mn} max={mx} value={f[k]} onChange={(e) => set(k, +e.target.value)} className="mt-3 w-full" />
                  </Card>
                ))}
                <Card className="p-4">
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white/70"><Icon name="MapPin" size={16} className="text-brand" />주요 활동 지역</div>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={f.city} onChange={(e) => setF((p) => ({ ...p, city: e.target.value, district: REGIONS[e.target.value][0] }))}
                      className="rounded-xl border border-white/10 bg-ink px-3 py-3 text-sm font-semibold outline-none focus:border-brand">
                      {Object.keys(REGIONS).map((c) => <option key={c}>{c}</option>)}
                    </select>
                    <select value={f.district} onChange={(e) => set('district', e.target.value)}
                      className="rounded-xl border border-white/10 bg-ink px-3 py-3 text-sm font-semibold outline-none focus:border-brand">
                      {REGIONS[f.city].map((d) => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                </Card>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="text-xs font-bold tracking-widest text-brand">STEP 3 · POSITION</div>
              <h1 className="mt-2 text-2xl font-extrabold leading-snug">주 포지션을<br />선택해주세요</h1>
              <p className="mt-2 text-sm text-white/45">팀 밸런스 배정과 플레이 스타일 분석에 활용됩니다.</p>
              <div className="mt-7 space-y-3">
                {Object.values(POSITIONS).map((p) => {
                  const on = f.position === p.id;
                  return (
                    <button key={p.id} onClick={() => set('position', p.id)}
                      className={`relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border p-4 text-left transition active:scale-[.98] ${on ? 'bg-panel2' : 'border-white/[.06] bg-panel hover:border-white/20'}`}
                      style={on ? { borderColor: p.color, boxShadow: `0 0 0 1px ${p.color}, 0 10px 30px -12px ${p.color}` } : {}}>
                      <div className="absolute -right-3 -top-4 font-bebas text-8xl leading-none opacity-[.07]" style={{ color: p.color }}>{p.id}</div>
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${p.color}1F`, color: p.color }}>
                        <Icon name={p.icon} size={28} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2"><span className="text-lg font-extrabold">{p.name}</span><span className="font-bebas text-sm tracking-widest text-white/40">{p.en}</span></div>
                        <div className="mt-0.5 text-xs text-white/50">{p.desc}</div>
                      </div>
                      <div className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${on ? '' : 'border-white/20'}`} style={on ? { borderColor: p.color, background: p.color } : {}}>
                        {on && <Icon name="Check" size={14} strokeWidth={3} className="text-black" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <Btn className="mt-6 w-full py-4 text-base" onClick={next}>
          {step === 2 ? '프로필 완성하기' : '다음'} <Icon name="ArrowRight" size={18} />
        </Btn>
      </div>
    </div>
  );
}

/* =====================================================================
 * 9. HEADER / RBAC / NAV
 * ===================================================================== */
function RoleToggle() {
  const { mode, switchToUser, openPin } = useStore();
  const admin = mode === 'admin';
  return (
    <div className="relative flex shrink-0 items-center rounded-full border border-white/10 bg-white/5 p-1 text-[11px] font-extrabold sm:text-xs">
      <div className={`absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full transition-all duration-300 ${admin ? 'left-[calc(50%+2px)] bg-brand glow-orange' : 'left-1 bg-white'}`} />
      <button onClick={switchToUser} className={`relative z-10 flex w-1/2 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 transition sm:px-3 ${!admin ? 'text-black' : 'text-white/60 hover:text-white'}`}>
        👤 <span className="hidden md:inline">일반 유저 모드</span><span className="md:hidden">유저</span>
      </button>
      <button onClick={() => !admin && openPin()} className={`relative z-10 flex w-1/2 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 transition sm:px-3 ${admin ? 'text-black' : 'text-white/60 hover:text-white'}`}>
        🛡️ <span className="hidden md:inline">직원(Admin) 전용 모드</span><span className="md:hidden">직원</span>
      </button>
    </div>
  );
}

function Header() {
  const { mode, setTab } = useStore();
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/85 backdrop-blur-xl">
      <div className={`mx-auto flex h-14 items-center justify-between gap-3 px-4 ${mode === 'admin' ? 'max-w-7xl' : 'max-w-2xl'}`}>
        <button onClick={() => setTab(mode === 'admin' ? 'console' : 'lobby')} className="flex min-w-0 items-center gap-2">
          <BallLogo size={30} />
          <div className="text-left leading-none">
            <div className="font-bebas text-[22px] tracking-wider">GARBAGE<span className="text-brand"> TIME</span></div>
            <div className="-mt-0.5 text-[9px] font-bold tracking-wider text-white/35">가비지타임 {mode === 'admin' && <span className="text-brand">· BACK-OFFICE</span>}</div>
          </div>
        </button>
        <RoleToggle />
      </div>
      {mode === 'admin' && (
        <div className="border-t border-brand/30 bg-gradient-to-r from-brand/25 via-brand/10 to-transparent">
          <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-1.5 text-[11px] font-bold text-brand">
            <Icon name="ShieldCheck" size={13} />
            <span className="truncate">직원 전용 백오피스 · 매치 개설 및 공식 스탯 입력 권한 활성화</span>
            <span className="ml-auto hidden items-center gap-1 text-white/45 sm:flex"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neon" /> 세션 인증됨 · 김가비 매니저</span>
          </div>
        </div>
      )}
    </header>
  );
}

function PinModal({ open, onClose, onSuccess }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  useEffect(() => { if (open) { setPin(''); setErr(false); } }, [open]);
  const press = useCallback((d) => {
    setErr(false);
    setPin((p) => {
      if (p.length >= 4) return p;
      const np = p + d;
      if (np.length === 4) {
        setTimeout(() => {
          if (np === ADMIN_PIN) { onSuccess(); }
          else { setErr(true); setShakeKey((k) => k + 1); setPin(''); vibrate(120); }
        }, 160);
      }
      return np;
    });
  }, [onSuccess]);
  const del = () => setPin((p) => p.slice(0, -1));
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (/^[0-9]$/.test(e.key)) press(e.key); if (e.key === 'Backspace') del(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, press]);

  return (
    <Modal open={open} onClose={onClose}>
      <div className="px-6 pb-8 pt-7 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/15 text-brand glow-orange"><Icon name="KeyRound" size={26} /></div>
        <h3 className="mt-4 text-lg font-extrabold">직원(Admin) 인증</h3>
        <p className="mt-1 text-xs text-white/45">매치 개설 · 공식 스탯 입력은 허가된 직원만 가능합니다.<br />관리자 PIN 4자리를 입력하세요.</p>
        <div key={shakeKey} className={`mt-6 flex justify-center gap-3 ${err ? 'shake' : ''}`}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`h-4 w-4 rounded-full border-2 transition ${err ? 'border-red-500' : i < pin.length ? 'border-brand bg-brand shadow-[0_0_12px_#FF5500]' : 'border-white/25'}`} />
          ))}
        </div>
        <div className={`mt-3 h-4 text-xs font-bold ${err ? 'text-red-400' : 'text-white/25'}`}>{err ? 'PIN이 올바르지 않습니다. 접근이 거부되었습니다.' : '데모 PIN: 1234'}</div>
        <div className="mx-auto mt-4 grid max-w-[260px] grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button key={d} onClick={() => press(d)} className="h-14 rounded-2xl bg-white/5 font-bebas text-3xl transition hover:bg-white/10 active:scale-95 active:bg-brand/30">{d}</button>
          ))}
          <button onClick={onClose} className="h-14 rounded-2xl text-xs font-bold text-white/40 hover:bg-white/5">취소</button>
          <button onClick={() => press('0')} className="h-14 rounded-2xl bg-white/5 font-bebas text-3xl transition hover:bg-white/10 active:scale-95 active:bg-brand/30">0</button>
          <button onClick={del} className="flex h-14 items-center justify-center rounded-2xl text-white/50 hover:bg-white/5"><Icon name="Delete" size={22} /></button>
        </div>
      </div>
    </Modal>
  );
}

function BottomNav() {
  const { mode, tab, setTab, state } = useStore();
  const liveCount = state.matches.filter((m) => m.status === 'live').length;
  const items = mode === 'admin'
    ? [
        { id: 'console', label: '매치 관리', icon: 'ClipboardList' },
        { id: 'statpad', label: '스탯 패드', icon: 'Gauge', badge: liveCount },
        { id: 'records', label: '공식 기록', icon: 'History' },
      ]
    : [
        { id: 'lobby', label: '매치 로비', icon: 'House' },
        { id: 'mymatch', label: '내 매치', icon: 'Ticket' },
        { id: 'ranking', label: '랭킹', icon: 'Trophy' },
        { id: 'my', label: '마이', icon: 'User' },
      ];
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-[#161616]/95 backdrop-blur-xl">
      <div className={`mx-auto grid ${mode === 'admin' ? 'max-w-xl grid-cols-3' : 'max-w-2xl grid-cols-4'}`}>
        {items.map((it) => {
          const on = tab === it.id;
          const accent = mode === 'admin' ? 'text-brand' : 'text-neon';
          return (
            <button key={it.id} onClick={() => setTab(it.id)} className={`relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold transition ${on ? accent : 'text-white/40 hover:text-white/70'}`}>
              {on && <span className={`absolute top-0 h-0.5 w-10 rounded-full ${mode === 'admin' ? 'bg-brand' : 'bg-neon'}`} />}
              <div className="relative">
                <Icon name={it.icon} size={22} strokeWidth={on ? 2.4 : 1.8} />
                {!!it.badge && <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] text-white">{it.badge}</span>}
              </div>
              {it.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/* =====================================================================
 * 10. USER: LOBBY
 * ===================================================================== */
function matchStatus(m) {
  if (m.status === 'live') return { key: 'live', label: '● LIVE 경기중', cls: 'bg-red-500/15 text-red-400 border-red-500/40' };
  if (m.status === 'finished') return { key: 'done', label: '경기 종료', cls: 'bg-white/5 text-white/50 border-white/10' };
  const left = m.maxPlayers - m.participants.length;
  if (left <= 0) return { key: 'full', label: '모집 마감', cls: 'bg-white/5 text-white/50 border-white/15' };
  if (left <= 2) return { key: 'hot', label: '🔥 마감 임박', cls: 'bg-brand/15 text-brand border-brand/40' };
  return { key: 'open', label: '모집중', cls: 'bg-neon/10 text-neon border-neon/30' };
}

function DemoGuide() {
  const { state, openPin, setTab, mode } = useStore();
  const [open, setOpen] = useState(true);
  const me = state.users[state.meId];
  const applied = state.matches.some((m) => m.participants.includes(state.meId));
  const played = me.totals.gp > 0;
  const viewed = played && state.seenMatchId && me.games[0] && state.seenMatchId === me.games[0].matchId;
  const steps = [
    { t: '온보딩 & 초기 레이팅 부여', done: true },
    { t: '오픈 매치 참가 신청', done: applied },
    { t: '직원 모드 → 팀 배정 · 터치 스탯 입력 · 기록 전송', done: played },
    { t: '마이페이지에서 티어 · 레이더 · 모멘텀 확인', done: viewed },
  ];
  const cur = steps.findIndex((s) => !s.done);
  return (
    <Card className="overflow-hidden">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-4 py-3 text-left">
        <Icon name="Sparkles" size={16} className="text-neon" />
        <span className="text-sm font-extrabold">전체 파이프라인 체험 가이드</span>
        <span className="ml-auto text-xs font-bold text-white/40">{steps.filter((s) => s.done).length}/4</span>
        <Icon name="ChevronDown" size={16} className={`text-white/40 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-white/5 px-4 pb-4 pt-3">
          <ol className="space-y-2">
            {steps.map((s, i) => (
              <li key={i} className={`flex items-center gap-2.5 text-xs ${s.done ? 'text-white/40' : i === cur ? 'font-bold text-white' : 'text-white/50'}`}>
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${s.done ? 'bg-neon text-black' : i === cur ? 'bg-brand text-black' : 'bg-white/10'}`}>
                  {s.done ? <Icon name="Check" size={12} strokeWidth={3.5} /> : i + 1}
                </span>
                <span className={s.done ? 'line-through' : ''}>{s.t}</span>
              </li>
            ))}
          </ol>
          {cur === 1 && <p className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-[11px] text-white/60">👇 아래 매치 중 하나에 <b className="text-brand">[참가 신청]</b>을 눌러보세요. (세종 금요 매치 추천)</p>}
          {cur === 2 && (
            <button onClick={openPin} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-brand/15 px-3 py-2.5 text-xs font-extrabold text-brand hover:bg-brand/25">
              <Icon name="ShieldCheck" size={14} /> 직원 모드로 전환하기 (PIN 1234)
            </button>
          )}
          {cur === 3 && (
            <button onClick={() => setTab('my')} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-neon/15 px-3 py-2.5 text-xs font-extrabold text-neon hover:bg-neon/25">
              <Icon name="ChartLine" size={14} /> 내 대시보드에서 결과 확인하기
            </button>
          )}
          {cur === -1 && <p className="mt-3 text-[11px] font-bold text-neon">🎉 전체 파이프라인 체험 완료! 다른 매치에서도 반복해보세요.</p>}
        </div>
      )}
    </Card>
  );
}

function MatchCard({ m, compact = false }) {
  const { state, dispatch, toast, mode } = useStore();
  const joined = m.participants.includes(state.meId);
  const st = matchStatus(m);
  const left = m.maxPlayers - m.participants.length;
  const pct = Math.min(100, (m.participants.length / m.maxPlayers) * 100);
  const d = new Date(m.datetime);
  const fmtInfo = FORMATS[m.format] || FORMATS['5vs5 풀코트'];

  const apply = () => { dispatch({ type: 'APPLY', matchId: m.id }); vibrate(); toast('참가 신청 완료! 경기 당일 매니저가 팀을 배정합니다 🏀', 'success'); };
  const cancel = () => { dispatch({ type: 'CANCEL', matchId: m.id }); toast('참가 신청이 취소되었습니다'); };

  let action;
  if (m.status === 'live') action = <Btn variant="ghost" disabled className="w-full"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> 경기 진행 중 · 매니저 기록 중</Btn>;
  else if (m.status === 'finished') action = <Btn variant="ghost" disabled className="w-full">경기 종료 · 공식 기록 반영 완료</Btn>;
  else if (joined) action = <Btn variant="ghost" className="w-full" onClick={cancel}><Icon name="X" size={15} /> 신청 취소</Btn>;
  else if (left <= 0) action = <Btn variant="ghost" disabled className="w-full">모집 마감</Btn>;
  else action = <Btn className="w-full" onClick={apply}><Icon name="UserPlus" size={16} /> 참가 신청 · {fmtWon(m.fee)}</Btn>;

  return (
    <Card className={`relative overflow-hidden p-4 transition ${joined ? '!border-neon/40 shadow-[0_0_30px_-12px_rgba(0,255,102,.5)]' : ''}`}>
      {joined && m.status !== 'finished' && <div className="absolute right-0 top-0 rounded-bl-xl bg-neon px-2.5 py-1 text-[10px] font-black text-black">✓ 참가 확정</div>}
      <div className="flex gap-3">
        <div className="w-14 shrink-0 rounded-xl border border-white/5 bg-ink py-2 text-center">
          <div className="text-[10px] font-bold text-white/40">{d.getMonth() + 1}월</div>
          <div className="font-bebas text-3xl leading-none">{d.getDate()}</div>
          <div className={`text-[10px] font-extrabold ${d.getDay() === 0 ? 'text-red-400' : d.getDay() === 6 ? 'text-sky-400' : 'text-brand'}`}>{DOW[d.getDay()]}요일</div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${st.cls}`}>{st.label}</span>
            <span className="text-[11px] font-bold text-white/60"><Icon name="Clock" size={11} className="mr-0.5 inline -translate-y-px" />{fmtTime(m.datetime)}</span>
          </div>
          <h3 className="truncate pr-12 font-extrabold">{m.title}</h3>
          <div className="mt-1 flex items-center gap-1 text-xs text-white/55"><Icon name="MapPin" size={12} className="text-brand" /><span className="truncate">{m.court}</span></div>
        </div>
      </div>

      {!compact && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            ['Users', '매치 포맷', `${m.format}`, `교체 포함 최대 ${m.maxPlayers}명`],
            ['Award', '권장 티어', m.recTier, `${fmtInfo.onCourt}인 출전`],
            ['BadgeCheck', '담당 매니저', m.manager.replace(' 매니저', ''), '공식 기록원'],
          ].map(([ic, k, v, s]) => (
            <div key={k} className="rounded-xl bg-ink/70 px-2.5 py-2">
              <div className="flex items-center gap-1 text-[10px] font-bold text-white/35"><Icon name={ic} size={10} />{k}</div>
              <div className="mt-0.5 truncate text-[12px] font-bold">{v}</div>
              <div className="truncate text-[10px] text-white/35">{s}</div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-bold">
            <span className={left <= 2 && m.status === 'open' ? 'text-brand' : 'text-white'}>{m.participants.length}</span>
            <span className="text-white/40">/{m.maxPlayers}명</span>
            {m.status === 'open' && left > 0 && left <= 2 && <span className="ml-1.5 font-extrabold text-brand">마감 임박! {left}자리 남음</span>}
            {m.status === 'open' && left > 2 && <span className="ml-1.5 text-white/40">{left}자리 남음</span>}
          </span>
          <div className="flex -space-x-2">
            {m.participants.slice(0, 6).map((id) => <div key={id} className="rounded-full ring-2 ring-panel"><Avatar user={state.users[id]} size={22} /></div>)}
            {m.participants.length > 6 && <div className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-panel2 text-[9px] font-bold ring-2 ring-panel">+{m.participants.length - 6}</div>}
          </div>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
          <div className={`h-full rounded-full transition-all duration-700 ${left <= 2 ? 'bg-brand shadow-[0_0_10px_#FF5500]' : 'bg-neon'}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
      {mode === 'user' && <div className="mt-3">{action}</div>}
    </Card>
  );
}

function LobbyPage() {
  const { state } = useStore();
  const me = state.users[state.meId];
  const [filter, setFilter] = useState('all');
  const filters = [['all', '전체'], ['open', '모집중'], ['hot', '마감 임박'], ['region', '내 지역']];
  const list = state.matches
    .filter((m) => m.status !== 'finished')
    .filter((m) => {
      const left = m.maxPlayers - m.participants.length;
      if (filter === 'open') return m.status === 'open' && left > 0;
      if (filter === 'hot') return m.status === 'open' && left > 0 && left <= 2;
      if (filter === 'region') return m.region === me.city;
      return true;
    })
    .sort((a, b) => a.datetime - b.datetime);
  const t = getTier(me.rating);

  return (
    <div className="space-y-4">
      <Card className="relative overflow-hidden p-4">
        <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full blur-3xl" style={{ background: `${t.color}33` }} />
        <div className="relative flex items-center gap-3">
          <TierEmblem rating={me.rating} size={54} />
          <div className="min-w-0 flex-1">
            <div className="text-xs text-white/45">오늘도 코트로, <b className="text-white">{me.nickname}</b>님 👋</div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="font-bebas text-3xl leading-none">{me.rating}<span className="ml-1 text-base text-white/40">PT</span></span>
              <TierChip rating={me.rating} />
              {me.lastDelta !== 0 && <DeltaChip delta={me.lastDelta} />}
            </div>
            <div className="mt-0.5 text-[11px] text-white/40"><Icon name="MapPin" size={10} className="inline" /> {me.city} {me.district} · {POSITIONS[me.position].name}</div>
          </div>
        </div>
      </Card>

      <DemoGuide />

      <div>
        <SectionTitle icon="Flame" title="오픈 소셜 매치" sub="모든 매치는 가비지타임 공식 매니저가 개설 · 운영 · 기록합니다" />
        <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
          {filters.map(([id, l]) => (
            <button key={id} onClick={() => setFilter(id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition ${filter === id ? 'bg-white text-black' : 'border border-white/10 bg-white/5 text-white/60 hover:text-white'}`}>{l}</button>
          ))}
        </div>
        <div className="space-y-3">
          {list.length === 0 && <Card className="py-12 text-center text-sm text-white/40">조건에 맞는 매치가 없어요</Card>}
          {list.map((m) => <MatchCard key={m.id} m={m} />)}
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * 11. USER: MY MATCHES / RANKING
 * ===================================================================== */
function MyMatchesPage() {
  const { state, setTab } = useStore();
  const me = state.users[state.meId];
  const upcoming = state.matches.filter((m) => m.status !== 'finished' && m.participants.includes(state.meId)).sort((a, b) => a.datetime - b.datetime);
  const [view, setView] = useState(null);
  const viewMatch = state.matches.find((m) => m.id === view);
  return (
    <div className="space-y-6">
      <div>
        <SectionTitle icon="Ticket" title="예정된 매치" sub="신청한 매치는 경기 당일 매니저가 팀을 배정합니다" />
        <div className="space-y-3">
          {upcoming.length === 0 && (
            <Card className="flex flex-col items-center gap-3 py-10 text-center">
              <Icon name="CalendarX2" size={30} className="text-white/25" />
              <div className="text-sm text-white/45">신청한 매치가 없어요</div>
              <Btn variant="outline" onClick={() => setTab('lobby')} className="py-2">매치 둘러보기</Btn>
            </Card>
          )}
          {upcoming.map((m) => <MatchCard key={m.id} m={m} compact />)}
        </div>
      </div>
      <div>
        <SectionTitle icon="History" title="완료된 공식 경기" sub="매니저가 기록하고 알고리즘이 산출한 공식 결과" />
        <div className="space-y-2">
          {me.games.length === 0 && <Card className="py-8 text-center text-sm text-white/40">아직 완료된 경기가 없어요</Card>}
          {me.games.map((g) => <GameRow key={g.matchId} g={g} onClick={() => setView(g.matchId)} />)}
        </div>
      </div>
      <Modal open={!!viewMatch} onClose={() => setView(null)} wide title="공식 경기 결과">
        {viewMatch && viewMatch.result && <ResultBody match={viewMatch} />}
      </Modal>
    </div>
  );
}

function GameRow({ g, onClick }) {
  const rc = g.result === 'W' ? 'bg-neon text-black' : g.result === 'L' ? 'bg-red-500 text-white' : 'bg-white/20 text-white';
  const my = g.team === 'A' ? g.score.A : g.score.B, op = g.team === 'A' ? g.score.B : g.score.A;
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-2xl border border-white/[.06] bg-panel p-3 text-left transition hover:border-white/15">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bebas text-2xl ${rc}`}>{g.result}</div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-bold">{g.title}</div>
        <div className="text-[11px] text-white/40">{fmtShort(g.date)} · {my}:{op} · ABEi {g.abei.toFixed(1)} · 가중치 ×{g.weight.toFixed(2)}</div>
      </div>
      <DeltaChip delta={g.delta} />
    </button>
  );
}

function RankingPage() {
  const { state } = useStore();
  const [posF, setPosF] = useState('ALL');
  const all = Object.values(state.users).sort((a, b) => b.rating - a.rating);
  const list = all.filter((u) => posF === 'ALL' || u.position === posF);
  const top3 = list.slice(0, 3);
  const myRank = all.findIndex((u) => u.id === state.meId) + 1;
  const me = state.users[state.meId];
  const podium = [top3[1], top3[0], top3[2]];
  return (
    <div className="space-y-4">
      <SectionTitle icon="Trophy" title="시즌 레이팅 랭킹" sub="ABEi 기여도 가중치 기반 다이내믹 레이팅" />
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {[['ALL', '전체'], ['G', '가드'], ['F', '포워드'], ['C', '센터']].map(([id, l]) => (
          <button key={id} onClick={() => setPosF(id)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold ${posF === id ? 'bg-white text-black' : 'border border-white/10 bg-white/5 text-white/60'}`}>{l}</button>
        ))}
      </div>
      <Card className="flex items-end justify-center gap-3 px-3 pb-4 pt-6">
        {podium.map((u, i) => u && (
          <div key={u.id} className="flex w-1/3 flex-col items-center text-center">
            <div className="relative">
              {i === 1 && <Icon name="Crown" size={22} className="absolute -top-6 left-1/2 -translate-x-1/2 text-yellow-400" fill="#FACC15" />}
              <Avatar user={u} size={i === 1 ? 58 : 46} ring={u.id === state.meId} />
            </div>
            <div className="mt-2 w-full truncate text-xs font-bold">{u.nickname}</div>
            <div className="font-bebas text-lg text-brand">{u.rating}</div>
            <div className={`mt-1 flex w-full items-start justify-center rounded-t-xl bg-gradient-to-b pt-2 font-bebas text-3xl ${i === 1 ? 'h-20 from-yellow-400/30 text-yellow-300' : i === 0 ? 'h-14 from-slate-300/25 text-slate-300' : 'h-10 from-amber-700/30 text-amber-600'} to-transparent`}>
              {i === 1 ? 1 : i === 0 ? 2 : 3}
            </div>
          </div>
        ))}
      </Card>
      <Card className="divide-y divide-white/5">
        {list.map((u, i) => (
          <div key={u.id} className={`flex items-center gap-3 px-4 py-3 ${u.id === state.meId ? 'bg-neon/[.06]' : ''}`}>
            <div className={`w-6 text-center font-bebas text-xl ${i < 3 ? 'text-brand' : 'text-white/35'}`}>{i + 1}</div>
            <Avatar user={u} size={34} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 truncate text-sm font-bold">{u.nickname}{u.id === state.meId && <span className="rounded bg-neon px-1 text-[9px] font-black text-black">나</span>}</div>
              <div className="flex items-center gap-1.5 text-[10px] text-white/40"><PosChip pos={u.position} /> {u.totals.wins}승 {u.totals.losses}패{u.badges[0] && <span className="truncate">· {BADGES[u.badges[0]].label}</span>}</div>
            </div>
            <div className="text-right">
              <div className="font-bebas text-xl leading-none">{u.rating}</div>
              <TierChip rating={u.rating} className="mt-0.5" />
            </div>
          </div>
        ))}
      </Card>
      {me && (
        <div className="sticky bottom-20 z-10">
          <div className="flex items-center gap-3 rounded-2xl border border-neon/30 bg-[#0f1f15]/95 px-4 py-3 backdrop-blur">
            <span className="text-xs font-bold text-white/50">내 순위</span>
            <span className="font-bebas text-2xl text-neon">#{myRank}</span>
            <span className="text-xs text-white/40">/ {all.length}명</span>
            <span className="ml-auto font-bebas text-xl">{me.rating} PT</span>
            <TierChip rating={me.rating} />
          </div>
        </div>
      )}
    </div>
  );
}

/* =====================================================================
 * 12. USER: MY PAGE (Dashboard & Data Visualization)
 * ===================================================================== */
function MyPage() {
  const { state, dispatch, toast } = useStore();
  const me = state.users[state.meId];
  const t = getTier(me.rating);
  const nt = getNextTier(me.rating);
  const progress = nt ? ((me.rating - t.min) / (nt.min - t.min)) * 100 : 100;
  const radar = radarScores(me.totals);
  const latest = me.games[0];
  const reveal = state.reveal && latest && state.reveal.matchId === latest.matchId;
  const tierUp = reveal && tierIndex(getTier(latest.after).id) > tierIndex(getTier(latest.before).id);
  const g = Math.max(1, me.totals.gp);

  const platformAvg = useMemo(() => {
    const ps = Object.values(state.users).filter((u) => u.totals.gp > 0).map((u) => radarScores(u.totals));
    if (!ps.length) return null;
    return RADAR_AXES.map((_, i) => Math.round(ps.reduce((s, r) => s + r[i], 0) / ps.length));
  }, [state.users]);

  useEffect(() => { if (latest) dispatch({ type: 'SEEN', matchId: latest.matchId }); }, [latest && latest.matchId]);

  return (
    <div className="space-y-4">
      {reveal && (
        <div className="pop-in relative overflow-hidden rounded-2xl border border-neon/40 bg-gradient-to-br from-neon/15 via-panel to-panel p-4 shadow-[0_0_40px_-12px_rgba(0,255,102,.6)]">
          <div className="shine pointer-events-none absolute inset-0" />
          <div className="relative flex items-start gap-3">
            <div className="text-3xl">{tierUp ? '🚀' : latest.result === 'W' ? '🏆' : latest.result === 'L' ? '🛡️' : '🤝'}</div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-extrabold tracking-wider text-neon">NEW · 공식 기록 실시간 반영</div>
              <div className="mt-0.5 font-extrabold">
                {tierUp ? `티어 승급! ${getTier(latest.before).name} → ${getTier(latest.after).name}` : latest.result === 'W' ? '승리! 레이팅이 상승했어요' : latest.result === 'L' ? '패배했지만 개인 기여도로 하락폭을 방어했어요' : '무승부 경기'}
              </div>
              <div className="mt-1 text-xs text-white/55">{latest.title} · ABEi <b className="text-white">{latest.abei.toFixed(1)}</b> (팀 평균 {latest.teamAvg.toFixed(1)}) → 가중치 <b className="text-brand">×{latest.weight.toFixed(2)}</b></div>
            </div>
            <button onClick={() => dispatch({ type: 'CLEAR_REVEAL' })} className="rounded-full p-1 text-white/40 hover:bg-white/10"><Icon name="X" size={16} /></button>
          </div>
        </div>
      )}

      {/* Profile card */}
      <Card className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-28" style={{ background: `linear-gradient(135deg, ${t.color}40, transparent 70%)` }} />
        <div className="absolute -right-4 top-2 font-bebas text-[110px] leading-none opacity-[.06]">{POSITIONS[me.position].id}</div>
        <div className="relative p-5">
          <div className="flex items-start gap-4">
            <div className={reveal && tierUp ? 'pop-in' : ''}><TierEmblem rating={me.rating} size={88} glow /></div>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex items-center gap-2"><h2 className="truncate text-xl font-extrabold">{me.nickname}</h2><PosChip pos={me.position} /></div>
              <div className="mt-0.5 text-xs text-white/45">{me.height}cm · {me.weight}kg · {me.city} {me.district}</div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-sm font-extrabold" style={{ color: t.color }}>{t.name} 티어</span>
                <span className="text-[10px] text-white/35">신뢰도 σ {me.sigma.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <div className="text-[10px] font-bold tracking-widest text-white/40">RATING</div>
              <div className={`font-bebas text-6xl leading-none ${reveal ? 'text-glow-orange' : ''}`}>{me.rating}<span className="ml-1 text-xl text-white/40">PT</span></div>
            </div>
            <div className="pb-1 text-right">
              <div className="mb-1 text-[10px] text-white/40">직전 경기 대비</div>
              <DeltaChip delta={me.lastDelta} size="lg" />
            </div>
          </div>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-[10px] font-bold text-white/40">
              <span style={{ color: t.color }}>{t.en}</span>
              <span>{nt ? `${nt.name}까지 ${nt.min - me.rating} PT` : '최고 티어 달성'}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/5">
              <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${progress}%`, background: `linear-gradient(90deg, ${t.color}, ${nt ? nt.color : t.color})`, boxShadow: `0 0 12px ${t.color}` }} />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {me.badges.length === 0 && <span className="rounded-full border border-dashed border-white/15 px-3 py-1 text-[11px] text-white/35">공식 경기를 치르면 플레이 스타일 칭호가 부여됩니다</span>}
            {me.badges.map((b) => (
              <span key={b} className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${reveal ? 'pop-in' : ''}`} style={{ color: BADGES[b].color, background: `${BADGES[b].color}18`, border: `1px solid ${BADGES[b].color}55` }}>
                {BADGES[b].label}
              </span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-4 divide-x divide-white/5 border-t border-white/5 text-center">
          {[
            ['경기', me.totals.gp],
            ['승-패', `${me.totals.wins}-${me.totals.losses}`],
            ['승률', me.totals.gp ? `${Math.round((me.totals.wins / me.totals.gp) * 100)}%` : '-'],
            ['평균 ABEi', me.totals.gp ? (me.totals.abei / g).toFixed(1) : '-'],
          ].map(([k, v]) => (
            <div key={k} className="py-3"><div className="font-bebas text-2xl leading-none">{v}</div><div className="mt-1 text-[10px] text-white/40">{k}</div></div>
          ))}
        </div>
      </Card>

      {/* Radar */}
      <Card className="p-4">
        <SectionTitle icon="Hexagon" title="플레이 스타일 분석" sub="누적 스탯 기반 6축 정규화 (0~100)" />
        <div className="relative">
          <RadarChart values={radar} compare={platformAvg} />
          {me.totals.gp === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="rounded-xl bg-ink/90 px-4 py-2 text-xs text-white/50">첫 공식 경기 후 분석이 시작됩니다</div>
            </div>
          )}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {RADAR_AXES.map((ax, i) => (
            <div key={ax} className="rounded-lg bg-ink/70 py-1.5 text-center">
              <div className="font-bebas text-xl leading-none text-brand">{radar[i]}</div>
              <div className="text-[9px] text-white/40">{ax}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Momentum */}
      <Card className="p-4">
        <SectionTitle icon="TrendingUp" title="레이팅 모멘텀" sub="최근 10경기 레이팅 변동 추이"
          right={<span className="rounded-md bg-white/5 px-2 py-1 text-[10px] font-bold text-white/50">{me.history.length - 1}경기</span>} />
        <MomentumChart history={me.history} />
      </Card>

      {/* Latest report */}
      {latest && (
        <Card className="p-4">
          <SectionTitle icon="FileChartColumn" title="최근 경기 알고리즘 리포트" sub={`${latest.title} · ${fmtShort(latest.date)}`} />
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-7">
            {STAT_KEYS.map((k) => (
              <div key={k} className={`rounded-lg py-2 text-center ${k === 'tov' || k === 'pf' ? 'bg-red-500/[.07]' : k === 'pts' ? 'bg-brand/10' : 'bg-neon/[.06]'} ${k === 'pf' ? 'hidden sm:block' : ''}`}>
                <div className="font-bebas text-2xl leading-none">{latest.stats[k]}</div>
                <div className="text-[9px] font-bold text-white/40">{STAT_LABEL[k]}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-2 rounded-xl bg-ink/70 p-3 font-mono text-[11px] leading-relaxed text-white/60">
            <div><span className="text-white/35">① ABEi</span> = {latest.stats.pts} + 1.5×{latest.stats.reb} + 2×{latest.stats.ast} + 2×{latest.stats.stl} + 2×{latest.stats.blk} − 2×{latest.stats.tov} − {latest.stats.pf} = <b className="text-white">{latest.abei.toFixed(1)}</b></div>
            <div><span className="text-white/35">② 팀 평균</span> = Σ ABEi ÷ {latest.teamSize}명 = <b className="text-white">{latest.teamAvg.toFixed(2)}</b></div>
            <div><span className="text-white/35">③ weight</span> = clip({latest.abei.toFixed(1)} ÷ {latest.teamAvg.toFixed(2)}, 0.5, 1.5) = <b className="text-brand">{latest.weight.toFixed(2)}</b></div>
            <div><span className="text-white/35">④ Δ</span> = {latest.result === 'W' ? `+25 × ${latest.weight.toFixed(2)}` : latest.result === 'L' ? `−20 ÷ ${latest.weight.toFixed(2)}` : `(${latest.weight.toFixed(2)} − 1) × 10`} = <b className={latest.delta >= 0 ? 'text-neon' : 'text-red-400'}>{signed(latest.delta)} PT</b> <span className="text-white/35">({latest.before} → {latest.after})</span></div>
          </div>
        </Card>
      )}

      {/* Badge guide */}
      <Card className="p-4">
        <SectionTitle icon="Medal" title="칭호 도감" sub="누적 스탯 분포 분석으로 자동 부여 · 갱신" />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {Object.entries(BADGES).map(([id, b]) => {
            const own = me.badges.includes(id);
            return (
              <div key={id} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${own ? '' : 'border-white/5 opacity-45'}`} style={own ? { borderColor: `${b.color}55`, background: `${b.color}0F` } : {}}>
                <span className="text-xl">{b.label.split(' ')[0]}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold" style={own ? { color: b.color } : {}}>{b.label.split(' ').slice(1).join(' ')}</div>
                  <div className="text-[10px] text-white/40">{b.desc}</div>
                </div>
                {own ? <Icon name="CircleCheck" size={16} style={{ color: b.color }} /> : <Icon name="Lock" size={14} className="text-white/30" />}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2 pb-2">
        <Btn variant="ghost" onClick={() => { dispatch({ type: 'LOGOUT' }); toast('로그아웃 되었습니다'); }}><Icon name="LogOut" size={15} /> 로그아웃</Btn>
        <Btn variant="danger" onClick={() => { if (confirm('모든 데모 데이터(프로필·매치·기록)를 초기화할까요?')) { dispatch({ type: 'RESET' }); toast('데모 데이터가 초기화되었습니다'); } }}><Icon name="RotateCcw" size={15} /> 데이터 초기화</Btn>
      </div>
    </div>
  );
}

/* =====================================================================
 * 13. ADMIN: MATCH CONSOLE
 * ===================================================================== */
function AdminGuard({ children }) {
  const { mode, openPin } = useStore();
  if (mode !== 'admin') {
    return (
      <Card className="flex flex-col items-center gap-3 py-16 text-center">
        <Icon name="Lock" size={34} className="text-red-400" />
        <div className="font-extrabold">접근 권한이 없습니다</div>
        <div className="text-xs text-white/45">직원(Admin) 인증 후 이용할 수 있습니다.</div>
        <Btn onClick={openPin} className="py-2">PIN 인증</Btn>
      </Card>
    );
  }
  return children;
}

function CreateMatchForm({ onCreated }) {
  const { dispatch, toast } = useStore();
  const today = new Date();
  const iso = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
  const [f, setF] = useState({ title: '', date: iso, time: '20:00', courtIdx: 0, customCourt: '', city: COURTS[0].city, format: '5vs5 풀코트', maxPlayers: 12, recTier: REC_TIERS[0], manager: MANAGERS[0], fee: 10000 });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const fm = FORMATS[f.format];
  const custom = f.courtIdx === -1;
  const submit = (e) => {
    e.preventDefault();
    const court = custom ? f.customCourt.trim() : COURTS[f.courtIdx].name;
    if (!court) return toast('코트 장소를 입력해주세요', 'error');
    const datetime = new Date(`${f.date}T${f.time}:00`).getTime();
    if (isNaN(datetime)) return toast('일시를 확인해주세요', 'error');
    const title = f.title.trim() || `[${f.city.replace(/(특별자치시|특별시|광역시|도)$/, '')}] ${DOW[new Date(datetime).getDay()]}요 ${f.format.split(' ')[0]} 매치`;
    const match = { id: genId('m'), title, datetime, court, region: f.city, format: f.format, maxPlayers: +f.maxPlayers, recTier: f.recTier, manager: f.manager, fee: +f.fee, participants: [], status: 'open', createdAt: Date.now() };
    dispatch({ type: 'CREATE_MATCH', match });
    toast('공식 매치가 개설되어 로비에 게시되었습니다', 'admin');
    setF((p) => ({ ...p, title: '' }));
    onCreated && onCreated();
  };
  const input = 'w-full rounded-xl border border-white/10 bg-ink px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand';
  const Label = ({ children }) => <label className="mb-1 block text-[11px] font-bold text-white/45">{children}</label>;
  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <div className="col-span-2 md:col-span-4"><Label>매치명 (비우면 자동 생성)</Label><input className={input} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="예) [세종] 금요 나이트 풀코트 매치" /></div>
      <div><Label>경기 날짜</Label><input type="date" className={input} value={f.date} onChange={(e) => set('date', e.target.value)} /></div>
      <div><Label>시작 시간</Label><input type="time" className={input} value={f.time} onChange={(e) => set('time', e.target.value)} /></div>
      <div className="col-span-2"><Label>코트 장소</Label>
        <select className={input} value={f.courtIdx} onChange={(e) => { const i = +e.target.value; setF((p) => ({ ...p, courtIdx: i, city: i >= 0 ? COURTS[i].city : p.city })); }}>
          {COURTS.map((c, i) => <option key={c.name} value={i}>{c.name}</option>)}
          <option value={-1}>+ 직접 입력</option>
        </select>
      </div>
      {custom && (
        <>
          <div className="col-span-2 md:col-span-3"><Label>코트명 직접 입력</Label><input className={input} value={f.customCourt} onChange={(e) => set('customCourt', e.target.value)} placeholder="예) OO대학교 체육관" /></div>
          <div className="col-span-2 md:col-span-1"><Label>지역</Label><select className={input} value={f.city} onChange={(e) => set('city', e.target.value)}>{Object.keys(REGIONS).map((c) => <option key={c}>{c}</option>)}</select></div>
        </>
      )}
      <div><Label>매치 포맷</Label>
        <select className={input} value={f.format} onChange={(e) => setF((p) => ({ ...p, format: e.target.value, maxPlayers: FORMATS[e.target.value].def }))}>
          {Object.keys(FORMATS).map((k) => <option key={k}>{k}</option>)}
        </select>
      </div>
      <div><Label>최대 인원 (교체 포함)</Label>
        <div className="flex items-center rounded-xl border border-white/10 bg-ink">
          <button type="button" onClick={() => set('maxPlayers', Math.max(fm.min, f.maxPlayers - 1))} className="px-3 py-2.5 text-white/60 hover:text-white"><Icon name="Minus" size={14} /></button>
          <div className="flex-1 text-center font-bebas text-xl">{f.maxPlayers}명</div>
          <button type="button" onClick={() => set('maxPlayers', Math.min(fm.max, f.maxPlayers + 1))} className="px-3 py-2.5 text-white/60 hover:text-white"><Icon name="Plus" size={14} /></button>
        </div>
      </div>
      <div><Label>권장 티어</Label><select className={input} value={f.recTier} onChange={(e) => set('recTier', e.target.value)}>{REC_TIERS.map((t) => <option key={t}>{t}</option>)}</select></div>
      <div><Label>담당 매니저</Label><select className={input} value={f.manager} onChange={(e) => set('manager', e.target.value)}>{MANAGERS.map((t) => <option key={t}>{t}</option>)}</select></div>
      <div><Label>참가비</Label><select className={input} value={f.fee} onChange={(e) => set('fee', +e.target.value)}>{[0, 5000, 8000, 10000, 12000, 15000].map((v) => <option key={v} value={v}>{v ? fmtWon(v) : '무료'}</option>)}</select></div>
      <div className="col-span-2 flex items-end md:col-span-3"><Btn type="submit" className="w-full"><Icon name="CalendarPlus" size={16} /> 공식 매치 개설 & 로비 게시</Btn></div>
    </form>
  );
}

function autoBalance(ids, users, meId) {
  const sorted = [...ids].sort((a, b) => (users[b]?.rating || 0) - (users[a]?.rating || 0));
  const A = [], B = [];
  sorted.forEach((id, i) => { const r = i % 4; (r === 0 || r === 3 ? A : B).push(id); });
  return { A, B };
}

function TeamAssignModal({ match, onClose, onStarted }) {
  const { state, dispatch, toast } = useStore();
  const [teams, setTeams] = useState(() => autoBalance(match.participants, state.users));
  useEffect(() => { setTeams(autoBalance(match.participants, state.users)); }, [match.participants.length]);
  const N = (FORMATS[match.format] || FORMATS['5vs5 풀코트']).onCourt;
  const move = (id) => setTeams((t) => (t.A.includes(id) ? { A: t.A.filter((x) => x !== id), B: [...t.B, id] } : { B: t.B.filter((x) => x !== id), A: [...t.A, id] }));
  const avg = (ids) => (ids.length ? Math.round(ids.reduce((s, id) => s + state.users[id].rating, 0) / ids.length) : 0);
  const valid = teams.A.length >= N && teams.B.length >= N;
  const start = () => {
    const pickStarters = (ids) => [...ids].sort((a, b) => (a === state.meId ? -1 : b === state.meId ? 1 : state.users[b].rating - state.users[a].rating)).slice(0, N);
    dispatch({ type: 'START_GAME', matchId: match.id, teams, starters: { A: pickStarters(teams.A), B: pickStarters(teams.B) } });
    toast('경기 시작! 실시간 터치 스탯 패드가 활성화되었습니다', 'admin');
    onStarted(match.id);
  };
  const Col = ({ team }) => {
    const ids = teams[team];
    const color = team === 'A' ? '#FF5500' : '#22D3EE';
    return (
      <div className="rounded-2xl border p-3" style={{ borderColor: `${color}44`, background: `${color}0A` }}>
        <div className="mb-2 flex items-center justify-between">
          <div className="font-bebas text-2xl" style={{ color }}>TEAM {team}</div>
          <div className="text-right text-[10px] text-white/45">{ids.length}명 · 평균 <b className="text-white">{avg(ids)}</b></div>
        </div>
        <div className="space-y-1.5">
          {ids.map((id) => {
            const u = state.users[id];
            return (
              <button key={id} onClick={() => move(id)} className="flex w-full items-center gap-2 rounded-xl bg-ink/70 px-2.5 py-2 text-left transition hover:bg-ink">
                <Avatar user={u} size={26} ring={id === state.meId} />
                <span className="min-w-0 flex-1 truncate text-xs font-bold">{u.nickname}{id === state.meId && <span className="ml-1 text-neon">(나)</span>}</span>
                <span className="font-bebas text-sm text-white/60">{u.rating}</span>
                <Icon name={team === 'A' ? 'ChevronRight' : 'ChevronLeft'} size={14} className="text-white/30" />
              </button>
            );
          })}
        </div>
      </div>
    );
  };
  return (
    <Modal open onClose={onClose} wide title="팀 배정 & 경기 시작">
      <div className="p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-white/50">
          <Icon name="Scale" size={14} className="text-neon" /> 레이팅 기반 스네이크 드래프트로 자동 밸런싱 · 선수를 탭하면 반대 팀으로 이동
        </div>
        <div className="grid grid-cols-2 gap-3"><Col team="A" /><Col team="B" /></div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn variant="ghost" className="py-2.5" onClick={() => setTeams(autoBalance(match.participants, state.users))}><Icon name="Shuffle" size={15} /> 자동 밸런싱</Btn>
          {match.participants.length < match.maxPlayers && (
            <Btn variant="ghost" className="py-2.5" onClick={() => dispatch({ type: 'FILL_BOTS', matchId: match.id })}><Icon name="UserPlus" size={15} /> 남은 자리 게스트로 채우기</Btn>
          )}
          <Btn variant="neon" className="flex-1 py-2.5" disabled={!valid} onClick={start}><Icon name="Play" size={15} fill="#000" /> 경기 시작 · 스탯 패드 열기</Btn>
        </div>
        {!valid && <p className="mt-2 text-[11px] font-bold text-brand">⚠ 팀당 최소 {N}명이 필요합니다 ({match.format}). 게스트로 채우거나 신청 인원을 늘려주세요.</p>}
        <p className="mt-2 text-[11px] text-white/35">선발 {N}명은 레이팅 순으로 자동 지정되며 (참가 신청한 '나'는 우선 선발), 나머지는 벤치 멤버로 교체 투입할 수 있습니다.</p>
      </div>
    </Modal>
  );
}

function ConsolePage({ goStatPad }) {
  const { state, dispatch, toast } = useStore();
  const [assign, setAssign] = useState(null);
  const [showForm, setShowForm] = useState(true);
  const [view, setView] = useState(null);
  const list = [...state.matches].sort((a, b) => {
    const o = { live: 0, open: 1, finished: 2 };
    return o[a.status] - o[b.status] || a.datetime - b.datetime;
  });
  const assignMatch = state.matches.find((m) => m.id === assign);
  const viewMatch = state.matches.find((m) => m.id === view);
  const stats = [
    ['모집중 매치', state.matches.filter((m) => m.status === 'open').length, 'CalendarClock', '#00FF66'],
    ['진행중 LIVE', state.matches.filter((m) => m.status === 'live').length, 'Radio', '#EF4444'],
    ['완료 경기', state.matches.filter((m) => m.status === 'finished').length, 'CircleCheck', '#38BDF8'],
    ['등록 선수', Object.keys(state.users).length, 'Users', '#FF5500'],
  ];
  return (
    <AdminGuard>
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map(([k, v, ic, c]) => (
            <Card key={k} className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: `${c}1A`, color: c }}><Icon name={ic} size={20} /></div>
              <div><div className="font-bebas text-3xl leading-none">{v}</div><div className="text-[11px] text-white/45">{k}</div></div>
            </Card>
          ))}
        </div>

        <Card className="p-4">
          <button onClick={() => setShowForm(!showForm)} className="flex w-full items-center justify-between">
            <div className="flex items-center gap-2 font-extrabold"><Icon name="CalendarPlus" size={18} className="text-brand" /> 공식 매치 개설</div>
            <Icon name="ChevronDown" size={18} className={`text-white/40 transition ${showForm ? 'rotate-180' : ''}`} />
          </button>
          {showForm && <div className="mt-4"><CreateMatchForm /></div>}
        </Card>

        <div>
          <SectionTitle icon="ClipboardList" title="매치 운영 현황" sub="신청 인원 확인 → 팀 배정 → 경기 시작 → 스탯 패드 기록 → 전송" />
          <div className="grid gap-3 md:grid-cols-2">
            {list.map((m) => {
              const st = matchStatus(m);
              const fm = FORMATS[m.format] || FORMATS['5vs5 풀코트'];
              const meIn = m.participants.includes(state.meId);
              return (
                <Card key={m.id} className={`p-4 ${m.status === 'live' ? '!border-red-500/40' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="mb-1 flex flex-wrap items-center gap-1.5">
                        <span className={`rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${st.cls}`}>{st.label}</span>
                        {meIn && <span className="rounded bg-neon/15 px-1.5 py-0.5 text-[10px] font-extrabold text-neon">내 캐릭터 참가</span>}
                      </div>
                      <div className="truncate font-extrabold">{m.title}</div>
                      <div className="mt-0.5 text-[11px] text-white/45">{fmtDateFull(m.datetime)} · {m.court}</div>
                      <div className="text-[11px] text-white/45">{m.format} · {m.manager} · {m.participants.length}/{m.maxPlayers}명</div>
                    </div>
                    {m.status === 'open' && (
                      <button onClick={() => { if (confirm('이 매치를 삭제할까요?')) { dispatch({ type: 'DELETE_MATCH', matchId: m.id }); toast('매치가 삭제되었습니다', 'admin'); } }} className="rounded-lg p-1.5 text-white/30 hover:bg-red-500/10 hover:text-red-400"><Icon name="Trash2" size={15} /></button>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {m.status === 'open' && (
                      <>
                        {m.participants.length < m.maxPlayers && (
                          <Btn variant="ghost" className="px-3 py-2 text-xs" onClick={() => { dispatch({ type: 'FILL_BOTS', matchId: m.id }); toast('게스트 선수로 남은 자리를 채웠습니다', 'admin'); }}><Icon name="UserPlus" size={14} /> 게스트 채우기</Btn>
                        )}
                        <Btn className="flex-1 px-3 py-2 text-xs" disabled={m.participants.length < fm.onCourt * 2} onClick={() => setAssign(m.id)}><Icon name="Swords" size={14} /> 팀 배정 & 경기 시작</Btn>
                      </>
                    )}
                    {m.status === 'live' && <Btn variant="neon" className="flex-1 px-3 py-2 text-xs" onClick={() => goStatPad(m.id)}><Icon name="Gauge" size={14} /> 스탯 패드로 이동</Btn>}
                    {m.status === 'finished' && <Btn variant="ghost" className="flex-1 px-3 py-2 text-xs" onClick={() => setView(m.id)}><Icon name="FileChartColumn" size={14} /> 공식 결과 보기 ({m.result.scoreA}:{m.result.scoreB})</Btn>}
                  </div>
                  {m.status === 'open' && m.participants.length < fm.onCourt * 2 && <div className="mt-2 text-[10px] text-white/35">경기 시작에는 최소 {fm.onCourt * 2}명이 필요합니다</div>}
                </Card>
              );
            })}
          </div>
        </div>
      </div>
      {assignMatch && assignMatch.status === 'open' && <TeamAssignModal match={assignMatch} onClose={() => setAssign(null)} onStarted={(id) => { setAssign(null); goStatPad(id); }} />}
      <Modal open={!!viewMatch} onClose={() => setView(null)} wide title="공식 경기 결과">{viewMatch && viewMatch.result && <ResultBody match={viewMatch} />}</Modal>
    </AdminGuard>
  );
}

/* =====================================================================
 * 14. ADMIN: REAL-TIME TOUCH STAT PAD
 * ===================================================================== */
const PAD = [
  { key: 'pts', amount: 1, label: '+1', kind: 'pts' },
  { key: 'pts', amount: 2, label: '+2', kind: 'pts' },
  { key: 'pts', amount: 3, label: '+3', kind: 'pts' },
  { key: 'ast', amount: 1, label: 'AST', kind: 'pos' },
  { key: 'reb', amount: 1, label: 'REB', kind: 'pos' },
  { key: 'stl', amount: 1, label: 'STL', kind: 'pos' },
  { key: 'blk', amount: 1, label: 'BLK', kind: 'pos' },
  { key: 'tov', amount: 1, label: 'TOV', kind: 'neg' },
  { key: 'pf', amount: 1, label: 'PF', kind: 'neg' },
];
const PAD_CLS = {
  pts: 'bg-brand text-black shadow-[0_0_16px_-4px_rgba(255,85,0,.8)] hover:brightness-110',
  pos: 'bg-neon/10 text-neon border border-neon/40 hover:bg-neon/20',
  neg: 'bg-red-500/10 text-red-400 border border-red-500/40 hover:bg-red-500/20',
};

function PlayerPadCard({ user, stats, jersey, team, onStat, onSubClick, subMode, canSub, isMe }) {
  const [fx, setFx] = useState([]);
  const pf = stats.pf;
  const trouble = pf >= 4;
  const fouledOut = pf >= 5;
  const abei = calcABEi(stats);
  const color = team === 'A' ? '#FF5500' : '#22D3EE';
  const press = (b) => {
    onStat(user.id, b.key, b.amount, b.label);
    vibrate(b.kind === 'neg' ? 30 : 10);
    const id = Math.random();
    setFx((f) => [...f.slice(-3), { id, text: b.kind === 'pts' ? b.label : `+${b.label}`, kind: b.kind }]);
    setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), 850);
  };
  return (
    <div className={`relative rounded-2xl border p-2.5 transition ${trouble ? 'foul-alert border-red-500 bg-red-500/[.08]' : subMode ? 'border-yellow-400/70 bg-yellow-400/[.06]' : 'border-white/[.07] bg-panel'}`}>
      {fx.map((f) => (
        <span key={f.id} className={`float-up pointer-events-none absolute left-1/2 top-3 z-10 font-bebas text-3xl ${f.kind === 'pts' ? 'text-brand text-glow-orange' : f.kind === 'pos' ? 'text-neon text-glow-neon' : 'text-red-400'}`}>{f.text}</span>
      ))}
      <div className="mb-2 flex items-center gap-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-bebas text-xl text-black" style={{ background: color }}>{jersey}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-extrabold">{user.nickname}</span>
            {isMe && <span className="rounded bg-neon px-1 text-[9px] font-black text-black">나</span>}
            <span className="text-[10px] font-bold" style={{ color: POSITIONS[user.position].color }}>{user.position}</span>
          </div>
          <div className="flex flex-wrap gap-x-2 font-mono text-[10px] text-white/50">
            <span><b className="text-brand">{stats.pts}</b>P</span><span>{stats.reb}R</span><span>{stats.ast}A</span><span>{stats.stl}S</span><span>{stats.blk}B</span>
            <span className="text-red-400/80">{stats.tov}TO</span>
            <span className={trouble ? 'font-black text-red-400' : 'text-red-400/80'}>{stats.pf}PF</span>
          </div>
        </div>
        <div className="text-right">
          <div className="font-bebas text-lg leading-none text-white/80">{abei.toFixed(1)}</div>
          <div className="text-[8px] font-bold text-white/35">ABEi</div>
        </div>
        <button onClick={onSubClick} disabled={!canSub} title="교체"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition disabled:opacity-25 ${subMode ? 'border-yellow-400 bg-yellow-400 text-black' : 'border-white/10 bg-white/5 text-white/60 hover:text-white'}`}>
          <Icon name="ArrowLeftRight" size={15} />
        </button>
      </div>
      {trouble && (
        <div className="mb-2 flex items-center gap-1.5 rounded-lg bg-red-500/20 px-2 py-1 text-[11px] font-extrabold text-red-300">
          <Icon name="TriangleAlert" size={13} /> {fouledOut ? `5반칙 퇴장 — 즉시 교체 필요 (PF ${pf})` : `파울 트러블 경고 (PF ${pf}) — 교체 고려`}
        </div>
      )}
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-9">
        {PAD.map((b) => (
          <button key={b.label} onClick={() => press(b)}
            className={`stat-btn h-12 rounded-xl text-sm font-black sm:h-14 ${b.kind === 'pts' ? 'font-bebas text-2xl' : ''} ${PAD_CLS[b.kind]} ${b.key === 'pf' && trouble ? '!bg-red-500 !text-white' : ''}`}>
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function TeamPanel({ m, team, subOut, setSubOut, onStat, className = '' }) {
  const { state, dispatch, toast } = useStore();
  const live = m.live;
  const ids = live.teams[team];
  const court = live.onCourt[team];
  const bench = ids.filter((id) => !court.includes(id));
  const color = team === 'A' ? '#FF5500' : '#22D3EE';
  const score = ids.reduce((s, id) => s + live.stats[id].pts, 0);
  const fouls = ids.reduce((s, id) => s + live.stats[id].pf, 0);
  const jersey = (id) => JERSEYS[ids.indexOf(id) % JERSEYS.length];
  const subActive = subOut && subOut.team === team;
  const doSub = (inId) => {
    dispatch({ type: 'SUB', matchId: m.id, team, outId: subOut.uid, inId });
    toast(`교체: ${state.users[subOut.uid].nickname} OUT → ${state.users[inId].nickname} IN`, 'admin');
    setSubOut(null);
  };
  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between rounded-xl px-3 py-2" style={{ background: `${color}14`, border: `1px solid ${color}40` }}>
        <div className="flex items-center gap-2"><span className="font-bebas text-2xl" style={{ color }}>TEAM {team}</span><span className="text-[10px] text-white/45">{ids.length}명 엔트리</span></div>
        <div className="flex items-center gap-3 text-[11px] text-white/50"><span>팀파울 <b className={fouls >= 5 ? 'text-red-400' : 'text-white'}>{fouls}</b></span><span className="font-bebas text-2xl text-white">{score}</span></div>
      </div>
      <div className="space-y-2">
        {court.map((id) => (
          <PlayerPadCard key={id} user={state.users[id]} stats={live.stats[id]} jersey={jersey(id)} team={team} isMe={id === state.meId}
            onStat={onStat} canSub={bench.length > 0} subMode={subActive && subOut.uid === id}
            onSubClick={() => setSubOut(subActive && subOut.uid === id ? null : { team, uid: id })} />
        ))}
      </div>
      <div className={`mt-2 rounded-2xl border p-2.5 ${subActive ? 'border-yellow-400/60 bg-yellow-400/[.05]' : 'border-white/[.06] bg-panel/60'}`}>
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-white/50">
          <Icon name="Armchair" size={13} /> 벤치 ({bench.length})
          {subActive && <span className="ml-auto animate-pulse text-yellow-300">↓ 투입할 선수를 선택하세요</span>}
        </div>
        {bench.length === 0 ? <div className="py-1 text-center text-[11px] text-white/30">벤치 멤버 없음</div> : (
          <div className="grid grid-cols-2 gap-1.5">
            {bench.map((id) => {
              const u = state.users[id]; const s = live.stats[id];
              return (
                <button key={id} disabled={!subActive} onClick={() => doSub(id)}
                  className={`flex items-center gap-2 rounded-xl px-2 py-1.5 text-left transition ${subActive ? 'bg-yellow-400/15 ring-1 ring-yellow-400/60 hover:bg-yellow-400/25' : 'bg-ink/60'}`}>
                  <span className="flex h-6 w-6 items-center justify-center rounded-md font-bebas text-sm text-black" style={{ background: `${color}AA` }}>{jersey(id)}</span>
                  <span className="min-w-0 flex-1 truncate text-[11px] font-bold">{u.nickname}{id === state.meId && <span className="text-neon"> (나)</span>}</span>
                  <span className="font-mono text-[10px] text-white/40">{s.pts}P</span>
                  {subActive && <Icon name="LogIn" size={13} className="text-yellow-300" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatPadPage({ matchId, setMatchId }) {
  const { state, dispatch, toast, goDashboard } = useStore();
  const lives = state.matches.filter((m) => m.status === 'live');
  const m = lives.find((x) => x.id === matchId) || lives[0];
  const [mobileTeam, setMobileTeam] = useState('A');
  const [subOut, setSubOut] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resultId, setResultId] = useState(null);
  const [sec, setSec] = useState(600);
  const [running, setRunning] = useState(false);
  const [q, setQ] = useState(1);
  const [bump, setBump] = useState({ A: 0, B: 0 });

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => { if (sec === 0) setRunning(false); }, [sec]);
  useEffect(() => { setSubOut(null); }, [m && m.id]);

  const resultMatch = state.matches.find((x) => x.id === resultId);

  if (!m) {
    return (
      <AdminGuard>
        <Card className="flex flex-col items-center gap-3 py-16 text-center">
          <Icon name="Gauge" size={38} className="text-white/20" />
          <div className="font-extrabold">진행 중인 경기가 없습니다</div>
          <div className="text-xs text-white/45">[매치 관리]에서 팀 배정 후 경기를 시작하면 스탯 패드가 활성화됩니다.</div>
        </Card>
        <Modal open={!!resultMatch} onClose={() => setResultId(null)} wide title="🏁 공식 기록 전송 완료">
          {resultMatch && resultMatch.result && <ResultBody match={resultMatch} onDashboard={() => { setResultId(null); goDashboard(); }} />}
        </Modal>
      </AdminGuard>
    );
  }

  const live = m.live;
  const score = (t) => live.teams[t].reduce((s, id) => s + live.stats[id].pts, 0);
  const sA = score('A'), sB = score('B');
  const lastAction = live.undo[live.undo.length - 1];
  const actionLabel = (a) => {
    const p = PAD.find((b) => b.key === a.key && b.amount === a.amount) || { label: STAT_LABEL[a.key] };
    return `${state.users[a.uid].nickname} ${a.key === 'pts' ? `${p.label}점` : STAT_KO[a.key]}`;
  };
  const onStat = (uid, key, amount) => {
    dispatch({ type: 'STAT', matchId: m.id, uid, key, amount });
    if (key === 'pts') {
      const t = live.teams.A.includes(uid) ? 'A' : 'B';
      setBump((b) => ({ ...b, [t]: b[t] + 1 }));
    }
    if (key === 'pf' && live.stats[uid].pf + 1 === 4) toast(`⚠ ${state.users[uid].nickname} 파울 트러블 (4반칙)`, 'error');
    if (key === 'pf' && live.stats[uid].pf + 1 === 5) toast(`🚫 ${state.users[uid].nickname} 5반칙 퇴장! 교체가 필요합니다`, 'error');
  };
  const undo = () => {
    if (!lastAction) return;
    dispatch({ type: 'UNDO', matchId: m.id });
    toast(`입력 취소: ${actionLabel(lastAction)}`);
    vibrate(20);
  };
  const submit = () => {
    const id = m.id;
    dispatch({ type: 'SUBMIT', matchId: id });
    setConfirmOpen(false);
    setRunning(false);
    setResultId(id);
    toast('공식 기록 전송 완료 · 알고리즘 엔진이 전체 선수 레이팅을 갱신했습니다', 'success');
  };

  return (
    <AdminGuard>
      <div className="space-y-3">
        {lives.length > 1 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {lives.map((x) => (
              <button key={x.id} onClick={() => setMatchId(x.id)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${x.id === m.id ? 'bg-brand text-black' : 'bg-white/5 text-white/60'}`}>● {x.title}</button>
            ))}
          </div>
        )}

        {/* Central controller / scoreboard */}
        <div className="sticky top-[86px] z-30 -mx-4 px-4 pb-1 pt-1">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d0d]/95 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/5 px-3 py-1.5 text-[10px] font-bold text-white/40">
              <span className="flex items-center gap-1.5 truncate"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" /> LIVE · {m.title}</span>
              <span className="hidden sm:inline">{m.court}</span>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2">
              <div className="flex items-center justify-end gap-3">
                <div className="text-right"><div className="font-bebas text-lg leading-none text-brand">TEAM A</div><div className="text-[10px] text-white/40">HOME</div></div>
                <div key={`a${bump.A}`} className="score-bump w-[72px] text-center font-bebas text-6xl leading-none text-brand text-glow-orange sm:w-24 sm:text-7xl">{sA}</div>
              </div>
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4].map((n) => (
                    <button key={n} onClick={() => setQ(n)} className={`rounded px-1.5 text-[10px] font-black ${q === n ? 'bg-white text-black' : 'text-white/35'}`}>{n}Q</button>
                  ))}
                </div>
                <div className={`font-bebas text-3xl leading-none ${sec <= 60 ? 'text-red-400' : 'text-white'}`}>{pad2(Math.floor(sec / 60))}:{pad2(sec % 60)}</div>
                <div className="flex gap-1">
                  <button onClick={() => setRunning(!running)} className="rounded-md bg-white/10 p-1 hover:bg-white/20">{running ? <Icon name="Pause" size={13} /> : <Icon name="Play" size={13} />}</button>
                  <button onClick={() => { setRunning(false); setSec(600); }} className="rounded-md bg-white/10 p-1 hover:bg-white/20"><Icon name="TimerReset" size={13} /></button>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div key={`b${bump.B}`} className="score-bump w-[72px] text-center font-bebas text-6xl leading-none text-teamb text-glow-cyan sm:w-24 sm:text-7xl">{sB}</div>
                <div><div className="font-bebas text-lg leading-none text-teamb">TEAM B</div><div className="text-[10px] text-white/40">AWAY</div></div>
              </div>
            </div>
            <div className="flex items-center gap-2 border-t border-white/5 px-3 py-2">
              <button onClick={undo} disabled={!lastAction}
                className="flex shrink-0 items-center gap-1.5 rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-3 py-2.5 text-xs font-extrabold text-yellow-300 transition hover:bg-yellow-400/20 active:scale-95 disabled:opacity-30">
                <Icon name="Undo2" size={15} /> <span className="hidden sm:inline">직전 입력 취소</span><span className="sm:hidden">취소</span>
                <span className="rounded bg-yellow-400/20 px-1 font-mono text-[10px]">{live.undo.length}</span>
              </button>
              <div className="min-w-0 flex-1 truncate text-center text-[11px] text-white/45">
                {lastAction ? <>최근: <b className="text-white/80">{actionLabel(lastAction)}</b></> : '입력 대기 중 · 버튼을 탭해 기록하세요'}
              </div>
              <button onClick={() => setConfirmOpen(true)}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-neon px-3 py-2.5 text-xs font-black text-black transition glow-neon hover:brightness-110 active:scale-95">
                <Icon name="Save" size={15} /> <span className="hidden sm:inline">경기 종료 및 공식 기록 전송</span><span className="sm:hidden">종료·전송</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile/portrait team switcher */}
        <div className="grid grid-cols-2 gap-2 lg:hidden">
          {['A', 'B'].map((t) => (
            <button key={t} onClick={() => setMobileTeam(t)}
              className={`rounded-xl py-2.5 font-bebas text-xl transition ${mobileTeam === t ? (t === 'A' ? 'bg-brand text-black' : 'bg-teamb text-black') : 'bg-white/5 text-white/50'}`}>
              TEAM {t} · {t === 'A' ? sA : sB}
            </button>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <TeamPanel m={m} team="A" subOut={subOut} setSubOut={setSubOut} onStat={onStat} className={mobileTeam === 'A' ? '' : 'hidden lg:block'} />
          <TeamPanel m={m} team="B" subOut={subOut} setSubOut={setSubOut} onStat={onStat} className={mobileTeam === 'B' ? '' : 'hidden lg:block'} />
        </div>
        <p className="pb-2 text-center text-[11px] text-white/30">💡 태블릿 가로 모드에서 양 팀 패드가 동시에 표시됩니다 · 모든 입력은 실시간 저장 (새로고침해도 유지)</p>
      </div>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="경기 종료 및 공식 기록 전송">
        <div className="p-5">
          <div className="flex items-center justify-center gap-6 py-2">
            <div className="text-center"><div className="font-bebas text-lg text-brand">TEAM A</div><div className="font-bebas text-6xl leading-none">{sA}</div></div>
            <div className="font-bebas text-2xl text-white/30">VS</div>
            <div className="text-center"><div className="font-bebas text-lg text-teamb">TEAM B</div><div className="font-bebas text-6xl leading-none">{sB}</div></div>
          </div>
          <div className="mt-2 text-center text-sm font-bold">{sA === sB ? '무승부로 기록됩니다' : `TEAM ${sA > sB ? 'A' : 'B'} 승리`}</div>
          <div className="mt-4 space-y-1.5 rounded-xl bg-ink p-3 text-[11px] text-white/55">
            <div className="flex gap-2"><Icon name="Cpu" size={13} className="text-neon" /> 전송 즉시 아래 파이프라인이 실행됩니다</div>
            <div>① 전 선수 ABEi 산출 → ② 팀 평균(실제 출전 인원) 대비 가중치 0.5~1.5</div>
            <div>③ 승리 +25×w / 패배 −20÷w 레이팅 갱신 → ④ 티어 · 칭호 자동 갱신</div>
            <div className="text-yellow-300/80">⚠ 전송 후에는 수정할 수 없는 공식 기록으로 확정됩니다.</div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Btn variant="ghost" onClick={() => setConfirmOpen(false)}>계속 기록</Btn>
            <Btn variant="neon" onClick={submit}><Icon name="Send" size={15} /> 공식 기록 전송</Btn>
          </div>
        </div>
      </Modal>
      <Modal open={!!resultMatch} onClose={() => setResultId(null)} wide title="🏁 공식 기록 전송 완료">
        {resultMatch && resultMatch.result && <ResultBody match={resultMatch} onDashboard={() => { setResultId(null); goDashboard(); }} />}
      </Modal>
    </AdminGuard>
  );
}

/* =====================================================================
 * 15. RESULT VIEW & RECORDS
 * ===================================================================== */
function ResultBody({ match, onDashboard }) {
  const { state } = useStore();
  const r = match.result;
  const meRow = r.rows.find((x) => x.id === state.meId);
  return (
    <div className="p-5">
      <div className="flex items-center justify-center gap-5">
        <div className="text-center"><div className="font-bebas text-lg text-brand">TEAM A</div><div className={`font-bebas text-6xl leading-none ${r.winner === 'A' ? 'text-white' : 'text-white/40'}`}>{r.scoreA}</div>{r.winner === 'A' && <div className="text-[10px] font-black text-neon">WIN</div>}</div>
        <div className="text-center"><div className="font-bebas text-xl text-white/30">FINAL</div><div className="text-[10px] text-white/35">{fmtShort(match.datetime)}</div></div>
        <div className="text-center"><div className="font-bebas text-lg text-teamb">TEAM B</div><div className={`font-bebas text-6xl leading-none ${r.winner === 'B' ? 'text-white' : 'text-white/40'}`}>{r.scoreB}</div>{r.winner === 'B' && <div className="text-[10px] font-black text-neon">WIN</div>}</div>
      </div>
      {meRow && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-neon/30 bg-neon/[.06] p-3">
          <Avatar user={state.users[state.meId]} size={36} ring />
          <div className="min-w-0 flex-1 text-xs">
            <div className="font-extrabold">내 캐릭터 결과 · {meRow.result === 'W' ? '승리' : meRow.result === 'L' ? '패배' : '무승부'}</div>
            <div className="text-white/50">ABEi {meRow.abei.toFixed(1)} · 가중치 ×{meRow.weight.toFixed(2)} · {meRow.before} → <b className="text-white">{meRow.after}</b>{meRow.tierAfter !== meRow.tierBefore && <b className="ml-1 text-neon">🚀 {getTier(meRow.after).name} 승급!</b>}</div>
          </div>
          <DeltaChip delta={meRow.delta} />
        </div>
      )}
      {['A', 'B'].map((t) => (
        <div key={t} className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
            <span className={t === 'A' ? 'text-brand' : 'text-teamb'}>TEAM {t} {r.winner === t ? '· 승리 🏆' : r.winner === 'D' ? '· 무승부' : '· 패배'}</span>
            <span className="text-white/40">팀 평균 ABEi {r.teamAvgs ? r.teamAvgs[t].toFixed(2) : '-'} ({r.rows.filter((x) => x.team === t).length}명)</span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-white/5">
            <table className="w-full min-w-[560px] text-[11px]">
              <thead className="bg-white/[.03] text-white/40">
                <tr>{['선수', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'TOV', 'PF', 'ABEi', 'weight', 'Δ PT', '레이팅'].map((h) => <th key={h} className="px-2 py-2 text-center font-bold first:text-left">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {r.rows.filter((x) => x.team === t).sort((a, b) => b.delta - a.delta).map((x) => (
                  <tr key={x.id} className={x.id === state.meId ? 'bg-neon/[.06]' : ''}>
                    <td className="px-2 py-2 font-bold"><span className="whitespace-nowrap">{x.nickname}{x.id === state.meId && <span className="ml-1 text-neon">(나)</span>}</span></td>
                    {STAT_KEYS.map((k) => <td key={k} className={`px-2 py-2 text-center font-mono ${k === 'pts' ? 'font-bold text-brand' : (k === 'pf' && x.stats.pf >= 4) ? 'text-red-400' : 'text-white/70'}`}>{x.stats[k]}</td>)}
                    <td className="px-2 py-2 text-center font-mono font-bold">{x.abei.toFixed(1)}</td>
                    <td className="px-2 py-2 text-center font-mono text-yellow-300">×{x.weight.toFixed(2)}</td>
                    <td className={`px-2 py-2 text-center font-bebas text-base ${x.delta >= 0 ? 'text-neon' : 'text-red-400'}`}>{signed(x.delta)}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-center"><span className="font-bebas text-base">{x.after}</span> {x.tierAfter !== x.tierBefore && <span className="text-[9px] font-black" style={{ color: getTier(x.after).color }}>{tierIndex(x.tierAfter) > tierIndex(x.tierBefore) ? '▲' : '▼'}{getTier(x.after).name}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <div className="mt-4 rounded-xl bg-ink p-3 font-mono text-[10px] leading-relaxed text-white/45">
        ABEi = PTS + 1.5·REB + 2·AST + 2·STL + 2·BLK − 2·TOV − PF<br />
        weight = clip(ABEi ÷ 팀평균ABEi, 0.5, 1.5) · 승리 Δ = +25 × w · 패배 Δ = −20 ÷ w
      </div>
      {onDashboard && meRow && (
        <Btn variant="neon" className="mt-4 w-full py-3.5" onClick={onDashboard}><Icon name="ChartLine" size={16} /> 유저 모드로 전환 → 내 대시보드에서 확인하기</Btn>
      )}
    </div>
  );
}

function RecordsPage() {
  const { state } = useStore();
  const done = state.matches.filter((m) => m.status === 'finished').sort((a, b) => (b.result?.submittedAt || 0) - (a.result?.submittedAt || 0));
  const [open, setOpen] = useState(done[0]?.id || null);
  return (
    <AdminGuard>
      <div className="space-y-4">
        <Card className="p-4">
          <SectionTitle icon="Cpu" title="코어 알고리즘 엔진 명세" sub="ABEi + TrueSkill 기반 다이내믹 레이팅" />
          <div className="grid gap-2 text-[11px] md:grid-cols-4">
            {[
              ['① ABEi 산출', 'PTS + 1.5·REB + 2·AST + 2·STL + 2·BLK − 2·TOV − 1·PF'],
              ['② 팀 평균 · 가중치', 'Σ ABEi ÷ 실제 출전 인원 → w = clip(개인 ÷ 평균, 0.5, 1.5)'],
              ['③ 레이팅 갱신', '승리 +25 × w (하드캐리 보상) · 패배 −20 ÷ w (스탯 손실 방어)'],
              ['④ 티어 · 칭호', TIERS.map((t) => `${t.name} ${t.min}+`).join(' → ')],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-ink/70 p-3"><div className="mb-1 font-extrabold text-brand">{k}</div><div className="font-mono leading-relaxed text-white/60">{v}</div></div>
            ))}
          </div>
        </Card>
        <SectionTitle icon="History" title="공식 경기 기록 로그" sub={`총 ${done.length}경기`} />
        {done.length === 0 && <Card className="py-12 text-center text-sm text-white/40">아직 전송된 공식 기록이 없습니다</Card>}
        {done.map((m) => (
          <Card key={m.id} className="overflow-hidden">
            <button onClick={() => setOpen(open === m.id ? null : m.id)} className="flex w-full items-center gap-3 p-4 text-left">
              <div className="font-bebas text-3xl"><span className="text-brand">{m.result.scoreA}</span><span className="text-white/30">:</span><span className="text-teamb">{m.result.scoreB}</span></div>
              <div className="min-w-0 flex-1"><div className="truncate font-bold">{m.title}</div><div className="text-[11px] text-white/40">{fmtDateFull(m.datetime)} · 전송 {fmtTime(m.result.submittedAt)} · {m.result.rows.length}명 갱신</div></div>
              <Icon name="ChevronDown" size={18} className={`text-white/40 transition ${open === m.id ? 'rotate-180' : ''}`} />
            </button>
            {open === m.id && <div className="border-t border-white/5"><ResultBody match={m} /></div>}
          </Card>
        ))}
      </div>
    </AdminGuard>
  );
}

/* =====================================================================
 * 16. APP ROOT
 * ===================================================================== */
function App() {
  const [state, dispatch] = useReducer(reducer, null, loadState);
  const [mode, setMode] = useState('user'); // 보안상 관리자 모드는 세션(메모리)에만 유지
  const [tab, setTabRaw] = useState('lobby');
  const [pinOpen, setPinOpen] = useState(false);
  const [statMatchId, setStatMatchId] = useState(null);
  const [toasts, setToasts] = useState([]);

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }, [state]);

  const toast = useCallback((msg, type = 'info') => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-2), { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);
  const setTab = useCallback((t) => { setTabRaw(t); window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);
  const switchToUser = useCallback(() => {
    if (mode === 'user') return;
    setMode('user'); setTab('lobby'); toast('일반 유저 모드로 전환되었습니다');
  }, [mode]);
  const goDashboard = useCallback(() => { setMode('user'); setTab('my'); toast('유저 모드 · 마이페이지에 실시간 반영된 결과를 확인하세요', 'success'); }, []);
  const onPinSuccess = useCallback(() => {
    setPinOpen(false); setMode('admin'); setTab('console'); toast('직원 인증 완료 · 백오피스 권한이 활성화되었습니다', 'admin');
  }, []);
  const goStatPad = (id) => { setStatMatchId(id); setTab('statpad'); };

  // 로그인 상태가 바뀌면 유저 모드로 복귀
  useEffect(() => { if (!state.auth) { setMode('user'); setTabRaw('lobby'); } }, [state.auth]);

  const ctx = { state, dispatch, mode, setMode, tab, setTab, toast, openPin: () => setPinOpen(true), switchToUser, goDashboard };

  let screen;
  if (!state.auth) screen = <LoginScreen />;
  else if (!state.meId || !state.users[state.meId]) screen = <Onboarding />;
  else {
    let page;
    if (mode === 'admin') {
      if (tab === 'statpad') page = <StatPadPage matchId={statMatchId} setMatchId={setStatMatchId} />;
      else if (tab === 'records') page = <RecordsPage />;
      else page = <ConsolePage goStatPad={goStatPad} />;
    } else {
      if (tab === 'mymatch') page = <MyMatchesPage />;
      else if (tab === 'ranking') page = <RankingPage />;
      else if (tab === 'my') page = <MyPage />;
      else page = <LobbyPage />;
    }
    screen = (
      <div className="court-bg min-h-[100dvh]">
        <Header />
        <main key={`${mode}-${tab}`} className={`fade-in mx-auto px-4 pb-28 pt-4 ${mode === 'admin' ? 'max-w-7xl' : 'max-w-2xl'}`}>{page}</main>
        <BottomNav />
        <PinModal open={pinOpen} onClose={() => setPinOpen(false)} onSuccess={onPinSuccess} />
      </div>
    );
  }

  return (
    <Store.Provider value={ctx}>
      {screen}
      <Toasts items={toasts} />
    </Store.Provider>
  );
}

class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (this.state.err) {
      return (
        <div style={{ padding: 24, color: '#fff', fontFamily: 'sans-serif' }}>
          <h2 style={{ color: '#FF5500' }}>문제가 발생했습니다</h2>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, opacity: .7 }}>{String(this.state.err && this.state.err.stack || this.state.err)}</pre>
          <button style={{ marginTop: 12, padding: '10px 16px', background: '#FF5500', border: 0, borderRadius: 10, fontWeight: 800 }}
            onClick={() => { localStorage.removeItem(STORAGE_KEY); location.reload(); }}>데이터 초기화 후 새로고침</button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(<ErrorBoundary><App /></ErrorBoundary>);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
