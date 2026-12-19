/**
 * 体積計算の共通ユーティリティ
 * ロス率・ポンプ打ち加算の算出ロジックを竪壁・底板モデル間で共有する
 */

/**
 * 入力値を 0 以上の数値へ安全に変換する
 * @param {number|string|null|undefined} value
 * @returns {number}
 */
export function toNonNegativeNumber(value) {
  return Math.max(0, Number(value) || 0);
}

/**
 * 設計体積にロス率とポンプ打ち加算を適用して必要体積を求める
 * @param {number} volNet - 設計体積 (m³)
 * @param {Object} options
 * @param {boolean} [options.lossEnabled=true]
 * @param {number|string} [options.loss=5.0]
 * @param {boolean} [options.pumpEnabled=false]
 * @param {number|string} [options.pumpVolume=0.3]
 * @returns {{ volLoss: number, pumpAdd: number, volGross: number }}
 */
export function applyLossAndPump(volNet, {
  lossEnabled = true,
  loss = 5.0,
  pumpEnabled = false,
  pumpVolume = 0.3
} = {}) {
  const lossRate = lossEnabled ? toNonNegativeNumber(loss) : 0;
  const volLoss = volNet * (1 + lossRate / 100);
  const pumpAdd = pumpEnabled ? toNonNegativeNumber(pumpVolume) : 0;
  const volGross = volLoss + pumpAdd;

  return { volLoss, pumpAdd, volGross };
}
