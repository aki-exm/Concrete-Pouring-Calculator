import { WallCalculator } from '../models/WallCalculator.js';
import {
  bindModalEvents,
  bindToggleVisibility,
  syncToggleVisibility,
  updateAdditionRow,
  formatGrossLabel,
  renderSettingChips
} from '../ui/SettingsModalHelper.js';

/**
 * 竪壁（たてかべ）計算タブコントローラー
 */
export class WallController {
  constructor({ toast, onNavigateToTruck, onStateChange, onAddToAggregate, onSaveHistory }) {
    this.toast = toast;
    this.onNavigateToTruck = onNavigateToTruck;
    this.onStateChange = onStateChange;
    this.onAddToAggregate = onAddToAggregate;
    this.onSaveHistory = onSaveHistory;

    this.currentResult = {
      area: 0,
      volBase: 0,
      volVertHaunch: 0,
      volSlabHaunch: 0,
      volHaunch: 0,
      volNet: 0,
      volLoss: 0,
      pumpAdd: 0,
      volGross: 0
    };

    this.initElements();
    this.initEvents();
    this.renderSettingsSummary();
  }

  initElements() {
    this.wallH = document.getElementById('wall-height');
    this.wallL = document.getElementById('wall-length');
    this.wallW1 = document.getElementById('wall-w1');
    this.wallW2 = document.getElementById('wall-w2');

    this.wallSettingsBtn = document.getElementById('wall-settings-btn');
    this.wallSettingsSummary = document.getElementById('wall-settings-summary');
    this.wallSettingsModal = document.getElementById('wall-settings-modal');
    this.wallModalCloseBtn = document.getElementById('wall-modal-close-btn');
    this.wallModalSaveBtn = document.getElementById('wall-modal-save-btn');

    this.wallLossToggle = document.getElementById('wall-loss-toggle');
    this.wallLossInputs = document.getElementById('wall-loss-inputs');
    this.wallLossVal = document.getElementById('wall-loss-val');

    this.wallPumpToggle = document.getElementById('wall-pump-toggle');
    this.wallPumpInputs = document.getElementById('wall-pump-inputs');
    this.wallPumpVal = document.getElementById('wall-pump-val');

    this.wallHaunchToggle = document.getElementById('wall-haunch-toggle');
    this.wallHaunchInputs = document.getElementById('wall-haunch-inputs');
    this.wallHaunchH = document.getElementById('wall-haunch-h');
    this.wallHaunchL = document.getElementById('wall-haunch-l');
    this.wallHaunchN = document.getElementById('wall-haunch-n');

    this.wallSlabHaunchToggle = document.getElementById('wall-slab-haunch-toggle');
    this.wallSlabHaunchInputs = document.getElementById('wall-slab-haunch-inputs');
    this.wallSlabHaunchSize = document.getElementById('wall-slab-haunch-size');

    this.wallHaunchRow = document.getElementById('wall-haunch-row');
    this.wallVolHaunchRes = document.getElementById('wall-vol-haunch-res');
    this.wallSlabHaunchRow = document.getElementById('wall-slab-haunch-row');
    this.wallVolSlabHaunchRes = document.getElementById('wall-vol-slab-haunch-res');
    this.wallVolNetRes = document.getElementById('wall-vol-net-res');
    this.wallPumpRow = document.getElementById('wall-pump-row');
    this.wallPumpAddRes = document.getElementById('wall-pump-add-res');
    this.wallGrossLabel = document.getElementById('wall-gross-label');
    this.wallVolGrossRes = document.getElementById('wall-vol-gross-res');

    this.wallClearBtn = document.getElementById('wall-clear-btn');
    this.sendToTruckBtn = document.getElementById('send-wall-to-truck-btn');
    this.wallAddAggregateBtn = document.getElementById('wall-add-aggregate-btn');
    this.wallSaveHistoryBtn = document.getElementById('wall-save-history-btn');
  }

