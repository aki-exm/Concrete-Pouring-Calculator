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
  /**
   * 引用符（""）囲みや各種区切り文字に対応したCSV行分割処理
   * @param {string} line
   * @returns {Array<string>}
   */
  static splitCsvLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (!inQuotes && (char === ',' || char === '\t' || char === ';')) {
        result.push(current.trim().replace(/^"(.*)"$/, '$1'));
        current = '';
      } else {
        current += char;
      }
    }
    if (current.length > 0 || result.length > 0) {
      result.push(current.trim().replace(/^"(.*)"$/, '$1'));
    }

    const filtered = result.filter(c => c !== '');
    if (filtered.length < 3 && !inQuotes) {
      return line.split(/\s+/).map(c => c.trim().replace(/^"(.*)"$/, '$1')).filter(c => c !== '');
    }

    return filtered;
  }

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

      const cols = CoordinateParser.splitCsvLine(trimmed);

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
   * 2つの線分 (p1-p2) と (p3-p4) が交差しているか判定する (端点共有を除く)
   */
  static isSegmentIntersect(p1, p2, p3, p4) {
    const ccw = (a, b, c) => {
      const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      if (Math.abs(area) < 1e-9) return 0;
      return area > 0 ? 1 : -1;
    };

    const c1 = ccw(p1, p2, p3);
    const c2 = ccw(p1, p2, p4);
    const c3 = ccw(p3, p4, p1);
    const c4 = ccw(p3, p4, p2);

    return ((c1 > 0 && c2 < 0) || (c1 < 0 && c2 > 0)) &&
           ((c3 > 0 && c4 < 0) || (c3 < 0 && c4 > 0));
  }

  /**
   * 多角形の辺同士が自己交差しているか判定する
   * @param {Array<{x: number, y: number}>} pts - 多角形を構成する点配列
   * @returns {boolean} 自己交差がある場合は true
   */
  static hasSelfIntersection(pts) {
    if (!pts || pts.length < 4) return false;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const p3 = pts[j];
        const p4 = pts[(j + 1) % n];
        if (CoordinateParser.isSegmentIntersect(p1, p2, p3, p4)) {
          return true;
        }
      }
    }
    return false;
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

    // 偏角ソート結果で自己交差が発生し、かつ元の選択順で交差がない場合は元の選択順を保持
    const sortedPts = sorted.map(idx => points[idx]);
    if (CoordinateParser.hasSelfIntersection(sortedPts)) {
      const origPts = selectedIndices.map(idx => points[idx]);
      if (!CoordinateParser.hasSelfIntersection(origPts)) {
        return [...selectedIndices];
      }
    }

    return sorted;
  }
}
