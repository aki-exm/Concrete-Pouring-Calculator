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
   * @param {number} params.loss - ロス率（割増 %）
   * @returns {Object} { area: 断面面積(m²), volNet: 設計体積(m³), volGross: 必要体積(m³) }
   */
  static calculate({ height = 0, length = 0, w1 = 0, w2 = 0, loss = 0 }) {
    const h = Math.max(0, Number(height) || 0);
    const l = Math.max(0, Number(length) || 0);
    const topW = Math.max(0, Number(w1) || 0);
    const botW = Math.max(0, Number(w2) || 0);
    const lossRate = Math.max(0, Number(loss) || 0);

    // 台形面積: (上幅 + 下幅) / 2 * 高さ
    const area = ((topW + botW) / 2) * h;
    // 設計体積: 面積 * 延長
    const volNet = area * l;
    // 必要体積（ロス込）: 設計体積 * (1 + ロス率/100)
    const volGross = volNet * (1 + lossRate / 100);

    return {
      area,
      volNet,
      volGross
    };
  }
}
