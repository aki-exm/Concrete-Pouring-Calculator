/**
 * 2D Canvas 図面描画＆インタラクション管理UIモジュール
 * 測量系座標（X: 画面縦・上向き, Y: 画面横・右向き）対応
 */
export class CanvasRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {Object} callbacks
   * @param {Function} callbacks.onPointSelect - 点タップ時のコールバック (index) => void
   */
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.callbacks = callbacks;

    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;

    this.isDragging = false;
    this.pointerDownX = 0;
    this.pointerDownY = 0;
    this.dragStartX = 0;
    this.dragStartY = 0;

    if (this.canvas) {
      this.initEvents();
    }
  }

  resetView() {
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
  }

  zoomIn() {
    this.zoom = Math.min(this.zoom * 2.0, 500.0);
  }

  zoomOut() {
    this.zoom = Math.max(this.zoom / 2.0, 0.1);
  }

  initEvents() {
    // マウスホイールズーム
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;

      const oldZoom = this.zoom;
      const zoomFactor = e.deltaY < 0 ? 1.35 : 0.65;
      const newZoom = Math.min(Math.max(oldZoom * zoomFactor, 0.1), 500.0);

      if (newZoom === oldZoom) return;

      const scaleRatio = newZoom / oldZoom;
      this.panX = pointerX - (pointerX - this.panX) * scaleRatio;
      this.panY = (rect.height - pointerY) - ((rect.height - pointerY) - this.panY) * scaleRatio;
      this.zoom = newZoom;

      if (this.lastRenderArgs) {
        this.render(...this.lastRenderArgs);
      }
    }, { passive: false });

    // ポインターイベント (ドラッグ＆タップ)
    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.pointerDownX = e.clientX;
      this.pointerDownY = e.clientY;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      this.panX += dx;
      this.panY -= dy;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;

      if (this.lastRenderArgs) {
        this.render(...this.lastRenderArgs);
      }
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.canvas.releasePointerCapture(e.pointerId);

      const totalMoveDist = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);

      // 移動量が12px未満の場合はタップ選択操作と判定
      if (totalMoveDist < 12 && this.lastPoints && this.lastPoints.length > 0) {
        const rect = this.canvas.getBoundingClientRect();
        const touchX = e.clientX - rect.left;
        const touchY = e.clientY - rect.top;

        const closestIdx = this.hitTest(touchX, touchY, rect.width, rect.height, this.lastPoints);
        if (closestIdx !== -1 && typeof this.callbacks.onPointSelect === 'function') {
          this.callbacks.onPointSelect(closestIdx);
        }
      }
    });
  }

  /**
   * タップ位置に対応する一番近い点のインデックスを取得
   */
  hitTest(touchX, touchY, width, height, points) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    points.forEach(p => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });

    const padding = 40;
    const rangeX = (maxX - minX) || 1;
    const rangeY = (maxY - minY) || 1;
    const baseScale = Math.min((width - padding * 2) / rangeY, (height - padding * 2) / rangeX);
    const scale = baseScale * this.zoom;

    const offsetX = ((width - rangeY * scale) / 2) + this.panX;
    const offsetY = ((height - rangeX * scale) / 2) + this.panY;

    const toCanvasX = (csvY) => offsetX + (csvY - minY) * scale;
    const toCanvasY = (csvX) => height - (offsetY + (csvX - minX) * scale);

    let closestIdx = -1;
    let minDistance = 35; // 35px以内の判定限界

    points.forEach((p, idx) => {
      const cx = toCanvasX(p.y);
      const cy = toCanvasY(p.x);
      const dist = Math.hypot(touchX - cx, touchY - cy);
      if (dist < minDistance) {
        minDistance = dist;
        closestIdx = idx;
      }
    });

    return closestIdx;
  }

  /**
   * キャンバス描画
   * @param {Array<{name: string, x: number, y: number}>} points - 全座標点
   * @param {Array<number>} selectedIndices - 選択中インデックス
   * @param {string} mode - 'length' または 'area'
   * @param {Array<{x: number, y: number}>} polygonPoints - 形成される多角形点配列
   */
  render(points = [], selectedIndices = [], mode = 'length', polygonPoints = []) {
    this.lastRenderArgs = [points, selectedIndices, mode, polygonPoints];
    this.lastPoints = points;

    if (!this.ctx || !this.canvas || points.length === 0) {
      if (this.ctx && this.canvas) {
        const rect = this.canvas.getBoundingClientRect();
        this.ctx.clearRect(0, 0, rect.width, rect.height);
      }
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * window.devicePixelRatio;
    this.canvas.height = rect.height * window.devicePixelRatio;
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const w = rect.width;
    const h = rect.height;

    this.ctx.clearRect(0, 0, w, h);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    points.forEach(p => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });

    const padding = 40;
    const rangeX = (maxX - minX) || 1;
    const rangeY = (maxY - minY) || 1;

    const baseScale = Math.min((w - padding * 2) / rangeY, (h - padding * 2) / rangeX);
    const scale = baseScale * this.zoom;

    const offsetX = ((w - rangeY * scale) / 2) + this.panX;
    const offsetY = ((h - rangeX * scale) / 2) + this.panY;

    const toCanvasX = (csvY) => offsetX + (csvY - minY) * scale;
    const toCanvasY = (csvX) => h - (offsetY + (csvX - minX) * scale);

    // 折れ線・多角形描画
    if (mode === 'length' && selectedIndices.length > 1) {
      this.ctx.beginPath();
      const startPt = points[selectedIndices[0]];
      if (startPt) {
        this.ctx.moveTo(toCanvasX(startPt.y), toCanvasY(startPt.x));
        for (let i = 1; i < selectedIndices.length; i++) {
          const pt = points[selectedIndices[i]];
          if (pt) this.ctx.lineTo(toCanvasX(pt.y), toCanvasY(pt.x));
        }
        this.ctx.strokeStyle = '#3b82f6';
        this.ctx.lineWidth = 3;
        this.ctx.stroke();
      }
    } else if (mode === 'area' && polygonPoints.length >= 3) {
      this.ctx.beginPath();
      this.ctx.moveTo(toCanvasX(polygonPoints[0].y), toCanvasY(polygonPoints[0].x));
      for (let i = 1; i < polygonPoints.length; i++) {
        this.ctx.lineTo(toCanvasX(polygonPoints[i].y), toCanvasY(polygonPoints[i].x));
      }
      this.ctx.closePath();
      this.ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      this.ctx.fill();
      this.ctx.strokeStyle = '#10b981';
      this.ctx.lineWidth = 3;
      this.ctx.stroke();
    }

    // 点・文字描画
    points.forEach((p, idx) => {
      const cx = toCanvasX(p.y);
      const cy = toCanvasY(p.x);
      const isSelected = selectedIndices.includes(idx);

      this.ctx.beginPath();
      this.ctx.arc(cx, cy, isSelected ? 8 : 5, 0, Math.PI * 2);
      this.ctx.fillStyle = isSelected ? (mode === 'area' ? '#10b981' : '#3b82f6') : '#64748b';
      this.ctx.fill();
      this.ctx.strokeStyle = '#ffffff';
      this.ctx.lineWidth = isSelected ? 2 : 1;
      this.ctx.stroke();

      this.ctx.fillStyle = isSelected ? '#f8fafc' : '#94a3b8';
      this.ctx.font = isSelected ? 'bold 12px sans-serif' : '10px sans-serif';
      this.ctx.fillText(p.name, cx + 10, cy + 4);
    });

    // 測量軸インジケーター描画 (X: ↑ / Y: →)
    const axisOriginX = 35;
    const axisOriginY = h - 25;
    const axisLen = 22;

    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(148, 163, 184, 0.85)';
    this.ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    this.ctx.lineWidth = 1.5;
    this.ctx.font = 'bold 11px sans-serif';

    // X軸 (上方向 ↑)
    this.ctx.beginPath();
    this.ctx.moveTo(axisOriginX, axisOriginY);
    this.ctx.lineTo(axisOriginX, axisOriginY - axisLen);
    this.ctx.lineTo(axisOriginX - 3, axisOriginY - axisLen + 4);
    this.ctx.moveTo(axisOriginX, axisOriginY - axisLen);
    this.ctx.lineTo(axisOriginX + 3, axisOriginY - axisLen + 4);
    this.ctx.stroke();
    this.ctx.fillText('X ↑', axisOriginX - 9, axisOriginY - axisLen - 4);

    // Y軸 (右方向 →)
    this.ctx.beginPath();
    this.ctx.moveTo(axisOriginX, axisOriginY);
    this.ctx.lineTo(axisOriginX + axisLen, axisOriginY);
    this.ctx.lineTo(axisOriginX + axisLen - 4, axisOriginY - 3);
    this.ctx.moveTo(axisOriginX + axisLen);
    this.ctx.lineTo(axisOriginX + axisLen - 4, axisOriginY + 3);
    this.ctx.stroke();
    this.ctx.fillText('Y →', axisOriginX + axisLen + 4, axisOriginY + 4);

    this.ctx.restore();
  }
}
