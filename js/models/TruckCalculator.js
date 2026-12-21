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
   * 竪壁本体＋ハンチの断面・全体積パラメータを共通計算する
   * @private
   */
  static resolveWallGeometry({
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
    const H0 = Math.max(0, Number(h0) || 0);
    const W1 = Math.max(0, Number(w1) || 0);
    const W2 = Math.max(0, Number(w2) || 0);
    const L = Math.max(0, Number(length) || 0);
    const isValid = H0 > 0 && L > 0 && (W1 > 0 || W2 > 0);

    const hEnabled = Boolean(haunchEnabled);
    const hHeight = hEnabled ? Math.max(0, Number(haunchHeight) || H0) : 0;
    const hLen = hEnabled ? Math.max(0, Number(haunchLength) || 0) : 0;
    const hCount = hEnabled ? Math.max(0, Number(haunchCount) || 0) : 0;
    const vertHaunchArea = 0.5 * (hLen * hLen) * hCount;

    const shEnabled = Boolean(slabHaunchEnabled);
    const shSize = shEnabled ? Math.max(0, Number(slabHaunchSize) || 0) : 0;
    const slabHaunchVol = 0.5 * (shSize * shSize) * L;

    const baseFullVol = ((W1 + W2) / 2) * H0 * L;
    const vertHaunchFullVol = vertHaunchArea * Math.min(H0, hHeight);
    const totalFullVol = baseFullVol + vertHaunchFullVol + slabHaunchVol;

    return {
      isValid,
      H0,
      W1,
      W2,
      L,
      hHeight,
      vertHaunchArea,
      shSize,
      slabHaunchVol,
      totalFullVol
    };
  }

  /**
   * 台形断面＋ハンチ体積における供給コンクリート量からの打設可能高さを算出する
   */
  static calculatePossibleHeight(params) {
    const V = Math.max(0, Number(params.supplyVol) || 0);
    const geom = TruckCalculator.resolveWallGeometry(params);

    if (V <= 0 || !geom.isValid) {
      return { height: 0, isFull: false, remainderVol: 0 };
    }

    const { H0, W1, W2, L, hHeight, vertHaunchArea, shSize, slabHaunchVol, totalFullVol } = geom;

    if (V >= totalFullVol) {
      return { height: H0, isFull: true, remainderVol: Math.max(0, V - totalFullVol) };
    }

    // 縦ハンチによる高さ当たりの加算断面積
    const haunchAreaPerH = (hHeight > 0 && vertHaunchArea > 0) ? vertHaunchArea : 0;

    // 二次方程式の数値解法（二分探索）による高精度高さ算出
    let low = 0;
    let high = H0;
    let hMid = 0;

    for (let i = 0; i < 30; i++) { // 精度 10^-8m 程度
      hMid = (low + high) / 2;

      const currentTopW = W2 + (W1 - W2) * (hMid / H0);
      const currentWallVol = ((W2 + currentTopW) / 2) * hMid * L;
      const currentVertHaunchVol = haunchAreaPerH * Math.min(hMid, hHeight);

      let currentSlabHaunchVol = 0;
      if (shSize > 0) {
        if (hMid >= shSize) {
          currentSlabHaunchVol = slabHaunchVol;
        } else {
          const remSize = shSize - hMid;
          currentSlabHaunchVol = ((shSize * shSize - remSize * remSize) / 2) * L;
        }
      }

      if (currentWallVol + currentVertHaunchVol + currentSlabHaunchVol < V) {
        low = hMid;
      } else {
        high = hMid;
      }
    }

    return { height: Math.max(0, hMid), isFull: false, remainderVol: 0 };
  }

  /**
   * 1台目から全高打設完了までの「台数ごとの打ち上がり高さ早見表」を算出する
   */
  static calculateHeightTable({
    largeCap = 4.25,
    smallCap = 1.75,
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
    slabHaunchSize = 0,
    maxTrucks = 20
  }) {
    const wallParams = {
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
    };
    const geom = TruckCalculator.resolveWallGeometry(wallParams);
    if (!geom.isValid) {
      return { rows: [], truncated: false, totalFullVol: 0 };
    }

    const lCap = Math.max(0.1, Number(largeCap) || 4.25);
    const sCap = Math.max(0.1, Number(smallCap) || 1.75);
    const singleCap = truckType === 'large' ? lCap : sCap;
    const pumpLossVal = Boolean(pumpEnabled) ? toNonNegativeNumber(pumpLoss) : 0;
    const limit = Math.max(1, Math.floor(Number(maxTrucks) || 20));

    const rows = [];
    let prevHeight = 0;
    let reachedFull = false;

    for (let count = 1; count <= limit; count++) {
      const loadedVol = count * singleCap;
      const supplyVol = Math.max(0, loadedVol - pumpLossVal);
      const isPumpLossExceeded = Boolean(pumpEnabled) && pumpLossVal > 0 && supplyVol <= 0;

      const res = TruckCalculator.calculatePossibleHeight({
        supplyVol,
        ...wallParams
      });

      const deltaHeight = Math.max(0, res.height - prevHeight);
      const remainingHeight = Math.max(0, geom.H0 - res.height);
      const progressPct = Math.min(100, (res.height / geom.H0) * 100);

      rows.push({
        count,
        loadedVol,
        pumpLossVol: pumpLossVal,
        supplyVol,
        height: res.height,
        deltaHeight,
        remainingHeight,
        progressPct,
        isFull: res.isFull,
        remainderVol: res.remainderVol,
        isPumpLossExceeded
      });

      prevHeight = res.height;
      if (res.isFull) {
        reachedFull = true;
        break;
      }
    }

    return {
      rows,
      truncated: !reachedFull,
      totalFullVol: geom.totalFullVol
    };
  }
}