  initEvents() {
    this.settingsModal = bindModalEvents({
      modalEl: this.wallSettingsModal,
      openBtn: this.wallSettingsBtn,
      closeBtn: this.wallModalCloseBtn,
      saveBtn: this.wallModalSaveBtn,
      onSave: () => {
        this.calculate();
        if (this.toast) this.toast.show('竪壁の設定を保存・反映しました ⚙️');
      }
    });

    bindToggleVisibility(this.wallLossToggle, this.wallLossInputs, () => this.calculate());
    bindToggleVisibility(this.wallPumpToggle, this.wallPumpInputs, () => this.calculate());
    bindToggleVisibility(this.wallHaunchToggle, this.wallHaunchInputs, () => this.calculate());
    bindToggleVisibility(this.wallSlabHaunchToggle, this.wallSlabHaunchInputs, () => this.calculate());

    [
      this.wallH, this.wallL, this.wallW1, this.wallW2,
      this.wallLossVal, this.wallPumpVal, this.wallHaunchH, this.wallHaunchL, this.wallHaunchN,
      this.wallSlabHaunchSize
    ].forEach(input => {
      if (input) input.addEventListener('input', () => this.calculate());
    });

    if (this.wallClearBtn) {
      this.wallClearBtn.addEventListener('click', () => this.clear({ withUndo: true }));
    }

    if (this.sendToTruckBtn) {
      this.sendToTruckBtn.addEventListener('click', () => {
        if (typeof this.onNavigateToTruck === 'function') {
          this.onNavigateToTruck(this.getTruckTransferData());
        }
      });
    }

    if (this.wallAddAggregateBtn) {
      this.wallAddAggregateBtn.addEventListener('click', () => {
        if (typeof this.onAddToAggregate === 'function') {
          this.onAddToAggregate(this.getCalculationSnapshot());
        }
      });
    }

    if (this.wallSaveHistoryBtn) {
      this.wallSaveHistoryBtn.addEventListener('click', () => {
        if (typeof this.onSaveHistory === 'function') {
          this.onSaveHistory(this.getCalculationSnapshot());
        }
      });
    }
  }

  /**
   * 外部タブ（座標CSV等）から延長を反映する
   * @param {number} lengthVal
   */
  setLength(lengthVal) {
    if (this.wallL) this.wallL.value = Number(lengthVal).toFixed(3);
    this.calculate();
  }

  /**
   * 擁壁DBの寸法を竪壁入力欄へ反映する
   * @param {{ stemH: number, w1: number, w2: number }} item
   */
  applyDbDimensions({ stemH, w1, w2 }) {
    if (this.wallH) this.wallH.value = stemH > 0 ? stemH.toFixed(2) : '';
    if (this.wallW1) this.wallW1.value = w1 > 0 ? w1.toFixed(2) : '';
    if (this.wallW2) this.wallW2.value = w2 > 0 ? w2.toFixed(2) : '';
    this.calculate();
  }

  /**
   * 合算リスト・計算履歴へ渡す現在の竪壁スナップショットを生成する
   * @returns {Object}
   */
  getCalculationSnapshot() {
    const h = parseFloat(this.wallH?.value) || 0;
    const l = parseFloat(this.wallL?.value) || 0;
    const w1 = parseFloat(this.wallW1?.value) || 0;
    const w2 = parseFloat(this.wallW2?.value) || 0;
    const dimsText = `h${h.toFixed(2)}×L${l.toFixed(2)} W:${w1.toFixed(2)}/${w2.toFixed(2)}`;
    const lossEnabled = this.wallLossToggle ? this.wallLossToggle.checked : true;
    const lossVal = this.wallLossVal ? (this.wallLossVal.value || '5.0') : '5.0';
    const pumpEnabled = this.wallPumpToggle ? this.wallPumpToggle.checked : false;
    const pumpVal = this.wallPumpVal ? (this.wallPumpVal.value || '0.30') : '0.30';

    return {
      type: 'wall',
      label: `竪壁 (h${h.toFixed(2)}×L${l.toFixed(2)})`,
      dimsText,
      volNet: this.currentResult.volNet,
      volLoss: this.currentResult.volLoss,
      volGross: this.currentResult.volGross,
      lossEnabled,
      lossVal,
      pumpEnabled,
      pumpVal,
      state: this.getState()
    };
  }

  /**
   * 生コン車タブへ引き渡す竪壁データ一式を生成する
   * @returns {Object}
   */
  getTruckTransferData() {
    return {
      targetVol: this.currentResult.volGross,
      wallArea: this.currentResult.area,
      wallH: this.wallH ? this.wallH.value : '',
      wallL: this.wallL ? this.wallL.value : '',
      wallW1: this.wallW1 ? this.wallW1.value : '',
      wallW2: this.wallW2 ? this.wallW2.value : '',
      pumpEnabled: this.wallPumpToggle ? this.wallPumpToggle.checked : false,
      pumpVolume: this.wallPumpVal ? this.wallPumpVal.value : '0.30',
      haunchEnabled: this.wallHaunchToggle ? this.wallHaunchToggle.checked : false,
      haunchHeight: this.wallHaunchH ? this.wallHaunchH.value : 0,
      haunchLength: this.wallHaunchL ? this.wallHaunchL.value : 0,
      haunchCount: this.wallHaunchN ? this.wallHaunchN.value : 0,
      slabHaunchEnabled: this.wallSlabHaunchToggle ? this.wallSlabHaunchToggle.checked : false,
      slabHaunchSize: this.wallSlabHaunchSize ? this.wallSlabHaunchSize.value : 0
    };
  }

