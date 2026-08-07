import { WallCalculator } from '../models/WallCalculator.js';

/**
 * 竪壁（たてかべ）計算タブコントローラー
 */
export class WallController {
  constructor({ toast, onNavigateToTruck, onStateChange }) {
    this.toast = toast;
    this.onNavigateToTruck = onNavigateToTruck;
    this.onStateChange = onStateChange;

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
  }

  initElements() {
    this.wallH = document.getElementById('wall-height');
    this.wallL = document.getElementById('wall-length');
    this.wallW1 = document.getElementById('wall-w1');
    this.wallW2 = document.getElementById('wall-w2');

    this.wallSettingsBtn = document.getElementById('wall-settings-btn');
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
  }

  initEvents() {
    if (this.wallSettingsBtn) {
      this.wallSettingsBtn.addEventListener('click', () => this.openModal());
    }
    if (this.wallModalCloseBtn) {
      this.wallModalCloseBtn.addEventListener('click', () => this.closeModal());
    }
    if (this.wallModalSaveBtn) {
      this.wallModalSaveBtn.addEventListener('click', () => {
        this.closeModal();
        if (this.toast) this.toast.show('竪壁の設定を保存・反映しました ⚙️');
      });
    }

    if (this.wallLossToggle) {
      this.wallLossToggle.addEventListener('change', () => {
        this.wallLossInputs.classList.toggle('hidden', !this.wallLossToggle.checked);
        this.calculate();
      });
    }
    if (this.wallPumpToggle) {
      this.wallPumpToggle.addEventListener('change', () => {
        this.wallPumpInputs.classList.toggle('hidden', !this.wallPumpToggle.checked);
        this.calculate();
      });
    }
    if (this.wallHaunchToggle) {
      this.wallHaunchToggle.addEventListener('change', () => {
        this.wallHaunchInputs.classList.toggle('hidden', !this.wallHaunchToggle.checked);
        this.calculate();
      });
    }
    if (this.wallSlabHaunchToggle) {
      this.wallSlabHaunchToggle.addEventListener('change', () => {
        this.wallSlabHaunchInputs.classList.toggle('hidden', !this.wallSlabHaunchToggle.checked);
        this.calculate();
      });
    }

    [
      this.wallH, this.wallL, this.wallW1, this.wallW2,
      this.wallLossVal, this.wallPumpVal, this.wallHaunchH, this.wallHaunchL, this.wallHaunchN,
      this.wallSlabHaunchSize
    ].forEach(input => {
      if (input) input.addEventListener('input', () => this.calculate());
    });

    if (this.wallClearBtn) {
      this.wallClearBtn.addEventListener('click', () => this.clear());
    }

    if (this.sendToTruckBtn) {
      this.sendToTruckBtn.addEventListener('click', () => {
        if (typeof this.onNavigateToTruck === 'function') {
          this.onNavigateToTruck({
            targetVol: this.currentResult.volGross,
            wallArea: this.currentResult.area,
            wallH: this.wallH.value,
            wallL: this.wallL.value,
            wallW1: this.wallW1.value,
            wallW2: this.wallW2.value,
            haunchEnabled: this.wallHaunchToggle ? this.wallHaunchToggle.checked : false,
            haunchHeight: this.wallHaunchH ? this.wallHaunchH.value : 0,
            haunchLength: this.wallHaunchL ? this.wallHaunchL.value : 0,
            haunchCount: this.wallHaunchN ? this.wallHaunchN.value : 0,
            slabHaunchEnabled: this.wallSlabHaunchToggle ? this.wallSlabHaunchToggle.checked : false,
            slabHaunchSize: this.wallSlabHaunchSize ? this.wallSlabHaunchSize.value : 0
          });
        }
      });
    }
  }

  openModal() {
    if (this.wallSettingsModal) this.wallSettingsModal.classList.remove('hidden');
  }

  closeModal() {
    if (this.wallSettingsModal) this.wallSettingsModal.classList.add('hidden');
  }

