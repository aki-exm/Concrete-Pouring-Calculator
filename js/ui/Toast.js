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
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, duration);
  }
}
