/**
 * トースト通知UIモジュール
 */
export class Toast {
  constructor(toastElementId = 'toast') {
    this.toastEl = document.getElementById(toastElementId);
    this.timer = null;
  }

  /**
   * メッセージを表示する
   * @param {string} message - 表示メッセージ
   * @param {number} duration - 表示時間（ミリ秒）
   * @param {Object} [options]
   * @param {'info'|'warning'} [options.type='info'] - 通知種別
   */
  show(message, duration = 2500, { type = 'info' } = {}) {
    if (!this.toastEl) return;
    this.toastEl.innerHTML = '';
    this.toastEl.classList.toggle('toast-warning', type === 'warning');
    const span = document.createElement('span');
    span.className = 'toast-message';
    span.textContent = message;
    this.toastEl.appendChild(span);
    this.toastEl.classList.remove('hidden');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, duration);
  }

  /**
   * 警告・入力エラー用のメッセージを表示する
   * @param {string} message - 表示メッセージ
   * @param {number} [duration=3500] - 表示時間（ミリ秒）
   */
  showWarning(message, duration = 3500) {
    this.show(message, duration, { type: 'warning' });
  }

  /**
   * アクションボタン付きのメッセージを表示する (Undoなどに使用)
   * @param {string} message - 表示メッセージ
   * @param {string} actionLabel - ボタンラベル
   * @param {Function} onAction - ボタンクリック時の処理
   * @param {number} duration - 表示時間（ミリ秒）
   */
  showWithAction(message, actionLabel, onAction, duration = 5000) {
    if (!this.toastEl) return;
    this.toastEl.innerHTML = '';
    this.toastEl.classList.remove('toast-warning');

    const span = document.createElement('span');
    span.textContent = message;
    span.className = 'toast-message';

    const btn = document.createElement('button');
    btn.textContent = actionLabel;
    btn.className = 'btn btn-outline btn-sm toast-action-btn';

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof onAction === 'function') onAction();
      this.toastEl.classList.add('hidden');
    });

    this.toastEl.appendChild(span);
    this.toastEl.appendChild(btn);
    this.toastEl.classList.remove('hidden');

    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, duration);
  }
}
