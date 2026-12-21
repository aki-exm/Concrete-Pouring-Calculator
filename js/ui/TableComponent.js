/**
 * テーブル描画UIコンポーネント
 * DocumentFragmentおよびDOM要素生成を用いて高速かつセキュア（XSS対策済）なテーブル描画を行う
 */
export class TableComponent {
  /**
   * 座標リストテーブルを描画する
   * @param {HTMLTableSectionElement} tbody
   * @param {Array<{name: string, x: number, y: number}>} points
   * @param {Array<number>} selectedIndices
   * @param {Object} callbacks
   * @param {Function} callbacks.onToggleSelection - (index, source) => void
   * @param {number} targetIdx - 連動アニメーション対象インデックス
   * @param {string} source - 'canvas' 等の発火元
   */
  static renderCsvTable(tbody, points, selectedIndices, callbacks = {}, targetIdx = -1, source = '') {
    if (!tbody) return;
    tbody.innerHTML = '';

    const fragment = document.createDocumentFragment();
    const selectedSet = new Set(selectedIndices);

    points.forEach((pt, idx) => {
      const tr = document.createElement('tr');
      tr.dataset.idx = idx;
      const isSelected = selectedSet.has(idx);
      if (isSelected) tr.classList.add('selected');

      // チェックボックス
      const tdCheck = document.createElement('td');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = isSelected;
      checkbox.dataset.idx = idx;
      checkbox.addEventListener('change', (e) => {
        e.stopPropagation();
        if (typeof callbacks.onToggleSelection === 'function') {
          callbacks.onToggleSelection(idx, 'checkbox');
        }
      });
      tdCheck.appendChild(checkbox);

      // 点名 (安全なテキスト挿入)
      const tdName = document.createElement('td');
      const strong = document.createElement('strong');
      strong.textContent = pt.name;
      tdName.appendChild(strong);

      // X座標
      const tdX = document.createElement('td');
      tdX.textContent = Number(pt.x).toFixed(3);

      // Y座標
      const tdY = document.createElement('td');
      tdY.textContent = Number(pt.y).toFixed(3);

      tr.appendChild(tdCheck);
      tr.appendChild(tdName);
      tr.appendChild(tdX);
      tr.appendChild(tdY);

      // 行タップで選択切り替え
      tr.addEventListener('click', (e) => {
        if (e.target.tagName === 'INPUT') return;
        if (typeof callbacks.onToggleSelection === 'function') {
          callbacks.onToggleSelection(idx, 'row');
        }
      });

      fragment.appendChild(tr);

      // 図面タップ時、該当行へスクロール＆ハイライト
      if (source === 'canvas' && idx === targetIdx) {
        requestAnimationFrame(() => {
          tr.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          tr.classList.add('flash-active');
        });
      }
    });

    tbody.appendChild(fragment);
  }

  /**
   * 擁壁データベーステーブルを描画する
   * @param {HTMLTableSectionElement} tbody
   * @param {Array} items
   * @param {number|null} selectedId
   * @param {Object} callbacks
   * @param {Function} callbacks.onSelectItem - (id) => void
   * @param {Object} [options]
   * @param {number} [options.totalCount] - 検索前の全件数
   * @param {string} [options.query] - 現在の検索キーワード
   */
  static renderDbTable(tbody, items, selectedId, callbacks = {}, options = {}) {
    if (!tbody) return;
    tbody.innerHTML = '';

    if (items.length === 0) {
      const { totalCount = 0, query = '' } = options;
      const tr = document.createElement('tr');
      tr.className = 'table-empty-row';
      const td = document.createElement('td');
      td.colSpan = 6;
      td.textContent = totalCount === 0
        ? '登録済みの擁壁データがありません。「CSV読み込み」または右上の「＋ 新規登録」から追加してください。'
        : `「${query}」に一致する擁壁データがありません。検索ワードを変えてお試しください。`;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    const fragment = document.createDocumentFragment();

    items.forEach(item => {
      const tr = document.createElement('tr');
      const isSelected = item.id === selectedId;
      if (isSelected) tr.classList.add('selected');

      // ラジオボタン
      const tdRadio = document.createElement('td');
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'db-selected';
      radio.checked = isSelected;
      radio.dataset.id = item.id;
      radio.addEventListener('change', () => {
        if (typeof callbacks.onSelectItem === 'function') {
          callbacks.onSelectItem(item.id);
        }
      });
      tdRadio.appendChild(radio);

      // 規格名
      const tdName = document.createElement('td');
      const strong = document.createElement('strong');
      strong.textContent = item.name;
      tdName.appendChild(strong);

      // 寸法カラム
      const tdStemH = document.createElement('td');
      tdStemH.textContent = Number(item.stemH).toFixed(2);

      const tdW1 = document.createElement('td');
      tdW1.textContent = Number(item.w1).toFixed(2);

      const tdW2 = document.createElement('td');
      tdW2.textContent = Number(item.w2).toFixed(2);

      const tdSlabT = document.createElement('td');
      tdSlabT.textContent = Number(item.slabT).toFixed(2);

      tr.appendChild(tdRadio);
      tr.appendChild(tdName);
      tr.appendChild(tdStemH);
      tr.appendChild(tdW1);
      tr.appendChild(tdW2);
      tr.appendChild(tdSlabT);

      tr.addEventListener('click', (e) => {
        if (e.target.tagName !== 'INPUT') {
          if (typeof callbacks.onSelectItem === 'function') {
            callbacks.onSelectItem(item.id);
          }
        }
      });

      fragment.appendChild(tr);
    });

    tbody.appendChild(fragment);
  }
}
