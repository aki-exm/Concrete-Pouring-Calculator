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
   * @param {number} params.loss - ロス率（割増 %）
   * @returns {Object} { volNet: 設計体積(m³), volGross: 必要体積(m³) }
   */
  static calculate({ mode = 'dim', width = 0, length = 0, thickness = 0, area = 0, loss = 0 }) {
    const lossRate = Math.max(0, Number(loss) || 0);
    const t = Math.max(0, Number(thickness) || 0);
    let volNet = 0;

    if (mode === 'dim') {
      const w = Math.max(0, Number(width) || 0);
      const l = Math.max(0, Number(length) || 0);
      volNet = w * l * t;
    } else {
      const a = Math.max(0, Number(area) || 0);
      volNet = a * t;
    }

    const volGross = volNet * (1 + lossRate / 100);

    return {
      volNet,
      volGross
    };
  }
}
