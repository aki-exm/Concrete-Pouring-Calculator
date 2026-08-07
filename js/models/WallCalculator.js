/**
 * 竪壁（台形断面）体積計算モデル
 * 画面DOMに依存せず、純粋な数学計算を行うクラス
 */
export class WallCalculator {
  /**
   * 竪壁の断面面積および体積を計算する
   * @param {Object} params - 計算パラメータ
   * @param {number} params.height - 高さ H (m)
   * @param {number} params.length - 延長 L (m)
   * @param {number} params.w1 - 上幅 W1 (m)
   * @param {number} params.w2 - 下幅 W2 (m)
   * @param {boolean} params.lossEnabled - ロス率適用フラグ
   * @param {number} params.loss - ロス率（割増 %）
   * @param {boolean} params.pumpEnabled - ポンプ打ち適用フラグ
   * @param {number} params.pumpVolume - ポンプ打ち量 (m³)
   * @param {boolean} params.haunchEnabled - 縦ハンチ適用フラグ
   * @param {number} params.haunchHeight - 縦ハンチ高さ (m)
   * @param {number} params.haunchLength - 縦ハンチ入隅からの長さ (m)
   * @param {number} params.haunchCount - 縦ハンチ箇所数 (n)
   * @param {boolean} params.slabHaunchEnabled - 底板ハンチ（接合部斜めハンチ）適用フラグ
   * @param {number} params.slabHaunchSize - 底板ハンチサイズ (m, 幅＝高さ同一)
   * @returns {Object} { area, volBase, volVertHaunch, volSlabHaunch, volHaunch, volNet, volLoss, pumpAdd, volGross }
   */
  static calculate({
    height = 0,
    length = 0,
    w1 = 0,
    w2 = 0,
    lossEnabled = true,
    loss = 5.0,
    pumpEnabled = false,
    pumpVolume = 0.3,
    haunchEnabled = false,
    haunchHeight = 0,
    haunchLength = 0,
    haunchCount = 0,
    slabHaunchEnabled = false,
    slabHaunchSize = 0,
    slabHaunchHeight = 0,
    slabHaunchWidth = 0
  }) {
    const h = Math.max(0, Number(height) || 0);
    const l = Math.max(0, Number(length) || 0);
    const topW = Math.max(0, Number(w1) || 0);
    const botW = Math.max(0, Number(w2) || 0);

    // 台形断面面積: (上幅 + 下幅) / 2 * 高さ
    const area = ((topW + botW) / 2) * h;
    const volBase = area * l;

    // 1. 縦ハンチ体積（角部柱状）: V = 0.5 * (入隅からの長さ)^2 * (高さ) * n箇所
    let volVertHaunch = 0;
    if (haunchEnabled) {
      const hHeight = Math.max(0, Number(haunchHeight) || 0);
      const hLen = Math.max(0, Number(haunchLength) || 0);
      const hCount = Math.max(0, Number(haunchCount) || 0);
      volVertHaunch = 0.5 * (hLen * hLen) * hHeight * hCount;
    }

    // 2. 底板ハンチ（接合部斜めハンチ）体積: 幅・高さ同一、延長は竪壁延長L、1箇所固定
    // V = 0.5 * (ハンチサイズ)^2 * (延長 L)
    let volSlabHaunch = 0;
    if (slabHaunchEnabled) {
      const shSize = Math.max(0, Number(slabHaunchSize || slabHaunchHeight || slabHaunchWidth) || 0);
      volSlabHaunch = 0.5 * (shSize * shSize) * l;
    }

    // 全ハンチ体積合計
    const volHaunch = volVertHaunch + volSlabHaunch;

    // 設計体積 = 本体体積 + ハンチ合計体積
    const volNet = volBase + volHaunch;

    // ロス込体積
    const lossRate = lossEnabled ? Math.max(0, Number(loss) || 0) : 0;
    const volLoss = volNet * (1 + lossRate / 100);

    // ポンプ打ち加算量
    const pumpAdd = pumpEnabled ? Math.max(0, Number(pumpVolume) || 0) : 0;

    // 最終必要体積
    const volGross = volLoss + pumpAdd;

    return {
      area,
      volBase,
      volVertHaunch,
      volSlabHaunch,
      volHaunch,
      volNet,
      volLoss,
      pumpAdd,
      volGross
    };
  }
}

