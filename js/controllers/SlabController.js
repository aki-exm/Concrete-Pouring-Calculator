import { SlabCalculator } from '../models/SlabCalculator.js';

/**
 * 底板（そこいた）計算タブコントローラー
 */
export class SlabController {
  constructor({ toast, onNavigateToTruck, onStateChange }) {
    this.toast = toast;
    this.onNavigateToTruck = onNavigateToTruck;
    this.onStateChange = onStateChange;

    this.slabMode = 'dim';
    this.currentResult = { volBase: 0, volNet: 0, volLoss: 0, pumpAdd: 0, volGross: 0 };

    this.initElements();
    this.initEvents();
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
  }

  initEvents() {
    if (this.slabSettingsBtn) {
      this.slabSettingsBtn.addEventListener('click', () => this.openModal());
    }
    if (this.slabModalCloseBtn) {
      this.slabModalCloseBtn.addEventListener('click', () => this.closeModal());
    }
    if (this.slabModalSaveBtn) {
      this.slabModalSaveBtn.addEventListener('click', () => {
        this.closeModal();
        if (this.toast) this.toast.show('底板の設定を保存・反映しました ⚙️');
      });
    }

    if (this.slabLossToggle) {
      this.slabLossToggle.addEventListener('change', () => {
        if (this.slabLossInputs) this.slabLossInputs.classList.toggle('hidden', !this.slabLossToggle.checked);
        this.calculate();
      });
    }
    if (this.slabPumpToggle) {
      this.slabPumpToggle.addEventListener('change', () => {
        if (this.slabPumpInputs) this.slabPumpInputs.classList.toggle('hidden', !this.slabPumpToggle.checked);
        this.calculate();
      });
    }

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
      this.slabClearBtn.addEventListener('click', () => this.clear());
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
  }

  openModal() {
    if (this.slabSettingsModal) this.slabSettingsModal.classList.remove('hidden');
  }

  closeModal() {
    if (this.slabSettingsModal) this.slabSettingsModal.classList.add('hidden');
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

  calculate() {
    if (!this.slabW) return;

    this.currentResult = SlabCalculator.calculate({
      mode: this.slabMode,
      width: this.slabW.value,
      length: this.slabL.value,
      thickness: this.slabMode === 'dim' ? (this.slabT ? this.slabT.value : 0) : (this.slabT2 ? this.slabT2.value : 0),
      area: this.slabArea ? this.slabArea.value : 0,
      lossEnabled: this.slabLossToggle ? this.slabLossToggle.checked : true,
      loss: this.slabLossVal ? this.slabLossVal.value : 5.0,
      pumpEnabled: this.slabPumpToggle ? this.slabPumpToggle.checked : false,
      pumpVolume: this.slabPumpVal ? this.slabPumpVal.value : 0.3
    });

    if (this.slabVolNetRes) {
      this.slabVolNetRes.textContent = `${this.currentResult.volNet.toFixed(2)} m³`;
    }

    if (this.slabPumpToggle && this.slabPumpToggle.checked && this.currentResult.pumpAdd > 0) {
      if (this.slabPumpRow) this.slabPumpRow.classList.remove('hidden');
      if (this.slabPumpAddRes) this.slabPumpAddRes.textContent = `+${this.currentResult.pumpAdd.toFixed(2)} m³`;
    } else {
      if (this.slabPumpRow) this.slabPumpRow.classList.add('hidden');
    }

    const lossText = (this.slabLossToggle && this.slabLossToggle.checked) ? `ロス${this.slabLossVal.value}%込` : 'ロス無';
    const pumpText = (this.slabPumpToggle && this.slabPumpToggle.checked) ? '・ポンプ込' : '';
    if (this.slabGrossLabel) this.slabGrossLabel.textContent = `必要体積 (${lossText}${pumpText}):`;
    if (this.slabVolGrossRes) this.slabVolGrossRes.textContent = `${this.currentResult.volGross.toFixed(2)} m³`;

    if (typeof this.onStateChange === 'function') {
      this.onStateChange();
    }
  }

  clear() {
    if (this.slabW) this.slabW.value = '';
    if (this.slabL) this.slabL.value = '';
    if (this.slabT) this.slabT.value = '';
    if (this.slabArea) this.slabArea.value = '';
    if (this.slabT2) this.slabT2.value = '';
    this.calculate();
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

    if (state.slabLossEnabled !== undefined && this.slabLossToggle) {
      this.slabLossToggle.checked = Boolean(state.slabLossEnabled);
      if (this.slabLossInputs) this.slabLossInputs.classList.toggle('hidden', !this.slabLossToggle.checked);
    }
    if (state.slabLossVal !== undefined && this.slabLossVal) this.slabLossVal.value = state.slabLossVal;

    if (state.slabPumpEnabled !== undefined && this.slabPumpToggle) {
      this.slabPumpToggle.checked = Boolean(state.slabPumpEnabled);
      if (this.slabPumpInputs) this.slabPumpInputs.classList.toggle('hidden', !this.slabPumpToggle.checked);
    }
    if (state.slabPumpVal !== undefined && this.slabPumpVal) this.slabPumpVal.value = state.slabPumpVal;

    this.calculate();
  }
}
