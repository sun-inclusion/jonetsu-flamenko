'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MENKO_LIST, CPU_RIVALS, TRIBES, STORY_CHAPTERS } from './menkoData';
import { MenkoSVG, drawMenkoCanvas } from './graphics';

const STORAGE_KEY = 'jonetsu_flamenko_save_v3';
const ALL_STORY_STAGES = STORY_CHAPTERS.flatMap((c) => c.stages);

// 10段階の打撃ランク定義（Lv10が最強〜Lv1が最弱）
const SLAM_RANKS = [
  { lv: 1, text: 'スカッ…', color: '#94a3b8', stroke: '#334155', scale: 0.75, shake: 0, freq: 95, gain: 0.12 },
  { lv: 2, text: 'フワッ…', color: '#cbd5e1', stroke: '#334155', scale: 0.85, shake: 2, freq: 110, gain: 0.18 },
  { lv: 3, text: 'ペチッ…', color: '#fde047', stroke: '#713f12', scale: 0.95, shake: 3, freq: 130, gain: 0.24 },
  { lv: 4, text: 'パシッ！', color: '#facc15', stroke: '#713f12', scale: 1.05, shake: 5, freq: 150, gain: 0.30 },
  { lv: 5, text: 'バシッ！', color: '#fb923c', stroke: '#7c2d12', scale: 1.15, shake: 7, freq: 175, gain: 0.36 },
  { lv: 6, text: 'パチーン！', color: '#f97316', stroke: '#7c2d12', scale: 1.25, shake: 9, freq: 200, gain: 0.42 },
  { lv: 7, text: 'パッチーン！', color: '#ef4444', stroke: '#7f1d1d', scale: 1.38, shake: 12, freq: 230, gain: 0.48 },
  { lv: 8, text: 'バチーンッ！', color: '#dc2626', stroke: '#450a0a', scale: 1.52, shake: 15, freq: 265, gain: 0.55 },
  { lv: 9, text: 'バッチーン！！', color: '#fef08a', stroke: '#b91c1c', scale: 1.68, shake: 19, freq: 310, gain: 0.62 },
  { lv: 10, text: 'バチコーンッ！！', color: '#ffffff', stroke: '#dc2626', scale: 1.9, shake: 25, freq: 370, gain: 0.72 },
];

// 勝利後のルパン・タイプライター風「情熱川柳」全32種（連続被り防止付き）
const VICTORY_SENRYU = [
  ['風を切り', 'バラ散る先に', '裏返る'],
  ['重い角', 'グラグラ揺れて', '我がものに'],
  ['真芯撃ち', '昭和の路地に', 'オーレ鳴る'],
  ['紙一重', 'めくれる瞬間の', '熱き血潮'],
  ['奪い合い', '涙のライバル', '背に受けて'],
  ['掌に', '込めた情熱', '大地割る'],
  ['裏表', '人生かけて', 'ひっくり返す'],
  ['夕焼けに', 'カスタネットが', '鳴り響く'],
  ['一撃で', '王者のプライド', '宙に舞う'],
  ['キモカワな', '相棒抱いて', '頂点へ'],
  ['こらえても', '情熱の風', '止められず'],
  ['路地裏の', 'コンクリートに', '咲くバラよ'],
  ['駄菓子屋の', '百円玉が', '夢を呼ぶ'],
  ['角メンの', '意地を砕くは', '真芯のみ'],
  ['振りかぶり', '空をも裂くか', '赤き掌'],
  ['鉄壁の', 'こらえの先に', '倍返し'],
  ['丸メンが', '踊り狂いて', '舞い上がる'],
  ['夕飯の', 'カレーの匂い', '勝利の味'],
  ['ガキ大将', '白目を剥いて', '膝をつく'],
  ['魂を', '紙片に込める', 'フラメンコ'],
  ['逆転の', '一手が変える', '勢力図'],
  ['戦利品', 'ポケットパンパン', '帰り道'],
  ['秘めた技', '唸る風圧', '嵐呼ぶ'],
  ['勝負師は', '背中で語る', '紙の舞'],
  ['もう一回', '泣いて頼むな', '勝負あり'],
  ['狙い澄まし', '放つ一撃', '百発百中'],
  ['熱き血が', '指先伝い', '奇跡生む'],
  ['見よこれが', '昭和が生んだ', '神業だ'],
  ['負け知らず', '今日もポケット', '膨らむぜ'],
  ['情熱の', 'ステップ踏んで', 'いざ次へ'],
  ['その一枚', '確かに俺が', 'いただいた'],
  ['オーレと叫び', '夕陽に向かって', 'ガッツポーズ'],
];

function playSlamSe(rankObj, isCritical, muted) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = rankObj.lv >= 7 || isCritical ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isCritical ? 460 : rankObj.freq, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.16 + rankObj.lv * 0.015);
    gain.gain.setValueAtTime(isCritical ? 0.8 : rankObj.gain, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18 + rankObj.lv * 0.015);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2 + rankObj.lv * 0.015);

    if (rankObj.lv >= 6 || isCritical) {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(isCritical ? 1200 : 520 + rankObj.lv * 65, now);
      osc2.frequency.exponentialRampToValueAtTime(95, now + 0.11);
      gain2.gain.setValueAtTime((isCritical ? 0.8 : rankObj.gain) * 0.55, now);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now);
      osc2.stop(now + 0.13);
    }
  } catch (e) {}
}

function playSimpleSe(type, muted) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (type === 'endure') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.setValueAtTime(640, now + 0.06);
      osc.frequency.setValueAtTime(960, now + 0.12);
      gain.gain.setValueAtTime(0.38, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.34);
    } else if (type === 'typewriter') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(240 + Math.random() * 60, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.035);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.045);
    } else if (type === 'bell') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760, now);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.56);
    } else if (type === 'tease') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(280, now + 0.65);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.68);
      osc.start(now);
      osc.stop(now + 0.7);
    } else if (type === 'shock') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.25);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.27);
    } else if (type === 'windup') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.38);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.41);
    } else if (type === 'get') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.08);
      osc.frequency.setValueAtTime(784, now + 0.16);
      osc.frequency.setValueAtTime(1046, now + 0.24);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.46);
    } else if (type === 'castanet') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'tick') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.045);
    }
  } catch (e) {}
}

