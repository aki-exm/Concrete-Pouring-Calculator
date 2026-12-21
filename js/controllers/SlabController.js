import { SlabCalculator } from '../models/SlabCalculator.js';
import {
  bindModalEvents,
  bindToggleVisibility,
  syncToggleVisibility,
  updateAdditionRow,
  formatGrossLabel,
  renderSettingChips
} from '../ui/SettingsModalHelper.js';

/**
 * 底板（そこいた）計算タブコントローラー
 */
export class SlabController {
  constructor({ toast, onNavigateToTruck, onStateChange, onAddToAggregate, onSaveHistory }) {
    this.toast = toast;
    this.onNavigateToTruck = onNavigateToTruck;
    this.onStateChange = onStateChange;
    this.onAddToAggregate = onAddToAggregate;
    this.onSaveHistory = onSaveHistory;

    this.slabMode = 'dim';
    this.currentResult = { volBase: 0, volNet: 0, volLoss: 0, pumpAdd: 0, volGross: 0 };

    this.initElements();
    this.initEvents();
    this.renderSettingsSummary();
  }

  initElements() {
    this.slabModeDimBtn = document.getElementById('slab-mode-dim-btn');
    this.slabModeAreaBtn = document.getElementById('slab-mode-area-btn');
    this.slabDimInputs = document.getElementById('slab-dim-inputs');
    this.slabAreaInputs = document.getElementById('slab-area-inputs');

    this.slabW = document.getElementById('slab-width');
    this.slabL = document.getElementById('slab-length');
    this.slabT = document.getElementById('slab-thickness');

    this.slabArea = document.getElementById('slab-area');
    this.slabT2 = document.getElementById('slab-thickness-2');

    this.slabSettingsBtn = document.getElementById('slab-settings-btn');
    this.slabSettingsSummary = document.getElementById('slab-settings-summary');
    this.slabSettingsModal = document.getElementById('slab-settings-modal');
    this.slabModalCloseBtn = document.getElementById('slab-modal-close-btn');
    this.slabModalSaveBtn = document.getElementById('slab-modal-save-btn');

    this.slabLossToggle = document.getElementById('slab-loss-toggle');
    this.slabLossInputs = document.getElementById('slab-loss-inputs');
    this.slabLossVal = document.getElementById('slab-loss-val');

    this.slabPumpToggle = document.getElementById('slab-pump-toggle');
    this.slabPumpInputs = document.getElementById('slab-pump-inputs');
    this.slabPumpVal = document.getElementById('slab-pump-val');

    this.slabVolNetRes = document.getElementById('slab-vol-net-res');
    this.slabPumpRow = document.getElementById('slab-pump-row');
    this.slabPumpAddRes = document.getElementById('slab-pump-add-res');
    this.slabGrossLabel = document.getElementById('slab-gross-label');
    this.slabVolGrossRes = document.getElementById('slab-vol-gross-res');

    this.slabClearBtn = document.getElementById('slab-clear-btn');
    this.sendToTruckBtn = document.getElementById('send-slab-to-truck-btn');
    this.slabAddAggregateBtn = document.getElementById('slab-add-aggregate-btn');
    this.slabSaveHistoryBtn = document.getElementById('slab-save-history-btn');
  }

  initEvents() {
    this.settingsModal = bindModalEvents({
      modalEl: this.slabSettingsModal,
      openBtn: this.slabSettingsBtn,
      closeBtn: this.slabModalCloseBtn,
      saveBtn: this.slabModalSaveBtn,
      onSave: () => {
        this.calculate();
        if (this.toast) this.toast.show('底板の設定を保存・反映しました ⚙️');
      }
    });

    bindToggleVisibility(this.slabLossToggle, this.slabLossInputs, () => this.calculate());
    bindToggleVisibility(this.slabPumpToggle, this.slabPumpInputs, () => this.calculate());

    if (this.slabModeDimBtn) {
      this.slabModeDimBtn.addEventListener('click', () => this.setMode('dim'));
    }
    if (this.slabModeAreaBtn) {
      this.slabModeAreaBtn.addEventListener('click', () => this.setMode('area'));
    }

    [
      this.slabW, this.slabL, this.slabT, this.slabArea, this.slabT2,
      this.slabLossVal, this.slabPumpVal
    ].forEach(input => {
      if (input) input.addEventListener('input', () => this.calculate());
    });

    if (this.slabClearBtn) {
      this.slabClearBtn.addEventListener('click', () => this.clear({ withUndo: true }));
    }

    if (this.sendToTruckBtn) {
      this.sendToTruckBtn.addEventListener('click', () => {
        if (typeof this.onNavigateToTruck === 'function') {
          this.onNavigateToTruck({
            targetVol: this.currentResult.volGross
          });
        }
      });
    }

    if (this.slabAddAggregateBtn) {
      this.slabAddAggregateBtn.addEventListener('click', () => {
        if (typeof this.onAddToAggregate === 'function') {
          this.onAddToAggregate(this.getCalculationSnapshot());
        }
      });
    }

    if (this.slabSaveHistoryBtn) {
      this.slabSaveHistoryBtn.addEventListener('click', () => {
        if (typeof this.onSaveHistory === 'function') {
          this.onSaveHistory(this.getCalculationSnapshot());
        }
      });
    }
  }

