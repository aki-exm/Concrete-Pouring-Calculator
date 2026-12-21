/**
 * ストレージ管理クラス
 * LocalStorageへの保存・読み込み、および過去バージョンキーからの互換移行を管理する
 */
export class StorageManager {
  static STATE_KEY = 'pour_calc_app_state_v4';
  static DB_KEY = 'pour_calc_wall_db_v4';
  static AGGREGATE_KEY = 'pour_calc_aggregate_v1';
  static HISTORY_KEY = 'pour_calc_history_v1';

  // 互換読み込み用の旧バージョンキーリスト
  static OLD_STATE_KEYS = ['pour_calculator_state_v3_5', 'pour_calculator_state_v3_0'];
  static OLD_DB_KEYS = ['pour_calc_wall_db_v3.5', 'pour_calc_wall_db_v3_0'];

  /**
   * JSON データを安全に LocalStorage へ保存する共通ヘルパー
   * @param {string} key
   * @param {*} data
   * @param {string} label
   */
  static saveJson(key, data, label) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(`[StorageManager] Failed to save ${label}:`, e);
    }
  }

  /**
   * 最新キーおよび旧バージョンキーからJSONを読み込み、旧キー時は自動移行する共通ヘルパー
   * @param {string} primaryKey
   * @param {Array<string>} oldKeys
   * @param {string} label
   * @returns {*|null}
   */
  static loadWithMigration(primaryKey, oldKeys, label) {
    const saved = localStorage.getItem(primaryKey);
    if (saved) {
      try { return JSON.parse(saved); } catch (_) { /* ignore */ }
    }

    for (const oldKey of oldKeys) {
      const legacy = localStorage.getItem(oldKey);
      if (legacy) {
        try {
          const data = JSON.parse(legacy);
          StorageManager.saveJson(primaryKey, data, label);
          return data;
        } catch (_) { /* ignore */ }
      }
    }

    return null;
  }

  /**
   * アプリの入力状態を保存する
   * @param {Object} state
   */
  static saveState(state) {
    StorageManager.saveJson(StorageManager.STATE_KEY, state, 'state');
  }

  /**
   * アプリの入力状態を復元する（過去バージョンのキーもフォールバック検索）
   * @returns {Object|null}
   */
  static loadState() {
    return StorageManager.loadWithMigration(
      StorageManager.STATE_KEY,
      StorageManager.OLD_STATE_KEYS,
      'state'
    );
  }

  /**
   * 擁壁データベースを保存する
   * @param {Array} dbItems
   */
  static saveDb(dbItems) {
    StorageManager.saveJson(StorageManager.DB_KEY, dbItems, 'DB');
  }

  /**
   * 擁壁データベースを読み込む（過去バージョンのキーもフォールバック検索）
   * @returns {Array|null}
   */
  static loadDb() {
    return StorageManager.loadWithMigration(
      StorageManager.DB_KEY,
      StorageManager.OLD_DB_KEYS,
      'DB'
    );
  }

  /**
   * 複数箇所の合算リスト状態を保存する
   * @param {Object} data
   */
  static saveAggregate(data) {
    StorageManager.saveJson(StorageManager.AGGREGATE_KEY, data, 'aggregate');
  }

  /**
   * 複数箇所の合算リスト状態を読み込む
   * @returns {Object|null}
   */
  static loadAggregate() {
    return StorageManager.loadWithMigration(StorageManager.AGGREGATE_KEY, [], 'aggregate');
  }

  /**
   * 計算履歴リストを保存する
   * @param {Array} items
   */
  static saveHistory(items) {
    StorageManager.saveJson(StorageManager.HISTORY_KEY, items, 'history');
  }

  /**
   * 計算履歴リストを読み込む
   * @returns {Array|null}
   */
  static loadHistory() {
    return StorageManager.loadWithMigration(StorageManager.HISTORY_KEY, [], 'history');
  }
}
