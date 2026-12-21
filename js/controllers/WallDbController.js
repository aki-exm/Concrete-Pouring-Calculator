import { RetainingWallDb } from '../models/RetainingWallDb.js';
import { TableComponent } from '../ui/TableComponent.js';
import { StorageManager } from '../storage/StorageManager.js';
import { EncodingDetector } from '../utils/EncodingDetector.js';

/**
 * 擁壁データベース管理コントローラー
 */
export class WallDbController {
  constructor({ toast, onSendToWall, onSendToSlab }) {
    this.toast = toast;
    this.onSendToWall = onSendToWall;
    this.onSendToSlab = onSendToSlab;

    this.wallDb = new RetainingWallDb();
    this.selectedDbId = null;
    this.editingDbId = null;

    this.initElements();
    this.initEvents();
    this.loadState();
  }

  initElements() {
    this.dbCsvFileInput = document.getElementById('db-csv-file-input');
    this.dbCsvFileLabel = document.querySelector('label[for="db-csv-file-input"]');
    this.dbExportCsvBtn = document.getElementById('db-export-csv-btn');

    this.dbToggleAddFormBtn = document.getElementById('db-toggle-add-form-btn');
    this.dbAddFormPanel = document.getElementById('db-add-form-panel');
    this.dbFormTitle = document.getElementById('db-form-title');
    this.dbCancelAddBtn = document.getElementById('db-cancel-add-btn');
    this.dbCountBadge = document.getElementById('db-count-badge');

    this.dbInputName = document.getElementById('db-input-name');
    this.dbInputTotalH = document.getElementById('db-input-total-h');
    this.dbInputStemH = document.getElementById('db-input-stem-h');
    this.dbInputW1 = document.getElementById('db-input-w1');
    this.dbInputW2 = document.getElementById('db-input-w2');
    this.dbInputSlabT = document.getElementById('db-input-slab-t');
    this.dbAddItemBtn = document.getElementById('db-add-item-btn');

    this.dbSearchInput = document.getElementById('db-search-input');
    this.dbTableTbody = document.getElementById('db-table-tbody');

    this.dbSelectedInfoBox = document.getElementById('db-selected-info-box');
    this.dbSelectedNameVal = document.getElementById('db-selected-name-val');
    this.dbSendToWallBtn = document.getElementById('db-send-to-wall-btn');
    this.dbSendToSlabBtn = document.getElementById('db-send-to-slab-btn');
    this.dbEditSelectedBtn = document.getElementById('db-edit-selected-btn');
    this.dbDeleteSelectedBtn = document.getElementById('db-delete-selected-btn');
  }

