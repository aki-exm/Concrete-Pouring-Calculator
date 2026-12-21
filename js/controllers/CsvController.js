import { CoordinateParser } from '../models/CoordinateParser.js';
import { CanvasRenderer } from '../ui/CanvasRenderer.js';
import { TableComponent } from '../ui/TableComponent.js';
import { EncodingDetector } from '../utils/EncodingDetector.js';

/**
 * 座標CSV解析＆Canvas描画コントローラー
 */
export class CsvController {
  constructor({ toast, onReflectToWall, onReflectToSlabDim, onReflectToSlabArea }) {
    this.toast = toast;
    this.onReflectToWall = onReflectToWall;
    this.onReflectToSlabDim = onReflectToSlabDim;
    this.onReflectToSlabArea = onReflectToSlabArea;

    this.csvPoints = [];
    this.selectedPointIndices = [];
    this.csvCalcMode = 'length';
    this.isAutoSortClockwise = true;
    this.currentCalculatedValue = 0;

    this.initElements();
    this.initEvents();
  }

  initElements() {
    this.csvFileInput = document.getElementById('csv-file-input');
    this.csvDropZone = document.getElementById('csv-drop-zone');
    this.csvUploadText = document.getElementById('csv-upload-text');
    this.csvContentContainer = document.getElementById('csv-content-container');
    this.csvPointsTbody = document.getElementById('csv-points-tbody');

    this.modeLengthBtn = document.getElementById('mode-length-btn');
    this.modeAreaBtn = document.getElementById('mode-area-btn');
    this.csvCalcTypeLabel = document.getElementById('csv-calc-type-label');
    this.csvCalcResultVal = document.getElementById('csv-calc-result-val');
    this.csvSelectedCount = document.getElementById('csv-selected-count');

    this.reflectToWallBtn = document.getElementById('reflect-to-wall-btn');
    this.reflectToSlabBtn = document.getElementById('reflect-to-slab-btn');
    this.reflectToSlabAreaBtn = document.getElementById('reflect-to-slab-area-btn');
    this.autoSortClockwiseBtn = document.getElementById('auto-sort-clockwise-btn');
    this.deleteSelectedPointsBtn = document.getElementById('delete-selected-points-btn');

    this.canvas = document.getElementById('csv-canvas');
    this.canvasRenderer = new CanvasRenderer(this.canvas, {
      onPointSelect: (index) => this.togglePointSelection(index, 'canvas')
    });

    this.zoomInBtn = document.getElementById('zoom-in-btn');
    this.zoomOutBtn = document.getElementById('zoom-out-btn');
    this.zoomResetBtn = document.getElementById('zoom-reset-btn');
    this.fullscreenBtn = document.getElementById('fullscreen-btn');
    this.canvasWrapper = document.querySelector('.canvas-wrapper');
    this.clearSelectionBtn = document.getElementById('clear-selection-btn');
  }

  initEvents() {
    if (this.zoomInBtn) {
      this.zoomInBtn.addEventListener('click', () => {
        this.canvasRenderer.zoomIn();
        this.renderCanvas();
      });
    }
    if (this.zoomOutBtn) {
      this.zoomOutBtn.addEventListener('click', () => {
        this.canvasRenderer.zoomOut();
        this.renderCanvas();
      });
    }
    if (this.zoomResetBtn) {
      this.zoomResetBtn.addEventListener('click', () => {
        this.canvasRenderer.resetView();
        this.renderCanvas();
      });
    }

    if (this.fullscreenBtn && this.canvasWrapper) {
      const setFullscreen = (isFull) => {
        this.canvasWrapper.classList.toggle('is-fullscreen', isFull);
        this.fullscreenBtn.textContent = isFull ? '✖' : '⛶';
        this.fullscreenBtn.title = isFull ? '全画面解除' : '全画面表示';
        this.fullscreenBtn.setAttribute('aria-label', isFull ? '図面の全画面表示を解除' : '図面を全画面表示');
        if (isFull && this.toast) {
          this.toast.show('図面を全画面表示にしました 📱');
        }
        setTimeout(() => this.renderCanvas(), 50);
      };

      this.fullscreenBtn.addEventListener('click', () => {
        setFullscreen(!this.canvasWrapper.classList.contains('is-fullscreen'));
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.canvasWrapper.classList.contains('is-fullscreen')) {
          setFullscreen(false);
        }
      });
    }