  /**
   * 合算リスト・計算履歴へ渡す現在の底板スナップショットを生成する
   * @returns {Object}
   */
  getCalculationSnapshot() {
    const lossEnabled = this.slabLossToggle ? this.slabLossToggle.checked : true;
    const lossVal = this.slabLossVal ? (this.slabLossVal.value || '5.0') : '5.0';
    const pumpEnabled = this.slabPumpToggle ? this.slabPumpToggle.checked : false;
    const pumpVal = this.slabPumpVal ? (this.slabPumpVal.value || '0.30') : '0.30';

    let label = '底板';
    let dimsText = '';
    if (this.slabMode === 'dim') {
      const w = parseFloat(this.slabW?.value) || 0;
      const l = parseFloat(this.slabL?.value) || 0;
      const t = parseFloat(this.slabT?.value) || 0;
      label = `底板 (${w.toFixed(2)}×${l.toFixed(2)}×${t.toFixed(2)})`;
      dimsText = `W${w.toFixed(2)}×L${l.toFixed(2)}×T${t.toFixed(2)}`;
    } else {
      const a = parseFloat(this.slabArea?.value) || 0;
      const t = parseFloat(this.slabT2?.value) || 0;
      label = `底板 (面積${a.toFixed(2)}×T${t.toFixed(2)})`;
      dimsText = `A${a.toFixed(2)}m²×T${t.toFixed(2)}`;
    }

    return {
      type: 'slab',
      label,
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
   * 寸法モードへ切り替えて延長を反映する
   * @param {number} lengthVal
   */
  applyLength(lengthVal) {
    this.setMode('dim');
    if (this.slabL) this.slabL.value = Number(lengthVal).toFixed(3);
    this.calculate();
  }

  /**
   * 面積モードへ切り替えて面積を反映する
   * @param {number} areaVal
   */
  applyArea(areaVal) {
    this.setMode('area');
    if (this.slabArea) this.slabArea.value = Number(areaVal).toFixed(3);
    this.calculate();
  }

  /**
   * 寸法モードへ切り替えて擁壁DBの底板厚を反映する
   * @param {number} slabT
   */
  applyDbThickness(slabT) {
    this.setMode('dim');
    if (this.slabT) this.slabT.value = slabT > 0 ? slabT.toFixed(2) : '';
    this.calculate();
  }

  setMode(mode) {
    this.slabMode = mode;
    if (mode === 'dim') {
      if (this.slabModeDimBtn) this.slabModeDimBtn.classList.add('active');
      if (this.slabModeAreaBtn) this.slabModeAreaBtn.classList.remove('active');
      if (this.slabDimInputs) this.slabDimInputs.classList.remove('hidden');
      if (this.slabAreaInputs) this.slabAreaInputs.classList.add('hidden');
    } else {
      if (this.slabModeAreaBtn) this.slabModeAreaBtn.classList.add('active');
      if (this.slabModeDimBtn) this.slabModeDimBtn.classList.remove('active');
      if (this.slabAreaInputs) this.slabAreaInputs.classList.remove('hidden');
      if (this.slabDimInputs) this.slabDimInputs.classList.add('hidden');
      if (this.slabT && this.slabT2 && this.slabT.value && !this.slabT2.value) {
        this.slabT2.value = this.slabT.value;
      }
    }
    this.calculate();
  }

  renderSettingsSummary() {
    const lossEnabled = this.slabLossToggle ? this.slabLossToggle.checked : true;
    const lossVal = this.slabLossVal ? (this.slabLossVal.value || '5.0') : '5.0';
    const pumpEnabled = this.slabPumpToggle ? this.slabPumpToggle.checked : false;
    const pumpVal = parseFloat(this.slabPumpVal ? this.slabPumpVal.value : 0.3) || 0.3;

    const chips = [
      lossEnabled
        ? { label: `ロス ${lossVal}%`, variant: 'active' }
        : { label: 'ロス無', variant: 'muted' }
    ];
    if (pumpEnabled) {
      chips.push({ label: `ポンプ +${pumpVal.toFixed(2)}m³`, variant: 'accent' });
    }

    renderSettingChips(this.slabSettingsSummary, chips, () => {
      if (this.settingsModal) this.settingsModal.open();
    });
  }

  calculate() {
    if (!this.slabW) return;

    this.renderSettingsSummary();

    const lossEnabled = this.slabLossToggle ? this.slabLossToggle.checked : true;
    const pumpEnabled = this.slabPumpToggle ? this.slabPumpToggle.checked : false;

    this.currentResult = SlabCalculator.calculate({
      mode: this.slabMode,
      width: this.slabW.value,
      length: this.slabL.value,
      thickness: this.slabMode === 'dim' ? (this.slabT ? this.slabT.value : 0) : (this.slabT2 ? this.slabT2.value : 0),
      area: this.slabArea ? this.slabArea.value : 0,
      lossEnabled,
      loss: this.slabLossVal ? this.slabLossVal.value : 5.0,
      pumpEnabled,
      pumpVolume: this.slabPumpVal ? this.slabPumpVal.value : 0.3
    });

    if (this.slabVolNetRes) {
      this.slabVolNetRes.textContent = `${this.currentResult.volNet.toFixed(2)} m³`;
    }

    updateAdditionRow(this.slabPumpRow, this.slabPumpAddRes, pumpEnabled, this.currentResult.pumpAdd);

    if (this.slabGrossLabel) {
      this.slabGrossLabel.textContent = formatGrossLabel(
        lossEnabled,
        this.slabLossVal ? this.slabLossVal.value : 5.0,
        pumpEnabled
      );
    }
    if (this.slabVolGrossRes) {
      this.slabVolGrossRes.textContent = `${this.currentResult.volGross.toFixed(2)} m³`;
    }

    if (typeof this.onStateChange === 'function') {
      this.onStateChange();
    }
  }

  clear({ silent = false, withUndo = false } = {}) {
    const hasValues = Boolean(
      (this.slabW && this.slabW.value !== '') ||
      (this.slabL && this.slabL.value !== '') ||
      (this.slabT && this.slabT.value !== '') ||
      (this.slabArea && this.slabArea.value !== '') ||
      (this.slabT2 && this.slabT2.value !== '')
    );

    if (!hasValues) {
      if (!silent && this.toast) this.toast.show('クリアする入力値がありません');
      return;
    }

    const backup = withUndo ? this.getState() : null;
    if (this.slabW) this.slabW.value = '';
    if (this.slabL) this.slabL.value = '';
    if (this.slabT) this.slabT.value = '';
    if (this.slabArea) this.slabArea.value = '';
    if (this.slabT2) this.slabT2.value = '';
    this.calculate();

    if (!silent && this.toast) {
      if (withUndo && backup) {
        this.toast.showWithAction('底板の入力値をクリアしました 🧹', '↩️ 元に戻す', () => {
          this.setState(backup);
          this.toast.show('底板の入力値を復元しました ↩️');
        }, 5000);
      } else {
        this.toast.show('底板の入力値をクリアしました 🧹');
      }
    }
  }

  getState() {
    return {
      slabMode: this.slabMode,
      slabW: this.slabW ? this.slabW.value : '',
      slabL: this.slabL ? this.slabL.value : '',
      slabT: this.slabT ? this.slabT.value : '',
      slabArea: this.slabArea ? this.slabArea.value : '',
      slabT2: this.slabT2 ? this.slabT2.value : '',
      slabLossEnabled: this.slabLossToggle ? this.slabLossToggle.checked : true,
      slabLossVal: this.slabLossVal ? this.slabLossVal.value : 5.0,
      slabPumpEnabled: this.slabPumpToggle ? this.slabPumpToggle.checked : false,
      slabPumpVal: this.slabPumpVal ? this.slabPumpVal.value : 0.3
    };
  }

  setState(state) {
    if (!state) return;
    if (state.slabMode) this.setMode(state.slabMode);
    if (state.slabW !== undefined && this.slabW) this.slabW.value = state.slabW;
    if (state.slabL !== undefined && this.slabL) this.slabL.value = state.slabL;
    if (state.slabT !== undefined && this.slabT) this.slabT.value = state.slabT;
    if (state.slabArea !== undefined && this.slabArea) this.slabArea.value = state.slabArea;
    if (state.slabT2 !== undefined && this.slabT2) this.slabT2.value = state.slabT2;

    if (state.slabLossEnabled !== undefined) {
      syncToggleVisibility(this.slabLossToggle, this.slabLossInputs, state.slabLossEnabled);
    }
    if (state.slabLossVal !== undefined && this.slabLossVal) this.slabLossVal.value = state.slabLossVal;

    if (state.slabPumpEnabled !== undefined) {
      syncToggleVisibility(this.slabPumpToggle, this.slabPumpInputs, state.slabPumpEnabled);
    }
    if (state.slabPumpVal !== undefined && this.slabPumpVal) this.slabPumpVal.value = state.slabPumpVal;

    this.calculate();
  }
}
