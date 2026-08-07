export class TruckCalculator {
  /**
   * 生コン車の台数・待ち数量・打設可能高さを計算する
   * @param {Object} params
   * @param {number} params.largeCap - 大型生コン車の容量(m³, 初期値 4.25)
   * @param {number} params.smallCap - 小型生コン車の容量(m³, 初期値 1.75)
   * @param {number} params.targetVol - 必要コンクリート量(m³)
   * @param {number} params.countN - 生コン車台数 n
   * @param {string} params.truckType - 車両タイプ 'large' または 'small'
   * @param {number} params.wallH - 設計高さ H0 (m)
   * @param {number} params.wallW1 - 上幅 W1 (m)
   * @param {number} params.wallW2 - 下幅 W2 (m)
   * @param {number} params.wallL - 延長 L (m)
   * @returns {Object}
   */
  static calculate({
    largeCap = 4.25,
    smallCap = 1.75,
    targetVol = 0,
    countN = 0,
    truckType = 'large',
    wallH = 0,
    wallW1 = 0,
    wallW2 = 0,
    wallL = 0
  }) {
    const lCap = Math.max(0.1, Number(largeCap) || 4.25);
    const sCap = Math.max(0.1, Number(smallCap) || 1.75);
    const tVol = Math.max(0, Number(targetVol) || 0);

    // 大型車計算
    const largeCount = Math.floor(tVol / lCap);
    const largeRem = Math.max(0, tVol - (largeCount * lCap));

    // 小型車計算
    const smallCount = Math.floor(tVol / sCap);
    const smallRem = Math.max(0, tVol - (smallCount * sCap));

    // n台での供給可能量
    const n = Math.max(0, Number(countN) || 0);
    const singleCap = truckType === 'large' ? lCap : sCap;
    const supplyVol = n * singleCap;

    // 二次方程式を利用した打設可能高さ (m) 算出
    const heightResult = TruckCalculator.calculatePossibleHeight({
      supplyVol,
      h0: wallH,
      w1: wallW1,
      w2: wallW2,
      length: wallL
    });

    return {
      largeCount,
      largeRem,
      smallCount,
      smallRem,
      supplyVol,
      possibleHeight: heightResult.height,
      isFull: heightResult.isFull,
      remainderVol: heightResult.remainderVol
    };
  }

  /**
   * 台形断面における供給コンクリート量からの打設可能高さを二次方程式で算出する
   * V(h) = (W2 * h - (W2 - W1)/(2 * H0) * h^2) * L = supplyVol
   */
  static calculatePossibleHeight({ supplyVol = 0, h0 = 0, w1 = 0, w2 = 0, length = 0 }) {
    const V = Math.max(0, Number(supplyVol) || 0);
    const H0 = Math.max(0, Number(h0) || 0);
    const W1 = Math.max(0, Number(w1) || 0);
    const W2 = Math.max(0, Number(w2) || 0);
    const L = Math.max(0, Number(length) || 0);

    if (V <= 0 || H0 <= 0 || L <= 0 || (W1 <= 0 && W2 <= 0)) {
      return { height: 0, isFull: false, remainderVol: 0 };
    }

    // 上幅 == 下幅（長方形断面）の場合
    if (Math.abs(W1 - W2) < 0.00001) {
      const h = V / (W2 * L);
      if (h >= H0) {
        const fullVol = W2 * H0 * L;
        return { height: H0, isFull: true, remainderVol: Math.max(0, V - fullVol) };
      }
      return { height: h, isFull: false, remainderVol: 0 };
    }

    // 台形断面の場合（正台形・逆台形双方に対応した二次方程式の解の公式）
    const fullArea = ((W1 + W2) / 2) * H0;
    const fullVol = fullArea * L;

    // 供給体積が全高体積以上の場合
    if (V >= fullVol) {
      return { height: H0, isFull: true, remainderVol: Math.max(0, V - fullVol) };
    }

    // 判別式 D = W2^2 + (2 * (W1 - W2) * V) / (H0 * L)
    const D = (W2 * W2) + (2 * (W1 - W2) * V) / (H0 * L);

    if (D <= 0) {
      return { height: H0, isFull: true, remainderVol: Math.max(0, V - fullVol) };
    }

    // h = (sqrt(D) - W2) * H0 / (W1 - W2)
    let h = ((Math.sqrt(D) - W2) * H0) / (W1 - W2);

    if (h >= H0) {
      return { height: H0, isFull: true, remainderVol: Math.max(0, V - fullVol) };
    }

    return { height: Math.max(0, h), isFull: false, remainderVol: 0 };
  }
}
