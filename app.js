/**
 * コンクリート打設量計算支援アプリ
 * アプリケーションメインロジック (app.js - 図面タップ確実化＆リスト完全同期完全版)
 */

document.addEventListener('DOMContentLoaded', () => {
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
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // ==========================================
  // 2. トースト通知ヘルパー
  // ==========================================
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2500);
  }

  // ==========================================
  // 3. ① 竪壁（たてかべ）体積計算ロジック
  // ==========================================
  const wallH = document.getElementById('wall-height');
  const wallL = document.getElementById('wall-length');
  const wallW1 = document.getElementById('wall-w1');
  const wallW2 = document.getElementById('wall-w2');
  const wallLoss = document.getElementById('wall-loss');

  const wallAreaRes = document.getElementById('wall-area-res');
  const wallVolNetRes = document.getElementById('wall-vol-net-res');
  const wallVolGrossRes = document.getElementById('wall-vol-gross-res');

  function calculateWall() {
    const h = parseFloat(wallH.value) || 0;
    const l = parseFloat(wallL.value) || 0;
    const w1 = parseFloat(wallW1.value) || 0;
    const w2 = parseFloat(wallW2.value) || 0;
    const loss = parseFloat(wallLoss.value) || 0;

    const area = ((w1 + w2) / 2) * h;
    const volNet = area * l;
    const volGross = volNet * (1 + loss / 100);

    wallAreaRes.textContent = `${area.toFixed(2)} m²`;
    wallVolNetRes.textContent = `${volNet.toFixed(2)} m³`;
    wallVolGrossRes.textContent = `${volGross.toFixed(2)} m³`;

    saveState();
  }

  [wallH, wallL, wallW1, wallW2, wallLoss].forEach(input => {
    input.addEventListener('input', calculateWall);
  });

  document.getElementById('wall-clear-btn').addEventListener('click', () => {
    wallH.value = '';
    wallL.value = '';
    wallW1.value = '';
    wallW2.value = '';
    wallLoss.value = '5.0';
    calculateWall();
  });

  document.getElementById('send-wall-to-truck-btn').addEventListener('click', () => {
    const h = parseFloat(wallH.value) || 0;
    const w1 = parseFloat(wallW1.value) || 0;
    const w2 = parseFloat(wallW2.value) || 0;
    const area = ((w1 + w2) / 2) * h;
    const l = parseFloat(wallL.value) || 0;
    const loss = parseFloat(wallLoss.value) || 0;
    const volGross = (area * l) * (1 + loss / 100);

    document.getElementById('truck-target-vol').value = volGross > 0 ? volGross.toFixed(2) : '';
    document.getElementById('truck-wall-area-ref').value = area > 0 ? area.toFixed(2) : '';

    calculateTruck();
    switchTab('tab-truck');
    showToast('竪壁のデータを生コン車計算に送りました 🚚');
  });


  // ==========================================
  // 4. ② 底板（そこいた）体積計算ロジック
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

  const slabLoss = document.getElementById('slab-loss');
  const slabVolNetRes = document.getElementById('slab-vol-net-res');
  const slabVolGrossRes = document.getElementById('slab-vol-gross-res');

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
    const loss = parseFloat(slabLoss.value) || 0;
    let volNet = 0;

    if (slabMode === 'dim') {
      const w = parseFloat(slabW.value) || 0;
      const l = parseFloat(slabL.value) || 0;
      const t = parseFloat(slabT.value) || 0;
      volNet = w * l * t;
    } else {
      const a = parseFloat(slabArea.value) || 0;
      const t = parseFloat(slabT2.value) || 0;
      volNet = a * t;
    }

    const volGross = volNet * (1 + loss / 100);

    slabVolNetRes.textContent = `${volNet.toFixed(2)} m³`;
    slabVolGrossRes.textContent = `${volGross.toFixed(2)} m³`;

    saveState();
  }

  [slabW, slabL, slabT, slabArea, slabT2, slabLoss].forEach(input => {
    input.addEventListener('input', calculateSlab);
  });

  document.getElementById('slab-clear-btn').addEventListener('click', () => {
    slabW.value = '';
    slabL.value = '';
    slabT.value = '';
    slabArea.value = '';
    slabT2.value = '';
    slabLoss.value = '5.0';
    calculateSlab();
  });

  document.getElementById('send-slab-to-truck-btn').addEventListener('click', () => {
    let volNet = 0;
    const loss = parseFloat(slabLoss.value) || 0;
    if (slabMode === 'dim') {
      const w = parseFloat(slabW.value) || 0;
      const l = parseFloat(slabL.value) || 0;
      const t = parseFloat(slabT.value) || 0;
      volNet = w * l * t;
    } else {
      const a = parseFloat(slabArea.value) || 0;
      const t = parseFloat(slabT2.value) || 0;
      volNet = a * t;
    }
    const volGross = volNet * (1 + loss / 100);

    document.getElementById('truck-target-vol').value = volGross > 0 ? volGross.toFixed(2) : '';
    calculateTruck();
    switchTab('tab-truck');
    showToast('底板のデータを生コン車計算に送りました 🚚');
  });


  // ==========================================
  // 5. ③ 座標CSV解析 ＆ 完全高精度連動Canvas
  // ==========================================
  let csvPoints = [];
  let selectedPointIndices = [];
  let csvCalcMode = 'length';
  let currentPolygonPoints = [];
  let isAutoSortClockwise = true;

  let canvasZoom = 1.0;
  let panX = 0;
  let panY = 0;
  let isDragging = false;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let dragStartX = 0;
  let dragStartY = 0;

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
  const swapXyBtn = document.getElementById('swap-xy-btn');
  const deleteSelectedPointsBtn = document.getElementById('delete-selected-points-btn');

  const zoomInBtn = document.getElementById('zoom-in-btn');
  const zoomOutBtn = document.getElementById('zoom-out-btn');
  const zoomResetBtn = document.getElementById('zoom-reset-btn');

  const canvas = document.getElementById('csv-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  zoomInBtn.addEventListener('click', () => {
    canvasZoom = Math.min(canvasZoom * 2.0, 500.0);
    renderCsvCanvas();
  });

  zoomOutBtn.addEventListener('click', () => {
    canvasZoom = Math.max(canvasZoom / 2.0, 0.1);
    renderCsvCanvas();
  });

  zoomResetBtn.addEventListener('click', () => {
    canvasZoom = 1.0;
    panX = 0;
    panY = 0;
    renderCsvCanvas();
  });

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

  // 時計回り自動整列トグルボタン
  autoSortClockwiseBtn.addEventListener('click', () => {
    isAutoSortClockwise = !isAutoSortClockwise;
    if (isAutoSortClockwise) {
      autoSortClockwiseBtn.textContent = '自動整列: ON 🔄';
      autoSortClockwiseBtn.classList.add('btn-primary', 'active');
      autoSortClockwiseBtn.classList.remove('btn-outline');
      showToast('時計回り自動整列を ON にしました 🔄');
    } else {
      autoSortClockwiseBtn.textContent = '自動整列: OFF 🔄';
      autoSortClockwiseBtn.classList.remove('btn-primary', 'active');
      autoSortClockwiseBtn.classList.add('btn-outline');
      showToast('自動整列を OFF にしました (手動選択順)');
    }
    updateCsvCalculation();
    renderCsvTable();
  });

  // X ⇄ Y 座標反転ボタン
  if (swapXyBtn) {
    swapXyBtn.addEventListener('click', () => {
      if (csvPoints.length === 0) {
        alert('反転する座標データがありません。');
        return;
      }
      csvPoints.forEach(p => {
        const temp = p.x;
        p.x = p.y;
        p.y = temp;
      });
      updateCsvCalculation();
      renderCsvTable();
      showToast('X座標とY座標を反転・入れ替えました 🔀');
    });
  }

  function doClockwiseSort() {
    if (selectedPointIndices.length < 3) return;

    let sumX = 0, sumY = 0;
    selectedPointIndices.forEach(idx => {
      sumX += csvPoints[idx].x;
      sumY += csvPoints[idx].y;
    });
    const cx = sumX / selectedPointIndices.length;
    const cy = sumY / selectedPointIndices.length;

    selectedPointIndices.sort((aIdx, bIdx) => {
      const pA = csvPoints[aIdx];
      const pB = csvPoints[bIdx];
      
      const dxA = pA.y - cy;
      const dyA = -(pA.x - cx);

      const dxB = pB.y - cy;
      const dyB = -(pB.x - cx);

      return Math.atan2(dyA, dxA) - Math.atan2(dyB, dxB);
    });
  }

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
      showToast(`${file.name} を読み込みました`);
    };
    reader.readAsText(file);
  }

  // 柔軟な区切り文字・見出し自動判別ロジック
  function processCsvText(text) {
    const lines = text.split(/\r\n|\n|\r/);
    csvPoints = [];
    selectedPointIndices = [];
    canvasZoom = 1.0;
    panX = 0;
    panY = 0;

    let pointCount = 0;

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // カンマ(,), タブ(\t), セミコロン(;), または複数の連続スペースで分割
      const cols = trimmed.split(/[\t,;]+|\s{2,}/).map(c => c.trim()).filter(c => c !== '');
      if (cols.length === 0) return;

      // 見出し（ヘッダー）判定:
      // もし数値カラムが1個以下の場合（例: "点名", "X", "Y" など）は無視
      const numericCols = cols.map(c => parseFloat(c)).filter(v => !isNaN(v));
      if (numericCols.length < 2) {
        return; // ヘッダー行やタイトル行として無視
      }

      // パターン1: 1列目が文字列（非数値）の場合 (例: "P-1", 10.5, 20.3)
      if (isNaN(parseFloat(cols[0]))) {
        const ptName = cols[0];
        const numVals = [];
        cols.forEach((col, idx) => {
          if (idx > 0 && !isNaN(parseFloat(col))) {
            numVals.push(parseFloat(col));
          }
        });
        if (numVals.length >= 2) {
          pointCount++;
          csvPoints.push({
            name: ptName,
            x: numVals[0],
            y: numVals[1]
          });
        }
      } 
      // パターン2: 1列目から数値の場合 (例: 10.5, 20.3)
      else {
        pointCount++;
        csvPoints.push({
          name: `P${pointCount}`,
          x: numericCols[0],
          y: numericCols[1]
        });
      }
    });

    if (csvPoints.length === 0) {
      alert('有効な座標データが見つかりませんでした。\n対応形式: カンマ/タブ/スペース区切りの点名・X・Yデータ');
      return;
    }

    csvContentContainer.classList.remove('hidden');
    renderCsvTable();
    updateCsvCalculation();
  }

  // 100%確実に状態同期させるデータ駆動型テーブル描画 (スクロール＆発光アニメーション同期機能付き)
  function renderCsvTable(targetIdx = -1, source = '') {
    csvPointsTbody.innerHTML = '';
    csvPoints.forEach((pt, idx) => {
      const tr = document.createElement('tr');
      tr.dataset.idx = idx;
      const isSelected = selectedPointIndices.includes(idx);
      if (isSelected) tr.classList.add('selected');

      const tdCheck = document.createElement('td');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = isSelected;
      checkbox.dataset.idx = idx;

      checkbox.addEventListener('change', (e) => {
        e.stopPropagation();
        togglePointSelection(idx, 'checkbox');
      });

      tdCheck.appendChild(checkbox);

      const tdName = document.createElement('td');
      tdName.innerHTML = `<strong>${pt.name}</strong>`;

      const tdX = document.createElement('td');
      tdX.textContent = pt.x.toFixed(3);

      const tdY = document.createElement('td');
      tdY.textContent = pt.y.toFixed(3);

      tr.appendChild(tdCheck);
      tr.appendChild(tdName);
      tr.appendChild(tdX);
      tr.appendChild(tdY);

      tr.addEventListener('click', (e) => {
        if (e.target.tagName === 'INPUT') return;
        togglePointSelection(idx, 'row');
      });

      csvPointsTbody.appendChild(tr);

      // キャンバスからのタップ選択時、テーブルの対応行へ移動し一瞬ハイライト
      if (source === 'canvas' && idx === targetIdx) {
        requestAnimationFrame(() => {
          tr.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          tr.classList.add('flash-active');
        });
      }
    });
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
      csvPoints = csvPoints.filter((_, idx) => !selectedPointIndices.includes(idx));
      selectedPointIndices = [];

      updateCsvCalculation();
      renderCsvTable();
      showToast('選択した座標点を削除しました 🗑️');
    }
  });

  function getPolygonArea(pts) {
    let sum = 0;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      sum += (p1.x * p2.y) - (p2.x * p1.y);
    }
    return Math.abs(sum) / 2;
  }

  function updateCsvCalculation() {
    csvSelectedCount.textContent = `${selectedPointIndices.length} 点`;
    let resultValue = 0;
    currentPolygonPoints = [];

    if (csvCalcMode === 'length') {
      csvCalcTypeLabel.textContent = '総延長 (折れ線):';
      for (let i = 0; i < selectedPointIndices.length - 1; i++) {
        const p1 = csvPoints[selectedPointIndices[i]];
        const p2 = csvPoints[selectedPointIndices[i + 1]];
        resultValue += Math.hypot(p2.x - p1.x, p2.y - p1.y);
      }
      csvCalcResultVal.textContent = `${resultValue.toFixed(3)} m`;
    } else {
      if (isAutoSortClockwise && selectedPointIndices.length >= 3) {
        doClockwiseSort();
      }

      csvCalcTypeLabel.textContent = isAutoSortClockwise 
        ? `${selectedPointIndices.length}角形の面積 (自動整列):` 
        : `${selectedPointIndices.length}角形の面積 (選択順):`;

      if (selectedPointIndices.length >= 3) {
        currentPolygonPoints = selectedPointIndices.map(idx => csvPoints[idx]);
        resultValue = getPolygonArea(currentPolygonPoints);
        csvCalcResultVal.textContent = `${resultValue.toFixed(3)} m²`;
      } else {
        csvCalcResultVal.textContent = '0.000 m² (3点以上選択)';
      }
    }

    renderCsvCanvas();
  }

  // 測量系座標（X: 画面縦・上向き, Y: 画面横・右向き）対応描画
  function renderCsvCanvas() {
    if (!ctx || csvPoints.length === 0) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    csvPoints.forEach(p => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });

    const padding = 40;
    const rangeX = (maxX - minX) || 1;
    const rangeY = (maxY - minY) || 1;
    
    const baseScale = Math.min((w - padding * 2) / rangeY, (h - padding * 2) / rangeX);
    const scale = baseScale * canvasZoom;

    const offsetX = ((w - rangeY * scale) / 2) + panX;
    const offsetY = ((h - rangeX * scale) / 2) + panY;

    function toCanvasX(csvY) { return offsetX + (csvY - minY) * scale; }
    function toCanvasY(csvX) { return h - (offsetY + (csvX - minX) * scale); }

    // 折れ線・n角形描画
    if (csvCalcMode === 'length' && selectedPointIndices.length > 1) {
      ctx.beginPath();
      const startPt = csvPoints[selectedPointIndices[0]];
      ctx.moveTo(toCanvasX(startPt.y), toCanvasY(startPt.x));
      for (let i = 1; i < selectedPointIndices.length; i++) {
        const pt = csvPoints[selectedPointIndices[i]];
        ctx.lineTo(toCanvasX(pt.y), toCanvasY(pt.x));
      }
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (csvCalcMode === 'area' && currentPolygonPoints.length >= 3) {
      ctx.beginPath();
      ctx.moveTo(toCanvasX(currentPolygonPoints[0].y), toCanvasY(currentPolygonPoints[0].x));
      for (let i = 1; i < currentPolygonPoints.length; i++) {
        ctx.lineTo(toCanvasX(currentPolygonPoints[i].y), toCanvasY(currentPolygonPoints[i].x));
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.fill();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // 点・ラベル描画
    csvPoints.forEach((p, idx) => {
      const cx = toCanvasX(p.y);
      const cy = toCanvasY(p.x);
      const isSelected = selectedPointIndices.includes(idx);

      ctx.beginPath();
      ctx.arc(cx, cy, isSelected ? 8 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? (csvCalcMode === 'area' ? '#10b981' : '#3b82f6') : '#64748b';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.stroke();

      ctx.fillStyle = isSelected ? '#f8fafc' : '#94a3b8';
      ctx.font = isSelected ? 'bold 12px sans-serif' : '10px sans-serif';
      ctx.fillText(p.name, cx + 10, cy + 4);
    });

    // 測量系座標軸インジケーターガイド（X: 上方向 ↑ / Y: 右方向 →）
    const axisOriginX = 35;
    const axisOriginY = h - 25;
    const axisLen = 22;

    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.font = 'bold 11px sans-serif';

    // X軸 (上方向 ↑)
    ctx.beginPath();
    ctx.moveTo(axisOriginX, axisOriginY);
    ctx.lineTo(axisOriginX, axisOriginY - axisLen);
    ctx.lineTo(axisOriginX - 3, axisOriginY - axisLen + 4);
    ctx.moveTo(axisOriginX, axisOriginY - axisLen);
    ctx.lineTo(axisOriginX + 3, axisOriginY - axisLen + 4);
    ctx.stroke();
    ctx.fillText('X ↑', axisOriginX - 9, axisOriginY - axisLen - 4);

    // Y軸 (右方向 →)
    ctx.beginPath();
    ctx.moveTo(axisOriginX, axisOriginY);
    ctx.lineTo(axisOriginX + axisLen, axisOriginY);
    ctx.lineTo(axisOriginX + axisLen - 4, axisOriginY - 3);
    ctx.moveTo(axisOriginX + axisLen);
    ctx.lineTo(axisOriginX + axisLen - 4, axisOriginY + 3);
    ctx.stroke();
    ctx.fillText('Y →', axisOriginX + axisLen + 4, axisOriginY + 4);

    ctx.restore();
  }

  // 100%確実にタップとパン移動を分離するポインターイベント処理
  if (canvas) {
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (csvPoints.length === 0) return;

      const rect = canvas.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;

      const w = rect.width;
      const h = rect.height;

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      csvPoints.forEach(p => {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      });

      const padding = 40;
      const rangeX = (maxX - minX) || 1;
      const rangeY = (maxY - minY) || 1;
      const baseScale = Math.min((w - padding * 2) / rangeY, (h - padding * 2) / rangeX);

      const oldZoom = canvasZoom;
      const zoomFactor = e.deltaY < 0 ? 1.35 : 0.65;
      const newZoom = Math.min(Math.max(oldZoom * zoomFactor, 0.1), 500.0);

      if (newZoom === oldZoom) return;

      const scaleOld = baseScale * oldZoom;
      const scaleNew = baseScale * newZoom;

      const offsetXOld = ((w - rangeY * scaleOld) / 2) + panX;
      const offsetYOld = ((h - rangeX * scaleOld) / 2) + panY;

      const offsetXNew = pointerX - (pointerX - offsetXOld) * (scaleNew / scaleOld);
      const offsetYNew = (h - pointerY) - ((h - pointerY) - offsetYOld) * (scaleNew / scaleOld);

      canvasZoom = newZoom;
      panX = offsetXNew - ((w - rangeY * scaleNew) / 2);
      panY = offsetYNew - ((h - rangeX * scaleNew) / 2);

      renderCsvCanvas();
    }, { passive: false });

    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      panX += dx;
      panY -= dy;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      renderCsvCanvas();
    });

    canvas.addEventListener('pointerup', (e) => {
      if (!isDragging) return;
      isDragging = false;
      canvas.releasePointerCapture(e.pointerId);

      // 総移動距離を計算 (12ピクセル未満であればドラッグではなくタップ操作として扱う)
      const totalMoveDist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);

      if (totalMoveDist < 12 && csvPoints.length > 0) {
        const rect = canvas.getBoundingClientRect();
        const touchX = e.clientX - rect.left;
        const touchY = e.clientY - rect.top;

        const w = rect.width;
        const h = rect.height;

        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        csvPoints.forEach(p => {
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        });

        const padding = 40;
        const rangeX = (maxX - minX) || 1;
        const rangeY = (maxY - minY) || 1;
        const baseScale = Math.min((w - padding * 2) / rangeY, (h - padding * 2) / rangeX);
        const scale = baseScale * canvasZoom;

        const offsetX = ((w - rangeY * scale) / 2) + panX;
        const offsetY = ((h - rangeX * scale) / 2) + panY;

        function toCanvasX(csvY) { return offsetX + (csvY - minY) * scale; }
        function toCanvasY(csvX) { return h - (offsetY + (csvX - minX) * scale); }

        let closestIdx = -1;
        let minDistance = 35; // 35pxまでの余裕を持たせた当たり判定

        csvPoints.forEach((p, idx) => {
          const cx = toCanvasX(p.y);
          const cy = toCanvasY(p.x);
          const dist = Math.hypot(touchX - cx, touchY - cy);
          if (dist < minDistance) {
            minDistance = dist;
            closestIdx = idx;
          }
        });

        if (closestIdx !== -1) {
          togglePointSelection(closestIdx, 'canvas');
        }
      }
    });
  }

  reflectToWallBtn.addEventListener('click', () => {
    let val = parseFloat(csvCalcResultVal.textContent);
    if (!isNaN(val) && val > 0) {
      wallL.value = val.toFixed(3);
      calculateWall();
      switchTab('tab-wall');
      showToast(`竪壁の延長に ${val.toFixed(3)}m を反映しました`);
    } else {
      alert('有効な数値が選択されていません。');
    }
  });

  reflectToSlabBtn.addEventListener('click', () => {
    let val = parseFloat(csvCalcResultVal.textContent);
    if (!isNaN(val) && val > 0) {
      setSlabMode('dim');
      slabL.value = val.toFixed(3);
      calculateSlab();
      switchTab('tab-slab');
      showToast(`底板の延長に ${val.toFixed(3)}m を反映しました`);
    } else {
      alert('有効な数値が選択されていません。');
    }
  });

  reflectToSlabAreaBtn.addEventListener('click', () => {
    let val = parseFloat(csvCalcResultVal.textContent);
    if (!isNaN(val) && val > 0) {
      setSlabMode('area');
      slabArea.value = val.toFixed(3);
      calculateSlab();
      switchTab('tab-slab');
      showToast(`底板の面積に ${val.toFixed(3)}m² を反映しました`);
    } else {
      alert('有効な数値が選択されていません。');
    }
  });


  // ==========================================
  // 6. ④ 擁壁DB
  // ==========================================
  const defaultWallData = [
    { id: 1, name: 'H2.0', totalH: 2.00, stemH: 1.80, w1: 0.20, w2: 0.20, slabT: 0.20 },
    { id: 2, name: 'H2.2', totalH: 2.20, stemH: 2.00, w1: 0.20, w2: 0.25, slabT: 0.20 },
    { id: 3, name: 'H2.4', totalH: 2.40, stemH: 2.15, w1: 0.20, w2: 0.25, slabT: 0.25 },
    { id: 4, name: 'H2.7', totalH: 2.70, stemH: 2.40, w1: 0.20, w2: 0.20, slabT: 0.30 },
    { id: 5, name: 'H2.9', totalH: 2.90, stemH: 2.60, w1: 0.20, w2: 0.30, slabT: 0.30 },
    { id: 6, name: 'H3.1', totalH: 3.10, stemH: 2.80, w1: 0.20, w2: 0.32, slabT: 0.30 },
    { id: 7, name: 'H3.4', totalH: 3.40, stemH: 3.10, w1: 0.20, w2: 0.30, slabT: 0.30 },
    { id: 8, name: 'H3.6', totalH: 3.60, stemH: 3.30, w1: 0.20, w2: 0.30, slabT: 0.30 },
    { id: 9, name: 'H3.7', totalH: 3.70, stemH: 3.40, w1: 0.20, w2: 0.30, slabT: 0.30 },
    { id: 10, name: 'H3.8', totalH: 3.80, stemH: 3.45, w1: 0.20, w2: 0.35, slabT: 0.35 },
    { id: 11, name: 'H4.0', totalH: 4.00, stemH: 3.60, w1: 0.20, w2: 0.40, slabT: 0.40 },
    { id: 12, name: 'H4.4', totalH: 4.40, stemH: 4.00, w1: 0.20, w2: 0.40, slabT: 0.40 },
    { id: 13, name: 'H4.7', totalH: 4.70, stemH: 4.30, w1: 0.20, w2: 0.40, slabT: 0.40 },
    { id: 14, name: 'H5.0', totalH: 5.00, stemH: 4.55, w1: 0.20, w2: 0.40, slabT: 0.45 },
    { id: 15, name: 'H5.5', totalH: 5.50, stemH: 5.00, w1: 0.20, w2: 0.50, slabT: 0.50 },
    { id: 16, name: 'H6.2', totalH: 6.20, stemH: 5.60, w1: 0.25, w2: 0.40, slabT: 0.60 },
    { id: 17, name: 'H6.6', totalH: 6.60, stemH: 6.00, w1: 0.25, w2: 0.40, slabT: 0.60 },
    { id: 18, name: 'H6.9', totalH: 6.90, stemH: 6.20, w1: 0.25, w2: 0.40, slabT: 0.70 }
  ];

  let wallDatabase = [...defaultWallData];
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
    const query = (dbSearchInput.value || '').trim().toLowerCase();
    dbTableTbody.innerHTML = '';

    const filtered = wallDatabase.filter(item => item.name.toLowerCase().includes(query));

    filtered.forEach(item => {
      const tr = document.createElement('tr');
      const isSelected = item.id === selectedDbId;
      if (isSelected) tr.classList.add('selected');

      tr.innerHTML = `
        <td><input type="radio" name="db-selected" ${isSelected ? 'checked' : ''} data-id="${item.id}"></td>
        <td><strong>${item.name}</strong></td>
        <td>${item.stemH.toFixed(2)}</td>
        <td>${item.w1.toFixed(2)}</td>
        <td>${item.w2.toFixed(2)}</td>
        <td>${item.slabT.toFixed(2)}</td>
      `;

      tr.addEventListener('click', (e) => {
        if (e.target.tagName !== 'INPUT') {
          selectDbItem(item.id);
        }
      });

      const radio = tr.querySelector('input[type="radio"]');
      radio.addEventListener('change', () => {
        selectDbItem(item.id);
      });

      dbTableTbody.appendChild(tr);
    });

    updateDbSelectedView();
  }

  function selectDbItem(id) {
    selectedDbId = id;
    renderDbTable();
  }

  function updateDbSelectedView() {
    const item = wallDatabase.find(i => i.id === selectedDbId);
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
    const totalH = parseFloat(dbInputTotalH.value) || 0;
    const stemH = parseFloat(dbInputStemH.value) || 0;
    const w1 = parseFloat(dbInputW1.value) || 0;
    const w2 = parseFloat(dbInputW2.value) || 0;
    const slabT = parseFloat(dbInputSlabT.value) || 0;

    const newItem = {
      id: Date.now(),
      name,
      totalH,
      stemH,
      w1,
      w2,
      slabT
    };

    wallDatabase.push(newItem);
    selectedDbId = newItem.id;

    dbInputName.value = '';
    dbInputTotalH.value = '';
    dbInputStemH.value = '';
    dbInputW1.value = '';
    dbInputW2.value = '';
    dbInputSlabT.value = '';

    saveDbState();
    renderDbTable();
    showToast(`擁壁「${name}」を追加しました`);
  });

  dbDeleteSelectedBtn.addEventListener('click', () => {
    if (!selectedDbId) return;
    const item = wallDatabase.find(i => i.id === selectedDbId);
    if (!item) return;

    if (confirm(`「${item.name}」を削除してもよろしいですか？`)) {
      wallDatabase = wallDatabase.filter(i => i.id !== selectedDbId);
      selectedDbId = null;
      saveDbState();
      renderDbTable();
      showToast('削除しました');
    }
  });

  dbSendToWallBtn.addEventListener('click', () => {
    const item = wallDatabase.find(i => i.id === selectedDbId);
    if (!item) return;

    wallH.value = item.stemH > 0 ? item.stemH.toFixed(2) : '';
    wallW1.value = item.w1 > 0 ? item.w1.toFixed(2) : '';
    wallW2.value = item.w2 > 0 ? item.w2.toFixed(2) : '';

    calculateWall();
    switchTab('tab-wall');
    showToast(`「${item.name}」の寸法を竪壁計算に反映しました 📐`);
  });

  dbSendToSlabBtn.addEventListener('click', () => {
    const item = wallDatabase.find(i => i.id === selectedDbId);
    if (!item) return;

    setSlabMode('dim');
    slabT.value = item.slabT > 0 ? item.slabT.toFixed(2) : '';

    calculateSlab();
    switchTab('tab-slab');
    showToast(`「${item.name}」の厚み (${item.slabT.toFixed(2)}m) を底板計算に反映しました 🟦`);
  });

  dbCsvFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      parseDbCsvText(evt.target.result);
      showToast(`${file.name} から擁壁データを読み込みました`);
    };
    reader.readAsText(file);
  });

  function parseDbCsvText(text) {
    const lines = text.split(/\r\n|\n|\r/);
    let addedCount = 0;

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const cols = trimmed.split(',').map(c => c.trim());
      if (cols.length >= 6) {
        const totalH = parseFloat(cols[1]);
        const stemH = parseFloat(cols[2]);
        const w1 = parseFloat(cols[3]);
        const w2 = parseFloat(cols[4]);
        const slabT = parseFloat(cols[5]);

        if (!isNaN(stemH) && !isNaN(w1)) {
          wallDatabase.push({
            id: Date.now() + idx,
            name: cols[0] || `擁壁規格_${idx}`,
            totalH: isNaN(totalH) ? stemH : totalH,
            stemH: stemH,
            w1: w1,
            w2: isNaN(w2) ? w1 : w2,
            slabT: isNaN(slabT) ? 0.20 : slabT
          });
          addedCount++;
        }
      }
    });

    if (addedCount > 0) {
      saveDbState();
      renderDbTable();
    } else {
      alert('有効な擁壁CSVデータが見つかりませんでした。\n形式: 規格名, 総高さ, 底板上高さ, 上幅, 下幅, 底板厚');
    }
  }

  dbExportCsvBtn.addEventListener('click', () => {
    if (wallDatabase.length === 0) {
      alert('書き出す擁壁データがありません。');
      return;
    }

    let csvText = '規格名,総高さ(m),底板上からの高さ(m),上幅(m),下幅(m),底板厚(m)\n';
    wallDatabase.forEach(item => {
      csvText += `"${item.name}",${item.totalH.toFixed(2)},${item.stemH.toFixed(2)},${item.w1.toFixed(2)},${item.w2.toFixed(2)},${item.slabT.toFixed(2)}\n`;
    });

    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const nowStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    link.setAttribute('download', `擁壁データベース_${nowStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('擁壁CSVを出力ダウンロードしました 📤');
  });

  function saveDbState() {
    localStorage.setItem('pour_calc_wall_db_v3.5', JSON.stringify(wallDatabase));
  }

  function loadDbState() {
    const saved = localStorage.getItem('pour_calc_wall_db_v3.5');
    if (saved) {
      try {
        wallDatabase = JSON.parse(saved);
      } catch (e) {
        console.error('DB Load Error', e);
        wallDatabase = [...defaultWallData];
      }
    } else {
      wallDatabase = [...defaultWallData];
    }
    renderDbTable();
  }

  loadDbState();


  // ==========================================
  // 7. ⑤ 生コン車シミュレーションロジック
  // ==========================================
  const truckLargeCap = document.getElementById('truck-large-cap');
  const truckSmallCap = document.getElementById('truck-small-cap');
  const truckTargetVol = document.getElementById('truck-target-vol');

  const truckLargeOnlyRes = document.getElementById('truck-large-only-res');
  const truckSmallOnlyRes = document.getElementById('truck-small-only-res');

  const truckCountN = document.getElementById('truck-count-n');
  const truckTypeSelect = document.getElementById('truck-type-select');
  const truckWallAreaRef = document.getElementById('truck-wall-area-ref');

  const truckSupplyVolRes = document.getElementById('truck-supply-vol-res');
  const truckPossibleLengthRes = document.getElementById('truck-possible-length-res');

  function calculateTruck() {
    const largeCap = parseFloat(truckLargeCap.value) || 4.25;
    const smallCap = parseFloat(truckSmallCap.value) || 1.75;
    const targetVol = parseFloat(truckTargetVol.value) || 0;

    if (targetVol > 0) {
      const largeFloor = Math.floor(targetVol / largeCap);
      const largeRem = targetVol - (largeFloor * largeCap);
      if (largeRem > 0.001) {
        truckLargeOnlyRes.textContent = `${largeFloor} 台 ＋ 待ち ${largeRem.toFixed(2)} m³`;
      } else {
        truckLargeOnlyRes.textContent = `${largeFloor} 台 (ピッタリ)`;
      }

      const smallFloor = Math.floor(targetVol / smallCap);
      const smallRem = targetVol - (smallFloor * smallCap);
      if (smallRem > 0.001) {
        truckSmallOnlyRes.textContent = `${smallFloor} 台 ＋ 待ち ${smallRem.toFixed(2)} m³`;
      } else {
        truckSmallOnlyRes.textContent = `${smallFloor} 台 (ピッタリ)`;
      }
    } else {
      truckLargeOnlyRes.textContent = '0 台 (待ち 0.00 m³)';
      truckSmallOnlyRes.textContent = '0 台 (待ち 0.00 m³)';
    }

    const n = parseInt(truckCountN.value) || 0;
    const isLarge = truckTypeSelect.value === 'large';
    const singleCap = isLarge ? largeCap : smallCap;
    const area = parseFloat(truckWallAreaRef.value) || 0;

    const supplyVol = n * singleCap;
    truckSupplyVolRes.textContent = `${supplyVol.toFixed(2)} m³`;

    if (area > 0 && supplyVol > 0) {
      const possibleLength = supplyVol / area;
      truckPossibleLengthRes.textContent = `${possibleLength.toFixed(2)} m`;
    } else {
      truckPossibleLengthRes.textContent = '0.00 m (断面面積を入力)';
    }

    saveState();
  }

  [truckLargeCap, truckSmallCap, truckTargetVol, truckCountN, truckTypeSelect, truckWallAreaRef].forEach(elem => {
    elem.addEventListener('input', calculateTruck);
    elem.addEventListener('change', calculateTruck);
  });


  // ==========================================
  // 8. LocalStorage 自動保存＆復元
  // ==========================================
  function saveState() {
    const state = {
      wallH: wallH.value,
      wallL: wallL.value,
      wallW1: wallW1.value,
      wallW2: wallW2.value,
      wallLoss: wallLoss.value,
      slabMode: slabMode,
      slabW: slabW.value,
      slabL: slabL.value,
      slabT: slabT.value,
      slabArea: slabArea.value,
      slabT2: slabT2.value,
      slabLoss: slabLoss.value,
      truckLargeCap: truckLargeCap.value,
      truckSmallCap: truckSmallCap.value,
      truckTargetVol: truckTargetVol.value,
      truckCountN: truckCountN.value,
      truckTypeSelect: truckTypeSelect.value,
      truckWallAreaRef: truckWallAreaRef.value
    };
    localStorage.setItem('pour_calculator_state_v3_5', JSON.stringify(state));
  }

  function loadState() {
    const saved = localStorage.getItem('pour_calculator_state_v3_5');
    if (!saved) return;
    try {
      const state = JSON.parse(saved);
      if (state.wallH) wallH.value = state.wallH;
      if (state.wallL) wallL.value = state.wallL;
      if (state.wallW1) wallW1.value = state.wallW1;
      if (state.wallW2) wallW2.value = state.wallW2;
      if (state.wallLoss) wallLoss.value = state.wallLoss;

      if (state.slabMode) setSlabMode(state.slabMode);
      if (state.slabW) slabW.value = state.slabW;
      if (state.slabL) slabL.value = state.slabL;
      if (state.slabT) slabT.value = state.slabT;
      if (state.slabArea) slabArea.value = state.slabArea;
      if (state.slabT2) slabT2.value = state.slabT2;
      if (state.slabLoss) slabLoss.value = state.slabLoss;

      if (state.truckLargeCap) truckLargeCap.value = state.truckLargeCap;
      if (state.truckSmallCap) truckSmallCap.value = state.truckSmallCap;
      if (state.truckTargetVol) truckTargetVol.value = state.truckTargetVol;
      if (state.truckCountN) truckCountN.value = state.truckCountN;
      if (state.truckTypeSelect) truckTypeSelect.value = state.truckTypeSelect;
      if (state.truckWallAreaRef) truckWallAreaRef.value = state.truckWallAreaRef;

      calculateWall();
      calculateSlab();
      calculateTruck();
    } catch (e) {
      console.error('State load error:', e);
    }
  }

  loadState();
});
