/**
 * 座標データ解析＆幾何計算モデル
 * CSV/TXT文字列のパース、総延長・多角形面積計算、時計回り自動並び替えを行うクラス
 */
export class CoordinateParser {
  /**
   * テキストデータから座標点配列を取得する
   * 1列目を点名、2列目をX座標、3列目をY座標として厳密に読み込む（見出し行は自動判定してスキップ）
   * @param {string} text - ファイル内容のテキスト
   * @returns {Array<{name: string, x: number, y: number}>}
   */
  static parseText(text) {
    if (!text || typeof text !== 'string') return [];

    const lines = text.split(/\r\n|\n|\r/);
    const points = [];

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // 区切り文字分割（カンマ、タブ、セミコロン、1つ以上のスペース）
      const cols = trimmed.split(/[\t,;]+|\s+/).map(c => c.trim()).filter(c => c !== '');

      // 1列目:点名, 2列目:X座標, 3列目:Y座標 を想定するため、最低3列必要
      if (cols.length < 3) return;

      const ptName = cols[0];
      const xVal = parseFloat(cols[1]);
      const yVal = parseFloat(cols[2]);

      // 2列目(X座標)または3列目(Y座標)が数値でない場合（見出し行「点名, X, Y」など）はスキップ
      if (isNaN(xVal) || isNaN(yVal)) {
        return;
      }

      points.push({
        name: ptName,
        x: xVal,
        y: yVal
      });
    });

    return points;
  }

  /**
   * 選択された点列の総延長（折れ線距離）を計算する
   * @param {Array<{x: number, y: number}>} points - 全座標点配列
   * @param {Array<number>} selectedIndices - 選択インデックス配列
   * @returns {number} 総延長 (m)
   */
  static calculateTotalLength(points, selectedIndices) {
    if (!points || selectedIndices.length < 2) return 0;
    let total = 0;
    for (let i = 0; i < selectedIndices.length - 1; i++) {
      const p1 = points[selectedIndices[i]];
      const p2 = points[selectedIndices[i + 1]];
      if (p1 && p2) {
        total += Math.hypot(p2.x - p1.x, p2.y - p1.y);
      }
    }
    return total;
  }

  /**
   * 多角形の面積（Shoelace formula / 靴ひも公式）を計算する
   * @param {Array<{x: number, y: number}>} pts - 多角形を構成する点配列
   * @returns {number} 面積 (m²)
   */
  static calculatePolygonArea(pts) {
    if (!pts || pts.length < 3) return 0;
    let sum = 0;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      sum += (p1.x * p2.y) - (p2.x * p1.y);
    }
    return Math.abs(sum) / 2;
  }

  /**
   * 選択インデックス配列表を時計回りに並び替える
   * @param {Array<{x: number, y: number}>} points - 全座標点配列
   * @param {Array<number>} selectedIndices - 選択インデックス配列
   * @returns {Array<number>} 並び替え後のインデックス配列
   */
  static sortIndicesClockwise(points, selectedIndices) {
    if (!points || selectedIndices.length < 3) return [...selectedIndices];

    let sumX = 0, sumY = 0;
    selectedIndices.forEach(idx => {
      sumX += points[idx].x;
      sumY += points[idx].y;
    });
    const cx = sumX / selectedIndices.length;
    const cy = sumY / selectedIndices.length;

    const sorted = [...selectedIndices];
    sorted.sort((aIdx, bIdx) => {
      const pA = points[aIdx];
      const pB = points[bIdx];

      // 測量系座標の回転方向考慮
      const dxA = pA.y - cy;
      const dyA = -(pA.x - cx);

      const dxB = pB.y - cy;
      const dyB = -(pB.x - cx);

      return Math.atan2(dyA, dxA) - Math.atan2(dyB, dxB);
    });

    return sorted;
  }
}
