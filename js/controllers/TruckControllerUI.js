import { TruckCalculator } from '../models/TruckCalculator.js';
import {
  bindModalEvents,
  bindToggleVisibility,
  syncToggleVisibility,
  renderSettingChips
} from '../ui/SettingsModalHelper.js';

/**
 * 生コン車計算タブUIコントローラー
 */
export class TruckControllerUI {
  constructor({ toast, onStateChange, onImportFromWall }) {
    this.toast = toast;
    this.onStateChange = onStateChange;
    this.onImportFromWall = onImportFromWall;

    // 車両容量設定（設定モーダルで一元管理）
    this.largeCap = '4.25';
    this.smallCap = '1.75';

    // ポンプ打ち（1台目ロス）設定
    this.pumpEnabled = false;
    this.pumpLoss = '0.30';

    // 高さ早見表の並び順（'desc': 上が天端/完了・下が1台目 / 'asc': 1台目から順）
    this.heightTableOrder = 'desc';

    // ハンチ等の連動用パラメータ保持
    this.haunchParams = {
      haunchEnabled: false,
      haunchHeight: 0,
      haunchLength: 0,
      haunchCount: 0,
      slabHaunchEnabled: false,
      slabHaunchSize: 0
    };

    this.initElements();
    this.initEvents();
    this.updateLabels();
    this.renderSettingsSummary();
  }

  initElements() {
    this.truckTargetVol = document.getElementById('truck-target-vol');

    this.truckLargeOnlyRes = document.getElementById('truck-large-only-res');
    this.truckSmallOnlyRes = document.getElementById('truck-small-only-res');

    this.truckCountN = document.getElementById('truck-count-n');
    this.truckTypeSelect = document.getElementById('truck-type-select');

    this.truckWallH = document.getElementById('truck-wall-h');
    this.truckWallL = document.getElementById('truck-wall-l');
    this.truckWallW1 = document.getElementById('truck-wall-w1');
    this.truckWallW2 = document.getElementById('truck-wall-w2');
    this.truckImportWallBtn = document.getElementById('truck-import-wall-btn');

    this.truckLoadedVolRow = document.getElementById('truck-loaded-vol-row');
    this.truckLoadedVolRes = document.getElementById('truck-loaded-vol-res');
    this.truckPumpLossRow = document.getElementById('truck-pump-loss-row');
    this.truckPumpLossRes = document.getElementById('truck-pump-loss-res');
    this.truckSupplyVolLabel = document.getElementById('truck-supply-vol-label');
    this.truckSupplyVolRes = document.getElementById('truck-supply-vol-res');
    this.truckPossibleHeightRes = document.getElementById('truck-possible-height-res');

    this.truckHeightTableSection = document.getElementById('truck-height-table-section');
    this.truckHeightTableMeta = document.getElementById('truck-height-table-meta');
    this.truckHeightSortBtn = document.getElementById('truck-height-sort-btn');
    this.truckHeightTableTbody = document.getElementById('truck-height-table-tbody');
    this.truckHeightTableNote = document.getElementById('truck-height-table-note');

    this.truckLargeLabel = document.getElementById('truck-large-label');
    this.truckSmallLabel = document.getElementById('truck-small-label');
    this.truckOptLarge = document.getElementById('truck-opt-large');
    this.truckOptSmall = document.getElementById('truck-opt-small');

    this.truckSettingsBtn = document.getElementById('truck-settings-btn');
    this.truckSettingsSummary = document.getElementById('truck-settings-summary');
    this.truckSettingsModal = document.getElementById('truck-settings-modal');
    this.truckModalCloseBtn = document.getElementById('truck-modal-close-btn');
    this.truckModalSaveBtn = document.getElementById('truck-modal-save-btn');
    this.modalTruckLargeCap = document.getElementById('modal-truck-large-cap');
    this.modalTruckSmallCap = document.getElementById('modal-truck-small-cap');
    this.modalTruckPumpToggle = document.getElementById('modal-truck-pump-toggle');
    this.modalTruckPumpInputs = document.getElementById('modal-truck-pump-inputs');
    this.modalTruckPumpLoss = document.getElementById('modal-truck-pump-loss');

    this.truckClearBtn = document.getElementById('truck-clear-btn');
  }

