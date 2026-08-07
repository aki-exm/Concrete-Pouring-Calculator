/**
 * コンクリート打設量計算支援アプリ
 * メインアプリケーションエントリーポイント (ES Modules)
 */

import { WallCalculator } from './models/WallCalculator.js';
import { SlabCalculator } from './models/SlabCalculator.js';
import { TruckCalculator } from './models/TruckCalculator.js';
import { CoordinateParser } from './models/CoordinateParser.js';
import { RetainingWallDb } from './models/RetainingWallDb.js';

import { StorageManager } from './storage/StorageManager.js';
import { Toast } from './ui/Toast.js';
import { CanvasRenderer } from './ui/CanvasRenderer.js';
import { TableComponent } from './ui/TableComponent.js';

document.addEventListener('DOMContentLoaded', () => {
  const toast = new Toast('toast');

  // ==========================================
  // 1. タブナビゲーション制御
  // ==========================================
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  function switchTab(tabId) {
    tabButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    tabContents.forEach(content => {
      content.classList.toggle('active', content.id === tabId);
    });
    if (tabId === 'tab-csv') {
      renderCsvCanvas();
    }
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // ==========================================
  // 2. ① 竪壁（たてかべ）体積計算
  // ==========================================
  const wallH = document.getElementById('wall-height');
  const wallL = document.getElementById('wall-length');
  const wallW1 = document.getElementById('wall-w1');
  const wallW2 = document.getElementById('wall-w2');

  // モーダル ＆ 設定要素
  const wallSettingsBtn = document.getElementById('wall-settings-btn');
  const wallSettingsModal = document.getElementById('wall-settings-modal');
  const wallModalCloseBtn = document.getElementById('wall-modal-close-btn');
  const wallModalSaveBtn = document.getElementById('wall-modal-save-btn');

  const wallLossToggle = document.getElementById('wall-loss-toggle');
  const wallLossInputs = document.getElementById('wall-loss-inputs');
  const wallLossVal = document.getElementById('wall-loss-val');

  const wallPumpToggle = document.getElementById('wall-pump-toggle');
  const wallPumpInputs = document.getElementById('wall-pump-inputs');
  const wallPumpVal = document.getElementById('wall-pump-val');

  const wallHaunchToggle = document.getElementById('wall-haunch-toggle');
  const wallHaunchInputs = document.getElementById('wall-haunch-inputs');
  const wallHaunchH = document.getElementById('wall-haunch-h');
  const wallHaunchL = document.getElementById('wall-haunch-l');
  const wallHaunchN = document.getElementById('wall-haunch-n');

  const wallSlabHaunchToggle = document.getElementById('wall-slab-haunch-toggle');
  const wallSlabHaunchInputs = document.getElementById('wall-slab-haunch-inputs');
  const wallSlabHaunchSize = document.getElementById('wall-slab-haunch-size');

  // 表示要素
  const wallHaunchRow = document.getElementById('wall-haunch-row');
  const wallVolHaunchRes = document.getElementById('wall-vol-haunch-res');
  const wallSlabHaunchRow = document.getElementById('wall-slab-haunch-row');
  const wallVolSlabHaunchRes = document.getElementById('wall-vol-slab-haunch-res');
  const wallVolNetRes = document.getElementById('wall-vol-net-res');
  const wallPumpRow = document.getElementById('wall-pump-row');
  const wallPumpAddRes = document.getElementById('wall-pump-add-res');
  const wallGrossLabel = document.getElementById('wall-gross-label');
  const wallVolGrossRes = document.getElementById('wall-vol-gross-res');

  let currentWallResult = { area: 0, volBase: 0, volVertHaunch: 0, volSlabHaunch: 0, volHaunch: 0, volNet: 0, volLoss: 0, pumpAdd: 0, volGross: 0 };

  // モーダル開閉
  function openWallModal() { wallSettingsModal.classList.remove('hidden'); }
  function closeWallModal() { wallSettingsModal.classList.add('hidden'); }

  wallSettingsBtn.addEventListener('click', openWallModal);
  wallModalCloseBtn.addEventListener('click', closeWallModal);
  wallModalSaveBtn.addEventListener('click', () => {
    closeWallModal();
    toast.show('竪壁の設定を保存・反映しました ⚙️');
  });

  // トグルスイッチ連動
  wallLossToggle.addEventListener('change', () => {
    wallLossInputs.classList.toggle('hidden', !wallLossToggle.checked);
    calculateWall();
  });
  wallPumpToggle.addEventListener('change', () => {
    wallPumpInputs.classList.toggle('hidden', !wallPumpToggle.checked);
    calculateWall();
  });
  wallHaunchToggle.addEventListener('change', () => {
    wallHaunchInputs.classList.toggle('hidden', !wallHaunchToggle.checked);
    calculateWall();
  });
  if (wallSlabHaunchToggle) {
    wallSlabHaunchToggle.addEventListener('change', () => {
      wallSlabHaunchInputs.classList.toggle('hidden', !wallSlabHaunchToggle.checked);
      calculateWall();
    });
  }

  function calculateWall() {
    currentWallResult = WallCalculator.calculate({
      height: wallH.value,
      length: wallL.value,
      w1: wallW1.value,
      w2: wallW2.value,
      lossEnabled: wallLossToggle.checked,
      loss: wallLossVal.value,
      pumpEnabled: wallPumpToggle.checked,
      pumpVolume: wallPumpVal.value,
      haunchEnabled: wallHaunchToggle.checked,
      haunchHeight: wallHaunchH.value,
      haunchLength: wallHaunchL.value,
      haunchCount: wallHaunchN.value,
      slabHaunchEnabled: wallSlabHaunchToggle ? wallSlabHaunchToggle.checked : false,
      slabHaunchSize: wallSlabHaunchSize ? wallSlabHaunchSize.value : 0
    });

    wallVolNetRes.textContent = `${currentWallResult.volNet.toFixed(2)} m³`;

    // 縦ハンチ体積表示
    if (wallHaunchToggle.checked && currentWallResult.volVertHaunch > 0) {
      if (wallHaunchRow) wallHaunchRow.classList.remove('hidden');
      if (wallVolHaunchRes) wallVolHaunchRes.textContent = `+${currentWallResult.volVertHaunch.toFixed(2)} m³`;
    } else {
      if (wallHaunchRow) wallHaunchRow.classList.add('hidden');
    }

    // 底板ハンチ（横ハンチ）体積表示
    if (wallSlabHaunchToggle && wallSlabHaunchToggle.checked && currentWallResult.volSlabHaunch > 0) {
      if (wallSlabHaunchRow) wallSlabHaunchRow.classList.remove('hidden');
      if (wallVolSlabHaunchRes) wallVolSlabHaunchRes.textContent = `+${currentWallResult.volSlabHaunch.toFixed(2)} m³`;
    } else {
      if (wallSlabHaunchRow) wallSlabHaunchRow.classList.add('hidden');
    }

    // ポンプ打ち加算表示
    if (wallPumpToggle.checked && currentWallResult.pumpAdd > 0) {
      wallPumpRow.classList.remove('hidden');
      wallPumpAddRes.textContent = `+${currentWallResult.pumpAdd.toFixed(2)} m³`;
    } else {
      wallPumpRow.classList.add('hidden');
    }

    // ラベルおよび最終体積表示
    const lossText = wallLossToggle.checked ? `ロス${wallLossVal.value}%込` : 'ロス無';
    const pumpText = wallPumpToggle.checked ? '・ポンプ込' : '';
    wallGrossLabel.textContent = `必要体積 (${lossText}${pumpText}):`;
    wallVolGrossRes.textContent = `${currentWallResult.volGross.toFixed(2)} m³`;

    saveAppState();
  }

  [
    wallH, wallL, wallW1, wallW2,
    wallLossVal, wallPumpVal, wallHaunchH, wallHaunchL, wallHaunchN,
    wallSlabHaunchSize
  ].forEach(input => {
    if (input) input.addEventListener('input', calculateWall);
  });

  document.getElementById('wall-clear-btn').addEventListener('click', () => {
    wallH.value = '';
    wallL.value = '';
    wallW1.value = '';
    wallW2.value = '';
    calculateWall();
  });

  document.getElementById('send-wall-to-truck-btn').addEventListener('click', () => {
    const area = currentWallResult.area;
    const volGross = currentWallResult.volGross;

    const truckTargetVol = document.getElementById('truck-target-vol');
    const truckWallAreaRef = document.getElementById('truck-wall-area-ref');
    if (truckTargetVol) truckTargetVol.value = volGross > 0 ? volGross.toFixed(2) : '';
    if (truckWallAreaRef) truckWallAreaRef.value = area > 0 ? area.toFixed(2) : '';

    if (typeof calculateTruck === 'function') calculateTruck();
    switchTab('tab-truck');
    toast.show('竪壁のデータを生コン車計算に送りました 🚚');
  });

  // ==========================================
  // 3. ② 底板（そこいた）体積計算
  // ==========================================
  let slabMode = 'dim';
  const slabModeDimBtn = document.getElementById('slab-mode-dim-btn');
  const slabModeAreaBtn = document.getElementById('slab-mode-area-btn');
  const slabDimInputs = document.getElementById('slab-dim-inputs');
  const slabAreaInputs = document.getElementById('slab-area-inputs');

  const slabW = document.getElementById('slab-width');
  const slabL = document.getElementById('slab-length');
  const slabT = document.getElementById('slab-thickness');

  const slabArea = document.getElementById('slab-area');
  const slabT2 = document.getElementById('slab-thickness-2');

  // 底板 モーダル ＆ 設定要素
  const slabSettingsBtn = document.getElementById('slab-settings-btn');
  const slabSettingsModal = document.getElementById('slab-settings-modal');
  const slabModalCloseBtn = document.getElementById('slab-modal-close-btn');
  const slabModalSaveBtn = document.getElementById('slab-modal-save-btn');

  const slabLossToggle = document.getElementById('slab-loss-toggle');
  const slabLossInputs = document.getElementById('slab-loss-inputs');
  const slabLossVal = document.getElementById('slab-loss-val');

  const slabPumpToggle = document.getElementById('slab-pump-toggle');
  const slabPumpInputs = document.getElementById('slab-pump-inputs');
  const slabPumpVal = document.getElementById('slab-pump-val');

  // 表示要素
  const slabVolNetRes = document.getElementById('slab-vol-net-res');
  const slabPumpRow = document.getElementById('slab-pump-row');
  const slabPumpAddRes = document.getElementById('slab-pump-add-res');
  const slabGrossLabel = document.getElementById('slab-gross-label');
  const slabVolGrossRes = document.getElementById('slab-vol-gross-res');

  let currentSlabResult = { volBase: 0, volNet: 0, volLoss: 0, pumpAdd: 0, volGross: 0 };

  // モーダル開閉
  function openSlabModal() { slabSettingsModal.classList.remove('hidden'); }
  function closeSlabModal() { slabSettingsModal.classList.add('hidden'); }

  slabSettingsBtn.addEventListener('click', openSlabModal);
  slabModalCloseBtn.addEventListener('click', closeSlabModal);
  slabModalSaveBtn.addEventListener('click', () => {
    closeSlabModal();
    toast.show('底板の設定を保存・反映しました ⚙️');
  });

  // トグルスイッチ連動
  slabLossToggle.addEventListener('change', () => {
    slabLossInputs.classList.toggle('hidden', !slabLossToggle.checked);
    calculateSlab();
  });
  slabPumpToggle.addEventListener('change', () => {
    slabPumpInputs.classList.toggle('hidden', !slabPumpToggle.checked);
    calculateSlab();
  });

  function setSlabMode(mode) {
    slabMode = mode;
    if (mode === 'dim') {
      slabModeDimBtn.classList.add('active');
      slabModeAreaBtn.classList.remove('active');
      slabDimInputs.classList.remove('hidden');
      slabAreaInputs.classList.add('hidden');
    } else {
      slabModeAreaBtn.classList.add('active');
      slabModeDimBtn.classList.remove('active');
      slabAreaInputs.classList.remove('hidden');
      slabDimInputs.classList.add('hidden');
      if (slabT.value && !slabT2.value) slabT2.value = slabT.value;
    }
    calculateSlab();
  }

  slabModeDimBtn.addEventListener('click', () => setSlabMode('dim'));
  slabModeAreaBtn.addEventListener('click', () => setSlabMode('area'));

  function calculateSlab() {
    currentSlabResult = SlabCalculator.calculate({
      mode: slabMode,
      width: slabW.value,
      length: slabL.value,
      thickness: slabMode === 'dim' ? slabT.value : slabT2.value,
      area: slabArea.value,
      lossEnabled: slabLossToggle.checked,
      loss: slabLossVal.value,
      pumpEnabled: slabPumpToggle.checked,
      pumpVolume: slabPumpVal.value
    });

    slabVolNetRes.textContent = `${currentSlabResult.volNet.toFixed(2)} m³`;

    // ポンプ打ち加算表示
    if (slabPumpToggle.checked && currentSlabResult.pumpAdd > 0) {
      slabPumpRow.classList.remove('hidden');
      slabPumpAddRes.textContent = `+${currentSlabResult.pumpAdd.toFixed(2)} m³`;
    } else {
      slabPumpRow.classList.add('hidden');
    }

    // ラベルおよび最終体積表示
    const lossText = slabLossToggle.checked ? `ロス${slabLossVal.value}%込` : 'ロス無';
    const pumpText = slabPumpToggle.checked ? '・ポンプ込' : '';
    slabGrossLabel.textContent = `必要体積 (${lossText}${pumpText}):`;
    slabVolGrossRes.textContent = `${currentSlabResult.volGross.toFixed(2)} m³`;

    saveAppState();
  }

  [
    slabW, slabL, slabT, slabArea, slabT2,
    slabLossVal, slabPumpVal
  ].forEach(input => {
    input.addEventListener('input', calculateSlab);
  });

  document.getElementById('slab-clear-btn').addEventListener('click', () => {
    slabW.value = '';
    slabL.value = '';
    slabT.value = '';
    slabArea.value = '';
    slabT2.value = '';
    calculateSlab();
  });

  document.getElementById('send-slab-to-truck-btn').addEventListener('click', () => {
    const volGross = currentSlabResult.volGross;
    const truckTargetVol = document.getElementById('truck-target-vol');
    if (truckTargetVol) truckTargetVol.value = volGross > 0 ? volGross.toFixed(2) : '';

    if (typeof calculateTruck === 'function') calculateTruck();
    switchTab('tab-truck');
    toast.show('底板のデータを生コン車計算に送りました 🚚');
  });

  // ==========================================
  // 4. ③ 座標CSV解析 ＆ Canvas描画
  // ==========================================
  let csvPoints = [];
  let selectedPointIndices = [];
  let csvCalcMode = 'length';
  let isAutoSortClockwise = true;
  let currentCalculatedValue = 0; // 数値状態管理

  const csvFileInput = document.getElementById('csv-file-input');
  const csvDropZone = document.getElementById('csv-drop-zone');
  const csvContentContainer = document.getElementById('csv-content-container');
  const csvPointsTbody = document.getElementById('csv-points-tbody');

  const modeLengthBtn = document.getElementById('mode-length-btn');
  const modeAreaBtn = document.getElementById('mode-area-btn');
  const csvCalcTypeLabel = document.getElementById('csv-calc-type-label');
  const csvCalcResultVal = document.getElementById('csv-calc-result-val');
  const csvSelectedCount = document.getElementById('csv-selected-count');

  const reflectToWallBtn = document.getElementById('reflect-to-wall-btn');
  const reflectToSlabBtn = document.getElementById('reflect-to-slab-btn');
  const reflectToSlabAreaBtn = document.getElementById('reflect-to-slab-area-btn');
  const autoSortClockwiseBtn = document.getElementById('auto-sort-clockwise-btn');
  const deleteSelectedPointsBtn = document.getElementById('delete-selected-points-btn');

  const canvas = document.getElementById('csv-canvas');
  const canvasRenderer = new CanvasRenderer(canvas, {
    onPointSelect: (index) => togglePointSelection(index, 'canvas')
  });

  document.getElementById('zoom-in-btn').addEventListener('click', () => {
    canvasRenderer.zoomIn();
    renderCsvCanvas();
  });

  document.getElementById('zoom-out-btn').addEventListener('click', () => {
    canvasRenderer.zoomOut();
    renderCsvCanvas();
  });

  document.getElementById('zoom-reset-btn').addEventListener('click', () => {
    canvasRenderer.resetView();
    renderCsvCanvas();
  });

  const fullscreenBtn = document.getElementById('fullscreen-btn');
  const canvasWrapper = document.querySelector('.canvas-wrapper');

  if (fullscreenBtn && canvasWrapper) {
    fullscreenBtn.addEventListener('click', () => {
      const isFull = canvasWrapper.classList.toggle('is-fullscreen');
      fullscreenBtn.textContent = isFull ? '✖' : '⛶';
      fullscreenBtn.title = isFull ? '全画面解除' : '全画面表示';
      if (isFull) {
        toast.show('図面を全画面表示にしました 📱');
      }
      setTimeout(() => {
        renderCsvCanvas();
      }, 50);
    });
  }

  modeLengthBtn.addEventListener('click', () => {
    csvCalcMode = 'length';
    modeLengthBtn.classList.add('active');
    modeAreaBtn.classList.remove('active');

    reflectToWallBtn.classList.remove('hidden');
    reflectToSlabBtn.classList.remove('hidden');
    reflectToSlabAreaBtn.classList.add('hidden');
    autoSortClockwiseBtn.classList.add('hidden');

    updateCsvCalculation();
    renderCsvTable();
  });

  modeAreaBtn.addEventListener('click', () => {
    csvCalcMode = 'area';
    modeAreaBtn.classList.add('active');
    modeLengthBtn.classList.remove('active');

    reflectToWallBtn.classList.add('hidden');
    reflectToSlabBtn.classList.add('hidden');
    reflectToSlabAreaBtn.classList.remove('hidden');
    autoSortClockwiseBtn.classList.remove('hidden');

    updateCsvCalculation();
    renderCsvTable();
  });

  autoSortClockwiseBtn.addEventListener('click', () => {
    isAutoSortClockwise = !isAutoSortClockwise;
    if (isAutoSortClockwise) {
      autoSortClockwiseBtn.textContent = '自動整列: ON 🔄';
      autoSortClockwiseBtn.classList.add('btn-primary', 'active');
      autoSortClockwiseBtn.classList.remove('btn-outline');
      toast.show('時計回り自動整列を ON にしました 🔄');
    } else {
      autoSortClockwiseBtn.textContent = '自動整列: OFF 🔄';
      autoSortClockwiseBtn.classList.remove('btn-primary', 'active');
      autoSortClockwiseBtn.classList.add('btn-outline');
      toast.show('自動整列を OFF にしました (手動選択順)');
    }
    updateCsvCalculation();
    renderCsvTable();
  });


  csvFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) parseCsvFile(file);
  });

  csvDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    csvDropZone.classList.add('dragover');
  });

  csvDropZone.addEventListener('dragleave', () => {
    csvDropZone.classList.remove('dragover');
  });

  csvDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    csvDropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      parseCsvFile(e.dataTransfer.files[0]);
    }
  });

  function parseCsvFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      processCsvText(e.target.result);
      toast.show(`${file.name} を読み込みました`);
    };
    reader.readAsText(file);
  }

  function processCsvText(text) {
    csvPoints = CoordinateParser.parseText(text);
    selectedPointIndices = [];
    canvasRenderer.resetView();

    if (csvPoints.length === 0) {
      alert('有効な座標データが見つかりませんでした。\n対応形式: カンマ/タブ/スペース区切りの点名・X・Yデータ');
      return;
    }

    csvContentContainer.classList.remove('hidden');
    renderCsvTable();
    updateCsvCalculation();
  }

  function renderCsvTable(targetIdx = -1, source = '') {
    TableComponent.renderCsvTable(
      csvPointsTbody,
      csvPoints,
      selectedPointIndices,
      {
        onToggleSelection: (idx, src) => togglePointSelection(idx, src)
      },
      targetIdx,
      source
    );
  }

  function togglePointSelection(index, source = 'table') {
    const pos = selectedPointIndices.indexOf(index);
    if (pos > -1) {
      selectedPointIndices.splice(pos, 1);
    } else {
      selectedPointIndices.push(index);
    }

    updateCsvCalculation();
    renderCsvTable(index, source);
  }

  document.getElementById('clear-selection-btn').addEventListener('click', () => {
    selectedPointIndices = [];
    updateCsvCalculation();
    renderCsvTable();
  });

  deleteSelectedPointsBtn.addEventListener('click', () => {
    if (selectedPointIndices.length === 0) {
      alert('削除する点が選択されていません。');
      return;
    }

    if (confirm(`選択中の ${selectedPointIndices.length} 点を削除してもよろしいですか？`)) {
      // 選択されていない点のみを残す
      csvPoints = csvPoints.filter((_, idx) => !selectedPointIndices.includes(idx));
      selectedPointIndices = [];

      if (csvPoints.length === 0) {
        csvContentContainer.classList.add('hidden');
        toast.show('すべての座標点を削除しました 🗑️');
      } else {
        updateCsvCalculation();
        renderCsvTable();
        toast.show('選択した座標点を削除しました 🗑️');
      }
    }
  });

  function updateCsvCalculation() {
    csvSelectedCount.textContent = `${selectedPointIndices.length} 点`;
    currentCalculatedValue = 0;
    let polygonPoints = [];

    if (csvCalcMode === 'length') {
      csvCalcTypeLabel.textContent = '総延長 (折れ線):';
      currentCalculatedValue = CoordinateParser.calculateTotalLength(csvPoints, selectedPointIndices);
      csvCalcResultVal.textContent = `${currentCalculatedValue.toFixed(3)} m`;
    } else {
      if (isAutoSortClockwise && selectedPointIndices.length >= 3) {
        selectedPointIndices = CoordinateParser.sortIndicesClockwise(csvPoints, selectedPointIndices);
      }

      csvCalcTypeLabel.textContent = isAutoSortClockwise 
        ? `${selectedPointIndices.length}角形の面積 (自動整列):` 
        : `${selectedPointIndices.length}角形の面積 (選択順):`;

      if (selectedPointIndices.length >= 3) {
        polygonPoints = selectedPointIndices.map(idx => csvPoints[idx]);
        currentCalculatedValue = CoordinateParser.calculatePolygonArea(polygonPoints);
        const isIntersecting = CoordinateParser.hasSelfIntersection(polygonPoints);
        if (isIntersecting) {
          csvCalcResultVal.textContent = `⚠️ 境界線交差: ${currentCalculatedValue.toFixed(3)} m² (要点順確認)`;
        } else {
          csvCalcResultVal.textContent = `${currentCalculatedValue.toFixed(3)} m²`;
        }
      } else {
        csvCalcResultVal.textContent = '0.000 m² (3点以上選択)';
      }
    }

    renderCsvCanvas(polygonPoints);
  }

  function renderCsvCanvas(polygonPoints = []) {
    canvasRenderer.render(csvPoints, selectedPointIndices, csvCalcMode, polygonPoints);
  }

  // 画面テキストからの読み取りを排除し、安全な内部計算値から各入力欄へ反映
  reflectToWallBtn.addEventListener('click', () => {
    if (currentCalculatedValue > 0) {
      wallL.value = currentCalculatedValue.toFixed(3);
      calculateWall();
      switchTab('tab-wall');
      toast.show(`竪壁の延長に ${currentCalculatedValue.toFixed(3)}m を反映しました`);
    } else {
      alert('有効な数値が選択されていません。');
    }
  });

  reflectToSlabBtn.addEventListener('click', () => {
    if (currentCalculatedValue > 0) {
      setSlabMode('dim');
      slabL.value = currentCalculatedValue.toFixed(3);
      calculateSlab();
      switchTab('tab-slab');
      toast.show(`底板の延長に ${currentCalculatedValue.toFixed(3)}m を反映しました`);
    } else {
      alert('有効な数値が選択されていません。');
    }
  });

  reflectToSlabAreaBtn.addEventListener('click', () => {
    if (currentCalculatedValue > 0) {
      setSlabMode('area');
      slabArea.value = currentCalculatedValue.toFixed(3);
      calculateSlab();
      switchTab('tab-slab');
      toast.show(`底板の面積に ${currentCalculatedValue.toFixed(3)}m² を反映しました`);
    } else {
      alert('有効な数値が選択されていません。');
    }
  });

  // ==========================================
  // 5. ④ 擁壁DB
  // ==========================================
  const wallDb = new RetainingWallDb();
  let selectedDbId = null;

  const dbCsvFileInput = document.getElementById('db-csv-file-input');
  const dbExportCsvBtn = document.getElementById('db-export-csv-btn');

  const dbInputName = document.getElementById('db-input-name');
  const dbInputTotalH = document.getElementById('db-input-total-h');
  const dbInputStemH = document.getElementById('db-input-stem-h');
  const dbInputW1 = document.getElementById('db-input-w1');
  const dbInputW2 = document.getElementById('db-input-w2');
  const dbInputSlabT = document.getElementById('db-input-slab-t');
  const dbAddItemBtn = document.getElementById('db-add-item-btn');

  const dbSearchInput = document.getElementById('db-search-input');
  const dbTableTbody = document.getElementById('db-table-tbody');

  const dbSelectedInfoBox = document.getElementById('db-selected-info-box');
  const dbSelectedNameVal = document.getElementById('db-selected-name-val');
  const dbSendToWallBtn = document.getElementById('db-send-to-wall-btn');
  const dbSendToSlabBtn = document.getElementById('db-send-to-slab-btn');
  const dbDeleteSelectedBtn = document.getElementById('db-delete-selected-btn');

  function renderDbTable() {
    const filtered = wallDb.search(dbSearchInput.value || '');
    TableComponent.renderDbTable(dbTableTbody, filtered, selectedDbId, {
      onSelectItem: (id) => selectDbItem(id)
    });
    updateDbSelectedView();
  }

  function selectDbItem(id) {
    selectedDbId = id;
    renderDbTable();
  }

  function updateDbSelectedView() {
    const item = wallDb.getById(selectedDbId);
    if (item) {
      dbSelectedInfoBox.classList.remove('hidden');
      dbSelectedNameVal.textContent = item.name;
    } else {
      dbSelectedInfoBox.classList.add('hidden');
    }
  }

  dbSearchInput.addEventListener('input', renderDbTable);

  dbAddItemBtn.addEventListener('click', () => {
    const name = dbInputName.value.trim();
    if (!name) {
      alert('規格名・型番を入力してください。');
      return;
    }

    const newItem = wallDb.addItem({
      name: name,
      totalH: dbInputTotalH.value,
      stemH: dbInputStemH.value,
      w1: dbInputW1.value,
      w2: dbInputW2.value,
      slabT: dbInputSlabT.value
    });

    selectedDbId = newItem.id;

    dbInputName.value = '';
    dbInputTotalH.value = '';
    dbInputStemH.value = '';
    dbInputW1.value = '';
    dbInputW2.value = '';
    dbInputSlabT.value = '';

    StorageManager.saveDb(wallDb.items);
    renderDbTable();
    toast.show(`擁壁「${name}」を追加しました`);
  });

  dbDeleteSelectedBtn.addEventListener('click', () => {
    if (!selectedDbId) return;
    const item = wallDb.getById(selectedDbId);
    if (!item) return;

    if (confirm(`「${item.name}」を削除してもよろしいですか？`)) {
      wallDb.removeItem(selectedDbId);
      selectedDbId = null;
      StorageManager.saveDb(wallDb.items);
      renderDbTable();
      toast.show('削除しました');
    }
  });

  dbSendToWallBtn.addEventListener('click', () => {
    const item = wallDb.getById(selectedDbId);
    if (!item) return;

    wallH.value = item.stemH > 0 ? item.stemH.toFixed(2) : '';
    wallW1.value = item.w1 > 0 ? item.w1.toFixed(2) : '';
    wallW2.value = item.w2 > 0 ? item.w2.toFixed(2) : '';

    calculateWall();
    switchTab('tab-wall');
    toast.show(`「${item.name}」の寸法を竪壁計算に反映しました 📐`);
  });

  dbSendToSlabBtn.addEventListener('click', () => {
    const item = wallDb.getById(selectedDbId);
    if (!item) return;

    setSlabMode('dim');
    slabT.value = item.slabT > 0 ? item.slabT.toFixed(2) : '';

    calculateSlab();
    switchTab('tab-slab');
    toast.show(`「${item.name}」の厚み (${item.slabT.toFixed(2)}m) を底板計算に反映しました 🟦`);
  });

  dbCsvFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const added = wallDb.parseCsv(evt.target.result);
      if (added > 0) {
        StorageManager.saveDb(wallDb.items);
        renderDbTable();
        toast.show(`${file.name} から擁壁データを読み込みました`);
      } else {
        alert('有効な擁壁CSVデータが見つかりませんでした。\n形式: 規格名, 総高さ, 底板上高さ, 上幅, 下幅, 底板厚');
      }
    };
    reader.readAsText(file);
  });

  dbExportCsvBtn.addEventListener('click', () => {
    if (wallDb.items.length === 0) {
      alert('書き出す擁壁データがありません。');
      return;
    }

    const csvText = wallDb.exportCsv();
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const nowStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    link.setAttribute('download', `擁壁データベース_${nowStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.show('擁壁CSVを出力ダウンロードしました 📤');
  });

  function loadDbState() {
    const saved = StorageManager.loadDb();
    if (saved) {
      wallDb.setItems(saved);
    }
    renderDbTable();
  }

  loadDbState();

  // ==========================================
  // 6. ⑤ 生コン車シミュレーション
  // ==========================================
  const truckLargeCap = document.getElementById('truck-large-cap');
  const truckSmallCap = document.getElementById('truck-small-cap');
  const truckTargetVol = document.getElementById('truck-target-vol');

  const truckLargeOnlyRes = document.getElementById('truck-large-only-res');
  const truckSmallOnlyRes = document.getElementById('truck-small-only-res');

  const truckCountN = document.getElementById('truck-count-n');
  const truckTypeSelect = document.getElementById('truck-type-select');
  const truckWallH = document.getElementById('truck-wall-h');
  const truckWallL = document.getElementById('truck-wall-l');
  const truckWallW1 = document.getElementById('truck-wall-w1');
  const truckWallW2 = document.getElementById('truck-wall-w2');
  const truckImportWallBtn = document.getElementById('truck-import-wall-btn');

  const truckSupplyVolRes = document.getElementById('truck-supply-vol-res');
  const truckPossibleHeightRes = document.getElementById('truck-possible-height-res');

  // 生コン車動的ラベル更新
  const truckLargeLabel = document.getElementById('truck-large-label');
  const truckSmallLabel = document.getElementById('truck-small-label');
  const truckOptLarge = document.getElementById('truck-opt-large');
  const truckOptSmall = document.getElementById('truck-opt-small');

  function updateTruckLabels() {
    const lCap = parseFloat(truckLargeCap.value) || 4.25;
    const sCap = parseFloat(truckSmallCap.value) || 1.75;
    if (truckLargeLabel) truckLargeLabel.textContent = `大型車 (${lCap}m³) のみ:`;
    if (truckSmallLabel) truckSmallLabel.textContent = `小型車 (${sCap}m³) のみ:`;
    if (truckOptLarge) truckOptLarge.textContent = `大型 (${lCap}m³)`;
    if (truckOptSmall) truckOptSmall.textContent = `小型 (${sCap}m³)`;
  }

  // 生コン車 設定モーダル制御
  const truckSettingsBtn = document.getElementById('truck-settings-btn');
  const truckSettingsModal = document.getElementById('truck-settings-modal');
  const truckModalCloseBtn = document.getElementById('truck-modal-close-btn');
  const truckModalSaveBtn = document.getElementById('truck-modal-save-btn');
  const modalTruckLargeCap = document.getElementById('modal-truck-large-cap');
  const modalTruckSmallCap = document.getElementById('modal-truck-small-cap');

  if (truckSettingsBtn && truckSettingsModal) {
    truckSettingsBtn.addEventListener('click', () => {
      if (modalTruckLargeCap) modalTruckLargeCap.value = truckLargeCap.value;
      if (modalTruckSmallCap) modalTruckSmallCap.value = truckSmallCap.value;
      truckSettingsModal.classList.remove('hidden');
    });

    if (truckModalCloseBtn) {
      truckModalCloseBtn.addEventListener('click', () => {
        truckSettingsModal.classList.add('hidden');
      });
    }

    truckSettingsModal.addEventListener('click', (e) => {
      if (e.target === truckSettingsModal) truckSettingsModal.classList.add('hidden');
    });

    if (truckModalSaveBtn) {
      truckModalSaveBtn.addEventListener('click', () => {
        if (modalTruckLargeCap) truckLargeCap.value = modalTruckLargeCap.value;
        if (modalTruckSmallCap) truckSmallCap.value = modalTruckSmallCap.value;
        truckSettingsModal.classList.add('hidden');
        updateTruckLabels();
        calculateTruck();
        toast.show('生コン車の車両容量設定を更新しました 🚚');
      });
    }

    // プリセットボタン処理
    document.querySelectorAll('.truck-preset-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const target = e.currentTarget.dataset.target;
        const val = e.currentTarget.dataset.val;
        if (target === 'large' && modalTruckLargeCap) {
          modalTruckLargeCap.value = val;
        } else if (target === 'small' && modalTruckSmallCap) {
          modalTruckSmallCap.value = val;
        }
      });
    });
  }

  // 竪壁タブからの条件一括取得
  if (truckImportWallBtn) {
    truckImportWallBtn.addEventListener('click', () => {
      if (wallH.value) truckWallH.value = wallH.value;
      if (wallL.value) truckWallL.value = wallL.value;
      if (wallW1.value) truckWallW1.value = wallW1.value;
      if (wallW2.value) truckWallW2.value = wallW2.value;
      calculateTruck();
      toast.show('竪壁タブから設計寸法（高さ・延長・幅）を取得しました 📥');
    });
  }

  function calculateTruck() {
    updateTruckLabels();

    const res = TruckCalculator.calculate({
      largeCap: truckLargeCap.value,
      smallCap: truckSmallCap.value,
      targetVol: truckTargetVol.value,
      countN: truckCountN.value,
      truckType: truckTypeSelect.value,
      wallH: truckWallH ? truckWallH.value : 0,
      wallW1: truckWallW1 ? truckWallW1.value : 0,
      wallW2: truckWallW2 ? truckWallW2.value : 0,
      wallL: truckWallL ? truckWallL.value : 0
    });

    const targetVolNum = parseFloat(truckTargetVol.value) || 0;
    if (targetVolNum > 0) {
      truckLargeOnlyRes.textContent = res.largeRem > 0.001
        ? `${res.largeCount} 台 ＋ 待ち ${res.largeRem.toFixed(2)} m³`
        : `${res.largeCount} 台 (ピッタリ)`;

      truckSmallOnlyRes.textContent = res.smallRem > 0.001
        ? `${res.smallCount} 台 ＋ 待ち ${res.smallRem.toFixed(2)} m³`
        : `${res.smallCount} 台 (ピッタリ)`;
    } else {
      truckLargeOnlyRes.textContent = '0 台 (待ち 0.00 m³)';
      truckSmallOnlyRes.textContent = '0 台 (待ち 0.00 m³)';
    }

    truckSupplyVolRes.textContent = `${res.supplyVol.toFixed(2)} m³`;

    const h0 = parseFloat(truckWallH ? truckWallH.value : 0) || 0;
    if (res.possibleHeight > 0) {
      if (res.isFull) {
        const remText = res.remainderVol > 0 ? ` (完了・余剰 ${res.remainderVol.toFixed(2)}m³)` : ' (全高打設完了)';
        truckPossibleHeightRes.textContent = `${res.possibleHeight.toFixed(2)} m${remText}`;
      } else {
        const h0Text = h0 > 0 ? ` (設計高さ ${h0.toFixed(2)}m のうち)` : '';
        truckPossibleHeightRes.textContent = `${res.possibleHeight.toFixed(2)} m${h0Text}`;
      }
    } else {
      truckPossibleHeightRes.textContent = '0.00 m (条件数値を入力)';
    }

    saveAppState();
  }

  [
    truckLargeCap, truckSmallCap, truckTargetVol,
    truckCountN, truckTypeSelect,
    truckWallH, truckWallL, truckWallW1, truckWallW2
  ].forEach(elem => {
    if (elem) {
      elem.addEventListener('input', calculateTruck);
      elem.addEventListener('change', calculateTruck);
    }
  });

  // 生コン車タブのクリア処理
  const truckClearBtn = document.getElementById('truck-clear-btn');
  if (truckClearBtn) {
    truckClearBtn.addEventListener('click', () => {
      truckTargetVol.value = '';
      truckCountN.value = '1';
      if (truckWallH) truckWallH.value = '';
      if (truckWallL) truckWallL.value = '';
      if (truckWallW1) truckWallW1.value = '';
      if (truckWallW2) truckWallW2.value = '';
      calculateTruck();
      toast.show('生コン車の入力値をクリアしました 🧹');
    });
  }

  // アプリ全体の全入力リセット処理 (Undo対応)
  let lastAppStateBackup = null;

  function getCurrentAppStateObj() {
    return {
      wallH: wallH.value,
      wallL: wallL.value,
      wallW1: wallW1.value,
      wallW2: wallW2.value,
      slabW: slabW.value,
      slabL: slabL.value,
      slabT: slabT.value,
      slabArea: slabArea.value,
      slabT2: slabT2.value,
      truckTargetVol: truckTargetVol.value,
      truckCountN: truckCountN.value,
      truckWallH: truckWallH ? truckWallH.value : '',
      truckWallL: truckWallL ? truckWallL.value : '',
      truckWallW1: truckWallW1 ? truckWallW1.value : '',
      truckWallW2: truckWallW2 ? truckWallW2.value : ''
    };
  }

  function restoreAppStateFromObj(stateObj) {
    if (!stateObj) return;
    if (stateObj.wallH !== undefined) wallH.value = stateObj.wallH;
    if (stateObj.wallL !== undefined) wallL.value = stateObj.wallL;
    if (stateObj.wallW1 !== undefined) wallW1.value = stateObj.wallW1;
    if (stateObj.wallW2 !== undefined) wallW2.value = stateObj.wallW2;

    if (stateObj.slabW !== undefined) slabW.value = stateObj.slabW;
    if (stateObj.slabL !== undefined) slabL.value = stateObj.slabL;
    if (stateObj.slabT !== undefined) slabT.value = stateObj.slabT;
    if (stateObj.slabArea !== undefined) slabArea.value = stateObj.slabArea;
    if (stateObj.slabT2 !== undefined) slabT2.value = stateObj.slabT2;

    if (stateObj.truckTargetVol !== undefined) truckTargetVol.value = stateObj.truckTargetVol;
    if (stateObj.truckCountN !== undefined) truckCountN.value = stateObj.truckCountN;
    if (stateObj.truckWallH !== undefined && truckWallH) truckWallH.value = stateObj.truckWallH;
    if (stateObj.truckWallL !== undefined && truckWallL) truckWallL.value = stateObj.truckWallL;
    if (stateObj.truckWallW1 !== undefined && truckWallW1) truckWallW1.value = stateObj.truckWallW1;
    if (stateObj.truckWallW2 !== undefined && truckWallW2) truckWallW2.value = stateObj.truckWallW2;

    calculateWall();
    calculateSlab();
    calculateTruck();
  }

  const appResetAllBtn = document.getElementById('app-reset-all-btn');
  if (appResetAllBtn) {
    appResetAllBtn.addEventListener('click', () => {
      if (confirm('すべての入力数値データを初期化しますか？')) {
        // リセット前に現在の状態を退避
        lastAppStateBackup = getCurrentAppStateObj();

        // 竪壁
        wallH.value = '';
        wallL.value = '';
        wallW1.value = '';
        wallW2.value = '';
        calculateWall();

        // 底板
        slabW.value = '';
        slabL.value = '';
        slabT.value = '';
        slabArea.value = '';
        slabT2.value = '';
        calculateSlab();

        // 生コン車
        truckTargetVol.value = '';
        truckCountN.value = '1';
        if (truckWallH) truckWallH.value = '';
        if (truckWallL) truckWallL.value = '';
        if (truckWallW1) truckWallW1.value = '';
        if (truckWallW2) truckWallW2.value = '';
        calculateTruck();

        toast.showWithAction('入力データを初期化しました 🔄', '↩️ 元に戻す', () => {
          restoreAppStateFromObj(lastAppStateBackup);
          toast.show('初期化前の状態に復元しました ↩️');
        }, 7000);
      }
    });
  }

  // ==========================================
  // 7. LocalStorage 自動保存＆復元
  // ==========================================
  function saveAppState() {
    StorageManager.saveState({
      wallH: wallH.value,
      wallL: wallL.value,
      wallW1: wallW1.value,
      wallW2: wallW2.value,
      wallLossEnabled: wallLossToggle.checked,
      wallLossVal: wallLossVal.value,
      wallPumpEnabled: wallPumpToggle.checked,
      wallPumpVal: wallPumpVal.value,
      wallHaunchEnabled: wallHaunchToggle.checked,
      wallHaunchH: wallHaunchH.value,
      wallHaunchL: wallHaunchL.value,
      wallHaunchN: wallHaunchN.value,
      wallSlabHaunchEnabled: wallSlabHaunchToggle ? wallSlabHaunchToggle.checked : false,
      wallSlabHaunchSize: wallSlabHaunchSize ? wallSlabHaunchSize.value : '',

      slabMode: slabMode,
      slabW: slabW.value,
      slabL: slabL.value,
      slabT: slabT.value,
      slabArea: slabArea.value,
      slabT2: slabT2.value,
      slabLossEnabled: slabLossToggle.checked,
      slabLossVal: slabLossVal.value,
      slabPumpEnabled: slabPumpToggle.checked,
      slabPumpVal: slabPumpVal.value,

      truckLargeCap: truckLargeCap.value,
      truckSmallCap: truckSmallCap.value,
      truckTargetVol: truckTargetVol.value,
      truckCountN: truckCountN.value,
      truckTypeSelect: truckTypeSelect.value,
      truckWallH: truckWallH ? truckWallH.value : '',
      truckWallL: truckWallL ? truckWallL.value : '',
      truckWallW1: truckWallW1 ? truckWallW1.value : '',
      truckWallW2: truckWallW2 ? truckWallW2.value : ''
    });
  }

  function loadAppState() {
    const state = StorageManager.loadState();
    if (!state) return;

    if (state.wallH !== undefined) wallH.value = state.wallH;
    if (state.wallL !== undefined) wallL.value = state.wallL;
    if (state.wallW1 !== undefined) wallW1.value = state.wallW1;
    if (state.wallW2 !== undefined) wallW2.value = state.wallW2;

    if (state.wallLossEnabled !== undefined) {
      wallLossToggle.checked = Boolean(state.wallLossEnabled);
      wallLossInputs.classList.toggle('hidden', !wallLossToggle.checked);
    }
    if (state.wallLossVal !== undefined) wallLossVal.value = state.wallLossVal;

    if (state.wallPumpEnabled !== undefined) {
      wallPumpToggle.checked = Boolean(state.wallPumpEnabled);
      wallPumpInputs.classList.toggle('hidden', !wallPumpToggle.checked);
    }
    if (state.wallPumpVal !== undefined) wallPumpVal.value = state.wallPumpVal;

    if (state.wallHaunchEnabled !== undefined) {
      wallHaunchToggle.checked = Boolean(state.wallHaunchEnabled);
      wallHaunchInputs.classList.toggle('hidden', !wallHaunchToggle.checked);
    }
    if (state.wallHaunchH !== undefined) wallHaunchH.value = state.wallHaunchH;
    if (state.wallHaunchL !== undefined) wallHaunchL.value = state.wallHaunchL;
    if (state.wallHaunchN !== undefined) wallHaunchN.value = state.wallHaunchN;

    if (state.wallSlabHaunchEnabled !== undefined && wallSlabHaunchToggle) {
      wallSlabHaunchToggle.checked = Boolean(state.wallSlabHaunchEnabled);
      if (wallSlabHaunchInputs) wallSlabHaunchInputs.classList.toggle('hidden', !wallSlabHaunchToggle.checked);
    }
    if (state.wallSlabHaunchSize !== undefined && wallSlabHaunchSize) {
      wallSlabHaunchSize.value = state.wallSlabHaunchSize;
    } else if (state.wallSlabHaunchH !== undefined && wallSlabHaunchSize) {
      wallSlabHaunchSize.value = state.wallSlabHaunchH;
    }

    if (state.slabMode) setSlabMode(state.slabMode);
    if (state.slabW !== undefined) slabW.value = state.slabW;
    if (state.slabL !== undefined) slabL.value = state.slabL;
    if (state.slabT !== undefined) slabT.value = state.slabT;
    if (state.slabArea !== undefined) slabArea.value = state.slabArea;
    if (state.slabT2 !== undefined) slabT2.value = state.slabT2;

    if (state.slabLossEnabled !== undefined) {
      slabLossToggle.checked = Boolean(state.slabLossEnabled);
      slabLossInputs.classList.toggle('hidden', !slabLossToggle.checked);
    }
    if (state.slabLossVal !== undefined) slabLossVal.value = state.slabLossVal;

    if (state.slabPumpEnabled !== undefined) {
      slabPumpToggle.checked = Boolean(state.slabPumpEnabled);
      slabPumpInputs.classList.toggle('hidden', !slabPumpToggle.checked);
    }
    if (state.slabPumpVal !== undefined) slabPumpVal.value = state.slabPumpVal;

    if (state.truckLargeCap) truckLargeCap.value = state.truckLargeCap;
    if (state.truckSmallCap) truckSmallCap.value = state.truckSmallCap;
    if (state.truckTargetVol) truckTargetVol.value = state.truckTargetVol;
    if (state.truckCountN) truckCountN.value = state.truckCountN;
    if (state.truckTypeSelect) truckTypeSelect.value = state.truckTypeSelect;

    if (state.truckWallH !== undefined && truckWallH) truckWallH.value = state.truckWallH;
    if (state.truckWallL !== undefined && truckWallL) truckWallL.value = state.truckWallL;
    if (state.truckWallW1 !== undefined && truckWallW1) truckWallW1.value = state.truckWallW1;
    if (state.truckWallW2 !== undefined && truckWallW2) truckWallW2.value = state.truckWallW2;

    calculateWall();
    calculateSlab();
    calculateTruck();
  }

  loadAppState();
});