  calculate() {
    if (!this.wallH) return;

    this.currentResult = WallCalculator.calculate({
      height: this.wallH.value,
      length: this.wallL.value,
      w1: this.wallW1.value,
      w2: this.wallW2.value,
      lossEnabled: this.wallLossToggle ? this.wallLossToggle.checked : true,
      loss: this.wallLossVal ? this.wallLossVal.value : 5.0,
      pumpEnabled: this.wallPumpToggle ? this.wallPumpToggle.checked : false,
      pumpVolume: this.wallPumpVal ? this.wallPumpVal.value : 0.3,
      haunchEnabled: this.wallHaunchToggle ? this.wallHaunchToggle.checked : false,
      haunchHeight: this.wallHaunchH ? this.wallHaunchH.value : 0,
      haunchLength: this.wallHaunchL ? this.wallHaunchL.value : 0,
      haunchCount: this.wallHaunchN ? this.wallHaunchN.value : 0,
      slabHaunchEnabled: this.wallSlabHaunchToggle ? this.wallSlabHaunchToggle.checked : false,
      slabHaunchSize: this.wallSlabHaunchSize ? this.wallSlabHaunchSize.value : 0
    });

    if (this.wallVolNetRes) {
      this.wallVolNetRes.textContent = `${this.currentResult.volNet.toFixed(2)} m³`;
    }

    if (this.wallHaunchToggle && this.wallHaunchToggle.checked && this.currentResult.volVertHaunch > 0) {
      if (this.wallHaunchRow) this.wallHaunchRow.classList.remove('hidden');
      if (this.wallVolHaunchRes) this.wallVolHaunchRes.textContent = `+${this.currentResult.volVertHaunch.toFixed(2)} m³`;
    } else {
      if (this.wallHaunchRow) this.wallHaunchRow.classList.add('hidden');
    }

    if (this.wallSlabHaunchToggle && this.wallSlabHaunchToggle.checked && this.currentResult.volSlabHaunch > 0) {
      if (this.wallSlabHaunchRow) this.wallSlabHaunchRow.classList.remove('hidden');
      if (this.wallVolSlabHaunchRes) this.wallVolSlabHaunchRes.textContent = `+${this.currentResult.volSlabHaunch.toFixed(2)} m³`;
    } else {
      if (this.wallSlabHaunchRow) this.wallSlabHaunchRow.classList.add('hidden');
    }

    if (this.wallPumpToggle && this.wallPumpToggle.checked && this.currentResult.pumpAdd > 0) {
      if (this.wallPumpRow) this.wallPumpRow.classList.remove('hidden');
      if (this.wallPumpAddRes) this.wallPumpAddRes.textContent = `+${this.currentResult.pumpAdd.toFixed(2)} m³`;
    } else {
      if (this.wallPumpRow) this.wallPumpRow.classList.add('hidden');
    }

    const lossText = (this.wallLossToggle && this.wallLossToggle.checked) ? `ロス${this.wallLossVal.value}%込` : 'ロス無';
    const pumpText = (this.wallPumpToggle && this.wallPumpToggle.checked) ? '・ポンプ込' : '';
    if (this.wallGrossLabel) this.wallGrossLabel.textContent = `必要体積 (${lossText}${pumpText}):`;
    if (this.wallVolGrossRes) this.wallVolGrossRes.textContent = `${this.currentResult.volGross.toFixed(2)} m³`;

    if (typeof this.onStateChange === 'function') {
      this.onStateChange();
    }
  }

  clear() {
    if (this.wallH) this.wallH.value = '';
    if (this.wallL) this.wallL.value = '';
    if (this.wallW1) this.wallW1.value = '';
    if (this.wallW2) this.wallW2.value = '';
    this.calculate();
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

    if (state.wallLossEnabled !== undefined && this.wallLossToggle) {
      this.wallLossToggle.checked = Boolean(state.wallLossEnabled);
      if (this.wallLossInputs) this.wallLossInputs.classList.toggle('hidden', !this.wallLossToggle.checked);
    }
    if (state.wallLossVal !== undefined && this.wallLossVal) this.wallLossVal.value = state.wallLossVal;

    if (state.wallPumpEnabled !== undefined && this.wallPumpToggle) {
      this.wallPumpToggle.checked = Boolean(state.wallPumpEnabled);
      if (this.wallPumpInputs) this.wallPumpInputs.classList.toggle('hidden', !this.wallPumpToggle.checked);
    }
    if (state.wallPumpVal !== undefined && this.wallPumpVal) this.wallPumpVal.value = state.wallPumpVal;

    if (state.wallHaunchEnabled !== undefined && this.wallHaunchToggle) {
      this.wallHaunchToggle.checked = Boolean(state.wallHaunchEnabled);
      if (this.wallHaunchInputs) this.wallHaunchInputs.classList.toggle('hidden', !this.wallHaunchToggle.checked);
    }
    if (state.wallHaunchH !== undefined && this.wallHaunchH) this.wallHaunchH.value = state.wallHaunchH;
    if (state.wallHaunchL !== undefined && this.wallHaunchL) this.wallHaunchL.value = state.wallHaunchL;
    if (state.wallHaunchN !== undefined && this.wallHaunchN) this.wallHaunchN.value = state.wallHaunchN;

    if (state.wallSlabHaunchEnabled !== undefined && this.wallSlabHaunchToggle) {
      this.wallSlabHaunchToggle.checked = Boolean(state.wallSlabHaunchEnabled);
      if (this.wallSlabHaunchInputs) this.wallSlabHaunchInputs.classList.toggle('hidden', !this.wallSlabHaunchToggle.checked);
    }
    if (state.wallSlabHaunchSize !== undefined && this.wallSlabHaunchSize) {
      this.wallSlabHaunchSize.value = state.wallSlabHaunchSize;
    }

    this.calculate();
  }
}
