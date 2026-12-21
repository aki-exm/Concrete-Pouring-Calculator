import { toNonNegativeNumber } from './VolumeUtils.js';
import { TruckCalculator } from './TruckCalculator.js';

/**
 * 複数箇所の合算計算・発注メモ整形・計算履歴管理の純粋モデル
 */
export class AggregateCalculator {
  static MAX_HISTORY_ITEMS = 50;

  /**
   * 一意なIDを生成する
   * @returns {string}
   */
  static generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return `${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  }

  /**
   * 合算リストの合計体積を計算する
   * 各明細の「設計体積＋ロス」を合算し、ポンプ打ち加算は合計に対して1回だけ加算する
   * @param {Array<{volNet: number, volLoss: number}>} items
   * @param {Object} [options]
   * @param {boolean} [options.pumpEnabled=false]
   * @param {number} [options.pumpVolume=0.3]
   * @returns {{ count: number, totalVolNet: number, totalVolWithLoss: number, pumpAdd: number, totalOrderVol: number }}
   */
  static calculateSummary(items = [], { pumpEnabled = false, pumpVolume = 0.3 } = {}) {
    const list = Array.isArray(items) ? items : [];
    let totalVolNet = 0;
    let totalVolWithLoss = 0;

    list.forEach((item) => {
      const net = toNonNegativeNumber(item?.volNet);
      const withLoss = item?.volLoss !== undefined
        ? toNonNegativeNumber(item.volLoss)
        : net;
      totalVolNet += net;
      totalVolWithLoss += withLoss;
    });

    const pumpAdd = (list.length > 0 && Boolean(pumpEnabled))
      ? toNonNegativeNumber(pumpVolume)
      : 0;
    const totalOrderVol = totalVolWithLoss + pumpAdd;

    return {
      count: list.length,
      totalVolNet,
      totalVolWithLoss,
      pumpAdd,
      totalOrderVol
    };
  }

  /**
   * LINEやメモ帳へ貼り付け可能な発注・集計テキストを生成する
   * @param {Array<Object>} items
   * @param {{ totalVolNet: number, totalVolWithLoss: number, pumpAdd: number, totalOrderVol: number }} summary
   * @param {Object} [options]
   * @param {number} [options.largeCap=4.25]
   * @param {number} [options.smallCap=1.75]
   * @param {boolean} [options.pumpEnabled=false]
   * @param {Date} [options.date=new Date()]
   * @returns {string}
   */
  static formatOrderMemo(items = [], summary, {
    largeCap = 4.25,
    smallCap = 1.75,
    pumpEnabled = false,
    date = new Date()
  } = {}) {
    const list = Array.isArray(items) ? items : [];
    if (list.length === 0) return '';

    const calcSummary = summary || AggregateCalculator.calculateSummary(list, { pumpEnabled });
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');

    const lines = [`【コンクリート打設 集計メモ】${y}/${m}/${d}`];

    list.forEach((item, idx) => {
      const name = (item.label || `${item.type === 'slab' ? '底板' : '竪壁'} #${idx + 1}`).trim();
      const dimsPart = item.dimsText ? ` (${item.dimsText})` : '';
      const net = toNonNegativeNumber(item.volNet);
      const withLoss = toNonNegativeNumber(item.volLoss ?? net);
      const lossNote = item.lossEnabled ? `ロス${item.lossVal}%` : 'ロス無';
      lines.push(`・${name}${dimsPart}: ${withLoss.toFixed(2)} m³ (設計 ${net.toFixed(2)} / ${lossNote})`);
    });

    if (pumpEnabled && calcSummary.pumpAdd > 0) {
      lines.push(`・ポンプ打ち加算 (1回): +${calcSummary.pumpAdd.toFixed(2)} m³`);
    }

    const lCap = Math.max(0.1, Number(largeCap) || 4.25);
    const sCap = Math.max(0.1, Number(smallCap) || 1.75);
    const truck = TruckCalculator.calculate({
      largeCap: lCap,
      smallCap: sCap,
      targetVol: calcSummary.totalOrderVol
    });

    const formatTruckCount = (label, cap, count, rem) => (
      rem > 0.001
        ? `${label}(${cap}m³) ${count}台＋待ち${rem.toFixed(2)}m³`
        : `${label}(${cap}m³) ${count}台(ピッタリ)`
    );
    const largeText = formatTruckCount('大型', lCap, truck.largeCount, truck.largeRem);
    const smallText = formatTruckCount('小型', sCap, truck.smallCount, truck.smallRem);

    lines.push('--------------------');
    lines.push(`設計体積合計: ${calcSummary.totalVolNet.toFixed(2)} m³`);
    lines.push(`合計必要量: ${calcSummary.totalOrderVol.toFixed(2)} m³`);
    lines.push(`目安台数: ${largeText} / ${smallText}`);

    return lines.join('\n');
  }

  /**
   * 計算履歴を上限件数以内にトリミングする（先頭が最新）
   * @param {Array} list
   * @param {number} [maxItems=50]
   * @returns {Array}
   */
  static trimHistory(list = [], maxItems = AggregateCalculator.MAX_HISTORY_ITEMS) {
    if (!Array.isArray(list)) return [];
    const limit = Math.max(1, Math.floor(Number(maxItems) || AggregateCalculator.MAX_HISTORY_ITEMS));
    return list.slice(0, limit);
  }
}