  initEvents() {
    this.settingsModal = bindModalEvents({
      modalEl: this.truckSettingsModal,
      openBtn: this.truckSettingsBtn,
      closeBtn: this.truckModalCloseBtn,
      saveBtn: this.truckModalSaveBtn,
      onOpen: () => {
        if (this.modalTruckLargeCap) this.modalTruckLargeCap.value = this.largeCap;
        if (this.modalTruckSmallCap) this.modalTruckSmallCap.value = this.smallCap;
        syncToggleVisibility(this.modalTruckPumpToggle, this.modalTruckPumpInputs, this.pumpEnabled);
        if (this.modalTruckPumpLoss) this.modalTruckPumpLoss.value = this.pumpLoss;
      },
      onSave: () => {
        if (this.modalTruckLargeCap && parseFloat(this.modalTruckLargeCap.value) > 0) {
          this.largeCap = this.modalTruckLargeCap.value;
        }
        if (this.modalTruckSmallCap && parseFloat(this.modalTruckSmallCap.value) > 0) {
          this.smallCap = this.modalTruckSmallCap.value;
        }
        if (this.modalTruckPumpToggle) this.pumpEnabled = this.modalTruckPumpToggle.checked;
        if (this.modalTruckPumpLoss) this.pumpLoss = this.modalTruckPumpLoss.value;
        this.updateLabels();
        this.calculate();
        if (this.toast) this.toast.show('生コン車の設定を更新しました 🚚');
      }
    });

    bindToggleVisibility(this.modalTruckPumpToggle, this.modalTruckPumpInputs);

    document.querySelectorAll('.truck-preset-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const target = e.currentTarget.dataset.target;
        const val = e.currentTarget.dataset.val;
        if (target === 'large' && this.modalTruckLargeCap) {
          this.modalTruckLargeCap.value = val;
        } else if (target === 'small' && this.modalTruckSmallCap) {
          this.modalTruckSmallCap.value = val;
        } else if (target === 'pump' && this.modalTruckPumpLoss) {
          this.modalTruckPumpLoss.value = val;
        }
      });
    });

    if (this.truckImportWallBtn) {
      this.truckImportWallBtn.addEventListener('click', () => {
        if (typeof this.onImportFromWall === 'function') {
          this.onImportFromWall();
        }
      });
    }

    [
      this.truckTargetVol,
      this.truckCountN, this.truckTypeSelect,
      this.truckWallH, this.truckWallL, this.truckWallW1, this.truckWallW2
    ].forEach(elem => {
      if (elem) {
        elem.addEventListener('input', () => this.calculate());
        elem.addEventListener('change', () => this.calculate());
      }
    });

    if (this.truckClearBtn) {
      this.truckClearBtn.addEventListener('click', () => this.clear({ withUndo: true }));
    }

    if (this.truckHeightSortBtn) {
      this.truckHeightSortBtn.addEventListener('click', () => {
        this.heightTableOrder = this.heightTableOrder === 'desc' ? 'asc' : 'desc';
        this.updateHeightSortButton();
        this.renderHeightTable();
        if (typeof this.onStateChange === 'function') {
          this.onStateChange();
        }
      });
    }
    this.updateHeightSortButton();
  }

  updateHeightSortButton() {
    if (!this.truckHeightSortBtn) return;
    const isDesc = this.heightTableOrder === 'desc';
    this.truckHeightSortBtn.textContent = isDesc ? '↕ 降順' : '↕ 昇順';
    this.truckHeightSortBtn.title = isDesc
      ? '降順（上が完了・下が1台目）※タップで昇順へ'
      : '昇順（1台目から完了順）※タップで降順へ';
  }

  updateLabels() {
    const lCap = parseFloat(this.largeCap) || 4.25;
    const sCap = parseFloat(this.smallCap) || 1.75;
    if (this.truckLargeLabel) this.truckLargeLabel.textContent = `大型車 (${lCap}m³) のみ:`;
    if (this.truckSmallLabel) this.truckSmallLabel.textContent = `小型車 (${sCap}m³) のみ:`;
    if (this.truckOptLarge) this.truckOptLarge.textContent = `大型 (${lCap}m³)`;
    if (this.truckOptSmall) this.truckOptSmall.textContent = `小型 (${sCap}m³)`;
  }

  renderSettingsSummary() {
    const lCap = parseFloat(this.largeCap) || 4.25;
    const sCap = parseFloat(this.smallCap) || 1.75;
    const pumpLossVal = parseFloat(this.pumpLoss) || 0.3;
    const hasHaunch = Boolean(this.haunchParams.haunchEnabled || this.haunchParams.slabHaunchEnabled);

    const chips = [
      { label: `大型 ${lCap}m³`, variant: 'active' },
      { label: `小型 ${sCap}m³`, variant: 'active' }
    ];
    if (this.pumpEnabled) {
      chips.push({ label: `ポンプロス -${pumpLossVal.toFixed(2)}m³`, variant: 'accent' });
    }
    if (hasHaunch) {
      chips.push({ label: 'ハンチ補正連動中', variant: 'accent' });
    }

    renderSettingChips(this.truckSettingsSummary, chips, () => {
      if (this.settingsModal) this.settingsModal.open();
    });
  }

  /**
   * 必要コンクリート量（m³）を外部タブから設定する
   * @param {number} targetVol
   */
  setTargetVolume(targetVol) {
    if (targetVol > 0 && this.truckTargetVol) {
      this.truckTargetVol.value = Number(targetVol).toFixed(2);
      this.calculate();
    }
  }

  setImportedWallData(data) {
    if (!data) return;
    if (data.targetVol !== undefined && this.truckTargetVol) this.truckTargetVol.value = data.targetVol > 0 ? data.targetVol.toFixed(2) : '';
    if (data.wallH !== undefined && this.truckWallH) this.truckWallH.value = data.wallH;
    if (data.wallL !== undefined && this.truckWallL) this.truckWallL.value = data.wallL;
    if (data.wallW1 !== undefined && this.truckWallW1) this.truckWallW1.value = data.wallW1;
    if (data.wallW2 !== undefined && this.truckWallW2) this.truckWallW2.value = data.wallW2;

    if (data.pumpEnabled !== undefined) {
      this.pumpEnabled = Boolean(data.pumpEnabled);
    }
    if (data.pumpVolume !== undefined && data.pumpVolume !== '') {
      this.pumpLoss = String(data.pumpVolume);
    }

    this.haunchParams = {
      haunchEnabled: Boolean(data.haunchEnabled),
      haunchHeight: Number(data.haunchHeight) || 0,
      haunchLength: Number(data.haunchLength) || 0,
      haunchCount: Number(data.haunchCount) || 0,
      slabHaunchEnabled: Boolean(data.slabHaunchEnabled),
      slabHaunchSize: Number(data.slabHaunchSize) || 0
    };

    this.calculate();
  }

  calculate() {
    this.updateLabels();
    this.renderSettingsSummary();

    const res = TruckCalculator.calculate({
      largeCap: this.largeCap,
      smallCap: this.smallCap,
      targetVol: this.truckTargetVol ? this.truckTargetVol.value : 0,
      countN: this.truckCountN ? this.truckCountN.value : 1,
      truckType: this.truckTypeSelect ? this.truckTypeSelect.value : 'large',
      pumpEnabled: this.pumpEnabled,
      pumpLoss: this.pumpLoss,
      wallH: this.truckWallH ? this.truckWallH.value : 0,
      wallW1: this.truckWallW1 ? this.truckWallW1.value : 0,
      wallW2: this.truckWallW2 ? this.truckWallW2.value : 0,
      wallL: this.truckWallL ? this.truckWallL.value : 0,
      ...this.haunchParams
    });

    const targetVolNum = parseFloat(this.truckTargetVol ? this.truckTargetVol.value : 0) || 0;
    if (targetVolNum > 0) {
      if (this.truckLargeOnlyRes) {
        this.truckLargeOnlyRes.textContent = res.largeRem > 0.001
          ? `${res.largeCount} 台 ＋ 待ち ${res.largeRem.toFixed(2)} m³`
          : `${res.largeCount} 台 (ピッタリ)`;
      }

      if (this.truckSmallOnlyRes) {
        this.truckSmallOnlyRes.textContent = res.smallRem > 0.001
          ? `${res.smallCount} 台 ＋ 待ち ${res.smallRem.toFixed(2)} m³`
          : `${res.smallCount} 台 (ピッタリ)`;
      }
    } else {
      if (this.truckLargeOnlyRes) this.truckLargeOnlyRes.textContent = '0 台 (待ち 0.00 m³)';
      if (this.truckSmallOnlyRes) this.truckSmallOnlyRes.textContent = '0 台 (待ち 0.00 m³)';
    }

    const showPumpBreakdown = this.pumpEnabled && res.pumpLossVol > 0;
    if (this.truckLoadedVolRow) this.truckLoadedVolRow.classList.toggle('hidden', !showPumpBreakdown);
    if (this.truckLoadedVolRes) this.truckLoadedVolRes.textContent = `${res.loadedVol.toFixed(2)} m³`;
    if (this.truckPumpLossRow) this.truckPumpLossRow.classList.toggle('hidden', !showPumpBreakdown);
    if (this.truckPumpLossRes) this.truckPumpLossRes.textContent = `-${res.pumpLossVol.toFixed(2)} m³`;
    if (this.truckSupplyVolLabel) {
      this.truckSupplyVolLabel.textContent = showPumpBreakdown ? '実打設量 (ポンプ差引後):' : '供給コンクリート量:';
    }
    if (this.truckSupplyVolRes) {
      this.truckSupplyVolRes.textContent = `${res.supplyVol.toFixed(2)} m³`;
    }

    const h0 = parseFloat(this.truckWallH ? this.truckWallH.value : 0) || 0;
    if (this.truckPossibleHeightRes) {
      if (res.possibleHeight > 0) {
        if (res.isFull) {
          const remText = res.remainderVol > 0 ? ` (完了・余剰 ${res.remainderVol.toFixed(2)}m³)` : ' (全高打設完了)';
          this.truckPossibleHeightRes.textContent = `${res.possibleHeight.toFixed(2)} m${remText}`;
        } else {
          const h0Text = h0 > 0 ? ` (設計高さ ${h0.toFixed(2)}m のうち)` : '';
          const haunchBadge = (this.haunchParams.haunchEnabled || this.haunchParams.slabHaunchEnabled) ? ' [ハンチ補正込]' : '';
          this.truckPossibleHeightRes.textContent = `${res.possibleHeight.toFixed(2)} m${h0Text}${haunchBadge}`;
        }
      } else if (showPumpBreakdown && res.loadedVol > 0 && res.supplyVol <= 0) {
        this.truckPossibleHeightRes.textContent = '0.00 m (ポンプのロス超過)';
      } else {
        this.truckPossibleHeightRes.textContent = '0.00 m (条件数値を入力)';
      }
    }

    if (typeof this.onStateChange === 'function') {
      this.onStateChange();
    }

    this.renderHeightTable();
  }

  /**
   * 1台目〜完了までの打ち上がり高さ早見表を描画する
   */
  renderHeightTable() {
    if (!this.truckHeightTableSection || !this.truckHeightTableTbody) return;

    const truckType = this.truckTypeSelect ? this.truckTypeSelect.value : 'large';
    const currentN = parseInt(this.truckCountN ? this.truckCountN.value : '1', 10) || 0;
    const singleCap = truckType === 'large'
      ? (parseFloat(this.largeCap) || 4.25)
      : (parseFloat(this.smallCap) || 1.75);
    const vehicleLabel = truckType === 'large' ? `大型 ${singleCap}m³` : `小型 ${singleCap}m³`;

    const tableData = TruckCalculator.calculateHeightTable({
      largeCap: this.largeCap,
      smallCap: this.smallCap,
      truckType,
      pumpEnabled: this.pumpEnabled,
      pumpLoss: this.pumpLoss,
      wallH: this.truckWallH ? this.truckWallH.value : 0,
      wallW1: this.truckWallW1 ? this.truckWallW1.value : 0,
      wallW2: this.truckWallW2 ? this.truckWallW2.value : 0,
      wallL: this.truckWallL ? this.truckWallL.value : 0,
      ...this.haunchParams,
      maxTrucks: 20
    });

    if (tableData.rows.length === 0) {
      this.truckHeightTableSection.classList.add('hidden');
      this.truckHeightTableTbody.innerHTML = '';
      if (this.truckHeightTableNote) this.truckHeightTableNote.classList.add('hidden');
      return;
    }

    this.truckHeightTableSection.classList.remove('hidden');
    if (this.truckHeightTableMeta) {
      this.truckHeightTableMeta.textContent = `${vehicleLabel} / 全高体積 ${tableData.totalFullVol.toFixed(2)}m³`;
    }

    this.truckHeightTableTbody.innerHTML = '';
    const displayRows = this.heightTableOrder === 'desc'
      ? [...tableData.rows].reverse()
      : tableData.rows;
    const fragment = document.createDocumentFragment();
    displayRows.forEach((row) => {
      fragment.appendChild(this.createHeightTableRow(row, currentN));
    });
    this.truckHeightTableTbody.appendChild(fragment);

    if (this.truckHeightTableNote) {
      if (tableData.truncated) {
        this.truckHeightTableNote.textContent = '※ 20台を超過するため20台目まで表示しています。';
        this.truckHeightTableNote.classList.remove('hidden');
      } else {
        this.truckHeightTableNote.classList.add('hidden');
      }
    }
  }

  /**
   * 高さ早見表の1行DOMを生成する
   * @param {Object} row
   * @param {number} currentN
   * @returns {HTMLTableRowElement}
   */
  createHeightTableRow(row, currentN) {
    const tr = document.createElement('tr');
    if (row.count === currentN) tr.classList.add('current-truck-row');
    if (row.isFull) tr.classList.add('completed-truck-row');

    const tdCount = document.createElement('td');
    tdCount.textContent = `${row.count}台目`;

    const tdVol = document.createElement('td');
    tdVol.textContent = `${row.supplyVol.toFixed(2)} m³`;

    const tdHeight = document.createElement('td');
    if (row.isPumpLossExceeded) {
      tdHeight.textContent = '0.00 m';
    } else {
      const strong = document.createElement('strong');
      strong.textContent = `${row.height.toFixed(2)} m`;
      const deltaSpan = document.createElement('span');
      deltaSpan.className = 'height-delta';
      deltaSpan.textContent = ` (+${row.deltaHeight.toFixed(2)})`;
      tdHeight.append(strong, deltaSpan);
    }

    const tdRemaining = document.createElement('td');
    if (row.isPumpLossExceeded) {
      tdRemaining.textContent = 'ロス超過';
      tdRemaining.className = 'status-warn';
    } else if (row.isFull) {
      tdRemaining.textContent = row.remainderVol > 0.001
        ? `0.00 m (余${row.remainderVol.toFixed(2)}m³)`
        : '0.00 m (完了)';
      tdRemaining.className = 'status-done';
    } else {
      tdRemaining.textContent = `${row.remainingHeight.toFixed(2)} m`;
    }

    tr.append(tdCount, tdVol, tdHeight, tdRemaining);
    return tr;
  }

  /**
   * 現在の大型・小型車両容量設定を返す
   * @returns {{ largeCap: number, smallCap: number }}
   */
  getTruckCapacities() {
    return {
      largeCap: parseFloat(this.largeCap) || 4.25,
      smallCap: parseFloat(this.smallCap) || 1.75
    };
  }

  clear({ silent = false, withUndo = false } = {}) {
    const hasHaunch = Boolean(this.haunchParams.haunchEnabled || this.haunchParams.slabHaunchEnabled);
    const hasValues = Boolean(
      (this.truckTargetVol && this.truckTargetVol.value !== '') ||
      (this.truckCountN && this.truckCountN.value !== '1' && this.truckCountN.value !== '') ||
      (this.truckWallH && this.truckWallH.value !== '') ||
      (this.truckWallL && this.truckWallL.value !== '') ||
      (this.truckWallW1 && this.truckWallW1.value !== '') ||
      (this.truckWallW2 && this.truckWallW2.value !== '') ||
      hasHaunch
    );

    if (!hasValues) {
      if (!silent && this.toast) this.toast.show('クリアする入力値がありません');
      return;
    }

    const backup = withUndo ? this.getState() : null;
    if (this.truckTargetVol) this.truckTargetVol.value = '';
    if (this.truckCountN) this.truckCountN.value = '1';
    if (this.truckWallH) this.truckWallH.value = '';
    if (this.truckWallL) this.truckWallL.value = '';
    if (this.truckWallW1) this.truckWallW1.value = '';
    if (this.truckWallW2) this.truckWallW2.value = '';
    this.haunchParams = {
      haunchEnabled: false,
      haunchHeight: 0,
      haunchLength: 0,
      haunchCount: 0,
      slabHaunchEnabled: false,
      slabHaunchSize: 0
    };
    this.calculate();
    if (!silent && this.toast) {
      if (withUndo && backup) {
        this.toast.showWithAction('生コン車の入力値をクリアしました 🧹', '↩️ 元に戻す', () => {
          this.setState(backup);
          this.toast.show('生コン車の入力値を復元しました ↩️');
        }, 5000);
      } else {
        this.toast.show('生コン車の入力値をクリアしました 🧹');
      }
    }
  }

  getState() {
    return {
      truckLargeCap: this.largeCap,
      truckSmallCap: this.smallCap,
      truckTargetVol: this.truckTargetVol ? this.truckTargetVol.value : '',
      truckCountN: this.truckCountN ? this.truckCountN.value : '1',
      truckTypeSelect: this.truckTypeSelect ? this.truckTypeSelect.value : 'large',
      truckWallH: this.truckWallH ? this.truckWallH.value : '',
      truckWallL: this.truckWallL ? this.truckWallL.value : '',
      truckWallW1: this.truckWallW1 ? this.truckWallW1.value : '',
      truckWallW2: this.truckWallW2 ? this.truckWallW2.value : '',
      truckPumpEnabled: this.pumpEnabled,
      truckPumpLoss: this.pumpLoss,
      truckHeightTableOrder: this.heightTableOrder,
      truckHaunchEnabled: this.haunchParams.haunchEnabled,
      truckHaunchH: this.haunchParams.haunchHeight,
      truckHaunchL: this.haunchParams.haunchLength,
      truckHaunchN: this.haunchParams.haunchCount,
      truckSlabHaunchEnabled: this.haunchParams.slabHaunchEnabled,
      truckSlabHaunchSize: this.haunchParams.slabHaunchSize
    };
  }

  setState(state) {
    if (!state) return;
    if (state.truckLargeCap) this.largeCap = String(state.truckLargeCap);
    if (state.truckSmallCap) this.smallCap = String(state.truckSmallCap);
    if (state.truckTargetVol !== undefined && this.truckTargetVol) this.truckTargetVol.value = state.truckTargetVol;
    if (state.truckCountN && this.truckCountN) this.truckCountN.value = state.truckCountN;
    if (state.truckTypeSelect && this.truckTypeSelect) this.truckTypeSelect.value = state.truckTypeSelect;

    if (state.truckWallH !== undefined && this.truckWallH) this.truckWallH.value = state.truckWallH;
    if (state.truckWallL !== undefined && this.truckWallL) this.truckWallL.value = state.truckWallL;
    if (state.truckWallW1 !== undefined && this.truckWallW1) this.truckWallW1.value = state.truckWallW1;
    if (state.truckWallW2 !== undefined && this.truckWallW2) this.truckWallW2.value = state.truckWallW2;

    if (state.truckPumpEnabled !== undefined) {
      this.pumpEnabled = Boolean(state.truckPumpEnabled);
    }
    if (state.truckPumpLoss !== undefined && state.truckPumpLoss !== '') {
      this.pumpLoss = String(state.truckPumpLoss);
    }
    if (state.truckHeightTableOrder === 'asc' || state.truckHeightTableOrder === 'desc') {
      this.heightTableOrder = state.truckHeightTableOrder;
      this.updateHeightSortButton();
    }

    if (state.truckHaunchEnabled !== undefined || state.truckSlabHaunchEnabled !== undefined) {
      this.haunchParams = {
        haunchEnabled: Boolean(state.truckHaunchEnabled),
        haunchHeight: Number(state.truckHaunchH) || 0,
        haunchLength: Number(state.truckHaunchL) || 0,
        haunchCount: Number(state.truckHaunchN) || 0,
        slabHaunchEnabled: Boolean(state.truckSlabHaunchEnabled),
        slabHaunchSize: Number(state.truckSlabHaunchSize) || 0
      };
    }

    this.calculate();
  }
}
