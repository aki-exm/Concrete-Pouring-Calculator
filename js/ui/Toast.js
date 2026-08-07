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
   */
  show(message, duration = 2500) {
    if (!this.toastEl) return;
    this.toastEl.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = message;
    this.toastEl.appendChild(span);
    this.toastEl.classList.remove('hidden');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, duration);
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

    const span = document.createElement('span');
    span.textContent = message;
    span.style.marginRight = '8px';

    const btn = document.createElement('button');
    btn.textContent = actionLabel;
    btn.className = 'btn btn-outline btn-sm';
    btn.style.marginLeft = '8px';
    btn.style.padding = '2px 8px';
    btn.style.fontSize = '12px';
    btn.style.color = '#ffffff';
    btn.style.borderColor = '#ffffff';
    btn.style.cursor = 'pointer';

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