    if (this.modeLengthBtn) {
      this.modeLengthBtn.addEventListener('click', () => {
        this.csvCalcMode = 'length';
        this.modeLengthBtn.classList.add('active');
        if (this.modeAreaBtn) this.modeAreaBtn.classList.remove('active');

        if (this.reflectToWallBtn) this.reflectToWallBtn.classList.remove('hidden');
        if (this.reflectToSlabBtn) this.reflectToSlabBtn.classList.remove('hidden');
        if (this.reflectToSlabAreaBtn) this.reflectToSlabAreaBtn.classList.add('hidden');
        if (this.autoSortClockwiseBtn) this.autoSortClockwiseBtn.classList.add('hidden');

        this.updateCalculation();
        this.renderTable();
      });
    }

    if (this.modeAreaBtn) {
      this.modeAreaBtn.addEventListener('click', () => {
        this.csvCalcMode = 'area';
        this.modeAreaBtn.classList.add('active');
        if (this.modeLengthBtn) this.modeLengthBtn.classList.remove('active');

        if (this.reflectToWallBtn) this.reflectToWallBtn.classList.add('hidden');
        if (this.reflectToSlabBtn) this.reflectToSlabBtn.classList.add('hidden');
        if (this.reflectToSlabAreaBtn) this.reflectToSlabAreaBtn.classList.remove('hidden');
        if (this.autoSortClockwiseBtn) this.autoSortClockwiseBtn.classList.remove('hidden');

        this.updateCalculation();
        this.renderTable();
      });
    }

    if (this.autoSortClockwiseBtn) {
      this.autoSortClockwiseBtn.addEventListener('click', () => {
        this.isAutoSortClockwise = !this.isAutoSortClockwise;
        if (this.isAutoSortClockwise) {
          this.autoSortClockwiseBtn.textContent = '自動整列: ON 🔄';
          this.autoSortClockwiseBtn.classList.add('btn-primary', 'active');
          this.autoSortClockwiseBtn.classList.remove('btn-outline');
          if (this.toast) this.toast.show('時計回り自動整列を ON にしました 🔄');
        } else {
          this.autoSortClockwiseBtn.textContent = '自動整列: OFF 🔄';
          this.autoSortClockwiseBtn.classList.remove('btn-primary', 'active');
          this.autoSortClockwiseBtn.classList.add('btn-outline');
          if (this.toast) this.toast.show('自動整列を OFF にしました (手動選択順)');
        }
        this.updateCalculation();
        this.renderTable();
      });
    }