export default function FlamenkoGame() {
  const [inventory, setInventory] = useState({ 1: 1, 11: 1, 21: 1 });
  const [coins, setCoins] = useState(200);
  const [wins, setWins] = useState(0);
  const [clearedStages, setClearedStages] = useState([]);
  const [muted, setMuted] = useState(false);

  // screen: 'home' | 'select_hand' | 'turn_decide' | 'battle' | 'result' | 'gacha' | 'dex'
  const [screen, setScreen] = useState('home');
  const [homeTab, setHomeTab] = useState('story');
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [activeStoryStage, setActiveStoryStage] = useState(null);

  const [selectedRivalId, setSelectedRivalId] = useState(1);
  const [battleMode, setBattleMode] = useState('single');
  const [selectedHand, setSelectedHand] = useState([]);

  const [turnDecideType, setTurnDecideType] = useState('rps');
  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const [rouletteDisplay, setRouletteDisplay] = useState('？');
  const [rouletteMenko, setRouletteMenko] = useState(null);
  const [rouletteFlipped, setRouletteFlipped] = useState(false);
  const [turnResultBanner, setTurnResultBanner] = useState(null);

  const [isDebug, setIsDebug] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [dexFilter, setDexFilter] = useState('all');
  const [selectedDexMenko, setSelectedDexMenko] = useState(null);
  const [gachaResult, setGachaResult] = useState(null);
  const [gachaTearing, setGachaTearing] = useState(false);

  // 長押し情熱チャージ状態
  const [isCharging, setIsCharging] = useState(false);
  const [chargePower, setChargePower] = useState(0);
  const chargeTimerRef = useRef(null);
  const chargeValRef = useRef(0);

  // 🛡️ 「こらえる」防御パリィ＆カウンター状態
  const [endureUi, setEndureUi] = useState({
    active: false,
    gauge: 20,
    dir: 1,
    locked: false,
    result: 'none',
  });
  const endureRef = useRef({ locked: false, result: 'none', counterBuff: false });
  const cpuEndureCountRef = useRef(0);
  const [playerCounterReady, setPlayerCounterReady] = useState(false);

  // 相手リアクションカットイン（ガビーン / こらえた！）
  const [rivalShockCutin, setRivalShockCutin] = useState(null);

  // 勝利後ルパン・タイプライター川柳ステート＆連続被り防止履歴
  const [senryuOverlay, setSenryuOverlay] = useState(null);
  const usedSenryuHistoryRef = useRef([]);

  // Canvas & アニメーション参照
  const canvasRef = useRef(null);
  const shakeRef = useRef(0);
  const flashAlphaRef = useRef(0);
  const hitStopRef = useRef(0);
  const onomatopoeiaRef = useRef(null);
  const slamAnimRef = useRef(null);
  const teaseBannerRef = useRef(null);
  const endureShieldRef = useRef(null);
  const particlesRef = useRef([]);
  const floatingLabelsRef = useRef([]);
  const piecesRef = useRef([]);
  const effectsRef = useRef([]);
  const intruderSpawnedRef = useRef(false);
  const wobblePhaseRef = useRef(0);
  const animFrameRef = useRef(null);

  const [battleState, setBattleState] = useState({
    turn: 'player',
    message: '狙う場所をタップして叩きつけろ！',
    aimX: 170,
    aimY: 155,
    gaugeVal: 50,
    gaugeDir: 1,
    playerQueue: [],
    cpuQueue: [],
    capturedByPlayer: [],
    capturedByCpu: [],
    resultSummary: null,
  });

  const totalOwnedCount = Object.values(inventory).reduce((sum, c) => sum + (c > 0 ? c : 0), 0);
  const uniqueOwnedCount = Object.values(inventory).filter((c) => c > 0).length;

  const isStageUnlocked = useCallback(
    (stageId) => {
      const idx = ALL_STORY_STAGES.findIndex((s) => s.id === stageId);
      if (idx <= 0) return true;
      return clearedStages.includes(ALL_STORY_STAGES[idx - 1].id);
    },
    [clearedStages]
  );

  const isChapterUnlocked = useCallback(
    (chNum) => {
      const chObj = STORY_CHAPTERS.find((c) => c.ch === chNum);
      if (!chObj || chObj.stages.length === 0) return false;
      return isStageUnlocked(chObj.stages[0].id);
    },
    [isStageUnlocked]
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('key') === 'sun777fla') {
        setIsDebug(true);
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.inventory && typeof parsed.inventory === 'object') {
            const total = Object.values(parsed.inventory).reduce((s, c) => s + (c > 0 ? c : 0), 0);
            setInventory(total > 0 ? parsed.inventory : { 1: 1 });
          }
          if (typeof parsed.coins === 'number') setCoins(parsed.coins);
          if (typeof parsed.wins === 'number') setWins(parsed.wins);
          if (Array.isArray(parsed.clearedStages)) {
            setClearedStages(parsed.clearedStages);
            const nextStage = ALL_STORY_STAGES.find((s) => !parsed.clearedStages.includes(s.id));
            if (nextStage) {
              const chNum = Number(nextStage.id.split('-')[0]);
              if (chNum >= 1 && chNum <= 5) setSelectedChapter(chNum);
            }
          }
        }
      } catch (e) {}
    }
  }, []);

  const saveProgress = useCallback((nextInv, nextCoins, nextWins, nextCleared) => {
    const cleaned = {};
    let total = 0;
    Object.entries(nextInv).forEach(([k, v]) => {
      if (v > 0) {
        cleaned[k] = v;
        total += v;
      }
    });
    if (total === 0) {
      cleaned[1] = 1;
    }
    setInventory(cleaned);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          inventory: cleaned,
          coins: nextCoins,
          wins: nextWins,
          clearedStages: nextCleared,
        })
      );
    } catch (e) {}
    return cleaned;
  }, []);

  // 直近12回と被らない川柳を抽選してタイプライター再生
  const triggerVictorySenryu = useCallback(() => {
    const recent = usedSenryuHistoryRef.current;
    let candidates = VICTORY_SENRYU.map((_, i) => i).filter((idx) => !recent.includes(idx));
    if (candidates.length === 0) {
      usedSenryuHistoryRef.current = [];
      candidates = VICTORY_SENRYU.map((_, i) => i);
    }
    const chosenIdx = candidates[Math.floor(Math.random() * candidates.length)];
    usedSenryuHistoryRef.current = [...recent.slice(-11), chosenIdx];

    const picked = VICTORY_SENRYU[chosenIdx];
    const fullStr = picked.join('');
    setSenryuOverlay({ lines: picked, charCount: 0, finished: false });

    let idx = 0;
    const iv = setInterval(() => {
      idx += 1;
      playSimpleSe('typewriter', muted);
      setSenryuOverlay({
        lines: picked,
        charCount: idx,
        finished: idx >= fullStr.length,
      });
      if (idx >= fullStr.length) {
        clearInterval(iv);
        setTimeout(() => {
          playSimpleSe('bell', muted);
        }, 120);
      }
    }, 110);
  }, [muted]);

  const startStoryStageSetup = (stage) => {
    if (!isStageUnlocked(stage.id)) return;
    setActiveStoryStage(stage);
    setSelectedRivalId(stage.rivalId);
    const effectiveMode = stage.mode === 'cumulative' && totalOwnedCount >= 2 ? 'cumulative' : 'single';
    setBattleMode(effectiveMode);
    setSelectedHand([]);
    setScreen('select_hand');
  };

  const startFreeBattleSetup = () => {
    setActiveStoryStage(null);
    const mode = totalOwnedCount <= 1 ? 'single' : battleMode;
    setBattleMode(mode);
    setSelectedHand([]);
    setScreen('select_hand');
  };

  const getHandLimit = () => {
    if (battleMode === 'single') return 1;
    if (activeStoryStage && activeStoryStage.handLimit) {
      return Math.min(activeStoryStage.handLimit, totalOwnedCount);
    }
    return Math.min(5, totalOwnedCount);
  };

  const addToSelectedHand = (menkoId) => {
    const maxCount = getHandLimit();
    if (selectedHand.length >= maxCount) return;
    const alreadyPicked = selectedHand.filter((id) => id === menkoId).length;
    const owned = inventory[menkoId] || 0;
    if (alreadyPicked >= owned) return;
    playSimpleSe('castanet', muted);
    setSelectedHand([...selectedHand, menkoId]);
  };

  const removeFromSelectedHand = (index) => {
    playSimpleSe('castanet', muted);
    setSelectedHand(selectedHand.filter((_, i) => i !== index));
  };

  const proceedToTurnDecide = () => {
    const minReq = battleMode === 'single' ? 1 : 2;
    if (selectedHand.length < minReq) return;

    const rival = CPU_RIVALS.find((r) => r.id === selectedRivalId) || CPU_RIVALS[0];
    const poolIds = activeStoryStage ? activeStoryStage.enemyDeck : rival.deck;
    const poolMenkos = poolIds.map((id) => MENKO_LIST.find((m) => m.id === id)).filter(Boolean);
    const sorted = [...poolMenkos].sort((a, b) => a.power - b.power);
    const pickedEnemyMenko =
      Math.random() < 0.5 && sorted.length > 0
        ? sorted[0]
        : poolMenkos[Math.floor(Math.random() * poolMenkos.length)] || MENKO_LIST[0];

    setRouletteMenko(pickedEnemyMenko);
    setRouletteFlipped(false);
    setTurnResultBanner(null);
    setRouletteSpinning(false);
    setRouletteDisplay('？');
    setScreen('turn_decide');
  };

  const playRpsChoice = (playerChoice) => {
    if (rouletteSpinning) return;
    setRouletteSpinning(true);
    const choices = ['✊ グー', '✌️ チョキ', '🖐 パー'];
    let tick = 0;
    const iv = setInterval(() => {
      playSimpleSe('tick', muted);
      setRouletteDisplay(choices[tick % 3]);
      setRouletteFlipped(tick % 2 === 1);
      tick++;
      if (tick > 14) {
        clearInterval(iv);
        const cpuIdx = Math.floor(Math.random() * 3);
        const cpuChoice = choices[cpuIdx];
        setRouletteDisplay(`相手: ${cpuChoice}`);
        setRouletteFlipped(false);
        setRouletteSpinning(false);

        if (playerChoice === cpuIdx) {
          setTurnResultBanner({ first: null, detail: `あいこや！（自分:${choices[playerChoice]} vs 相手:${cpuChoice}）もう一回！` });
        } else {
          const playerWinsRps =
            (playerChoice === 0 && cpuIdx === 1) ||
            (playerChoice === 1 && cpuIdx === 2) ||
            (playerChoice === 2 && cpuIdx === 0);
          playSimpleSe(playerWinsRps ? 'get' : 'castanet', muted);
          setTurnResultBanner({
            first: playerWinsRps ? 'player' : 'cpu',
            detail: playerWinsRps
              ? `ジャンケン勝利！（${choices[playerChoice]} vs ${cpuChoice}）お前の先攻や！`
              : `ジャンケン負け…（${choices[playerChoice]} vs ${cpuChoice}）相手の先攻から開始！`,
          });
        }
      }
    }, 65);
  };

  const playCoinChoice = (guessFront) => {
    if (rouletteSpinning) return;
    setRouletteSpinning(true);
    const faces = ['🌞 表（キャラ面）', '🔥 裏（情熱ロゴ）'];
    let tick = 0;
    const iv = setInterval(() => {
      playSimpleSe('tick', muted);
      const showBack = tick % 2 === 1;
      setRouletteFlipped(showBack);
      setRouletteDisplay(showBack ? faces[1] : faces[0]);
      tick++;
      if (tick > 15) {
        clearInterval(iv);
        const isFront = Math.random() < 0.5;
        setRouletteFlipped(!isFront);
        setRouletteDisplay(isFront ? faces[0] : faces[1]);
        setRouletteSpinning(false);

        const hit = guessFront === isFront;
        playSimpleSe(hit ? 'get' : 'castanet', muted);
        setTurnResultBanner({
          first: hit ? 'player' : 'cpu',
          detail: hit
            ? `予想的中！${isFront ? '表' : '裏'}が出た！お前の先攻や！`
            : `ハズレ！${isFront ? '表' : '裏'}が出た…相手の先攻や！`,
        });
      }
    }, 65);
  };

  const playAutoRoulette = () => {
    if (rouletteSpinning) return;
    setRouletteSpinning(true);
    const items = ['🔥 あなたの先攻！', '💀 相手の先攻！'];
    let tick = 0;
    const iv = setInterval(() => {
      playSimpleSe('tick', muted);
      const isSecond = tick % 2 === 1;
      setRouletteFlipped(isSecond);
      setRouletteDisplay(items[tick % 2]);
      tick++;
      if (tick > 18) {
        clearInterval(iv);
        const isPlayerFirst = Math.random() < 0.52;
        setRouletteFlipped(!isPlayerFirst);
        setRouletteDisplay(isPlayerFirst ? items[0] : items[1]);
        setRouletteSpinning(false);
        playSimpleSe(isPlayerFirst ? 'get' : 'castanet', muted);
        setTurnResultBanner({
          first: isPlayerFirst ? 'player' : 'cpu',
          detail: isPlayerFirst ? 'ルーレット当選！お前の先攻で勝負開始！' : 'ルーレット結果…相手の先攻からスタート！',
        });
      }
    }, 60);
  };

  const calcSlamRank = (accuracyRatio, menko, chargeBonus = 0, counterBonus = 1.0) => {
    const rawScore = (accuracyRatio * 8.5 + chargeBonus * 1.5 + (menko.power / 150) * 1.2) * counterBonus;
    const idx = Math.max(0, Math.min(9, Math.round(rawScore) - 1));
    return SLAM_RANKS[idx];
  };

  const spawnImpactParticles = (x, y, count = 20, isRose = true) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 2.2 + Math.random() * 5.2;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: isRose && i % 2 === 0 ? '#e11d48' : i % 3 === 0 ? '#facc15' : '#fb923c',
        isPetal: isRose && i % 2 === 0,
        size: 4 + Math.random() * 4,
        alpha: 1.0,
      });
    }
  };

  useEffect(() => {
    if (!endureUi.active || endureUi.locked) return;
    const iv = setInterval(() => {
      setEndureUi((prev) => {
        if (prev.locked) return prev;
        let nextG = prev.gauge + prev.dir * 5.8;
        let nextD = prev.dir;
        if (nextG >= 100) {
          nextG = 100;
          nextD = -1;
        } else if (nextG <= 0) {
          nextG = 0;
          nextD = 1;
        }
        return { ...prev, gauge: nextG, dir: nextD };
      });
    }, 24);
    return () => clearInterval(iv);
  }, [endureUi.active, endureUi.locked]);

  const handlePlayerEndureTap = () => {
    if (!endureUi.active || endureUi.locked) return;
    const diff = Math.abs(50 - endureUi.gauge);
    let res = 'miss';
    if (diff <= 10) {
      res = 'perfect';
      playSimpleSe('endure', muted);
    } else if (diff <= 22) {
      res = 'good';
      playSimpleSe('castanet', muted);
    } else {
      res = 'miss';
      playSimpleSe('tick', muted);
    }
    endureRef.current = {
      locked: true,
      result: res,
      counterBuff: res === 'perfect',
    };
    setEndureUi((prev) => ({ ...prev, locked: true, result: res }));
  };

  const executeSlam = useCallback(
    (attackerOwner, menko, targetX, targetY, accuracyRatio, isCumulative, chargeBonus = 0, counterMult = 1.0) => {
      const rankObj = calcSlamRank(accuracyRatio, menko, chargeBonus, counterMult);
      const isCritical = (accuracyRatio >= 0.88 || chargeBonus >= 0.8) && Math.random() < 0.45;

      playSlamSe(rankObj, isCritical, muted);
      if (menko.castanet && rankObj.lv >= 6) {
        setTimeout(() => playSimpleSe('castanet', muted), 80);
      }

      flashAlphaRef.current = isCritical ? 0.78 : rankObj.lv >= 7 ? 0.48 : 0.25;
      hitStopRef.current = isCritical ? 6 : rankObj.lv >= 7 ? 4 : 2;
      shakeRef.current = isCritical ? 34 : rankObj.shake;
      spawnImpactParticles(targetX, targetY, isCritical ? 32 : 16 + rankObj.lv, menko.rose || isCritical);

      onomatopoeiaRef.current = {
        text: isCritical ? '💥会心！バチコーンッ！！' : rankObj.text,
        color: isCritical ? '#fef08a' : rankObj.color,
        stroke: isCritical ? '#991b1b' : rankObj.stroke,
        scale: isCritical ? 2.0 : rankObj.scale,
        x: targetX,
        y: Math.max(65, targetY - 25),
        alpha: 1.0,
      };

      const isHighWind =
        activeStoryStage &&
        (activeStoryStage.gimmick === 'high_wind' || activeStoryStage.gimmick === 'high_wind_intruder');
      const windMult = isHighWind ? 1.45 : 1.0;

      const windRadius =
        (64 + menko.power * 0.35 + rankObj.lv * 5.2) * (1 + menko.skill.bonusWind) * windMult;

      effectsRef.current.push({
        x: targetX,
        y: targetY,
        r: 12,
        maxR: windRadius,
        alpha: 1,
        lv: isCritical ? 10 : rankObj.lv,
        rose: menko.rose || isCritical,
      });

      const newlyFlippedMenkos = [];
      let wobbledCount = 0;
      let triggeredTease = false;
      let enduredByDefender = false;
      let enduredMenkoName = '';

      const rival = CPU_RIVALS.find((r) => r.id === selectedRivalId) || CPU_RIVALS[0];
      const maxCpuEndures = rival.id >= 4 ? 2 : 1;
      const cpuEndureChance = 0.22 + rival.id * 0.08;

      piecesRef.current.forEach((p) => {
        if (p.owner === attackerOwner || p.flipped) return;
        const dx = p.x - targetX;
        const dy = p.y - targetY;
        const dist = Math.hypot(dx, dy);

        if (dist < windRadius) {
          const proximity = 1 - dist / windRadius;
          const critMult = isCritical ? 3.4 : (1.0 + chargeBonus * 0.45) * counterMult;
          const attackForce =
            (menko.power * 0.58 + rankObj.lv * 5.2) *
            (1 + menko.skill.bonusWind) *
            windMult *
            critMult *
            (0.45 + proximity);

          const looseness = p.looseness || 0;
          const playerGoodShield =
            attackerOwner === 'cpu' && endureRef.current.result === 'good' ? 1.35 : 1.0;

          const effectiveDefense =
            p.menko.weight *
            (1 + p.menko.skill.bonusWeight) *
            Math.max(0.25, 1 - looseness) *
            playerGoodShield;

          const pushAngle = Math.atan2(dy || 1, dx || 1);
          const pushSpeed = Math.max(1.8, (attackForce / Math.max(25, effectiveDefense)) * 4.5);
          p.vx += Math.cos(pushAngle) * pushSpeed;
          p.vy += Math.sin(pushAngle) * pushSpeed;

          const ratio = attackForce / Math.max(1, effectiveDefense);
          const wouldFlip = ratio >= 0.85 || (isCritical && proximity > 0.3);

          if (wouldFlip) {
            if (attackerOwner === 'cpu' && endureRef.current.result === 'perfect') {
              enduredByDefender = true;
              enduredMenkoName = p.menko.name;
              p.looseness = Math.min(0.6, looseness + 0.15);
              p.vy -= 1.5;
              endureShieldRef.current = { x: p.x, y: p.y, r: 16, alpha: 1.0 };
              floatingLabelsRef.current.push({
                x: p.x,
                y: p.y - 20,
                text: '🛡️鉄壁こらえ!! パタッ!',
                color: '#2563eb',
                alpha: 1.0,
              });
              return;
            }

            if (
              attackerOwner === 'player' &&
              !isCritical &&
              cpuEndureCountRef.current < maxCpuEndures &&
              Math.random() < cpuEndureChance
            ) {
              cpuEndureCountRef.current += 1;
              enduredByDefender = true;
              enduredMenkoName = p.menko.name;
              p.looseness = 0.65;
              p.vy -= 2.2;
              endureShieldRef.current = { x: p.x, y: p.y, r: 16, alpha: 1.0 };
              floatingLabelsRef.current.push({
                x: p.x,
                y: p.y - 20,
                text: '💢ぐぬぬ…こらえたァ!!',
                color: '#dc2626',
                alpha: 1.0,
              });
              return;
            }

            p.flipped = true;
            const isCloseCall = ratio < 1.12 && !isCritical;
            p.isTeasing = isCloseCall;
            p.flipProgress = 0.04;
            p.vy -= isCloseCall ? 3.8 : 2.8;
            if (isCloseCall) triggeredTease = true;

            newlyFlippedMenkos.push(p.menko);
            floatingLabelsRef.current.push({
              x: p.x,
              y: p.y - 18,
              text: attackerOwner === 'player' ? '✨GET!!✨' : '💀奪われた!',
              color: attackerOwner === 'player' ? '#16a34a' : '#dc2626',
              alpha: 1.0,
            });
          } else {
            const wobbleInc =
              attackerOwner === 'cpu' && endureRef.current.result === 'good' ? 0.16 : 0.32 + rankObj.lv * 0.02;
            p.looseness = Math.min(0.75, looseness + wobbleInc);
            p.angle += (Math.random() > 0.5 ? 1 : -1) * 0.25;
            wobbledCount += 1;
          }
        }
      });

      if (enduredByDefender) {
        playSimpleSe('endure', muted);
        teaseBannerRef.current = {
          text: attackerOwner === 'cpu' ? '🛡️ 鉄壁こらえ成功！！' : '💢 相手が歯を食いしばってこらえた！',
          alpha: 1.0,
        };
      } else if (triggeredTease) {
        playSimpleSe('tease', muted);
        teaseBannerRef.current = { text: 'めくれるか…！？', alpha: 1.0 };
      }

      if (attackerOwner === 'player' && newlyFlippedMenkos.length > 0) {
        setTimeout(() => {
          playSimpleSe('shock', muted);
          setRivalShockCutin({
            type: 'shock',
            title: '😱 ガビーン！！魂が抜けた…！',
            sub: `${rival.name.split('・')[0]}「お、オレの${newlyFlippedMenkos[0].name}がぁ〜！」`,
          });
          setTimeout(() => setRivalShockCutin(null), 1300);
        }, triggeredTease ? 450 : 120);
      } else if (attackerOwner === 'player' && enduredByDefender) {
        setTimeout(() => {
          setRivalShockCutin({
            type: 'endure',
            title: '💢 ぐぬぬ…こらえたァ！！',
            sub: `${rival.name.split('・')[0]}「まだ終わらん！${enduredMenkoName}は渡さんぞ！」`,
          });
          setTimeout(() => setRivalShockCutin(null), 1300);
        }, 120);
      }

      if (isCumulative) {
        piecesRef.current.push({
          uid: `${attackerOwner}_cum_${Date.now()}_${Math.random()}`,
          menko,
          owner: attackerOwner,
          x: targetX,
          y: targetY,
          vx: 0,
          vy: 0,
          radius: 27,
          angle: (Math.random() - 0.5) * 0.35,
          flipped: false,
          flipProgress: 0,
          looseness: 0,
        });
      }

      return { rankObj, isCritical, newlyFlippedMenkos, wobbledCount, triggeredTease, enduredByDefender };
    },
    [muted, activeStoryStage, selectedRivalId]
  );

  const triggerWindupAndSlam = useCallback(
    (attackerOwner, menko, targetX, targetY, chargeBonus, onImpactCallback) => {
      playSimpleSe('windup', muted);
      slamAnimRef.current = {
        owner: attackerOwner,
        menko,
        startX: 170,
        startY: attackerOwner === 'player' ? 275 : 25,
        targetX,
        targetY,
        chargeBonus,
        progress: 0,
      };

      const swingDuration = attackerOwner === 'cpu' ? 850 : 520;
      setTimeout(() => {
        slamAnimRef.current = null;
        onImpactCallback();
      }, swingDuration);
    },
    [muted]
  );

  const switchNextHandToCaptured = (capturedMenkoId) => {
    if (battleState.turn !== 'player' || battleState.playerQueue.length === 0) return;
    playSimpleSe('castanet', muted);
    const nextQ = [...battleState.playerQueue];
    nextQ[0] = capturedMenkoId;
    const m = MENKO_LIST.find((x) => x.id === capturedMenkoId);
    setBattleState((prev) => ({
      ...prev,
      playerQueue: nextQ,
      message: `⚡奪った「${m ? m.name : 'メンコ'}」に持ち替えた！これで打つで！`,
    }));
  };

  // 試合終了＆専用リザルト画面（screen === 'result'）へ完全切り替え
  const concludeMatch = useCallback(
    (finalCapturedByPlayer, finalCapturedByCpu, isVictory) => {
      setEndureUi({ active: false, gauge: 20, dir: 1, locked: false, result: 'none' });
      const rival = CPU_RIVALS.find((r) => r.id === selectedRivalId) || CPU_RIVALS[0];
      const nextInv = { ...inventory };

      finalCapturedByPlayer.forEach((mId) => {
        nextInv[mId] = (nextInv[mId] || 0) + 1;
      });
      finalCapturedByCpu.forEach((mId) => {
        nextInv[mId] = Math.max(0, (nextInv[mId] || 0) - 1);
      });

      let rewardCoins = 0;
      let storyBonusMenko = null;
      let nextCleared = [...clearedStages];
      let nextStageUnlockedMsg = null;

      if (isVictory) {
        if (activeStoryStage) {
          rewardCoins = activeStoryStage.rewardCoins;
          const isFirstClear = !clearedStages.includes(activeStoryStage.id);
          if (isFirstClear) {
            nextCleared.push(activeStoryStage.id);
            if (activeStoryStage.bonusMenkoId) {
              const bId = activeStoryStage.bonusMenkoId;
              nextInv[bId] = (nextInv[bId] || 0) + 1;
              storyBonusMenko = MENKO_LIST.find((m) => m.id === bId);
            }
            const curIdx = ALL_STORY_STAGES.findIndex((s) => s.id === activeStoryStage.id);
            if (curIdx >= 0 && curIdx + 1 < ALL_STORY_STAGES.length) {
              const nextSt = ALL_STORY_STAGES[curIdx + 1];
              nextStageUnlockedMsg = `🔓 新ステージ「${nextSt.name}」が解放されたで！`;
              const nextCh = Number(nextSt.id.split('-')[0]);
              if (nextCh >= 1 && nextCh <= 5) {
                setSelectedChapter(nextCh);
              }
            } else if (curIdx === ALL_STORY_STAGES.length - 1) {
              nextStageUnlockedMsg = '👑 全5章・全15ステージ完全制覇おめでとう！！';
            }
          }
        } else {
          rewardCoins = rival.reward;
        }
      }

      const nextCoins = coins + rewardCoins;
      const nextWins = isVictory ? wins + 1 : wins;
      saveProgress(nextInv, nextCoins, nextWins, nextCleared);
      setClearedStages(nextCleared);

      const wasWipedOut = Object.values(nextInv).reduce((s, c) => s + c, 0) === 0;

      setBattleState((prev) => ({
        ...prev,
        turn: 'result',
        resultSummary: {
          isVictory,
          captured: finalCapturedByPlayer.map((id) => MENKO_LIST.find((m) => m.id === id)).filter(Boolean),
          lost: finalCapturedByCpu.map((id) => MENKO_LIST.find((m) => m.id === id)).filter(Boolean),
          rewardCoins,
          storyBonusMenko,
          nextStageUnlockedMsg,
          wasWipedOut,
        },
      }));

      // 盤面画面から専用リザルト画面へ切り替え（勝利時は川柳オーバーレイを上に被せる）
      setScreen('result');
      if (isVictory) {
        triggerVictorySenryu();
      } else {
        playSimpleSe('shock', muted);
      }
    },
    [selectedRivalId, inventory, coins, wins, clearedStages, activeStoryStage, saveProgress, muted, triggerVictorySenryu]
  );

  // CPUの1手実行ロジック
  const runCpuTurn = useCallback(
    (isCum, currentPlayerQueue, currentCpuQueue, currentCapPly, currentCapCpu) => {
      endureRef.current = { locked: false, result: 'none', counterBuff: false };
      setEndureUi({ active: true, gauge: 15, dir: 1, locked: false, result: 'none' });

      setBattleState((prev) => ({
        ...prev,
        turn: 'cpu',
        message: '相手のターン！青芯で「🛡️ こらえる！！」をタップしろ！',
      }));

      setTimeout(() => {
        const rival = CPU_RIVALS.find((r) => r.id === selectedRivalId) || CPU_RIVALS[0];
        let cpuAttackMenko = null;
        let nextCpuQueue = [...currentCpuQueue];

        if (!isCum) {
          const cpuPiece = piecesRef.current.find((p) => p.owner === 'cpu');
          cpuAttackMenko = cpuPiece ? cpuPiece.menko : MENKO_LIST[0];
          const plyMenko = MENKO_LIST.find((m) => m.id === currentPlayerQueue[0]) || MENKO_LIST[0];
          piecesRef.current.push({
            uid: `ply_target_${Date.now()}`,
            menko: plyMenko,
            owner: 'player',
            x: 170,
            y: 175,
            vx: 0,
            vy: 0,
            radius: 30,
            angle: 0,
            flipped: false,
            flipProgress: 0,
            looseness: 0,
          });
        } else {
          if (nextCpuQueue.length > 0) {
            const cId = nextCpuQueue[0];
            nextCpuQueue = nextCpuQueue.slice(1);
            cpuAttackMenko = MENKO_LIST.find((m) => m.id === cId) || MENKO_LIST[0];
          } else {
            const fallbackId = rival.deck[0];
            cpuAttackMenko = MENKO_LIST.find((m) => m.id === fallbackId) || MENKO_LIST[0];
          }
        }

        let playerTargets = piecesRef.current.filter((p) => p.owner === 'player' && !p.flipped);
        if (isCum && playerTargets.length === 0 && currentPlayerQueue.length > 0) {
          const subPlyMenko = MENKO_LIST.find((m) => m.id === currentPlayerQueue[0]) || MENKO_LIST[0];
          const newTarget = {
            uid: `ply_sub_${Date.now()}`,
            menko: subPlyMenko,
            owner: 'player',
            x: 170,
            y: 170,
            vx: 0,
            vy: 0,
            radius: 27,
            angle: 0,
            flipped: false,
            flipProgress: 0,
            looseness: 0,
          };
          piecesRef.current.push(newTarget);
          playerTargets = [newTarget];
        }

        const target =
          playerTargets.length > 0
            ? playerTargets[Math.floor(Math.random() * playerTargets.length)]
            : { x: 170, y: 170 };

        const aimX = target.x + (Math.random() - 0.5) * 34;
        const aimY = target.y + (Math.random() - 0.5) * 34;

        triggerWindupAndSlam('cpu', cpuAttackMenko, aimX, aimY, 0.3, () => {
          setEndureUi((prev) => ({ ...prev, active: false }));
          const cpuSlam = executeSlam('cpu', cpuAttackMenko, aimX, aimY, rival.aiAccuracy, isCum, 0.3, 1.0);

          if (endureRef.current.counterBuff) {
            setPlayerCounterReady(true);
          }

          const cpuFlippedIds = cpuSlam.newlyFlippedMenkos.map((m) => m.id);
          const nextCapturedByCpu = [...currentCapCpu, ...cpuFlippedIds];

          setTimeout(() => {
            if (!isCum) {
              piecesRef.current = piecesRef.current.filter((p) => p.owner === 'cpu');
            } else {
              piecesRef.current = piecesRef.current.filter((p) => !p.flipped);
            }
          }, cpuSlam.triggeredTease ? 1200 : 850);

          setBattleState((prev) => ({
            ...prev,
            cpuQueue: nextCpuQueue,
            capturedByCpu: nextCapturedByCpu,
            message: cpuSlam.enduredByDefender
              ? '🛡️ 鉄壁こらえ成功！！耐え抜いてカウンター闘気発動！'
              : cpuFlippedIds.length > 0
              ? `相手の${cpuSlam.rankObj.text} ${cpuFlippedIds.length}枚奪われた！`
              : cpuSlam.wobbledCount > 0
              ? `相手の${cpuSlam.rankObj.text} 耐えたがグラグラになった！`
              : `相手の${cpuSlam.rankObj.text} ビクともせえへん！`,
          }));

          setTimeout(() => {
            if (!isCum && cpuFlippedIds.length > 0) {
              concludeMatch(currentCapPly, nextCapturedByCpu, false);
              return;
            }

            if (isCum && currentPlayerQueue.length === 0 && nextCpuQueue.length === 0) {
              const plyRemainOnField = piecesRef.current.filter((p) => p.owner === 'player' && !p.flipped).length;
              const cpuRemainOnField = piecesRef.current.filter((p) => p.owner === 'cpu' && !p.flipped).length;
              const isWin =
                currentCapPly.length > nextCapturedByCpu.length ||
                (currentCapPly.length === nextCapturedByCpu.length && plyRemainOnField >= cpuRemainOnField);
              concludeMatch(currentCapPly, nextCapturedByCpu, isWin);
              return;
            }

            const cpuOnFieldNow = piecesRef.current.filter((p) => p.owner === 'cpu' && !p.flipped).length;
            if (isCum && cpuOnFieldNow === 0 && currentPlayerQueue.length > 0) {
              const subId = nextCpuQueue.length > 0 ? nextCpuQueue[0] : rival.deck[0];
              const subM = MENKO_LIST.find((m) => m.id === subId) || MENKO_LIST[0];
              piecesRef.current.push({
                uid: `cpu_refill_${Date.now()}`,
                menko: subM,
                owner: 'cpu',
                x: 170,
                y: 145,
                vx: 0,
                vy: 0,
                radius: 27,
                angle: 0,
                flipped: false,
                flipProgress: 0,
                looseness: 0,
              });
            }

            if (
              activeStoryStage &&
              !intruderSpawnedRef.current &&
              activeStoryStage.intruderId &&
              (activeStoryStage.gimmick === 'intruder' ||
                activeStoryStage.gimmick === 'wobble_intruder' ||
                activeStoryStage.gimmick === 'high_wind_intruder')
            ) {
              intruderSpawnedRef.current = true;
              const intrMenko = MENKO_LIST.find((m) => m.id === activeStoryStage.intruderId);
              if (intrMenko) {
                piecesRef.current.push({
                  uid: `intruder_${Date.now()}`,
                  menko: intrMenko,
                  owner: 'cpu',
                  x: 220,
                  y: 120,
                  vx: 0,
                  vy: 0,
                  radius: 28,
                  angle: 0.25,
                  flipped: false,
                  flipProgress: 0,
                  looseness: 0,
                });
                playSimpleSe('get', muted);
                setBattleState((prev) => ({
                  ...prev,
                  turn: 'player',
                  message: `⚡野良レア「${intrMenko.name}」がフラッと乱入！返して奪え！`,
                }));
                return;
              }
            }

            setBattleState((prev) => ({
              ...prev,
              turn: 'player',
              message: endureRef.current.counterBuff
                ? '🔥カウンター闘気発動中(1.3倍)！倍返しで叩きつけろ！'
                : isCum
                ? `お前のターン！（残り打撃 ${currentPlayerQueue.length}回）`
                : 'お前のターンや！狙いをつけて叩きつけろ！',
            }));
          }, cpuSlam.triggeredTease || cpuSlam.enduredByDefender ? 1500 : 1200);
        });
      }, 480);
    },
    [selectedRivalId, triggerWindupAndSlam, executeSlam, concludeMatch, activeStoryStage, muted]
  );

  const launchBattleWithTurn = (firstTurn) => {
    const rival = CPU_RIVALS.find((r) => r.id === selectedRivalId) || CPU_RIVALS[0];
    const initialPieces = [];
    let cpuRemainingQueue = [];
    const enemyPool = activeStoryStage ? activeStoryStage.enemyDeck : rival.deck;

    if (battleMode === 'single') {
      const cpuMenkoId = enemyPool[Math.floor(Math.random() * enemyPool.length)];
      const cpuMenko = MENKO_LIST.find((m) => m.id === cpuMenkoId) || MENKO_LIST[0];
      initialPieces.push({
        uid: `cpu_single_${Date.now()}`,
        menko: cpuMenko,
        owner: 'cpu',
        x: 170,
        y: 155,
        vx: 0,
        vy: 0,
        radius: 30,
        angle: 0,
        flipped: false,
        flipProgress: 0,
        looseness: 0,
      });
    } else {
      const fullEnemyDeck = [...enemyPool, ...rival.deck, ...enemyPool].slice(0, selectedHand.length);
      const fieldCount = Math.min(2, fullEnemyDeck.length);
      const onField = fullEnemyDeck.slice(0, fieldCount);
      cpuRemainingQueue = fullEnemyDeck;

      onField.forEach((mId, idx) => {
        const menko = MENKO_LIST.find((m) => m.id === mId) || MENKO_LIST[0];
        const offsetX = fieldCount === 1 ? 170 : 125 + idx * 90;
        initialPieces.push({
          uid: `cpu_cum_${idx}_${Date.now()}`,
          menko,
          owner: 'cpu',
          x: offsetX,
          y: 145 + (idx % 2) * 20,
          vx: 0,
          vy: 0,
          radius: 27,
          angle: (idx - 0.5) * 0.1,
          flipped: false,
          flipProgress: 0,
          looseness: 0,
        });
      });
    }

    piecesRef.current = initialPieces;
    effectsRef.current = [];
    particlesRef.current = [];
    floatingLabelsRef.current = [];
    onomatopoeiaRef.current = null;
    slamAnimRef.current = null;
    teaseBannerRef.current = null;
    endureShieldRef.current = null;
    intruderSpawnedRef.current = false;
    wobblePhaseRef.current = 0;
    cpuEndureCountRef.current = 0;
    endureRef.current = { locked: false, result: 'none', counterBuff: false };
    setPlayerCounterReady(false);
    setEndureUi({ active: false, gauge: 20, dir: 1, locked: false, result: 'none' });
    setSenryuOverlay(null);
    setRivalShockCutin(null);

    const initPlayerQ = [...selectedHand];
    setBattleState({
      turn: firstTurn,
      message:
        firstTurn === 'player'
          ? 'お前の先攻！長押しタメ or タップで叩きつけろ！'
          : '相手の先攻！タイミングを合わせて「こらえる」を狙え！',
      aimX: 170,
      aimY: 155,
      gaugeVal: 50,
      gaugeDir: 1,
      playerQueue: initPlayerQ,
      cpuQueue: cpuRemainingQueue,
      capturedByPlayer: [],
      capturedByCpu: [],
      resultSummary: null,
    });
    setScreen('battle');

    if (firstTurn === 'cpu') {
      runCpuTurn(battleMode === 'cumulative', initPlayerQ, cpuRemainingQueue, [], []);
    }
  };

  useEffect(() => {
    if (screen !== 'battle' || battleState.turn !== 'player') return;
    const timer = setInterval(() => {
      setBattleState((prev) => {
        let nextVal = prev.gaugeVal + prev.gaugeDir * 4.8;
        let nextDir = prev.gaugeDir;
        if (nextVal >= 100) {
          nextVal = 100;
          nextDir = -1;
        } else if (nextVal <= 0) {
          nextVal = 0;
          nextDir = 1;
        }
        return { ...prev, gaugeVal: nextVal, gaugeDir: nextDir };
      });
    }, 28);
    return () => clearInterval(timer);
  }, [screen, battleState.turn]);

  const startPassionCharge = () => {
    if (battleState.turn !== 'player' || battleState.playerQueue.length === 0) return;
    setIsCharging(true);
    chargeValRef.current = 15;
    setChargePower(15);
    playSimpleSe('castanet', muted);

    if (chargeTimerRef.current) clearInterval(chargeTimerRef.current);
    chargeTimerRef.current = setInterval(() => {
      chargeValRef.current = Math.min(100, chargeValRef.current + 6);
      setChargePower(chargeValRef.current);
    }, 35);
  };

  const releaseAndSlam = () => {
    if (chargeTimerRef.current) {
      clearInterval(chargeTimerRef.current);
      chargeTimerRef.current = null;
    }
    if (!isCharging && battleState.turn !== 'player') return;
    setIsCharging(false);

    if (battleState.turn !== 'player' || battleState.playerQueue.length === 0) return;

    const currentMenkoId = battleState.playerQueue[0];
    const menko = MENKO_LIST.find((m) => m.id === currentMenkoId) || MENKO_LIST[0];
    const isCum = battleMode === 'cumulative';

    const diffFromCenter = Math.abs(50 - battleState.gaugeVal);
    const accuracy = Math.max(0.1, 1 - diffFromCenter / 50);
    const cBonus = chargeValRef.current / 100;
    const counterMult = playerCounterReady ? 1.3 : 1.0;

    chargeValRef.current = 0;
    setChargePower(0);
    setPlayerCounterReady(false);

    const isWobble =
      activeStoryStage &&
      (activeStoryStage.gimmick === 'wobble' || activeStoryStage.gimmick === 'wobble_intruder');
    const actualAimX = isWobble
      ? Math.max(45, Math.min(295, battleState.aimX + Math.sin(wobblePhaseRef.current) * 32))
      : battleState.aimX;
    const actualAimY = battleState.aimY;

    setBattleState((prev) => ({
      ...prev,
      turn: 'animating',
      message: counterMult > 1
        ? '🔥カウンター闘気爆発！！倍返しの一撃…！！'
        : cBonus >= 0.7
        ? '🔥情熱MAX！！渾身の振り下ろし…！！'
        : 'オーレ！！振りかぶって…！！',
    }));

    triggerWindupAndSlam('player', menko, actualAimX, actualAimY, cBonus, () => {
      const { rankObj, isCritical, newlyFlippedMenkos, wobbledCount, triggeredTease, enduredByDefender } = executeSlam(
        'player',
        menko,
        actualAimX,
        actualAimY,
        accuracy,
        isCum,
        cBonus,
        counterMult
      );

      const flippedIds = newlyFlippedMenkos.map((m) => m.id);
      const nextPlayerQueue = isCum ? battleState.playerQueue.slice(1) : [...battleState.playerQueue];
      const nextCapturedByPlayer = [...battleState.capturedByPlayer, ...flippedIds];

      setTimeout(() => {
        piecesRef.current = piecesRef.current.filter((p) => !p.flipped);
      }, triggeredTease ? 1200 : 850);

      const hitPrefix = isCritical ? '💥会心の一撃！！' : rankObj.text;
      setBattleState((prev) => ({
        ...prev,
        playerQueue: nextPlayerQueue,
        capturedByPlayer: nextCapturedByPlayer,
        message: enduredByDefender
          ? `${hitPrefix} 相手が「こらえる」で耐えた！だがグラグラだ！`
          : flippedIds.length > 0
          ? `${hitPrefix} ${flippedIds.length}枚ひっくり返してゲットだぜ！`
          : wobbledCount > 0
          ? `${hitPrefix} 浮き上がった！「グラグラ！」次で返せるぞ！`
          : `${hitPrefix} 重くてビクともせえへん！`,
      }));

      setTimeout(() => {
        const cpuOnFieldCount = piecesRef.current.filter((p) => p.owner === 'cpu' && !p.flipped).length;

        if (!isCum && cpuOnFieldCount === 0) {
          concludeMatch(nextCapturedByPlayer, battleState.capturedByCpu, true);
          return;
        }

        if (isCum && nextPlayerQueue.length === 0 && battleState.cpuQueue.length === 0) {
          const plyRemainOnField = piecesRef.current.filter((p) => p.owner === 'player' && !p.flipped).length;
          const cpuRemainOnField = piecesRef.current.filter((p) => p.owner === 'cpu' && !p.flipped).length;
          const isWin =
            nextCapturedByPlayer.length > battleState.capturedByCpu.length ||
            (nextCapturedByPlayer.length === battleState.capturedByCpu.length && plyRemainOnField >= cpuRemainOnField);
          concludeMatch(nextCapturedByPlayer, battleState.capturedByCpu, isWin);
          return;
        }

        if (isCum && cpuOnFieldCount === 0) {
          const rival = CPU_RIVALS.find((r) => r.id === selectedRivalId) || CPU_RIVALS[0];
          const enemyPool = activeStoryStage ? activeStoryStage.enemyDeck : rival.deck;
          const refillId =
            battleState.cpuQueue.length > 0
              ? battleState.cpuQueue[0]
              : enemyPool[Math.floor(Math.random() * enemyPool.length)];
          const refillMenko = MENKO_LIST.find((m) => m.id === refillId) || MENKO_LIST[0];
          piecesRef.current.push({
            uid: `cpu_sub_${Date.now()}`,
            menko: refillMenko,
            owner: 'cpu',
            x: 170,
            y: 145,
            vx: 0,
            vy: 0,
            radius: 27,
            angle: 0,
            flipped: false,
            flipProgress: 0,
            looseness: 0,
          });
        }

        runCpuTurn(isCum, nextPlayerQueue, battleState.cpuQueue, nextCapturedByPlayer, battleState.capturedByCpu);
      }, triggeredTease || enduredByDefender ? 1600 : 1250);
    });
  };

  useEffect(() => {
    if (screen !== 'battle') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const render = () => {
      const W = canvas.width;
      const H = canvas.height;
      wobblePhaseRef.current += 0.08;

      if (hitStopRef.current > 0) {
        hitStopRef.current -= 1;
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }

      ctx.save();
      if (shakeRef.current > 0.3) {
        const sx = (Math.random() - 0.5) * shakeRef.current;
        const sy = (Math.random() - 0.5) * shakeRef.current;
        ctx.translate(sx, sy);
        shakeRef.current *= 0.84;
      } else {
        shakeRef.current = 0;
      }

      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-20, -20, W + 40, H + 40);

      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 128, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(217, 119, 6, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 72, 0, Math.PI * 2);
      ctx.stroke();

      piecesRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.86;
        p.vy *= 0.86;

        const distFromCenter = Math.hypot(p.x - W / 2, p.y - H / 2);
        if (distFromCenter > 134 && !p.flipped) {
          p.flipped = true;
          p.flipProgress = 0.05;
        }
        if (p.x < 34) { p.x = 34; p.vx *= -0.5; }
        if (p.x > W - 34) { p.x = W - 34; p.vx *= -0.5; }
        if (p.y < 34) { p.y = 34; p.vy *= -0.5; }
        if (p.y > H - 34) { p.y = H - 34; p.vy *= -0.5; }

        if (p.flipped) {
          const inSlowZone = p.isTeasing && p.flipProgress > 0.35 && p.flipProgress < 0.62;
          const step = inSlowZone ? 0.012 : p.isTeasing ? 0.035 : 0.065;
          p.flipProgress = Math.min(1, p.flipProgress + step);
          p.angle += inSlowZone ? 0.05 : 0.18;
        }

        const drawPiece =
          !p.flipped && (p.looseness || 0) > 0
            ? { ...p, x: p.x + Math.sin(wobblePhaseRef.current * 4) * 2.2 }
            : p;

        ctx.save();
        if (p.flipped) {
          const jumpScale = 1 + Math.sin(p.flipProgress * Math.PI) * (p.isTeasing ? 0.65 : 0.45);
          const flipWidthScale = Math.max(0.14, Math.abs(Math.cos(p.flipProgress * Math.PI)));
          ctx.translate(drawPiece.x, drawPiece.y - Math.sin(p.flipProgress * Math.PI) * (p.isTeasing ? 28 : 18));
          ctx.scale(flipWidthScale * jumpScale, jumpScale);
          drawMenkoCanvas(ctx, { ...drawPiece, x: 0, y: 0 });
        } else {
          drawMenkoCanvas(ctx, drawPiece);
        }
        ctx.restore();

        if (!p.flipped && (p.looseness || 0) > 0) {
          ctx.save();
          ctx.fillStyle = '#dc2626';
          ctx.font = '900 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('グラグラ!', p.x, p.y - p.radius - 6);
          ctx.restore();
        }
      });

      if (endureShieldRef.current && endureShieldRef.current.alpha > 0.04) {
        const es = endureShieldRef.current;
        es.r += 3.2;
        es.alpha *= 0.91;
        ctx.save();
        ctx.strokeStyle = `rgba(37, 99, 235, ${es.alpha})`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(es.x, es.y, es.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if ((isCharging || playerCounterReady) && currentHandMenko && battleState.turn === 'player') {
        const pulse = 1 + Math.sin(wobblePhaseRef.current * 5) * 0.08 + (chargePower / 100) * 0.45;
        ctx.save();
        ctx.translate(W / 2, H - 45);
        ctx.fillStyle = playerCounterReady
          ? 'rgba(37, 99, 235, 0.35)'
          : `rgba(239, 68, 68, ${0.25 + (chargePower / 100) * 0.4})`;
        ctx.beginPath();
        ctx.arc(0, 0, 44 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.scale(pulse, pulse);
        drawMenkoCanvas(ctx, {
          menko: currentHandMenko,
          x: 0,
          y: 0,
          radius: 30,
          angle: Math.sin(wobblePhaseRef.current * 6) * 0.15,
          flipped: false,
        });
        ctx.restore();
      }

      if (slamAnimRef.current) {
        const sa = slamAnimRef.current;
        const speedStep = sa.owner === 'cpu' ? 0.025 : 0.044;
        const isSlowImpact = sa.progress > 0.62 && sa.progress < 0.90;
        sa.progress = Math.min(1, sa.progress + (isSlowImpact ? speedStep * 0.5 : speedStep));

        let curX = sa.targetX;
        let curY = sa.targetY;
        let scale = 1.0;
        let rot = 0;

        if (sa.progress < 0.42) {
          const t = sa.progress / 0.42;
          const easeOut = 1 - Math.pow(1 - t, 2);
          curX = sa.startX + (sa.targetX - sa.startX) * 0.35 * easeOut;
          curY = sa.startY + (sa.owner === 'player' ? -145 : 55) * easeOut;
          scale = 1.0 + (1.05 + sa.chargeBonus * 0.35) * easeOut;
          rot = (sa.owner === 'player' ? -0.42 : 0.42) * easeOut;
        } else {
          const t = (sa.progress - 0.42) / 0.58;
          const easeIn = t * t;
          const peakX = sa.startX + (sa.targetX - sa.startX) * 0.35;
          const peakY = sa.startY + (sa.owner === 'player' ? -145 : 55);
          const peakScale = 2.05 + sa.chargeBonus * 0.35;
          curX = peakX + (sa.targetX - peakX) * easeIn;
          curY = peakY + (sa.targetY - peakY) * easeIn;
          scale = peakScale - (peakScale - 1.05) * easeIn;
          rot = (sa.owner === 'player' ? -0.42 : 0.42) * (1 - easeIn);
        }

        if (isSlowImpact) {
          ctx.save();
          ctx.strokeStyle = sa.owner === 'cpu' ? 'rgba(37, 99, 235, 0.32)' : 'rgba(220, 38, 38, 0.32)';
          ctx.lineWidth = 3;
          for (let i = 0; i < 16; i++) {
            const ang = (Math.PI * 2 * i) / 16 + sa.progress;
            ctx.beginPath();
            ctx.moveTo(sa.targetX + Math.cos(ang) * 55, sa.targetY + Math.sin(ang) * 55);
            ctx.lineTo(sa.targetX + Math.cos(ang) * 180, sa.targetY + Math.sin(ang) * 180);
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.save();
        ctx.fillStyle = `rgba(15, 23, 42, ${0.15 + sa.progress * 0.35})`;
        ctx.beginPath();
        ctx.ellipse(sa.targetX, sa.targetY + 8, 34 * scale, 16 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (sa.progress >= 0.42) {
          ctx.save();
          ctx.strokeStyle = sa.chargeBonus >= 0.6 ? 'rgba(220, 38, 38, 0.65)' : 'rgba(249, 115, 22, 0.45)';
          ctx.lineWidth = 16;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(curX, curY - 40);
          ctx.lineTo(curX, curY);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(curX, curY);
        ctx.scale(scale, scale);
        drawMenkoCanvas(ctx, {
          menko: sa.menko,
          x: 0,
          y: 0,
          radius: 30,
          angle: rot,
          flipped: false,
        });
        ctx.restore();
      }

      effectsRef.current = effectsRef.current.filter((ef) => ef.alpha > 0.03);
      effectsRef.current.forEach((ef) => {
        ef.r += (ef.maxR - ef.r) * 0.24;
        ef.alpha *= 0.9;

        ctx.save();
        ctx.strokeStyle =
          ef.lv >= 8 ? `rgba(220, 38, 38, ${ef.alpha})` : `rgba(245, 158, 11, ${ef.alpha})`;
        ctx.lineWidth = ef.lv >= 8 ? 6 : 3.5;
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2);
        ctx.stroke();

        if (ef.rose) {
          ctx.fillStyle = `rgba(225, 29, 72, ${ef.alpha})`;
          for (let i = 0; i < 6; i++) {
            const ang = (i * Math.PI) / 3 + ef.r * 0.05;
            ctx.beginPath();
            ctx.arc(ef.x + Math.cos(ang) * ef.r * 0.82, ef.y + Math.sin(ang) * ef.r * 0.82, 5.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      });

      particlesRef.current = particlesRef.current.filter((pt) => pt.alpha > 0.04);
      particlesRef.current.forEach((pt) => {
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.14;
        pt.rot += pt.vrot;
        pt.alpha *= 0.94;

        ctx.save();
        ctx.globalAlpha = pt.alpha;
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        if (pt.isPetal) {
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size, pt.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      floatingLabelsRef.current = floatingLabelsRef.current.filter((fl) => fl.alpha > 0.04);
      floatingLabelsRef.current.forEach((fl) => {
        fl.y -= 0.7;
        fl.alpha *= 0.95;
        ctx.save();
        ctx.globalAlpha = fl.alpha;
        ctx.font = '900 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      });

      if (teaseBannerRef.current && teaseBannerRef.current.alpha > 0.04) {
        const tb = teaseBannerRef.current;
        ctx.save();
        ctx.globalAlpha = tb.alpha;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath();
        ctx.roundRect(W / 2 - 125, 16, 250, 32, 16);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.font = '900 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tb.text, W / 2, 32);
        ctx.restore();

        tb.alpha *= 0.968;
      }

      if (onomatopoeiaRef.current && onomatopoeiaRef.current.alpha > 0.04) {
        const ono = onomatopoeiaRef.current;
        ctx.save();
        ctx.globalAlpha = ono.alpha;
        ctx.translate(W / 2, ono.y);
        ctx.rotate(-0.08);
        const fontSize = Math.round(20 * ono.scale);
        ctx.font = `900 ${fontSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = ono.stroke;
        ctx.strokeText(ono.text, 0, 0);
        ctx.fillStyle = ono.color;
        ctx.fillText(ono.text, 0, 0);
        ctx.restore();

        ono.y -= 0.45;
        ono.alpha *= 0.955;
      }

      if (battleState.turn === 'player') {
        const isWobble =
          activeStoryStage &&
          (activeStoryStage.gimmick === 'wobble' || activeStoryStage.gimmick === 'wobble_intruder');
        const drawX = isWobble
          ? Math.max(45, Math.min(W - 45, battleState.aimX + Math.sin(wobblePhaseRef.current) * 32))
          : battleState.aimX;

        ctx.save();
        ctx.strokeStyle = isWobble ? '#db2777' : '#2563eb';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(drawX, battleState.aimY, 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(drawX - 10, battleState.aimY);
        ctx.lineTo(drawX + 10, battleState.aimY);
        ctx.moveTo(drawX, battleState.aimY - 10);
        ctx.lineTo(drawX, battleState.aimY + 10);
        ctx.stroke();
        ctx.restore();
      }

      if (flashAlphaRef.current > 0.02) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flashAlphaRef.current})`;
        ctx.fillRect(0, 0, W, H);
        flashAlphaRef.current *= 0.82;
      }

      ctx.restore();
      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [screen, battleState.turn, battleState.aimX, battleState.aimY, activeStoryStage, isCharging, chargePower, battleState.playerQueue, playerCounterReady]);

  const handleCanvasPointer = (e) => {
    if (battleState.turn !== 'player') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = Math.max(45, Math.min(canvas.width - 45, (e.clientX - rect.left) * scaleX));
    const y = Math.max(45, Math.min(canvas.height - 45, (e.clientY - rect.top) * scaleY));
    setBattleState((prev) => ({ ...prev, aimX: x, aimY: y }));
  };

  const pullGacha = () => {
    if (coins < 100 || gachaTearing) return;
    setGachaTearing(true);
    setGachaResult(null);
    playSimpleSe('tick', muted);
    setTimeout(() => playSimpleSe('tick', muted), 140);
    setTimeout(() => playSimpleSe('castanet', muted), 280);

    setTimeout(() => {
      const rand = Math.random();
      let targetRarity = 'N';
      if (rand > 0.94) targetRarity = 'UR';
      else if (rand > 0.78) targetRarity = 'SR';
      else if (rand > 0.48) targetRarity = 'R';

      const pool = MENKO_LIST.filter((m) => m.rarity === targetRarity);
      const picked = pool[Math.floor(Math.random() * pool.length)] || MENKO_LIST[0];
      const prevCount = inventory[picked.id] || 0;
      const nextInv = { ...inventory, [picked.id]: prevCount + 1 };
      const nextCoins = coins - 100;

      saveProgress(nextInv, nextCoins, wins, clearedStages);
      setCoins(nextCoins);
      setGachaTearing(false);
      setGachaResult({ menko: picked, isNew: prevCount === 0, newCount: prevCount + 1 });
      if (targetRarity === 'UR' || targetRarity === 'SR') {
        playSimpleSe('get', muted);
      }
    }, 480);
  };

  const shareLine = () => {
    const text = `『情熱のフラ・メンコ』でストーリー${clearedStages.length}/15制覇＆図鑑${uniqueOwnedCount}/100種達成！オーレ！`;
    const url = typeof window !== 'undefined' ? window.location.origin : 'https://jonetsu-flamenko.vercel.app';
    window.open(
      `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
      '_blank'
    );
  };

  const currentChapterObj = STORY_CHAPTERS.find((c) => c.ch === selectedChapter) || STORY_CHAPTERS[0];
  const currentRival = CPU_RIVALS.find((r) => r.id === selectedRivalId) || CPU_RIVALS[0];
  const carmenMenko = MENKO_LIST.find((m) => m.id === 10);
  const currentHandMenko =
    battleState.playerQueue.length > 0
      ? MENKO_LIST.find((m) => m.id === battleState.playerQueue[0])
      : null;

  // 川柳モーダルを閉じたときの処理（勝利ジングルを鳴らして専用リザルト画面を披露）
  const closeSenryuAndShowResult = () => {
    setSenryuOverlay(null);
    playSimpleSe('get', muted);
  };

  return (
    <div style={{ maxWidth: '460px', margin: '0 auto', padding: '10px 8px 28px' }}>
      <style>{`
        @keyframes stamp-slam {
          0% { transform: scale(2.6) rotate(-18deg); opacity: 0; }
          65% { transform: scale(0.95) rotate(-6deg); opacity: 1; }
          100% { transform: scale(1) rotate(-8deg); opacity: 1; }
        }
        .animate-stamp-slam {
          animation: stamp-slam 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* 🎬 勝利後ルパン・タイプライター風「情熱川柳」フルスクリーン演出（全32種） */}
      {senryuOverlay && (
        <div
          onClick={() => senryuOverlay.finished && closeSenryuAndShowResult()}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            backgroundColor: '#09090b',
            color: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            cursor: senryuOverlay.finished ? 'pointer' : 'default',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              fontWeight: '900',
              letterSpacing: '4px',
              color: '#facc15',
              marginBottom: '22px',
            }}
          >
            ― 情熱の勝利川柳 ―
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              alignItems: 'center',
              minHeight: '185px',
              justifyContent: 'center',
            }}
          >
            {(() => {
              let remaining = senryuOverlay.charCount;
              return senryuOverlay.lines.map((line, lineIdx) => {
                const take = Math.max(0, Math.min(line.length, remaining));
                remaining -= take;
                const visibleText = line.slice(0, take);
                return (
                  <div
                    key={lineIdx}
                    style={{
                      fontSize: '30px',
                      fontWeight: '900',
                      letterSpacing: '3px',
                      fontFamily: 'serif',
                      color: '#ffffff',
                      textShadow: '0 0 14px rgba(250, 204, 21, 0.45)',
                      minHeight: '42px',
                    }}
                  >
                    {visibleText}
                    {take > 0 && take < line.length && (
                      <span style={{ color: '#ef4444' }}>▌</span>
                    )}
                  </div>
                );
              });
            })()}
          </div>

          {senryuOverlay.finished && (
            <div style={{ marginTop: '24px', textAlign: 'center' }}>
              <div
                className="animate-stamp-slam"
                style={{
                  display: 'inline-block',
                  border: '4px solid #ef4444',
                  color: '#ef4444',
                  fontSize: '20px',
                  fontWeight: '900',
                  padding: '6px 16px',
                  borderRadius: '8px',
                  letterSpacing: '3px',
                  marginBottom: '22px',
                  boxShadow: '0 0 20px rgba(239, 68, 68, 0.4)',
                }}
              >
                オーレ！大勝利
              </div>

              <div>
                <button
                  onClick={closeSenryuAndShowResult}
                  style={{
                    backgroundColor: '#facc15',
                    color: '#18181b',
                    fontSize: '15px',
                    fontWeight: '900',
                    padding: '12px 28px',
                    borderRadius: '999px',
                    border: 'none',
                    boxShadow: '0 4px 16px rgba(250, 204, 21, 0.45)',
                  }}
                >
                  戦利品を確認する ▶
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div
        style={{
          backgroundColor: '#e2e8f0',
          borderRadius: '22px',
          padding: '12px',
          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.14)',
          border: '3px solid #cbd5e1',
        }}
      >
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            border: '4px solid #d97706',
            overflow: 'hidden',
          }}
        >
          {/* ヘッダーバー */}
          <div
            style={{
              backgroundColor: '#dc2626',
              color: '#ffffff',
              padding: '8px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: '10px', fontWeight: '700', color: '#fef08a' }}>SUNミニゲーム第4弾</div>
              <div style={{ fontSize: '17px', fontWeight: '900', letterSpacing: '0.5px' }}>情熱のフラ・メンコ</div>
            </div>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span
                style={{
                  backgroundColor: '#fef08a',
                  color: '#991b1b',
                  fontSize: '11px',
                  fontWeight: '900',
                  padding: '3px 8px',
                  borderRadius: '999px',
                }}
              >
                図鑑 {uniqueOwnedCount}/100 ({totalOwnedCount}枚)
              </span>
              <button
                onClick={() => setMuted(!muted)}
                style={{
                  backgroundColor: '#991b1b',
                  color: '#fff',
                  fontSize: '11px',
                  padding: '4px 7px',
                  borderRadius: '6px',
                }}
              >
                {muted ? '🔇' : '🔊'}
              </button>
            </div>
          </div>

          {/* ステータスバー */}
          <div
            style={{
              backgroundColor: '#fffbeb',
              borderBottom: '2px solid #fde68a',
              padding: '6px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '12px',
              fontWeight: '800',
            }}
          >
            <span>🪙 {coins}</span>
            <span>📖 制覇 {clearedStages.length}/15</span>
            <span>🏆 {wins}勝</span>
            <button
              onClick={() => setShowHelp(true)}
              style={{
                backgroundColor: '#f59e0b',
                color: '#fff',
                fontSize: '11px',
                fontWeight: '800',
                padding: '2px 8px',
                borderRadius: '6px',
              }}
            >
              遊び方
            </button>
          </div>

          {/* ================= ホーム画面 ================= */}
          {screen === 'home' && (
            <div style={{ padding: '12px' }}>
              <div
                style={{
                  backgroundColor: '#fff7ed',
                  border: '2px solid #fdba74',
                  borderRadius: '12px',
                  padding: '9px',
                  display: 'flex',
                  gap: '10px',
                  alignItems: 'center',
                  marginBottom: '10px',
                }}
              >
                <div style={{ flexShrink: 0 }}>
                  <MenkoSVG menko={carmenMenko} size={72} />
                </div>
                <div style={{ fontSize: '11.5px', color: '#431407' }}>
                  <div style={{ fontWeight: '900', color: '#c2410c', marginBottom: '2px' }}>
                    長押し情熱タメ＆鉄壁「こらえる」パリィ！
                  </div>
                  相手の攻撃も青芯「こらえる！」で耐え抜けばカウンター1.3倍！会心の一撃なら相手のこらえも貫通や！
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
                <button
                  onClick={() => setHomeTab('story')}
                  style={{
                    padding: '9px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: '900',
                    backgroundColor: homeTab === 'story' ? '#dc2626' : '#f1f5f9',
                    color: homeTab === 'story' ? '#fff' : '#475569',
                    border: homeTab === 'story' ? '2px solid #991b1b' : '2px solid #cbd5e1',
                  }}
                >
                  🗺 全5章ストーリー
                </button>
                <button
                  onClick={() => setHomeTab('free')}
                  style={{
                    padding: '9px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: '900',
                    backgroundColor: homeTab === 'free' ? '#2563eb' : '#f1f5f9',
                    color: homeTab === 'free' ? '#fff' : '#475569',
                    border: homeTab === 'free' ? '2px solid #1e40af' : '2px solid #cbd5e1',
                  }}
                >
                  ⚔️ フリー真剣勝負
                </button>
              </div>

              {homeTab === 'story' ? (
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px', marginBottom: '8px' }}>
                    {STORY_CHAPTERS.map((c) => {
                      const chUnlocked = isChapterUnlocked(c.ch);
                      const chClearedCount = c.stages.filter((s) => clearedStages.includes(s.id)).length;
                      const active = selectedChapter === c.ch;
                      return (
                        <button
                          key={c.ch}
                          onClick={() => setSelectedChapter(c.ch)}
                          style={{
                            padding: '6px 2px',
                            borderRadius: '8px',
                            backgroundColor: active ? '#ea580c' : chUnlocked ? '#fff7ed' : '#e2e8f0',
                            color: active ? '#fff' : chUnlocked ? '#9a3412' : '#64748b',
                            border: active ? '2px solid #9a3412' : '1px solid #cbd5e1',
                            fontSize: '11px',
                            fontWeight: '900',
                          }}
                        >
                          {chUnlocked ? `第${c.ch}章` : `🔒第${c.ch}章`}
                          <div style={{ fontSize: '9px', opacity: 0.9 }}>
                            {chClearedCount === 3 ? '👑済' : `${chClearedCount}/3`}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    style={{
                      backgroundColor: '#fef2f2',
                      border: '2px solid #fecaca',
                      borderRadius: '10px',
                      padding: '8px',
                      marginBottom: '8px',
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: '900', color: '#991b1b' }}>
                      {currentChapterObj.title}
                    </div>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: '#dc2626' }}>
                      {currentChapterObj.gimmickLabel}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {currentChapterObj.stages.map((st) => {
                      const unlocked = isStageUnlocked(st.id);
                      const isCleared = clearedStages.includes(st.id);
                      const bonusM = MENKO_LIST.find((m) => m.id === st.bonusMenkoId);

                      if (!unlocked) {
                        return (
                          <div
                            key={st.id}
                            style={{
                              backgroundColor: '#f1f5f9',
                              border: '2px dashed #cbd5e1',
                              borderRadius: '10px',
                              padding: '10px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              color: '#64748b',
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '12px', fontWeight: '900' }}>🔒 {st.name}</div>
                              <div style={{ fontSize: '10.5px' }}>前のステージをクリアすると解放されるで！</div>
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: '900', padding: '6px 10px', backgroundColor: '#e2e8f0', borderRadius: '6px' }}>
                              未解放
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={st.id}
                          style={{
                            backgroundColor: isCleared ? '#f0fdf4' : '#ffffff',
                            border: isCleared ? '2px solid #86efac' : '2px solid #f97316',
                            borderRadius: '10px',
                            padding: '8px 10px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '12.5px', fontWeight: '900', color: '#1e293b' }}>
                              {isCleared ? '✅ ' : '🔥 '}
                              {st.name}
                            </div>
                            <div style={{ fontSize: '10.5px', color: '#475569', marginTop: '1px' }}>{st.desc}</div>
                            <div style={{ fontSize: '10px', fontWeight: '800', color: '#d97706', marginTop: '2px' }}>
                              ルール: {st.mode === 'single' ? '1枚タイマン' : `累積(${st.handLimit}回)`} / 報酬: 🪙{st.rewardCoins}
                              {!isCleared && bonusM ? ` ＋ 初回「${bonusM.name}」` : ''}
                            </div>
                          </div>
                          <button
                            onClick={() => startStoryStageSetup(st)}
                            style={{
                              flexShrink: 0,
                              backgroundColor: isCleared ? '#0d9488' : '#ea580c',
                              color: '#fff',
                              fontSize: '12px',
                              fontWeight: '900',
                              padding: '9px 12px',
                              borderRadius: '8px',
                              boxShadow: isCleared ? '0 3px 0 #115e59' : '0 3px 0 #9a3412',
                            }}
                          >
                            {isCleared ? '再戦！' : '挑む！'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ fontSize: '12px', fontWeight: '900', marginBottom: '5px' }}>⚔️ ルール選択</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
                    <button
                      onClick={() => setBattleMode('single')}
                      style={{
                        padding: '8px 6px',
                        borderRadius: '10px',
                        backgroundColor: battleMode === 'single' ? '#dc2626' : '#f8fafc',
                        color: battleMode === 'single' ? '#fff' : '#334155',
                        border: battleMode === 'single' ? '2px solid #991b1b' : '2px solid #cbd5e1',
                      }}
                    >
                      <div style={{ fontSize: '12px', fontWeight: '900' }}>🔥 1枚タイマン</div>
                      <div style={{ fontSize: '10px' }}>相手1枚と一騎打ち</div>
                    </button>
                    <button
                      disabled={totalOwnedCount <= 1}
                      onClick={() => setBattleMode('cumulative')}
                      style={{
                        padding: '8px 6px',
                        borderRadius: '10px',
                        backgroundColor:
                          totalOwnedCount <= 1
                            ? '#e2e8f0'
                            : battleMode === 'cumulative'
                            ? '#2563eb'
                            : '#f8fafc',
                        color:
                          totalOwnedCount <= 1
                            ? '#94a3b8'
                            : battleMode === 'cumulative'
                            ? '#fff'
                            : '#334155',
                        border: battleMode === 'cumulative' ? '2px solid #1e40af' : '2px solid #cbd5e1',
                      }}
                    >
                      <div style={{ fontSize: '12px', fontWeight: '900' }}>🎴 累積バトル</div>
                      <div style={{ fontSize: '10px' }}>
                        {totalOwnedCount <= 1 ? '所持2枚以上で解放' : '手札2〜5回・奪い合い'}
                      </div>
                    </button>
                  </div>

                  <div style={{ fontSize: '12px', fontWeight: '900', marginBottom: '5px' }}>👤 対戦相手</div>
                  <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '4px' }}>
                    {CPU_RIVALS.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => setSelectedRivalId(r.id)}
                        style={{
                          flexShrink: 0,
                          padding: '6px 10px',
                          borderRadius: '8px',
                          fontSize: '11px',
                          fontWeight: '900',
                          backgroundColor: selectedRivalId === r.id ? '#2563eb' : '#f1f5f9',
                          color: selectedRivalId === r.id ? '#fff' : '#334155',
                          border: selectedRivalId === r.id ? '2px solid #1e40af' : '2px solid #cbd5e1',
                        }}
                      >
                        Lv.{r.id} {r.name.split('・')[0]}
                      </button>
                    ))}
                  </div>
                  <div
                    style={{
                      marginTop: '6px',
                      backgroundColor: '#eff6ff',
                      border: '2px solid #bfdbfe',
                      borderRadius: '10px',
                      padding: '8px',
                      marginBottom: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', fontWeight: '900', color: '#1e3a8a' }}>
                      <span>{currentRival.name}</span>
                      <span>賞金: 🪙{currentRival.reward}</span>
                    </div>
                    <div style={{ fontSize: '11px', color: '#1e40af' }}>{currentRival.desc}</div>
                  </div>

                  <button
                    onClick={startFreeBattleSetup}
                    style={{
                      width: '100%',
                      backgroundColor: '#2563eb',
                      color: '#fff',
                      fontSize: '15px',
                      fontWeight: '900',
                      padding: '12px',
                      borderRadius: '12px',
                      boxShadow: '0 4px 0 #1e3a8a',
                    }}
                  >
                    手札を選んでフリー勝負へ！ ➔
                  </button>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                <button
                  onClick={() => {
                    setGachaResult(null);
                    setScreen('gacha');
                  }}
                  style={{
                    backgroundColor: '#eab308',
                    color: '#422006',
                    fontSize: '13px',
                    fontWeight: '900',
                    padding: '10px',
                    borderRadius: '10px',
                    boxShadow: '0 3px 0 #a16207',
                  }}
                >
                  🎁 駄菓子屋くじ
                </button>
                <button
                  onClick={() => setScreen('dex')}
                  style={{
                    backgroundColor: '#0d9488',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: '900',
                    padding: '10px',
                    borderRadius: '10px',
                    boxShadow: '0 3px 0 #115e59',
                  }}
                >
                  📖 100種図鑑
                </button>
              </div>

              <button
                onClick={shareLine}
                style={{
                  width: '100%',
                  backgroundColor: '#06c755',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '900',
                  padding: '9px',
                  borderRadius: '10px',
                }}
              >
                LINEで戦績をシェアする
              </button>
            </div>
          )}

          {/* ================= 出撃手札選択画面 ================= */}
          {screen === 'select_hand' && (
            <div style={{ padding: '12px' }}>
              <div style={{ fontSize: '15px', fontWeight: '900', color: '#991b1b', marginBottom: '3px' }}>
                {battleMode === 'single'
                  ? '🔥 1枚タイマン：勝負に出す1枚を選べ！'
                  : `🎴 累積バトル：手札を2〜${getHandLimit()}枚選べ！`}
              </div>
              {activeStoryStage && (
                <div style={{ fontSize: '11px', fontWeight: '800', color: '#d97706', marginBottom: '4px' }}>
                  ステージ: {activeStoryStage.name}
                </div>
              )}
              <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px' }}>
                ※選んだ枚数分だけ打てるで！負けて裏返されると相手に奪われるぞ！
              </div>

              <div
                style={{
                  backgroundColor: '#fffbeb',
                  border: '2px solid #f59e0b',
                  borderRadius: '10px',
                  padding: '8px',
                  marginBottom: '10px',
                  minHeight: '78px',
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: '900', color: '#b45309', marginBottom: '4px' }}>
                  選択中の手札（{selectedHand.length} / {getHandLimit()}枚）※タップで外す
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {selectedHand.length === 0 ? (
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>下の所持メンコをタップして選んでな</span>
                  ) : (
                    selectedHand.map((id, idx) => {
                      const m = MENKO_LIST.find((x) => x.id === id) || MENKO_LIST[0];
                      return (
                        <button
                          key={idx}
                          onClick={() => removeFromSelectedHand(idx)}
                          style={{
                            backgroundColor: '#ffffff',
                            border: '2px solid #dc2626',
                            borderRadius: '8px',
                            padding: '4px',
                            textAlign: 'center',
                          }}
                        >
                          <MenkoSVG menko={m} size={44} />
                          <div style={{ fontSize: '9px', fontWeight: '900' }}>{idx + 1}手目</div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '10px' }}>
                {Object.entries(inventory)
                  .filter(([, count]) => count > 0)
                  .map(([idStr, count]) => {
                    const id = Number(idStr);
                    const m = MENKO_LIST.find((x) => x.id === id);
                    if (!m) return null;
                    const pickedCount = selectedHand.filter((x) => x === id).length;
                    const remain = count - pickedCount;
                    return (
                      <button
                        key={id}
                        disabled={remain <= 0}
                        onClick={() => addToSelectedHand(id)}
                        style={{
                          backgroundColor: remain > 0 ? '#ffffff' : '#e2e8f0',
                          border: '2px solid #cbd5e1',
                          borderRadius: '8px',
                          padding: '6px 4px',
                          opacity: remain > 0 ? 1 : 0.5,
                        }}
                      >
                        <div style={{ fontSize: '9px', fontWeight: '900', color: '#2563eb' }}>残り ×{remain}</div>
                        <MenkoSVG menko={m} size={48} />
                        <div style={{ fontSize: '10px', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {m.name}
                        </div>
                        <div style={{ fontSize: '9px', color: '#dc2626', fontWeight: '900' }}>
                          攻{m.power} / 重{m.weight}
                        </div>
                      </button>
                    );
                  })}
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setScreen('home')}
                  style={{
                    backgroundColor: '#64748b',
                    color: '#fff',
                    fontSize: '13px',
                    fontWeight: '800',
                    padding: '12px',
                    borderRadius: '10px',
                  }}
                >
                  戻る
                </button>
                <button
                  disabled={selectedHand.length < (battleMode === 'single' ? 1 : 2)}
                  onClick={proceedToTurnDecide}
                  style={{
                    flex: 1,
                    backgroundColor:
                      selectedHand.length >= (battleMode === 'single' ? 1 : 2) ? '#dc2626' : '#94a3b8',
                    color: '#fff',
                    fontSize: '15px',
                    fontWeight: '900',
                    padding: '12px',
                    borderRadius: '10px',
                  }}
                >
                  先攻・後攻を決める！ ➔
                </button>
              </div>
            </div>
          )}

          {/* ================= 先攻・後攻決定画面 ================= */}
          {screen === 'turn_decide' && (
            <div style={{ padding: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '16px', fontWeight: '900', color: '#dc2626', marginBottom: '4px' }}>
                🎲 先攻・後攻を決めろ！
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '10px' }}>
                相手の持ちメンコ「{rouletteMenko ? rouletteMenko.name : ''}」で先攻勝負や！
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px', marginBottom: '12px' }}>
                <button
                  disabled={rouletteSpinning}
                  onClick={() => {
                    setTurnDecideType('rps');
                    setTurnResultBanner(null);
                    setRouletteFlipped(false);
                    setRouletteDisplay('？');
                  }}
                  style={{
                    padding: '7px 4px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: '900',
                    backgroundColor: turnDecideType === 'rps' ? '#ea580c' : '#f1f5f9',
                    color: turnDecideType === 'rps' ? '#fff' : '#334155',
                  }}
                >
                  ✊ 選択:ジャンケン
                </button>
                <button
                  disabled={rouletteSpinning}
                  onClick={() => {
                    setTurnDecideType('coin');
                    setTurnResultBanner(null);
                    setRouletteFlipped(false);
                    setRouletteDisplay('？');
                  }}
                  style={{
                    padding: '7px 4px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: '900',
                    backgroundColor: turnDecideType === 'coin' ? '#ea580c' : '#f1f5f9',
                    color: turnDecideType === 'coin' ? '#fff' : '#334155',
                  }}
                >
                  🪙 選択:表裏予想
                </button>
                <button
                  disabled={rouletteSpinning}
                  onClick={() => {
                    setTurnDecideType('roulette');
                    setTurnResultBanner(null);
                    setRouletteFlipped(false);
                    setRouletteDisplay('？');
                  }}
                  style={{
                    padding: '7px 4px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: '900',
                    backgroundColor: turnDecideType === 'roulette' ? '#ea580c' : '#f1f5f9',
                    color: turnDecideType === 'roulette' ? '#fff' : '#334155',
                  }}
                >
                  🎰 自動ルーレット
                </button>
              </div>

              <div
                style={{
                  backgroundColor: '#1e293b',
                  color: '#fef08a',
                  border: '3px solid #f59e0b',
                  borderRadius: '14px',
                  padding: '14px 10px',
                  marginBottom: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <div
                  style={{
                    transform: rouletteSpinning ? 'scale(1.06)' : 'scale(1)',
                    transition: 'transform 0.1s',
                  }}
                >
                  <MenkoSVG menko={rouletteMenko} size={88} flipped={rouletteFlipped} />
                </div>
                <div style={{ fontSize: '18px', fontWeight: '900' }}>{rouletteDisplay}</div>
              </div>

              {(!turnResultBanner || turnResultBanner.first === null) && (
                <div style={{ marginBottom: '12px' }}>
                  {turnDecideType === 'rps' && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      <button
                        disabled={rouletteSpinning}
                        onClick={() => playRpsChoice(0)}
                        style={{ backgroundColor: '#dc2626', color: '#fff', fontSize: '15px', fontWeight: '900', padding: '12px', borderRadius: '10px' }}
                      >
                        ✊ グー
                      </button>
                      <button
                        disabled={rouletteSpinning}
                        onClick={() => playRpsChoice(1)}
                        style={{ backgroundColor: '#eab308', color: '#422006', fontSize: '15px', fontWeight: '900', padding: '12px', borderRadius: '10px' }}
                      >
                        ✌️ チョキ
                      </button>
                      <button
                        disabled={rouletteSpinning}
                        onClick={() => playRpsChoice(2)}
                        style={{ backgroundColor: '#2563eb', color: '#fff', fontSize: '15px', fontWeight: '900', padding: '12px', borderRadius: '10px' }}
                      >
                        🖐 パー
                      </button>
                    </div>
                  )}

                  {turnDecideType === 'coin' && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <button
                        disabled={rouletteSpinning}
                        onClick={() => playCoinChoice(true)}
                        style={{ backgroundColor: '#ea580c', color: '#fff', fontSize: '14px', fontWeight: '900', padding: '12px', borderRadius: '10px' }}
                      >
                        🌞 「表（顔面）」に賭ける！
                      </button>
                      <button
                        disabled={rouletteSpinning}
                        onClick={() => playCoinChoice(false)}
                        style={{ backgroundColor: '#991b1b', color: '#fef08a', fontSize: '14px', fontWeight: '900', padding: '12px', borderRadius: '10px' }}
                      >
                        🔥 「裏（情熱）」に賭ける！
                      </button>
                    </div>
                  )}

                  {turnDecideType === 'roulette' && (
                    <button
                      disabled={rouletteSpinning}
                      onClick={playAutoRoulette}
                      style={{
                        width: '100%',
                        backgroundColor: '#dc2626',
                        color: '#fff',
                        fontSize: '16px',
                        fontWeight: '900',
                        padding: '13px',
                        borderRadius: '10px',
                        boxShadow: '0 4px 0 #7f1d1d',
                      }}
                    >
                      🎰 メンコルーレットを回す！
                    </button>
                  )}
                </div>
              )}

              {turnResultBanner && (
                <div
                  style={{
                    backgroundColor: turnResultBanner.first === 'player' ? '#f0fdf4' : '#fef2f2',
                    border: `2px solid ${turnResultBanner.first === 'player' ? '#22c55e' : '#ef4444'}`,
                    borderRadius: '10px',
                    padding: '10px',
                    marginBottom: '10px',
                  }}
                >
                  <div style={{ fontSize: '13px', fontWeight: '900', color: '#1e293b', marginBottom: '8px' }}>
                    {turnResultBanner.detail}
                  </div>
                  {turnResultBanner.first && (
                    <button
                      onClick={() => launchBattleWithTurn(turnResultBanner.first)}
                      style={{
                        width: '100%',
                        backgroundColor: '#ea580c',
                        color: '#fff',
                        fontSize: '16px',
                        fontWeight: '900',
                        padding: '12px',
                        borderRadius: '10px',
                        boxShadow: '0 4px 0 #9a3412',
                      }}
                    >
                      メンコ勝負スタート！ ➔
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ================= バトル画面（決着後は専用リザルトへ切り替え） ================= */}
          {screen === 'battle' && (
            <div style={{ padding: '10px' }}>
              <div
                style={{
                  backgroundColor: '#1e293b',
                  color: '#fef08a',
                  fontSize: '12px',
                  fontWeight: '800',
                  padding: '7px 10px',
                  borderRadius: '8px',
                  textAlign: 'center',
                  marginBottom: '6px',
                }}
              >
                {battleState.message}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: '#fff7ed',
                  border: '1px solid #fdba74',
                  borderRadius: '8px',
                  padding: '5px 8px',
                  marginBottom: '6px',
                  fontSize: '11px',
                  fontWeight: '800',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {currentHandMenko && <MenkoSVG menko={currentHandMenko} size={32} />}
                  <div>
                    <div>
                      打つ札: {currentHandMenko ? `${currentHandMenko.name} (攻${currentHandMenko.power})` : 'なし'}
                      {playerCounterReady && (
                        <span style={{ marginLeft: '4px', color: '#2563eb', fontWeight: '900' }}>[🔥カウンター1.3倍]</span>
                      )}
                    </div>
                    <div style={{ fontSize: '10px', color: '#b45309' }}>
                      残り打撃回数: {battleState.playerQueue.length}回
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: '#16a34a' }}>確保: {battleState.capturedByPlayer.length}枚</div>
                  <div style={{ color: '#dc2626', fontSize: '10px' }}>奪われ: {battleState.capturedByCpu.length}枚</div>
                </div>
              </div>

              {battleMode === 'cumulative' &&
                battleState.turn === 'player' &&
                battleState.capturedByPlayer.length > 0 && (
                  <div
                    style={{
                      backgroundColor: '#f0fdf4',
                      border: '1.5px solid #22c55e',
                      borderRadius: '8px',
                      padding: '4px 8px',
                      marginBottom: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      overflowX: 'auto',
                    }}
                  >
                    <span style={{ fontSize: '10px', fontWeight: '900', color: '#15803d', flexShrink: 0 }}>
                      ⚡奪った札に切替:
                    </span>
                    {Array.from(new Set(battleState.capturedByPlayer)).map((capId) => {
                      const cm = MENKO_LIST.find((m) => m.id === capId);
                      if (!cm) return null;
                      return (
                        <button
                          key={capId}
                          onClick={() => switchNextHandToCaptured(capId)}
                          style={{
                            flexShrink: 0,
                            backgroundColor: '#ffffff',
                            border: '1.5px solid #16a34a',
                            borderRadius: '6px',
                            padding: '2px 6px',
                            fontSize: '10px',
                            fontWeight: '900',
                            color: '#166534',
                          }}
                        >
                          {cm.name}(攻{cm.power})
                        </button>
                      );
                    })}
                  </div>
                )}

              <div style={{ position: 'relative', textAlign: 'center', marginBottom: '8px' }}>
                <canvas
                  ref={canvasRef}
                  width={340}
                  height={300}
                  onPointerDown={handleCanvasPointer}
                  style={{
                    width: '100%',
                    maxWidth: '340px',
                    height: 'auto',
                    borderRadius: '12px',
                    border: '3px solid #b45309',
                    touchAction: 'none',
                    cursor: 'crosshair',
                  }}
                />

                {rivalShockCutin && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '12px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      backgroundColor: rivalShockCutin.type === 'endure' ? '#7f1d1d' : '#1e1b4b',
                      color: '#fef08a',
                      border: `3px solid ${rivalShockCutin.type === 'endure' ? '#facc15' : '#ef4444'}`,
                      borderRadius: '14px',
                      padding: '8px 14px',
                      whiteSpace: 'nowrap',
                      boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
                      zIndex: 20,
                    }}
                  >
                    <div
                      style={{
                        fontSize: '16px',
                        fontWeight: '900',
                        color: rivalShockCutin.type === 'endure' ? '#fef08a' : '#f87171',
                      }}
                    >
                      {rivalShockCutin.title}
                    </div>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: '#ffffff' }}>
                      {rivalShockCutin.sub}
                    </div>
                  </div>
                )}
              </div>

              {endureUi.active ? (
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '900', color: '#1d4ed8', marginBottom: '3px', display: 'flex', justifyContent: 'space-between' }}>
                    <span>
                      {endureUi.locked
                        ? endureUi.result === 'perfect'
                          ? '🛡️ 鉄壁芯ジャスト！！完全ガード待機！'
                          : endureUi.result === 'good'
                          ? '👍 黄色ゾーン！防御UPで踏ん張るぞ！'
                          : '💦 タイミングがズレた…！'
                        : '🛡️ 中央の青芯で「こらえる！！」を止めろ！'}
                    </span>
                    <span>{Math.round(endureUi.gauge)}%</span>
                  </div>
                  <div
                    style={{
                      position: 'relative',
                      height: '22px',
                      backgroundColor: '#dbeafe',
                      borderRadius: '999px',
                      overflow: 'hidden',
                      border: '2px solid #1e40af',
                      marginBottom: '10px',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: '28%',
                        width: '44%',
                        height: '100%',
                        backgroundColor: '#fde047',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        left: '40%',
                        width: '20%',
                        height: '100%',
                        backgroundColor: '#2563eb',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        left: `calc(${endureUi.gauge}% - 5px)`,
                        width: '10px',
                        height: '100%',
                        backgroundColor: '#0f172a',
                      }}
                    />
                  </div>

                  <button
                    disabled={endureUi.locked}
                    onPointerDown={handlePlayerEndureTap}
                    style={{
                      width: '100%',
                      backgroundColor: endureUi.locked
                        ? endureUi.result === 'perfect'
                          ? '#16a34a'
                          : '#64748b'
                        : '#2563eb',
                      color: '#ffffff',
                      fontSize: '16px',
                      fontWeight: '900',
                      padding: '13px',
                      borderRadius: '10px',
                      boxShadow: endureUi.locked ? 'none' : '0 4px 0 #1e3a8a',
                    }}
                  >
                    {endureUi.locked
                      ? endureUi.result === 'perfect'
                        ? '🛡️ 鉄壁こらえセット完了！！'
                        : endureUi.result === 'good'
                        ? '👍 踏ん張りセット完了！'
                        : '💦 空振り！着弾を耐えろ！'
                      : '🛡️ 今だ！こらえる！！'}
                  </button>
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '900', marginBottom: '3px', display: 'flex', justifyContent: 'space-between' }}>
                    <span>
                      {isCharging
                        ? `🔥 情熱チャージ中: ${chargePower}%！（離して叩きつけ！）`
                        : playerCounterReady
                        ? '🔥 カウンター1.3倍スタンバイ！赤芯を狙え！'
                        : '情熱タイミング（長押しタメで威力UP！）'}
                    </span>
                    <span>{Math.round(battleState.gaugeVal)}%</span>
                  </div>
                  <div
                    style={{
                      position: 'relative',
                      height: '20px',
                      backgroundColor: '#e2e8f0',
                      borderRadius: '999px',
                      overflow: 'hidden',
                      border: '2px solid #475569',
                      marginBottom: '10px',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: '44%',
                        width: '12%',
                        height: '100%',
                        backgroundColor: '#dc2626',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        left: `calc(${battleState.gaugeVal}% - 5px)`,
                        width: '10px',
                        height: '100%',
                        backgroundColor: '#1e293b',
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => setScreen('home')}
                      style={{
                        backgroundColor: '#64748b',
                        color: '#fff',
                        fontSize: '12px',
                        fontWeight: '800',
                        padding: '12px',
                        borderRadius: '10px',
                      }}
                    >
                      撤退
                    </button>
                    <button
                      disabled={battleState.turn !== 'player'}
                      onPointerDown={startPassionCharge}
                      onPointerUp={releaseAndSlam}
                      onPointerLeave={() => isCharging && releaseAndSlam()}
                      style={{
                        flex: 1,
                        backgroundColor:
                          battleState.turn !== 'player'
                            ? '#94a3b8'
                            : isCharging
                            ? '#b91c1c'
                            : playerCounterReady
                            ? '#2563eb'
                            : '#dc2626',
                        color: '#ffffff',
                        fontSize: '15px',
                        fontWeight: '900',
                        padding: '12px',
                        borderRadius: '10px',
                        boxShadow: battleState.turn === 'player' ? '0 4px 0 #7f1d1d' : 'none',
                        userSelect: 'none',
                      }}
                    >
                      {battleState.turn !== 'player'
                        ? 'スロー演出＆行動中…'
                        : isCharging
                        ? '🔥 離して叩きつけろ！！ 🔥'
                        : playerCounterReady
                        ? '🔥 カウンター叩きつけ！！ 🔥'
                        : '長押しタメ ／ タップで叩きつけ！'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= 専用リザルト＆戦利品画面（盤面なし・スッキリ豪華表示） ================= */}
          {screen === 'result' && battleState.resultSummary && (
            <div style={{ padding: '14px', textAlign: 'center' }}>
              <div
                style={{
                  backgroundColor: battleState.resultSummary.isVictory ? '#fef2f2' : '#f1f5f9',
                  border: `3px solid ${battleState.resultSummary.isVictory ? '#dc2626' : '#64748b'}`,
                  borderRadius: '14px',
                  padding: '12px',
                  marginBottom: '12px',
                }}
              >
                <div
                  style={{
                    fontSize: '22px',
                    fontWeight: '900',
                    color: battleState.resultSummary.isVictory ? '#dc2626' : '#334155',
                    marginBottom: '4px',
                  }}
                >
                  {battleState.resultSummary.isVictory ? '🏆 オーレ！大勝利！ 🏆' : '💦 惜敗…次は負けん！'}
                </div>
                <div style={{ fontSize: '12px', fontWeight: '800', color: '#475569' }}>
                  {activeStoryStage ? activeStoryStage.name : currentRival.name}
                </div>
                {battleState.resultSummary.isVictory && (
                  <div
                    style={{
                      display: 'inline-block',
                      marginTop: '6px',
                      backgroundColor: '#fef08a',
                      color: '#854d0e',
                      fontSize: '13px',
                      fontWeight: '900',
                      padding: '4px 14px',
                      borderRadius: '999px',
                      border: '1.5px solid #f59e0b',
                    }}
                  >
                    賞金獲得：🪙 +{battleState.resultSummary.rewardCoins} コイン
                  </div>
                )}
              </div>

              {/* 奪って手に入れた戦利品メンコ一覧 */}
              <div
                style={{
                  backgroundColor: '#fffbeb',
                  border: '2px solid #f59e0b',
                  borderRadius: '12px',
                  padding: '10px',
                  marginBottom: '10px',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: '900', color: '#b45309', marginBottom: '8px' }}>
                  🎉 ゲットした戦利品メンコ（{battleState.resultSummary.captured.length}枚）
                </div>

                {battleState.resultSummary.captured.length > 0 ? (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {battleState.resultSummary.captured.map((m, i) => (
                      <div
                        key={i}
                        style={{
                          backgroundColor: '#ffffff',
                          border: '2px solid #dc2626',
                          borderRadius: '10px',
                          padding: '6px 8px',
                          width: '96px',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.08)',
                        }}
                      >
                        <div style={{ fontSize: '9px', fontWeight: '900', color: '#dc2626' }}>
                          NEW GET! [{m.rarity}]
                        </div>
                        <MenkoSVG menko={m} size={64} />
                        <div style={{ fontSize: '10px', fontWeight: '900', color: '#1e293b', marginTop: '2px' }}>
                          {m.name}
                        </div>
                        <div style={{ fontSize: '9px', color: '#64748b' }}>
                          攻{m.power} / 重{m.weight}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '12px', color: '#64748b', padding: '10px 0' }}>
                    今回奪ったメンコはなし
                  </div>
                )}

                {/* 初回クリア特典メンコ */}
                {battleState.resultSummary.storyBonusMenko && (
                  <div
                    style={{
                      marginTop: '10px',
                      paddingTop: '10px',
                      borderTop: '2px dashed #fcd34d',
                    }}
                  >
                    <div style={{ fontSize: '12px', fontWeight: '900', color: '#d97706', marginBottom: '6px' }}>
                      👑 ステージ初回制覇・特別ボーナス！
                    </div>
                    <div
                      style={{
                        display: 'inline-block',
                        backgroundColor: '#ffffff',
                        border: '2.5px solid #d97706',
                        borderRadius: '10px',
                        padding: '6px 12px',
                      }}
                    >
                      <MenkoSVG menko={battleState.resultSummary.storyBonusMenko} size={68} />
                      <div style={{ fontSize: '11px', fontWeight: '900', color: '#92400e' }}>
                        No.{battleState.resultSummary.storyBonusMenko.no} {battleState.resultSummary.storyBonusMenko.name}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 新ステージ解放メッセージ */}
              {battleState.resultSummary.nextStageUnlockedMsg && (
                <div
                  style={{
                    backgroundColor: '#eff6ff',
                    border: '2px solid #3b82f6',
                    borderRadius: '10px',
                    padding: '8px',
                    fontSize: '12px',
                    fontWeight: '900',
                    color: '#1d4ed8',
                    marginBottom: '10px',
                  }}
                >
                  {battleState.resultSummary.nextStageUnlockedMsg}
                </div>
              )}

              {/* 相手に奪われたメンコがある場合のみ表示 */}
              {battleState.resultSummary.lost.length > 0 && (
                <div
                  style={{
                    backgroundColor: '#fef2f2',
                    border: '1.5px solid #fca5a5',
                    borderRadius: '10px',
                    padding: '8px',
                    fontSize: '11px',
                    fontWeight: '900',
                    color: '#dc2626',
                    marginBottom: '10px',
                  }}
                >
                  奪われたメンコ：{battleState.resultSummary.lost.map((m) => m.name).join('、')}
                  {battleState.resultSummary.wasWipedOut && (
                    <div style={{ color: '#2563eb', marginTop: '3px' }}>
                      ※所持0枚救済でNo.001ぼんやりフラミンゴを1枚拾ったで！
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                <button
                  onClick={() => setScreen('select_hand')}
                  style={{
                    flex: 1,
                    backgroundColor: '#ea580c',
                    color: '#fff',
                    fontSize: '14px',
                    fontWeight: '900',
                    padding: '12px',
                    borderRadius: '10px',
                    boxShadow: '0 3px 0 #9a3412',
                  }}
                >
                  ↻ もう一度挑む！
                </button>
                <button
                  onClick={() => setScreen('home')}
                  style={{
                    flex: 1,
                    backgroundColor: '#dc2626',
                    color: '#fff',
                    fontSize: '14px',
                    fontWeight: '900',
                    padding: '12px',
                    borderRadius: '10px',
                    boxShadow: '0 3px 0 #991b1b',
                  }}
                >
                  次へ進む（ホーム） ▶
                </button>
              </div>

              <button
                onClick={shareLine}
                style={{
                  width: '100%',
                  backgroundColor: '#06c755',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '900',
                  padding: '9px',
                  borderRadius: '10px',
                }}
              >
                💬 LINEで戦利品を自慢する
              </button>
            </div>
          )}

          {/* ================= 駄菓子屋くじガチャ画面 ================= */}
          {screen === 'gacha' && (
            <div style={{ padding: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '16px', fontWeight: '900', color: '#b45309', marginBottom: '4px' }}>
                🎁 駄菓子屋の情熱メンコくじ
              </div>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px' }}>
                1回 100コインで全100種のキモカワ動物メンコを引こう！
              </div>

              {gachaTearing ? (
                <div
                  style={{
                    backgroundColor: '#fef3c7',
                    border: '3px solid #dc2626',
                    borderRadius: '14px',
                    padding: '36px 12px',
                    marginBottom: '12px',
                  }}
                >
                  <div style={{ fontSize: '38px', marginBottom: '6px' }}>✉️💥</div>
                  <div style={{ fontSize: '16px', fontWeight: '900', color: '#dc2626' }}>
                    ビリビリビリッ！！紙袋開封中…！
                  </div>
                </div>
              ) : gachaResult ? (
                <div
                  style={{
                    backgroundColor: '#fffbeb',
                    border: '3px solid #f59e0b',
                    borderRadius: '14px',
                    padding: '14px',
                    marginBottom: '12px',
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: '900', color: '#dc2626', marginBottom: '4px' }}>
                    {gachaResult.isNew
                      ? '✨ NEW！図鑑に初登録！ ✨'
                      : `ゲットだぜ！（現在 ×${gachaResult.newCount}枚所持）`}
                  </div>
                  <MenkoSVG menko={gachaResult.menko} size={115} />
                  <div style={{ fontSize: '15px', fontWeight: '900', marginTop: '6px' }}>
                    No.{gachaResult.menko.no} {gachaResult.menko.name}
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: '800', color: '#d97706' }}>
                    レア度: {gachaResult.menko.rarity} / {gachaResult.menko.shape === 'square' ? '角メン' : '丸メン'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>{gachaResult.menko.desc}</div>
                </div>
              ) : (
                <div
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '2px dashed #cbd5e1',
                    borderRadius: '14px',
                    padding: '32px 12px',
                    marginBottom: '12px',
                    fontSize: '13px',
                    fontWeight: '800',
                    color: '#64748b',
                  }}
                >
                  どのキモカワ動物が出るかはお楽しみ！
                </div>
              )}

              <button
                disabled={coins < 100 || gachaTearing}
                onClick={pullGacha}
                style={{
                  width: '100%',
                  backgroundColor: coins >= 100 ? '#dc2626' : '#94a3b8',
                  color: '#fff',
                  fontSize: '15px',
                  fontWeight: '900',
                  padding: '12px',
                  borderRadius: '10px',
                  marginBottom: '8px',
                }}
              >
                {coins >= 100 ? '1回引く（100コイン）' : 'コインが足りへん！対戦で稼ごう'}
              </button>

              <button
                onClick={() => setScreen('home')}
                style={{
                  width: '100%',
                  backgroundColor: '#475569',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: '800',
                  padding: '10px',
                  borderRadius: '10px',
                }}
              >
                ホームへ戻る
              </button>
            </div>
          )}

          {/* ================= 全100種図鑑画面 ================= */}
          {screen === 'dex' && (
            <div style={{ padding: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '15px', fontWeight: '900' }}>
                  📖 キモカワ動物図鑑 ({uniqueOwnedCount}/100種)
                </span>
                <button
                  onClick={() => setScreen('home')}
                  style={{ backgroundColor: '#475569', color: '#fff', fontSize: '11px', padding: '5px 10px', borderRadius: '6px', fontWeight: '800' }}
                >
                  戻る
                </button>
              </div>

              <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', paddingBottom: '6px', marginBottom: '8px' }}>
                <button
                  onClick={() => setDexFilter('all')}
                  style={{
                    flexShrink: 0,
                    padding: '4px 8px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '800',
                    backgroundColor: dexFilter === 'all' ? '#0d9488' : '#f1f5f9',
                    color: dexFilter === 'all' ? '#fff' : '#334155',
                  }}
                >
                  全100種
                </button>
                {TRIBES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setDexFilter(t.id)}
                    style={{
                      flexShrink: 0,
                      padding: '4px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '800',
                      backgroundColor: dexFilter === t.id ? '#0d9488' : '#f1f5f9',
                      color: dexFilter === t.id ? '#fff' : '#334155',
                    }}
                  >
                    {t.name}
                  </button>
                ))}
              </div>

              <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                {MENKO_LIST.filter((m) => dexFilter === 'all' || m.tribeId === dexFilter).map((m) => {
                  const count = inventory[m.id] || 0;
                  const unlocked = count > 0;
                  return (
                    <button
                      key={m.id}
                      onClick={() => unlocked && setSelectedDexMenko(m)}
                      style={{
                        position: 'relative',
                        backgroundColor: unlocked ? '#fffbeb' : '#f1f5f9',
                        border: unlocked ? '2px solid #f59e0b' : '1px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '5px 2px',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 3px', fontSize: '9px', fontWeight: '900' }}>
                        <span style={{ color: '#64748b' }}>No.{m.no}</span>
                        {unlocked && <span style={{ color: '#dc2626' }}>×{count}</span>}
                      </div>
                      {unlocked ? (
                        <MenkoSVG menko={m} size={48} />
                      ) : (
                        <div style={{ height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', color: '#94a3b8' }}>
                          ？
                        </div>
                      )}
                      <div style={{ fontSize: '9px', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {unlocked ? m.name : '未所持'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedDexMenko && (
                <div
                  style={{
                    marginTop: '8px',
                    backgroundColor: '#fff7ed',
                    border: '2px solid #ea580c',
                    borderRadius: '10px',
                    padding: '8px',
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'center',
                  }}
                >
                  <MenkoSVG menko={selectedDexMenko} size={72} />
                  <div style={{ fontSize: '11px' }}>
                    <div style={{ fontWeight: '900', color: '#9a3412' }}>
                      No.{selectedDexMenko.no} {selectedDexMenko.name} [{selectedDexMenko.rarity}]（所持 ×{inventory[selectedDexMenko.id] || 0}）
                    </div>
                    <div>
                      形状: {selectedDexMenko.shape === 'square' ? '角メン' : '丸メン'} / 攻:{selectedDexMenko.power} 重:{selectedDexMenko.weight}
                    </div>
                    <div style={{ color: '#475569', marginTop: '2px' }}>{selectedDexMenko.desc}</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 管理者デバッグパネル（?key=sun777fla） */}
          {isDebug && (
            <div style={{ backgroundColor: '#1e293b', color: '#38bdf8', padding: '8px 12px', fontSize: '11px' }}>
              <div style={{ fontWeight: '900', marginBottom: '4px' }}>🛠 管理者デバッグモード（sun777fla）</div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => {
                    const next = coins + 1000;
                    setCoins(next);
                    saveProgress(inventory, next, wins, clearedStages);
                  }}
                  style={{ backgroundColor: '#0284c7', color: '#fff', padding: '4px 8px', borderRadius: '4px' }}
                >
                  +1000コイン
                </button>
                <button
                  onClick={() => {
                    const all = {};
                    MENKO_LIST.forEach((m) => {
                      all[m.id] = 2;
                    });
                    saveProgress(all, coins, wins, clearedStages);
                  }}
                  style={{ backgroundColor: '#059669', color: '#fff', padding: '4px 8px', borderRadius: '4px' }}
                >
                  全100種×2枚解放
                </button>
                <button
                  onClick={() => {
                    const allIds = ALL_STORY_STAGES.map((s) => s.id);
                    setClearedStages(allIds);
                    saveProgress(inventory, coins, wins, allIds);
                  }}
                  style={{ backgroundColor: '#7c3aed', color: '#fff', padding: '4px 8px', borderRadius: '4px' }}
                >
                  全15ステージ解放
                </button>
                <button
                  onClick={triggerVictorySenryu}
                  style={{ backgroundColor: '#eab308', color: '#18181b', fontWeight: '900', padding: '4px 8px', borderRadius: '4px' }}
                >
                  🎬勝利川柳確認(32種)
                </button>
                <button
                  onClick={() => {
                    localStorage.removeItem(STORAGE_KEY);
                    window.location.reload();
                  }}
                  style={{ backgroundColor: '#dc2626', color: '#fff', padding: '4px 8px', borderRadius: '4px' }}
                >
                  データ初期化
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 遊び方モーダル */}
      {showHelp && (
        <div
          onClick={() => setShowHelp(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 50,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#ffffff',
              border: '3px solid #d97706',
              borderRadius: '16px',
              padding: '16px',
              maxWidth: '380px',
              width: '100%',
            }}
          >
            <div style={{ fontSize: '16px', fontWeight: '900', color: '#dc2626', marginBottom: '8px' }}>
              🔥 情熱のフラ・メンコ 遊び方
            </div>
            <ul style={{ fontSize: '12px', paddingLeft: '18px', lineHeight: '1.7', marginBottom: '12px' }}>
              <li><b>① 長押し情熱タメ＆叩きつけ</b>：「叩きつける！」を長押しするとパワー充填！離すとスローモーションで渾身の一撃が炸裂！</li>
              <li><b>② 鉄壁「こらえる！！」防御パリィ</b>：相手のターン中に青芯で「こらえる！」を止めると裏返りを完全無効化し、次の自分の攻撃が1.3倍になるぞ！</li>
              <li><b>③ 相手のこらえは「会心の一撃」で貫通！</b>：強敵も歯を食いしばってこらえてくるが、真芯の会心ならぶち抜けるで！</li>
            </ul>
            <button
              onClick={() => setShowHelp(false)}
              style={{
                width: '100%',
                backgroundColor: '#d97706',
                color: '#fff',
                fontWeight: '900',
                padding: '10px',
                borderRadius: '10px',
              }}
            >
              わかった！オーレ！
            </button>
          </div>
        </div>
      )}

      {/* 下部共通パーツ：広告スペース枠（確実表示iframe方式） */}
      <div
        id="ad-banner-slot"
        style={{
          marginTop: '14px',
          minHeight: '54px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#ffffff',
          borderRadius: '10px',
          padding: '2px',
          overflow: 'hidden',
        }}
      >
        <iframe
          title="admax-banner"
          srcDoc={`<!DOCTYPE html><html><body style="margin:0;padding:0;display:flex;justify-content:center;align-items:center;background:#ffffff;"><script src="https://adm.shinobi.jp/s/3cd1205cf0c5a1d17195c614c7fc7925"></script></body></html>`}
          style={{
            width: '320px',
            height: '50px',
            border: 'none',
            overflow: 'hidden',
          }}
          scrolling="no"
        />
      </div>



      {/* 下部共通パーツ：SUN ミニゲーム広場への誘導リンク */}
      <div
        style={{
          marginTop: '10px',
          backgroundColor: '#ffffff',
          border: '2px solid #f59e0b',
          borderRadius: '12px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ fontSize: '12px', fontWeight: '900', color: '#92400e' }}>🎮 SUN ミニゲーム広場</span>
        <a
          href="https://sun-minigames.vercel.app/"
          onClick={(e) => {
            e.preventDefault();
            window.location.href = 'https://sun-minigames.vercel.app/';
          }}
          style={{
            backgroundColor: '#d97706',
            color: '#ffffff',
            fontSize: '11px',
            fontWeight: '900',
            padding: '6px 12px',
            borderRadius: '999px',
            textDecoration: 'none',
          }}
        >
          他のゲームも遊ぶ ▶
        </a>
      </div>

      {/* フッター */}
      <footer style={{ textAlign: 'center', fontSize: '11px', color: '#78716c', marginTop: '12px' }}>
        © 2026 SUN Inc. All Rights Reserved.
      </footer>
    </div>
  );
}