  renderSettingsSummary() {
    const lossEnabled = this.wallLossToggle ? this.wallLossToggle.checked : true;
    const lossVal = this.wallLossVal ? (this.wallLossVal.value || '5.0') : '5.0';
    const pumpEnabled = this.wallPumpToggle ? this.wallPumpToggle.checked : false;
    const pumpVal = parseFloat(this.wallPumpVal ? this.wallPumpVal.value : 0.3) || 0.3;
    const haunchEnabled = this.wallHaunchToggle ? this.wallHaunchToggle.checked : false;
    const slabHaunchEnabled = this.wallSlabHaunchToggle ? this.wallSlabHaunchToggle.checked : false;

    const chips = [
      lossEnabled
        ? { label: `ロス ${lossVal}%`, variant: 'active' }
        : { label: 'ロス無', variant: 'muted' }
    ];
    if (pumpEnabled) {
      chips.push({ label: `ポンプ +${pumpVal.toFixed(2)}m³`, variant: 'accent' });
    }
    if (haunchEnabled) {
      chips.push({ label: '縦ハンチ ON', variant: 'accent' });
    }
    if (slabHaunchEnabled) {
      chips.push({ label: '底板ハンチ ON', variant: 'accent' });
    }

    renderSettingChips(this.wallSettingsSummary, chips, () => {
      if (this.settingsModal) this.settingsModal.open();
    });
  }

  calculate() {
    if (!this.wallH) return;

    this.renderSettingsSummary();

    const lossEnabled = this.wallLossToggle ? this.wallLossToggle.checked : true;
    const pumpEnabled = this.wallPumpToggle ? this.wallPumpToggle.checked : false;
    const haunchEnabled = this.wallHaunchToggle ? this.wallHaunchToggle.checked : false;
    const slabHaunchEnabled = this.wallSlabHaunchToggle ? this.wallSlabHaunchToggle.checked : false;

    this.currentResult = WallCalculator.calculate({
      height: this.wallH.value,
      length: this.wallL.value,
      w1: this.wallW1.value,
      w2: this.wallW2.value,
      lossEnabled,
      loss: this.wallLossVal ? this.wallLossVal.value : 5.0,
      pumpEnabled,
      pumpVolume: this.wallPumpVal ? this.wallPumpVal.value : 0.3,
      haunchEnabled,
      haunchHeight: this.wallHaunchH ? this.wallHaunchH.value : 0,
      haunchLength: this.wallHaunchL ? this.wallHaunchL.value : 0,
      haunchCount: this.wallHaunchN ? this.wallHaunchN.value : 0,
      slabHaunchEnabled,
      slabHaunchSize: this.wallSlabHaunchSize ? this.wallSlabHaunchSize.value : 0
    });

    if (this.wallVolNetRes) {
      this.wallVolNetRes.textContent = `${this.currentResult.volNet.toFixed(2)} m³`;
    }

    updateAdditionRow(this.wallHaunchRow, this.wallVolHaunchRes, haunchEnabled, this.currentResult.volVertHaunch);
    updateAdditionRow(this.wallSlabHaunchRow, this.wallVolSlabHaunchRes, slabHaunchEnabled, this.currentResult.volSlabHaunch);
    updateAdditionRow(this.wallPumpRow, this.wallPumpAddRes, pumpEnabled, this.currentResult.pumpAdd);

    if (this.wallGrossLabel) {
      this.wallGrossLabel.textContent = formatGrossLabel(
        lossEnabled,
        this.wallLossVal ? this.wallLossVal.value : 5.0,
        pumpEnabled
      );
    }
    if (this.wallVolGrossRes) {
      this.wallVolGrossRes.textContent = `${this.currentResult.volGross.toFixed(2)} m³`;
    }

    if (typeof this.onStateChange === 'function') {
      this.onStateChange();
    }
  }

