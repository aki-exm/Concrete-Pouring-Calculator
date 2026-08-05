/**
 * ストレージ管理クラス
 * LocalStorageへの保存・読み込み、および過去バージョンキーからの互換移行を管理する
 */
export class StorageManager {
  static STATE_KEY = 'pour_calc_app_state_v4';
  static DB_KEY = 'pour_calc_wall_db_v4';

  // 互換読み込み用の旧バージョンキーリスト
  static OLD_STATE_KEYS = ['pour_calculator_state_v3_5', 'pour_calculator_state_v3_0'];
  static OLD_DB_KEYS = ['pour_calc_wall_db_v3.5', 'pour_calc_wall_db_v3_0'];

  /**
   * アプリの入力状態を保存する
   * @param {Object} state
   */
  static saveState(state) {
    try {
      localStorage.setItem(StorageManager.STATE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('[StorageManager] Failed to save state:', e);
    }
  }

  /**
   * アプリの入力状態を復元する（過去バージョンのキーもフォールバック検索）
   * @returns {Object|null}
   */
  static loadState() {
    // 1. 最新キーから検索
    let saved = localStorage.getItem(StorageManager.STATE_KEY);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }

    // 2. 過去キーからフォールバック検索＆自動マイグレーション
    for (const oldKey of StorageManager.OLD_STATE_KEYS) {
      saved = localStorage.getItem(oldKey);
      if (saved) {
        try {
          const data = JSON.parse(saved);
          // 最新キーへ移行保存
          StorageManager.saveState(data);
          return data;
        } catch (e) { /* ignore */ }
      }
    }

    return null;
  }

  /**
   * 擁壁データベースを保存する
   * @param {Array} dbItems
   */
  static saveDb(dbItems) {
    try {
      localStorage.setItem(StorageManager.DB_KEY, JSON.stringify(dbItems));
    } catch (e) {
      console.error('[StorageManager] Failed to save DB:', e);
    }
  }

  /**
   * 擁壁データベースを読み込む（過去バージョンのキーもフォールバック検索）
   * @returns {Array|null}
   */
  static loadDb() {
    let saved = localStorage.getItem(StorageManager.DB_KEY);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }

    for (const oldKey of StorageManager.OLD_DB_KEYS) {
      saved = localStorage.getItem(oldKey);
      if (saved) {
        try {
          const data = JSON.parse(saved);
          StorageManager.saveDb(data);
          return data;
        } catch (e) { /* ignore */ }
      }
    }

    return null;
  }
}
