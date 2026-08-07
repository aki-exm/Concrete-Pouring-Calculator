/**
 * 文字コード（Shift-JIS / UTF-8）自動判定＆デコードユーティリティ
 * 日本の現場でExcelから保存されたShift-JIS形式のCSVでも文字化けせずにパースする
 */
export class EncodingDetector {
  /**
   * ArrayBuffer からテキスト文字列を復元（UTF-8 または Shift-JIS を自動判別）
   * @param {ArrayBuffer} buffer - ファイルのバイナリデータ
   * @returns {string} デコードされたテキスト
   */
  static decode(buffer) {
    if (!buffer || buffer.byteLength === 0) return '';

    const uint8Array = new Uint8Array(buffer);

    // 1. UTF-8 として厳密デコード試行 (fatal: true で不正バイト列検出)
    try {
      const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
      return utf8Decoder.decode(uint8Array);
    } catch (_) {
      // UTF-8 デコード例外時は Shift-JIS フォールバック処理へ
    }

    // 2. UTF-8で例外が出ない場合でも、Shift-JIS特有のバイト列（CP932/Shift-JISの漢字・カタカナ領域）が含まれているか走査
    if (EncodingDetector.isProbablyShiftJis(uint8Array)) {
      try {
        const sjisDecoder = new TextDecoder('shift-jis');
        return sjisDecoder.decode(uint8Array);
      } catch (_) {
        // Shift-JIS デコードに失敗した場合は通常の UTF-8
      }
    }

    // 3. 標準の UTF-8 デコーダー（文字化け置換文字覚悟）
    const defaultDecoder = new TextDecoder('utf-8');
    return defaultDecoder.decode(uint8Array);
  }

  /**
   * バイト配列が Shift-JIS (CP932) らしきバイト構造を持つか判定
   * @param {Uint8Array} bytes
   * @returns {boolean}
   */
  static isProbablyShiftJis(bytes) {
    let sjisByteCount = 0;
    for (let i = 0; i < bytes.length - 1; i++) {
      const b1 = bytes[i];
      const b2 = bytes[i + 1];

      // Shift-JIS の第1バイト範囲: 0x81-0x9F または 0xE0-0xFC
      if ((b1 >= 0x81 && b1 <= 0x9F) || (b1 >= 0xE0 && b1 <= 0xFC)) {
        // 第2バイト範囲: 0x40-0x7E または 0x80-0xFC
        if ((b2 >= 0x40 && b2 <= 0x7E) || (b2 >= 0x80 && b2 <= 0xFC)) {
          sjisByteCount++;
          i++; // 2バイト分進める
        }
      }
    }
    return sjisByteCount > 0;
  }
}
