import { parseCsvLine, escapeCsvField } from '../utils/CsvUtils.js';

/**
 * 擁壁データベース管理モデル
 * 擁壁データ（規格・寸法）の検索、追加、削除、CSV入出力処理を担うクラス
 */
export class RetainingWallDb {
  constructor() {
    this.defaultData = [
      { id: 1, name: 'H2.0', totalH: 2.00, stemH: 1.80, w1: 0.20, w2: 0.20, slabT: 0.20 },
      { id: 2, name: 'H2.2', totalH: 2.20, stemH: 2.00, w1: 0.20, w2: 0.25, slabT: 0.20 },
      { id: 3, name: 'H2.4', totalH: 2.40, stemH: 2.15, w1: 0.20, w2: 0.25, slabT: 0.25 },
      { id: 4, name: 'H2.7', totalH: 2.70, stemH: 2.40, w1: 0.20, w2: 0.20, slabT: 0.30 },
      { id: 5, name: 'H2.9', totalH: 2.90, stemH: 2.60, w1: 0.20, w2: 0.30, slabT: 0.30 },
      { id: 6, name: 'H3.1', totalH: 3.10, stemH: 2.80, w1: 0.20, w2: 0.32, slabT: 0.30 },
      { id: 7, name: 'H3.4', totalH: 3.40, stemH: 3.10, w1: 0.20, w2: 0.30, slabT: 0.30 },
      { id: 8, name: 'H3.6', totalH: 3.60, stemH: 3.30, w1: 0.20, w2: 0.30, slabT: 0.30 },
      { id: 9, name: 'H3.7', totalH: 3.70, stemH: 3.40, w1: 0.20, w2: 0.30, slabT: 0.30 },
      { id: 10, name: 'H3.8', totalH: 3.80, stemH: 3.45, w1: 0.20, w2: 0.35, slabT: 0.35 },
      { id: 11, name: 'H4.0', totalH: 4.00, stemH: 3.60, w1: 0.20, w2: 0.40, slabT: 0.40 },
      { id: 12, name: 'H4.4', totalH: 4.40, stemH: 4.00, w1: 0.20, w2: 0.40, slabT: 0.40 },
      { id: 13, name: 'H4.7', totalH: 4.70, stemH: 4.30, w1: 0.20, w2: 0.40, slabT: 0.40 },
      { id: 14, name: 'H5.0', totalH: 5.00, stemH: 4.55, w1: 0.20, w2: 0.40, slabT: 0.45 },
      { id: 15, name: 'H5.5', totalH: 5.50, stemH: 5.00, w1: 0.20, w2: 0.50, slabT: 0.50 },
      { id: 16, name: 'H6.2', totalH: 6.20, stemH: 5.60, w1: 0.25, w2: 0.40, slabT: 0.60 },
      { id: 17, name: 'H6.6', totalH: 6.60, stemH: 6.00, w1: 0.25, w2: 0.40, slabT: 0.60 },
      { id: 18, name: 'H6.9', totalH: 6.90, stemH: 6.20, w1: 0.25, w2: 0.40, slabT: 0.70 }
    ];
    this.items = [...this.defaultData];
  }

  /**
   * 現在のデータを設定する
   * @param {Array} list
   */
  setItems(list) {
    if (Array.isArray(list)) {
      this.items = [...list];
    } else {
      this.items = [...this.defaultData];
    }
  }

  /**
   * キーワード検索してフィルタされた一覧を取得する
   * @param {string} keyword
   * @returns {Array}
   */
  search(keyword = '') {
    const query = keyword.trim().toLowerCase();
    if (!query) return this.items;
    return this.items.filter(item => item.name.toLowerCase().includes(query));
  }

  /**
   * 一意なIDを生成する
   * @returns {string|number}
   */
  static generateUniqueId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return `${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  }

  /**
   * ID指定でデータ取得
   * @param {number|string} id
   * @returns {Object|null}
   */
  getById(id) {
    if (id === null || id === undefined) return null;
    return this.items.find(item => String(item.id) === String(id)) || null;
  }

  /**
   * 新規擁壁の追加
   * @param {Object} newItem
   */
  addItem(newItem) {
    const item = {
      id: RetainingWallDb.generateUniqueId(),
      name: newItem.name.trim(),
      totalH: Number(newItem.totalH) || 0,
      stemH: Number(newItem.stemH) || 0,
      w1: Number(newItem.w1) || 0,
      w2: Number(newItem.w2) || 0,
      slabT: Number(newItem.slabT) || 0
    };
    this.items.push(item);
    return item;
  }

  /**
   * 既存擁壁データの更新（IDは保持）
   * @param {number|string} id
   * @param {Object} updates
   * @returns {Object|null}
   */
  updateItem(id, updates = {}) {
    const targetStr = String(id);
    const index = this.items.findIndex(item => String(item.id) === targetStr);
    if (index === -1) return null;

    const name = String(updates.name ?? '').trim();
    if (!name) return null;

    const existing = this.items[index];
    const updated = {
      id: existing.id,
      name,
      totalH: Number(updates.totalH) || 0,
      stemH: Number(updates.stemH) || 0,
      w1: Number(updates.w1) || 0,
      w2: Number(updates.w2) || 0,
      slabT: Number(updates.slabT) || 0
    };
    this.items[index] = updated;
    return updated;
  }

  /**
   * ID指定で削除
   * @param {number|string} id
   */
  removeItem(id) {
    const targetStr = String(id);
    this.items = this.items.filter(item => String(item.id) !== targetStr);
  }

  /**
   * CSVテキストの解釈とデータ読み込み
   * @param {string} text
   * @returns {number} 追加件数
   */
  parseCsv(text) {
    if (!text || typeof text !== 'string') return 0;
    const lines = text.split(/\r\n|\n|\r/);
    let addedCount = 0;

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const cols = parseCsvLine(trimmed, { delimiters: [','], preserveEmpty: true });
      if (cols.length >= 6) {
        const totalH = parseFloat(cols[1]);
        const stemH = parseFloat(cols[2]);
        const w1 = parseFloat(cols[3]);
        const w2 = parseFloat(cols[4]);
        const slabT = parseFloat(cols[5]);

        if (!isNaN(stemH) && !isNaN(w1)) {
          this.items.push({
            id: RetainingWallDb.generateUniqueId(),
            name: cols[0] || `擁壁規格_${idx + 1}`,
            totalH: isNaN(totalH) ? stemH : totalH,
            stemH: stemH,
            w1: w1,
            w2: isNaN(w2) ? w1 : w2,
            slabT: isNaN(slabT) ? 0.20 : slabT
          });
          addedCount++;
        }
      }
    });

    return addedCount;
  }

  /**
   * CSV形式文字列のエクスポート生成
   * @returns {string} CSVテキスト
   */
  exportCsv() {
    let csvText = '規格名,総高さ(m),底板上からの高さ(m),上幅(m),下幅(m),底板厚(m)\n';
    this.items.forEach(item => {
      csvText += `${escapeCsvField(item.name)},${item.totalH.toFixed(2)},${item.stemH.toFixed(2)},${item.w1.toFixed(2)},${item.w2.toFixed(2)},${item.slabT.toFixed(2)}\n`;
    });
    return csvText;
  }
}
