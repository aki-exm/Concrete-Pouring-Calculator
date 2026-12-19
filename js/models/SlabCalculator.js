import { toNonNegativeNumber, applyLossAndPump } from './VolumeUtils.js';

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
   * @returns {Object} { volBase, volNet, volLoss, pumpAdd, volGross }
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
    pumpVolume = 0.3
  }) {
    const t = toNonNegativeNumber(thickness);
    let volBase = 0;

    if (mode === 'dim') {
      const w = toNonNegativeNumber(width);
      const l = toNonNegativeNumber(length);
      volBase = w * l * t;
    } else {
      const a = toNonNegativeNumber(area);
      volBase = a * t;
    }

    // 設計体積 = 本体体積
    const volNet = volBase;

    // ロス率・ポンプ打ち加算
    const { volLoss, pumpAdd, volGross } = applyLossAndPump(volNet, {
      lossEnabled,
      loss,
      pumpEnabled,
      pumpVolume
    });

    return {
      volBase,
      volNet,
      volLoss,
      pumpAdd,
      volGross
    };
  }
}
