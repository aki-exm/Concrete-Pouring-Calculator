import { toNonNegativeNumber } from './VolumeUtils.js';

export class TruckCalculator {
  /**
   * 生コン車の台数・待ち数量・打設可能高さを計算する
   * @param {Object} params
   * @param {number} params.largeCap - 大型生コン車の容量(m³, 初期値 4.25)
   * @param {number} params.smallCap - 小型生コン車の容量(m³, 初期値 1.75)
   * @param {number} params.targetVol - 必要コンクリート量(m³)
   * @param {number} params.countN - 生コン車台数 n
   * @param {string} params.truckType - 車両タイプ 'large' または 'small'
   * @param {boolean} params.pumpEnabled - ポンプ打ち（1台目ロス）有効フラグ
   * @param {number} params.pumpLoss - 1台目のポンプ充填ロス量 (m³, 初期値 0.30)
   * @param {number} params.wallH - 設計高さ H0 (m)
   * @param {number} params.wallW1 - 上幅 W1 (m)
   * @param {number} params.wallW2 - 下幅 W2 (m)
   * @param {number} params.wallL - 延長 L (m)
   * @param {boolean} params.haunchEnabled - 縦ハンチ有効フラグ
   * @param {number} params.haunchHeight - 縦ハンチ高さ (m)
   * @param {number} params.haunchLength - 縦ハンチ入隅長さ (m)
   * @param {number} params.haunchCount - 縦ハンチ箇所数 (n)
   * @param {boolean} params.slabHaunchEnabled - 底板ハンチ有効フラグ
   * @param {number} params.slabHaunchSize - 底板ハンチサイズ (m)
   * @returns {Object}
   */
  static calculate({
    largeCap = 4.25,
    smallCap = 1.75,
    targetVol = 0,
    countN = 0,
    truckType = 'large',
    pumpEnabled = false,
    pumpLoss = 0.3,
    wallH = 0,
    wallW1 = 0,
    wallW2 = 0,
    wallL = 0,
    haunchEnabled = false,
    haunchHeight = 0,
    haunchLength = 0,
    haunchCount = 0,
    slabHaunchEnabled = false,
    slabHaunchSize = 0
  }) {
    const lCap = Math.max(0.1, Number(largeCap) || 4.25);
    const sCap = Math.max(0.1, Number(smallCap) || 1.75);
    const tVol = toNonNegativeNumber(targetVol);

    // 大型車のみ計算
    const largeCount = Math.floor(tVol / lCap);
    const largeRem = Math.max(0, tVol - (largeCount * lCap));

    // 小型車のみ計算
    const smallCount = Math.floor(tVol / sCap);
    const smallRem = Math.max(0, tVol - (smallCount * sCap));

    // n台での積み込み量とポンプのロス（1台目充填分のみ1回差し引き）
    const n = toNonNegativeNumber(countN);
    const singleCap = truckType === 'large' ? lCap : sCap;
    const loadedVol = n * singleCap;
    const pumpLossVol = (Boolean(pumpEnabled) && n > 0) ? toNonNegativeNumber(pumpLoss) : 0;
    const supplyVol = Math.max(0, loadedVol - pumpLossVol);

    // 二次方程式を利用した打設可能高さ (m) 算出（ハンチ体積考慮）
    const heightResult = TruckCalculator.calculatePossibleHeight({
      supplyVol,
      h0: wallH,
      w1: wallW1,
      w2: wallW2,
      length: wallL,
      haunchEnabled,
      haunchHeight,
      haunchLength,
      haunchCount,
      slabHaunchEnabled,
      slabHaunchSize
    });

    return {
      largeCount,
      largeRem,
      smallCount,
      smallRem,
      loadedVol,
      pumpLossVol,
      supplyVol,
      possibleHeight: heightResult.height,
      isFull: heightResult.isFull,
      remainderVol: heightResult.remainderVol
    };
  }

