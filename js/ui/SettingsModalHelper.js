/**
 * 設定モーダル・トグル切替・内訳表示の共通UIヘルパー
 */

/**
 * モーダルの開閉イベント（開く・閉じる・背景クリック・保存）を一括登録する
 * @param {Object} config
 * @param {HTMLElement|null} config.modalEl
 * @param {HTMLElement|null} config.openBtn
 * @param {HTMLElement|null} config.closeBtn
 * @param {HTMLElement|null} config.saveBtn
 * @param {Function} [config.onOpen]
 * @param {Function} [config.onSave]
 */
export function bindModalEvents({ modalEl, openBtn, closeBtn, saveBtn, onOpen, onSave }) {
  if (!modalEl) return;

  const open = () => {
    if (typeof onOpen === 'function') onOpen();
    modalEl.classList.remove('hidden');
  };

  const close = () => {
    modalEl.classList.add('hidden');
  };

  if (openBtn) {
    openBtn.addEventListener('click', open);
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', close);
  }
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) close();
  });
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      close();
      if (typeof onSave === 'function') onSave();
    });
  }
}

/**
 * トグルスイッチのON/OFFに応じて関連入力欄の表示を切り替え、コールバックを実行する
 * @param {HTMLInputElement|null} toggleEl
 * @param {HTMLElement|null} targetEl
 * @param {Function} [onChange]
 */
export function bindToggleVisibility(toggleEl, targetEl, onChange) {
  if (!toggleEl) return;
  toggleEl.addEventListener('change', () => {
    if (targetEl) targetEl.classList.toggle('hidden', !toggleEl.checked);
    if (typeof onChange === 'function') onChange();
  });
}

/**
 * 状態復元時にトグルチェック状態と関連入力欄の表示状態を同期する
 * @param {HTMLInputElement|null} toggleEl
 * @param {HTMLElement|null} targetEl
 * @param {boolean} checked
 */
export function syncToggleVisibility(toggleEl, targetEl, checked) {
  if (!toggleEl) return;
  toggleEl.checked = Boolean(checked);
  if (targetEl) targetEl.classList.toggle('hidden', !toggleEl.checked);
}

/**
 * 加算内訳行（ハンチ・ポンプ等）の表示と数値テキストを更新する
 * @param {HTMLElement|null} rowEl
 * @param {HTMLElement|null} valueEl
 * @param {boolean} enabled
 * @param {number} amount
 */
export function updateAdditionRow(rowEl, valueEl, enabled, amount) {
  if (enabled && amount > 0) {
    if (rowEl) rowEl.classList.remove('hidden');
    if (valueEl) valueEl.textContent = `+${amount.toFixed(2)} m³`;
  } else {
    if (rowEl) rowEl.classList.add('hidden');
  }
}

/**
 * 必要体積のラベル文字列を生成する
 * @param {boolean} lossEnabled
 * @param {string|number} lossVal
 * @param {boolean} pumpEnabled
 * @returns {string}
 */
export function formatGrossLabel(lossEnabled, lossVal, pumpEnabled) {
  const lossText = lossEnabled ? `ロス${lossVal}%込` : 'ロス無';
  const pumpText = pumpEnabled ? '・ポンプ込' : '';
  return `必要体積 (${lossText}${pumpText}):`;
}
