/**
 * 生コン車計算モデル
 * 大型・小型台数と待ち数量、および台数指定からの打設可能延長を算出するクラス
 */
export class TruckCalculator {
  /**
   * 生コン車の台数・待ち数量・打設可能延長を計算する
   * @param {Object} params
   * @param {number} params.largeCap - 大型生コン車の容量(m³, 初期値 4.25)
   * @param {number} params.smallCap - 小型生コン車の容量(m³, 初期値 1.75)
   * @param {number} params.targetVol - 必要コンクリート量(m³)
   * @param {number} params.countN - 生コン車台数 n
   * @param {string} params.truckType - 車両タイプ 'large' または 'small'
   * @param {number} params.wallArea - 断面面積(m²)
   * @returns {Object}
   */
  static calculate({
    largeCap = 4.25,
    smallCap = 1.75,
    targetVol = 0,
    countN = 0,
    truckType = 'large',
    wallArea = 0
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

    // 打設可能延長 (m) = 供給量 / 断面面積
    const wArea = Math.max(0, Number(wallArea) || 0);
    const possibleLength = (wArea > 0 && supplyVol > 0) ? (supplyVol / wArea) : 0;

    return {
      largeCount,
      largeRem,
      smallCount,
      smallRem,
      supplyVol,
      possibleLength
    };
  }
}
