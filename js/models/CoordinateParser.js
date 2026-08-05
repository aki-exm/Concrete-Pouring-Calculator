/**
 * 座標データ解析＆幾何計算モデル
 * CSV/TXT文字列のパース、総延長・多角形面積計算、時計回り自動並び替えを行うクラス
 */
export class CoordinateParser {
  /**
   * テキストデータから座標点配列を取得する
   * カンマ、タブ、セミコロン、連続スペースに対応し、見出し行を自動判定して除去する
   * @param {string} text - ファイル内容のテキスト
   * @returns {Array<{name: string, x: number, y: number}>}
   */
  static parseText(text) {
    if (!text || typeof text !== 'string') return [];

    const lines = text.split(/\r\n|\n|\r/);
    const points = [];
    let pointCount = 0;

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // 区切り文字分割（タブ、カンマ、セミコロン、2つ以上の連続スペース）
      const cols = trimmed.split(/[\t,;]+|\s{2,}/).map(c => c.trim()).filter(c => c !== '');
      if (cols.length === 0) return;

      // 数値カラム判定 (見出し行の自動検出)
      const numericCols = cols.map(c => parseFloat(c)).filter(v => !isNaN(v));
      if (numericCols.length < 2) {
        return; // 数値が2個未満の行は見出し・タイトル行としてスキップ
      }

      // パターン1: 1列目が文字列（点名）
      if (isNaN(parseFloat(cols[0]))) {
        const ptName = cols[0];
        const numVals = [];
        cols.forEach((col, idx) => {
          if (idx > 0 && !isNaN(parseFloat(col))) {
            numVals.push(parseFloat(col));
          }
        });
        if (numVals.length >= 2) {
          pointCount++;
          points.push({
            name: ptName,
            x: numVals[0],
            y: numVals[1]
          });
        }
      }
      // パターン2: 1列目から数値の場合（点名自動採番: P1, P2...）
      else {
        pointCount++;
        points.push({
          name: `P${pointCount}`,
          x: numericCols[0],
          y: numericCols[1]
        });
      }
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