    if (this.csvFileInput) {
      this.csvFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          this.parseFile(file);
          // 同じCSVファイルを再選択できるように入力値をリセット
          e.target.value = '';
        }
      });
    }

    if (this.csvDropZone) {
      this.csvDropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        this.csvDropZone.classList.add('dragover');
      });
      this.csvDropZone.addEventListener('dragleave', () => {
        this.csvDropZone.classList.remove('dragover');
      });
      this.csvDropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        this.csvDropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
          this.parseFile(e.dataTransfer.files[0]);
        }
      });
    }

    if (this.clearSelectionBtn) {
      this.clearSelectionBtn.addEventListener('click', () => {
        this.selectedPointIndices = [];
        this.updateCalculation();
        this.renderTable();
      });
    }

    if (this.deleteSelectedPointsBtn) {
      this.deleteSelectedPointsBtn.addEventListener('click', () => {
        if (this.selectedPointIndices.length === 0) {
          if (this.toast) this.toast.showWarning('⚠️ 削除する点が選択されていません');
          return;
        }

        const selectedNames = this.selectedPointIndices
          .map(idx => this.csvPoints[idx]?.name)
          .filter(Boolean);
        const previewNames = selectedNames.length <= 5
          ? selectedNames.join(', ')
          : `${selectedNames.slice(0, 5).join(', ')} ほか${selectedNames.length - 5}点`;
        const confirmMsg = previewNames
          ? `選択中の ${this.selectedPointIndices.length} 点（${previewNames}）を削除してもよろしいですか？`
          : `選択中の ${this.selectedPointIndices.length} 点を削除してもよろしいですか？`;

        if (confirm(confirmMsg)) {
          this.csvPoints = this.csvPoints.filter((_, idx) => !this.selectedPointIndices.includes(idx));
          this.selectedPointIndices = [];

          if (this.csvPoints.length === 0) {
            this.renderTable();
            this.updateCalculation();
            if (this.csvContentContainer) this.csvContentContainer.classList.add('hidden');
            this.setUploadCompact(false);
            if (this.toast) this.toast.show('すべての座標点を削除しました 🗑️');
          } else {
            this.renderTable();
            this.updateCalculation();
            if (this.toast) this.toast.show('選択した座標点を削除しました 🗑️');
          }
        }
      });
    }

    if (this.reflectToWallBtn) {
      this.reflectToWallBtn.addEventListener('click', () => {
        if (this.currentCalculatedValue > 0 && typeof this.onReflectToWall === 'function') {
          this.onReflectToWall(this.currentCalculatedValue);
        } else if (this.toast) {
          this.toast.showWarning('⚠️ 図面または表から2点以上選択してください');
        }
      });
    }

    if (this.reflectToSlabBtn) {
      this.reflectToSlabBtn.addEventListener('click', () => {
        if (this.currentCalculatedValue > 0 && typeof this.onReflectToSlabDim === 'function') {
          this.onReflectToSlabDim(this.currentCalculatedValue);
        } else if (this.toast) {
          this.toast.showWarning('⚠️ 図面または表から2点以上選択してください');
        }
      });
    }

    if (this.reflectToSlabAreaBtn) {
      this.reflectToSlabAreaBtn.addEventListener('click', () => {
        if (this.currentCalculatedValue > 0 && typeof this.onReflectToSlabArea === 'function') {
          this.onReflectToSlabArea(this.currentCalculatedValue);
        } else if (this.toast) {
          this.toast.showWarning('⚠️ 図面または表から3点以上選択してください');
        }
      });
    }
  }

  /**
   * CSV読み込み枠のコンパクト表示を切り替える
   */
  setUploadCompact(isCompact, fileName = '') {
    if (this.csvDropZone) {
      this.csvDropZone.classList.toggle('is-compact', isCompact);
    }
    if (this.csvUploadText) {
      this.csvUploadText.textContent = isCompact
        ? (fileName || '読み込み済みCSV')
        : 'CSVファイルを移動またはタップして選択';
    }
  }

  /**
   * CSVファイルをバイナリ読み込みして Shift-JIS / UTF-8 を自動判定デコード
   */
  parseFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      // EncodingDetector による Shift-JIS / UTF-8 自動判別
      const decodedText = EncodingDetector.decode(e.target.result);
      const ok = this.processText(decodedText, file.name);
      if (ok && this.toast) this.toast.show(`${file.name} を読み込みました (自動エンコード判別済)`);
    };
    reader.readAsArrayBuffer(file);
  }

  processText(text, fileName = '') {
    this.csvPoints = CoordinateParser.parseText(text);
    this.selectedPointIndices = [];
    this.canvasRenderer.resetView();

    if (this.csvPoints.length === 0) {
      if (this.toast) {
        this.toast.showWarning('⚠️ 有効な座標データが見つかりませんでした（形式: 点名, X, Y）', 4500);
      }
      this.setUploadCompact(false);
      if (this.csvContentContainer) this.csvContentContainer.classList.add('hidden');
      return false;
    }

    if (this.csvContentContainer) this.csvContentContainer.classList.remove('hidden');
    this.setUploadCompact(true, fileName);
    this.renderTable();
    this.updateCalculation();
    return true;
  }

  renderTable(targetIdx = -1, source = '') {
    TableComponent.renderCsvTable(
      this.csvPointsTbody,
      this.csvPoints,
      this.selectedPointIndices,
      {
        onToggleSelection: (idx, src) => this.togglePointSelection(idx, src)
      },
      targetIdx,
      source
    );
  }

  togglePointSelection(index, source = 'table') {
    const pos = this.selectedPointIndices.indexOf(index);
    if (pos > -1) {
      this.selectedPointIndices.splice(pos, 1);
    } else {
      this.selectedPointIndices.push(index);
    }

    this.updateCalculation();
    this.renderTable(index, source);
  }

  updateCalculation() {
    if (this.csvSelectedCount) {
      this.csvSelectedCount.textContent = `${this.selectedPointIndices.length} 点`;
    }
    this.currentCalculatedValue = 0;
    let polygonPoints = [];

    if (this.csvCalcMode === 'length') {
      if (this.csvCalcTypeLabel) this.csvCalcTypeLabel.textContent = '総延長 (折れ線):';
      this.currentCalculatedValue = CoordinateParser.calculateTotalLength(this.csvPoints, this.selectedPointIndices);
      if (this.csvCalcResultVal) this.csvCalcResultVal.textContent = `${this.currentCalculatedValue.toFixed(3)} m`;
    } else {
      if (this.isAutoSortClockwise && this.selectedPointIndices.length >= 3) {
        this.selectedPointIndices = CoordinateParser.sortIndicesClockwise(this.csvPoints, this.selectedPointIndices);
      }

      if (this.csvCalcTypeLabel) {
        this.csvCalcTypeLabel.textContent = this.isAutoSortClockwise 
          ? `${this.selectedPointIndices.length}角形の面積 (自動整列):` 
          : `${this.selectedPointIndices.length}角形の面積 (選択順):`;
      }

      if (this.selectedPointIndices.length >= 3) {
        polygonPoints = this.selectedPointIndices.map(idx => this.csvPoints[idx]);
        this.currentCalculatedValue = CoordinateParser.calculatePolygonArea(polygonPoints);
        const isIntersecting = CoordinateParser.hasSelfIntersection(polygonPoints);
        if (this.csvCalcResultVal) {
          if (isIntersecting) {
            this.csvCalcResultVal.textContent = `⚠️ 境界線交差: ${this.currentCalculatedValue.toFixed(3)} m² (要点順確認)`;
          } else {
            this.csvCalcResultVal.textContent = `${this.currentCalculatedValue.toFixed(3)} m²`;
          }
        }
      } else {
        if (this.csvCalcResultVal) this.csvCalcResultVal.textContent = '0.000 m² (3点以上選択)';
      }
    }

    const hasSelection = this.selectedPointIndices.length > 0;
    const canReflect = this.currentCalculatedValue > 0;
    if (this.reflectToWallBtn) this.reflectToWallBtn.disabled = !canReflect;
    if (this.reflectToSlabBtn) this.reflectToSlabBtn.disabled = !canReflect;
    if (this.reflectToSlabAreaBtn) this.reflectToSlabAreaBtn.disabled = !canReflect;
    if (this.deleteSelectedPointsBtn) this.deleteSelectedPointsBtn.disabled = !hasSelection;
    if (this.clearSelectionBtn) this.clearSelectionBtn.disabled = !hasSelection;

    this.renderCanvas(polygonPoints);
  }

  renderCanvas(polygonPoints = []) {
    this.canvasRenderer.render(this.csvPoints, this.selectedPointIndices, this.csvCalcMode, polygonPoints);
  }
}