  initEvents() {
    if (this.dbToggleAddFormBtn) {
      this.dbToggleAddFormBtn.addEventListener('click', () => {
        const isOpen = this.dbAddFormPanel && !this.dbAddFormPanel.classList.contains('hidden');
        if (isOpen) {
          this.closeFormPanel();
        } else {
          this.openAddForm();
        }
      });
    }

    if (this.dbCancelAddBtn) {
      this.dbCancelAddBtn.addEventListener('click', () => this.closeFormPanel());
    }

    if (this.dbCsvFileLabel && this.dbCsvFileInput) {
      this.dbCsvFileLabel.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.dbCsvFileInput.click();
        }
      });
    }

    if (this.dbSearchInput) {
      this.dbSearchInput.addEventListener('input', () => this.renderTable());
    }

    if (this.dbAddItemBtn) {
      this.dbAddItemBtn.addEventListener('click', () => this.saveFormItem());
    }

    if (this.dbEditSelectedBtn) {
      this.dbEditSelectedBtn.addEventListener('click', () => this.openEditForm());
    }

    if (this.dbDeleteSelectedBtn) {
      this.dbDeleteSelectedBtn.addEventListener('click', () => this.deleteSelected());
    }

    if (this.dbSendToWallBtn) {
      this.dbSendToWallBtn.addEventListener('click', () => {
        const item = this.wallDb.getById(this.selectedDbId);
        if (item && typeof this.onSendToWall === 'function') {
          this.onSendToWall(item);
        }
      });
    }

    if (this.dbSendToSlabBtn) {
      this.dbSendToSlabBtn.addEventListener('click', () => {
        const item = this.wallDb.getById(this.selectedDbId);
        if (item && typeof this.onSendToSlab === 'function') {
          this.onSendToSlab(item);
        }
      });
    }

    if (this.dbCsvFileInput) {
      this.dbCsvFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          this.importCsv(file);
          // 同じCSVファイルを再選択できるように入力値をリセット
          e.target.value = '';
        }
      });
    }

    if (this.dbExportCsvBtn) {
      this.dbExportCsvBtn.addEventListener('click', () => this.exportCsv());
    }
  }

  setFormValues(values = {}) {
    if (this.dbInputName) this.dbInputName.value = values.name ?? '';
    if (this.dbInputTotalH) this.dbInputTotalH.value = values.totalH ?? '';
    if (this.dbInputStemH) this.dbInputStemH.value = values.stemH ?? '';
    if (this.dbInputW1) this.dbInputW1.value = values.w1 ?? '';
    if (this.dbInputW2) this.dbInputW2.value = values.w2 ?? '';
    if (this.dbInputSlabT) this.dbInputSlabT.value = values.slabT ?? '';
  }

  setFormMode(editingItem = null) {
    this.editingDbId = editingItem ? editingItem.id : null;
    this.setFormValues(editingItem || {});
    if (this.dbFormTitle) {
      this.dbFormTitle.textContent = editingItem
        ? `擁壁データの編集（${editingItem.name}）`
        : '新規擁壁データの追加・書き込み';
    }
    if (this.dbAddItemBtn) {
      this.dbAddItemBtn.textContent = editingItem
        ? '更新を保存 💾'
        : 'データベースに追加登録 ➕';
    }
  }

  openAddForm() {
    this.setFormMode(null);
    this.toggleAddForm(true);
  }

  openEditForm() {
    const item = this.wallDb.getById(this.selectedDbId);
    if (!item) return;

    this.setFormMode(item);
    this.toggleAddForm(true);
    if (this.dbAddFormPanel) {
      this.dbAddFormPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  closeFormPanel() {
    this.setFormMode(null);
    this.toggleAddForm(false);
  }

  toggleAddForm(forceOpen) {
    if (!this.dbAddFormPanel || !this.dbToggleAddFormBtn) return;
    const isCurrentlyHidden = this.dbAddFormPanel.classList.contains('hidden');
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : isCurrentlyHidden;

    this.dbAddFormPanel.classList.toggle('hidden', !shouldOpen);
    this.dbToggleAddFormBtn.setAttribute('aria-expanded', String(shouldOpen));
    this.dbToggleAddFormBtn.textContent = shouldOpen ? '✕ フォームを閉じる' : '＋ 新規登録';

    if (shouldOpen && this.dbInputName) {
      this.dbInputName.focus();
    }
  }

  renderTable() {
    const query = this.dbSearchInput ? (this.dbSearchInput.value || '') : '';
    const totalCount = this.wallDb.items.length;
    const filtered = this.wallDb.search(query);
    TableComponent.renderDbTable(
      this.dbTableTbody,
      filtered,
      this.selectedDbId,
      { onSelectItem: (id) => this.selectItem(id) },
      { totalCount, query: query.trim() }
    );
    if (this.dbCountBadge) {
      this.dbCountBadge.textContent = query.trim()
        ? `${filtered.length} / ${totalCount} 件`
        : `${totalCount} 件`;
    }
    if (this.dbExportCsvBtn) {
      this.dbExportCsvBtn.disabled = totalCount === 0;
    }
    this.updateSelectedView();
  }

  selectItem(id) {
    this.selectedDbId = id;
    this.renderTable();
  }

  updateSelectedView() {
    const item = this.wallDb.getById(this.selectedDbId);
    if (item && this.dbSelectedInfoBox && this.dbSelectedNameVal) {
      this.dbSelectedInfoBox.classList.remove('hidden');
      this.dbSelectedNameVal.textContent = item.name;
    } else if (this.dbSelectedInfoBox) {
      this.dbSelectedInfoBox.classList.add('hidden');
    }
  }

  saveFormItem() {
    const name = this.dbInputName ? this.dbInputName.value.trim() : '';
    if (!name) {
      if (this.toast) this.toast.showWarning('⚠️ 規格名・型番を入力してください');
      if (this.dbInputName) this.dbInputName.focus();
      return;
    }

    const payload = {
      name,
      totalH: this.dbInputTotalH ? this.dbInputTotalH.value : 0,
      stemH: this.dbInputStemH ? this.dbInputStemH.value : 0,
      w1: this.dbInputW1 ? this.dbInputW1.value : 0,
      w2: this.dbInputW2 ? this.dbInputW2.value : 0,
      slabT: this.dbInputSlabT ? this.dbInputSlabT.value : 0
    };

    if (this.editingDbId !== null) {
      const updated = this.wallDb.updateItem(this.editingDbId, payload);
      if (!updated) {
        if (this.toast) this.toast.showWarning('⚠️ 更新対象のデータが見つかりませんでした');
        return;
      }
      this.selectedDbId = updated.id;
      StorageManager.saveDb(this.wallDb.items);
      this.closeFormPanel();
      this.renderTable();
      if (this.toast) this.toast.show(`擁壁「${name}」を更新しました ✏️`);
      return;
    }

    const newItem = this.wallDb.addItem(payload);
    this.selectedDbId = newItem.id;
    StorageManager.saveDb(this.wallDb.items);
    this.closeFormPanel();
    this.renderTable();
    if (this.toast) this.toast.show(`擁壁「${name}」を追加しました`);
  }

  deleteSelected() {
    if (!this.selectedDbId) return;
    const item = this.wallDb.getById(this.selectedDbId);
    if (!item) return;

    if (confirm(`「${item.name}」を削除してもよろしいですか？`)) {
      if (String(this.editingDbId) === String(this.selectedDbId)) {
        this.closeFormPanel();
      }
      this.wallDb.removeItem(this.selectedDbId);
      this.selectedDbId = null;
      StorageManager.saveDb(this.wallDb.items);
      this.renderTable();
      if (this.toast) this.toast.show('削除しました');
    }
  }

  importCsv(file) {
    const reader = new FileReader();
    reader.onload = (evt) => {
      // EncodingDetector による Shift-JIS / UTF-8 自動判別
      const decodedText = EncodingDetector.decode(evt.target.result);
      const added = this.wallDb.parseCsv(decodedText);
      if (added > 0) {
        StorageManager.saveDb(this.wallDb.items);
        this.renderTable();
        if (this.toast) this.toast.show(`${file.name} から擁壁データを読み込みました`);
      } else if (this.toast) {
        this.toast.showWarning('⚠️ 有効な擁壁CSVデータが見つかりませんでした', 4000);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  exportCsv() {
    if (this.wallDb.items.length === 0) {
      if (this.toast) this.toast.showWarning('⚠️ 書き出す擁壁データがありません');
      return;
    }

    const csvText = this.wallDb.exportCsv();
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const nowStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    link.setAttribute('download', `擁壁データベース_${nowStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (this.toast) this.toast.show('擁壁CSVを出力ダウンロードしました 📤');
  }

  loadState() {
    const saved = StorageManager.loadDb();
    if (saved) {
      this.wallDb.setItems(saved);
    }
    this.renderTable();
  }
}