  clear({ silent = false, withUndo = false } = {}) {
    const hasValues = Boolean(
      (this.wallH && this.wallH.value !== '') ||
      (this.wallL && this.wallL.value !== '') ||
      (this.wallW1 && this.wallW1.value !== '') ||
      (this.wallW2 && this.wallW2.value !== '')
    );

    if (!hasValues) {
      if (!silent && this.toast) this.toast.show('クリアする入力値がありません');
      return;
    }

    const backup = withUndo ? this.getState() : null;
    if (this.wallH) this.wallH.value = '';
    if (this.wallL) this.wallL.value = '';
    if (this.wallW1) this.wallW1.value = '';
    if (this.wallW2) this.wallW2.value = '';
    this.calculate();

    if (!silent && this.toast) {
      if (withUndo && backup) {
        this.toast.showWithAction('竪壁の入力値をクリアしました 🧹', '↩️ 元に戻す', () => {
          this.setState(backup);
          this.toast.show('竪壁の入力値を復元しました ↩️');
        }, 5000);
      } else {
        this.toast.show('竪壁の入力値をクリアしました 🧹');
      }
    }
  }

  getState() {
    return {
      wallH: this.wallH ? this.wallH.value : '',
      wallL: this.wallL ? this.wallL.value : '',
      wallW1: this.wallW1 ? this.wallW1.value : '',
      wallW2: this.wallW2 ? this.wallW2.value : '',
      wallLossEnabled: this.wallLossToggle ? this.wallLossToggle.checked : true,
      wallLossVal: this.wallLossVal ? this.wallLossVal.value : 5.0,
      wallPumpEnabled: this.wallPumpToggle ? this.wallPumpToggle.checked : false,
      wallPumpVal: this.wallPumpVal ? this.wallPumpVal.value : 0.3,
      wallHaunchEnabled: this.wallHaunchToggle ? this.wallHaunchToggle.checked : false,
      wallHaunchH: this.wallHaunchH ? this.wallHaunchH.value : '',
      wallHaunchL: this.wallHaunchL ? this.wallHaunchL.value : '',
      wallHaunchN: this.wallHaunchN ? this.wallHaunchN.value : '',
      wallSlabHaunchEnabled: this.wallSlabHaunchToggle ? this.wallSlabHaunchToggle.checked : false,
      wallSlabHaunchSize: this.wallSlabHaunchSize ? this.wallSlabHaunchSize.value : ''
    };
  }

  setState(state) {
    if (!state) return;
    if (state.wallH !== undefined && this.wallH) this.wallH.value = state.wallH;
    if (state.wallL !== undefined && this.wallL) this.wallL.value = state.wallL;
    if (state.wallW1 !== undefined && this.wallW1) this.wallW1.value = state.wallW1;
    if (state.wallW2 !== undefined && this.wallW2) this.wallW2.value = state.wallW2;

    if (state.wallLossEnabled !== undefined) {
      syncToggleVisibility(this.wallLossToggle, this.wallLossInputs, state.wallLossEnabled);
    }
    if (state.wallLossVal !== undefined && this.wallLossVal) this.wallLossVal.value = state.wallLossVal;

    if (state.wallPumpEnabled !== undefined) {
      syncToggleVisibility(this.wallPumpToggle, this.wallPumpInputs, state.wallPumpEnabled);
    }
    if (state.wallPumpVal !== undefined && this.wallPumpVal) this.wallPumpVal.value = state.wallPumpVal;

    if (state.wallHaunchEnabled !== undefined) {
      syncToggleVisibility(this.wallHaunchToggle, this.wallHaunchInputs, state.wallHaunchEnabled);
    }
    if (state.wallHaunchH !== undefined && this.wallHaunchH) this.wallHaunchH.value = state.wallHaunchH;
    if (state.wallHaunchL !== undefined && this.wallHaunchL) this.wallHaunchL.value = state.wallHaunchL;
    if (state.wallHaunchN !== undefined && this.wallHaunchN) this.wallHaunchN.value = state.wallHaunchN;

    if (state.wallSlabHaunchEnabled !== undefined) {
      syncToggleVisibility(this.wallSlabHaunchToggle, this.wallSlabHaunchInputs, state.wallSlabHaunchEnabled);
    }
    if (state.wallSlabHaunchSize !== undefined && this.wallSlabHaunchSize) {
      this.wallSlabHaunchSize.value = state.wallSlabHaunchSize;
    }

    this.calculate();
  }
}
