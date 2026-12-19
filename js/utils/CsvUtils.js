/**
 * CSV 行分割・エスケープの共通ユーティリティ
 * 引用符（"..."）および二重引用符エスケープ（""）に対応
 */

/**
 * 1行のCSV/区切り文字テキストをフィールド配列へ分割する
 * @param {string} line
 * @param {Object} [options]
 * @param {Array<string>} [options.delimiters=[',', '\t', ';']]
 * @param {boolean} [options.preserveEmpty=false]
 * @returns {Array<string>}
 */
export function parseCsvLine(line, { delimiters = [',', '\t', ';'], preserveEmpty = false } = {}) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && delimiters.includes(char)) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  if (current.length > 0 || result.length > 0) {
    result.push(current.trim());
  }

  return preserveEmpty ? result : result.filter(c => c !== '');
}

/**
 * CSV出力用に値を引用符で囲み、内部のダブルクォートをエスケープする
 * @param {string|number} value
 * @returns {string}
 */
export function escapeCsvField(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}