  /**
   * 台形断面＋ハンチ体積における供給コンクリート量からの打設可能高さを算出する
   */
  static calculatePossibleHeight({
    supplyVol = 0,
    h0 = 0,
    w1 = 0,
    w2 = 0,
    length = 0,
    haunchEnabled = false,
    haunchHeight = 0,
    haunchLength = 0,
    haunchCount = 0,
    slabHaunchEnabled = false,
    slabHaunchSize = 0
  }) {
    const V = Math.max(0, Number(supplyVol) || 0);
    const H0 = Math.max(0, Number(h0) || 0);
    const W1 = Math.max(0, Number(w1) || 0);
    const W2 = Math.max(0, Number(w2) || 0);
    const L = Math.max(0, Number(length) || 0);

    if (V <= 0 || H0 <= 0 || L <= 0 || (W1 <= 0 && W2 <= 0)) {
      return { height: 0, isFull: false, remainderVol: 0 };
    }

    // ハンチパラメータの取得
    const hEnabled = Boolean(haunchEnabled);
    const hHeight = hEnabled ? Math.max(0, Number(haunchHeight) || H0) : 0;
    const hLen = hEnabled ? Math.max(0, Number(haunchLength) || 0) : 0;
    const hCount = hEnabled ? Math.max(0, Number(haunchCount) || 0) : 0;
    const vertHaunchArea = 0.5 * (hLen * hLen) * hCount; // 縦ハンチの断面積 (m²)

    const shEnabled = Boolean(slabHaunchEnabled);
    const shSize = shEnabled ? Math.max(0, Number(slabHaunchSize) || 0) : 0;
    const slabHaunchVol = 0.5 * (shSize * shSize) * L; // 底板ハンチ全体積 (m³)

    // 全高打設時の体積（本体＋全ハンチ）
    const baseFullArea = ((W1 + W2) / 2) * H0;
    const baseFullVol = baseFullArea * L;
    const vertHaunchFullVol = vertHaunchArea * Math.min(H0, hHeight);
    const totalFullVol = baseFullVol + vertHaunchFullVol + slabHaunchVol;

    if (V >= totalFullVol) {
      return { height: H0, isFull: true, remainderVol: Math.max(0, V - totalFullVol) };
    }

    // 縦ハンチによる高さ当たりの加算断面積
    const haunchAreaPerH = (hHeight > 0 && vertHaunchArea > 0) ? vertHaunchArea : 0;

    // 二次方程式の数値解法（二分探索）による高精度高さ算出
    // h in [0, H0]
    let low = 0;
    let high = H0;
    let hMid = 0;

    for (let i = 0; i < 30; i++) { // 精度 10^-8m 程度
      hMid = (low + high) / 2;

      // 高さ hMid での積算体積 V(hMid)
      // 1. 本体体積: ((W2 + (W2 + (W1 - W2) * (hMid / H0))) / 2) * hMid * L
      const currentTopW = W2 + (W1 - W2) * (hMid / H0);
      const currentWallArea = ((W2 + currentTopW) / 2) * hMid;
      const currentWallVol = currentWallArea * L;

      // 2. 縦ハンチ体積
      const currentVertHaunchVol = haunchAreaPerH * Math.min(hMid, hHeight);

      // 3. 底板ハンチ体積 (高さ hMid に応じた部分体積)
      let currentSlabHaunchVol = 0;
      if (shSize > 0) {
        if (hMid >= shSize) {
          currentSlabHaunchVol = slabHaunchVol;
        } else {
          // 高さ hMid ( < shSize ) での三角台形部体積
          const remSize = shSize - hMid;
          const fillArea = (shSize * shSize - remSize * remSize) / 2;
          currentSlabHaunchVol = fillArea * L;
        }
      }

      const currentTotalVol = currentWallVol + currentVertHaunchVol + currentSlabHaunchVol;

      if (currentTotalVol < V) {
        low = hMid;
      } else {
        high = hMid;
      }
    }

    return { height: Math.max(0, hMid), isFull: false, remainderVol: 0 };
  }
}

