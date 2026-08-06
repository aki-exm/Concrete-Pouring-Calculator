/**
 * 底板体積計算モデル
 * 寸法モード（幅・延長・厚み）および面積モード（面積・厚み）の計算を行うクラス
 */
export class SlabCalculator {
  /**
   * 底板の設計体積および必要体積を計算する
   * @param {Object} params
   * @param {string} params.mode - 'dim' (寸法指定) または 'area' (面積指定)
   * @param {number} params.width - 幅 W (m)
   * @param {number} params.length - 延長 L (m)
   * @param {number} params.thickness - 厚み T (m)
   * @param {number} params.area - 面積 A (m²)
   * @param {boolean} params.lossEnabled - ロス率適用フラグ
   * @param {number} params.loss - ロス率（割増 %）
   * @param {boolean} params.pumpEnabled - ポンプ打ち適用フラグ
   * @param {number} params.pumpVolume - ポンプ打ち量 (m³)
   * @param {boolean} params.haunchEnabled - 縦ハンチ適用フラグ
   * @param {number} params.haunchHeight - 縦ハンチ高さ (m)
   * @param {number} params.haunchLength - 縦ハンチ入隅からの長さ (m)
   * @param {number} params.haunchCount - 縦ハンチ箇所数 (n)
   * @returns {Object} { volBase, volHaunch, volNet, volLoss, pumpAdd, volGross }
   */
  static calculate({
    mode = 'dim',
    width = 0,
    length = 0,
    thickness = 0,
    area = 0,
    lossEnabled = true,
    loss = 5.0,
    pumpEnabled = false,
    pumpVolume = 0.3,
    haunchEnabled = false,
    haunchHeight = 0,
    haunchLength = 0,
    haunchCount = 0
  }) {
    const t = Math.max(0, Number(thickness) || 0);
    let volBase = 0;

    if (mode === 'dim') {
      const w = Math.max(0, Number(width) || 0);
      const l = Math.max(0, Number(length) || 0);
      volBase = w * l * t;
    } else {
      const a = Math.max(0, Number(area) || 0);
      volBase = a * t;
    }

    // 縦ハンチ体積: V = 0.5 * (入隅からの長さ)^2 * (高さ) * n箇所
    let volHaunch = 0;
    if (haunchEnabled) {
      const hHeight = Math.max(0, Number(haunchHeight) || 0);
      const hLen = Math.max(0, Number(haunchLength) || 0);
      const hCount = Math.max(0, Number(haunchCount) || 0);
      volHaunch = 0.5 * (hLen * hLen) * hHeight * hCount;
    }

    // 設計体積 = 本体体積 + 縦ハンチ体積
    const volNet = volBase + volHaunch;

    // ロス込体積
    const lossRate = lossEnabled ? Math.max(0, Number(loss) || 0) : 0;
    const volLoss = volNet * (1 + lossRate / 100);

    // ポンプ打ち加算量
    const pumpAdd = pumpEnabled ? Math.max(0, Number(pumpVolume) || 0) : 0;

    // 最終必要体積
    const volGross = volLoss + pumpAdd;

    return {
      volBase,
      volHaunch,
      volNet,
      volLoss,
      pumpAdd,
      volGross
    };
  }
}
