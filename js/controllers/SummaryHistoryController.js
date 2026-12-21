import { AggregateCalculator } from '../models/AggregateCalculator.js';
import { StorageManager } from '../storage/StorageManager.js';
import { bindModalEvents, bindToggleVisibility, syncToggleVisibility } from '../ui/SettingsModalHelper.js';

/**
 * 複数箇所の合算リスト・発注メモコピー・計算履歴を統括する共通モーダルコントローラー
 */
export class SummaryHistoryController {
  constructor({ toast, onSendTotalToTruck, onRestoreWall, onRestoreSlab, getTruckCapacities }) {
    this.toast = toast;
    this.onSendTotalToTruck = onSendTotalToTruck;
    this.onRestoreWall = onRestoreWall;
    this.onRestoreSlab = onRestoreSlab;
    this.getTruckCapacities = getTruckCapacities;

    this.activeSubTab = 'aggregate';
    this.aggregateItems = [];
    this.aggregatePumpEnabled = false;
    this.aggregatePumpVol = '0.30';
    this.historyItems = [];

    this.initElements();
    this.loadPersisted();
    this.initEvents();
    this.renderAll();
  }

  initElements() {
    this.openBtn = document.getElementById('open-summary-modal-btn');
    this.headerBadge = document.getElementById('header-aggregate-badge');

    this.modalEl = document.getElementById('summary-history-modal');
    this.closeBtn = document.getElementById('summary-modal-close-btn');

    this.subTabAggregateBtn = document.getElementById('subtab-aggregate-btn');
    this.subTabHistoryBtn = document.getElementById('subtab-history-btn');
    this.aggregatePanel = document.getElementById('summary-aggregate-panel');
    this.historyPanel = document.getElementById('summary-history-panel');

    // 合算リストUI
    this.aggCountBadge = document.getElementById('agg-count-badge');
    this.aggListContainer = document.getElementById('agg-list-container');
    this.aggPumpToggle = document.getElementById('agg-pump-toggle');
    this.aggPumpInputs = document.getElementById('agg-pump-inputs');
    this.aggPumpVal = document.getElementById('agg-pump-val');
    this.aggTotalNetRes = document.getElementById('agg-total-net-res');
    this.aggTotalLossRes = document.getElementById('agg-total-loss-res');
    this.aggPumpRow = document.getElementById('agg-pump-row');
    this.aggPumpAddRes = document.getElementById('agg-pump-add-res');
    this.aggTotalOrderRes = document.getElementById('agg-total-order-res');
    this.aggSendTruckBtn = document.getElementById('agg-send-truck-btn');
    this.aggCopyMemoBtn = document.getElementById('agg-copy-memo-btn');
    this.aggClearBtn = document.getElementById('agg-clear-btn');

    // 計算履歴UI
    this.histCountBadge = document.getElementById('hist-count-badge');
    this.histListContainer = document.getElementById('hist-list-container');
    this.histClearBtn = document.getElementById('hist-clear-btn');
  }

  initEvents() {
    this.modal = bindModalEvents({
      modalEl: this.modalEl,
      openBtn: this.openBtn,
      closeBtn: this.closeBtn,
      onOpen: () => {
        this.renderAll();
      }
    });

    if (this.subTabAggregateBtn) {
      this.subTabAggregateBtn.addEventListener('click', () => this.setSubTab('aggregate'));
    }
    if (this.subTabHistoryBtn) {
      this.subTabHistoryBtn.addEventListener('click', () => this.setSubTab('history'));
    }

    bindToggleVisibility(this.aggPumpToggle, this.aggPumpInputs, () => {
      this.aggregatePumpEnabled = Boolean(this.aggPumpToggle?.checked);
      this.persistAggregate();
      this.renderAggregateSummary();
    });

    if (this.aggPumpVal) {
      this.aggPumpVal.addEventListener('input', () => {
        this.aggregatePumpVol = this.aggPumpVal.value;
        this.persistAggregate();
        this.renderAggregateSummary();
      });
    }

    document.querySelectorAll('.agg-pump-preset-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const val = e.currentTarget.dataset.val;
        if (this.aggPumpVal && val) {
          this.aggPumpVal.value = val;
          this.aggregatePumpVol = val;
          this.persistAggregate();
          this.renderAggregateSummary();
        }
      });
    });

    if (this.aggSendTruckBtn) {
      this.aggSendTruckBtn.addEventListener('click', () => {
        const summary = this.getSummary();
        if (summary.totalOrderVol <= 0) {
          if (this.toast) this.toast.showWarning('⚠️ 送信する合算データがありません');
          return;
        }
        this.modal.close();
        if (typeof this.onSendTotalToTruck === 'function') {
          this.onSendTotalToTruck({
            targetVol: summary.totalOrderVol,
            count: summary.count,
            pumpEnabled: this.aggregatePumpEnabled,
            pumpVolume: this.aggregatePumpVol
          });
        }
      });
    }

    if (this.aggCopyMemoBtn) {
      this.aggCopyMemoBtn.addEventListener('click', () => this.copyOrderMemo());
    }

    if (this.aggClearBtn) {
      this.aggClearBtn.addEventListener('click', () => this.clearAggregate());
    }

    if (this.histClearBtn) {
      this.histClearBtn.addEventListener('click', () => this.clearHistory());
    }
  }

  loadPersisted() {
    const savedAgg = StorageManager.loadAggregate();
    if (savedAgg && typeof savedAgg === 'object') {
      if (Array.isArray(savedAgg.items)) this.aggregateItems = savedAgg.items;
      if (savedAgg.pumpEnabled !== undefined) this.aggregatePumpEnabled = Boolean(savedAgg.pumpEnabled);
      if (savedAgg.pumpVol !== undefined && savedAgg.pumpVol !== '') {
        this.aggregatePumpVol = String(savedAgg.pumpVol);
      }
    }
    syncToggleVisibility(this.aggPumpToggle, this.aggPumpInputs, this.aggregatePumpEnabled);
    if (this.aggPumpVal) this.aggPumpVal.value = this.aggregatePumpVol;

    const savedHist = StorageManager.loadHistory();
    if (Array.isArray(savedHist)) {
      this.historyItems = AggregateCalculator.trimHistory(savedHist);
    }
  }

  persistAggregate() {
    StorageManager.saveAggregate({
      items: this.aggregateItems,
      pumpEnabled: this.aggregatePumpEnabled,
      pumpVol: this.aggregatePumpVol
    });
  }

  persistHistory() {
    StorageManager.saveHistory(this.historyItems);
  }

  setSubTab(tabName) {
    this.activeSubTab = tabName;
    const isAgg = tabName === 'aggregate';
    if (this.subTabAggregateBtn) {
      this.subTabAggregateBtn.classList.toggle('active', isAgg);
      this.subTabAggregateBtn.setAttribute('aria-selected', String(isAgg));
    }
    if (this.subTabHistoryBtn) {
      this.subTabHistoryBtn.classList.toggle('active', !isAgg);
      this.subTabHistoryBtn.setAttribute('aria-selected', String(!isAgg));
    }
    if (this.aggregatePanel) this.aggregatePanel.classList.toggle('hidden', !isAgg);
    if (this.historyPanel) this.historyPanel.classList.toggle('hidden', isAgg);
  }

  openModal(subTab = 'aggregate') {
    this.setSubTab(subTab);
    this.modal.open();
  }

  /**
   * 合算リストへ1件追加する
   * @param {Object} snapshot
   */
  addToAggregate(snapshot) {
    if (!snapshot || Number(snapshot.volNet) <= 0) {
      if (this.toast) this.toast.showWarning('⚠️ 計算結果が 0.00 m³ のため合算に追加できません');
      return false;
    }

    const wasEmpty = this.aggregateItems.length === 0;
    const nextNum = this.aggregateItems.length + 1;
    const typeLabel = snapshot.type === 'slab' ? '底板' : '竪壁';
    const item = {
      id: AggregateCalculator.generateId(),
      type: snapshot.type,
      label: snapshot.customLabel || `${typeLabel} #${nextNum}`,
      dimsText: snapshot.dimsText || '',
      volNet: Number(snapshot.volNet) || 0,
      volLoss: Number(snapshot.volLoss ?? snapshot.volNet) || 0,
      lossEnabled: Boolean(snapshot.lossEnabled),
      lossVal: snapshot.lossVal ?? '5.0',
      createdAt: new Date().toISOString()
    };

    this.aggregateItems.push(item);

    // 1件目追加時に元タブがポンプONなら、合算側ポンプ（合計に1回）を自動連動
    if (wasEmpty && snapshot.pumpEnabled && !this.aggregatePumpEnabled) {
      this.aggregatePumpEnabled = true;
      if (snapshot.pumpVal !== undefined && snapshot.pumpVal !== '') {
        this.aggregatePumpVol = String(snapshot.pumpVal);
      }
      syncToggleVisibility(this.aggPumpToggle, this.aggPumpInputs, true);
      if (this.aggPumpVal) this.aggPumpVal.value = this.aggregatePumpVol;
    }

    this.persistAggregate();
    this.renderAll();

    if (this.toast) {
      const summary = this.getSummary();
      this.toast.showWithAction(
        `合算に追加しました（現在 ${summary.count}件 / 計 ${summary.totalOrderVol.toFixed(2)}m³）`,
        '📋 確認',
        () => this.openModal('aggregate'),
        4000
      );
    }
    return true;
  }

  /**
   * 計算履歴へスナップショットを保存する
   * @param {Object} snapshot
   */
  saveToHistory(snapshot) {
    if (!snapshot || Number(snapshot.volNet) <= 0) {
      if (this.toast) this.toast.showWarning('⚠️ 計算結果が 0.00 m³ のため履歴保存できません');
      return false;
    }

    const typeLabel = snapshot.type === 'slab' ? '底板' : '竪壁';
    const entry = {
      id: AggregateCalculator.generateId(),
      type: snapshot.type,
      label: snapshot.label || typeLabel,
      dimsText: snapshot.dimsText || '',
      volNet: Number(snapshot.volNet) || 0,
      volLoss: Number(snapshot.volLoss ?? snapshot.volNet) || 0,
      volGross: Number(snapshot.volGross ?? snapshot.volNet) || 0,
      lossEnabled: Boolean(snapshot.lossEnabled),
      lossVal: snapshot.lossVal ?? '5.0',
      pumpEnabled: Boolean(snapshot.pumpEnabled),
      pumpVal: snapshot.pumpVal ?? '0.30',
      state: snapshot.state || null,
      createdAt: new Date().toISOString()
    };

    this.historyItems = AggregateCalculator.trimHistory([entry, ...this.historyItems]);
    this.persistHistory();
    this.renderAll();

    if (this.toast) {
      this.toast.showWithAction(
        `計算履歴に保存しました（${entry.label}） 💾`,
        '🕒 履歴を見る',
        () => this.openModal('history'),
        3500
      );
    }
    return true;
  }

  getSummary() {
    return AggregateCalculator.calculateSummary(this.aggregateItems, {
      pumpEnabled: this.aggregatePumpEnabled,
      pumpVolume: this.aggregatePumpVol
    });
  }

  renderAll() {
    this.updateHeaderBadge();
    this.renderAggregateList();
    this.renderAggregateSummary();
    this.renderHistoryList();
  }

  updateHeaderBadge() {
    if (!this.headerBadge) return;
    const count = this.aggregateItems.length;
    this.headerBadge.textContent = String(count);
    this.headerBadge.classList.toggle('hidden', count === 0);
  }

  renderEmptyState(container, message) {
    const empty = document.createElement('div');
    empty.className = 'empty-state-box';
    empty.textContent = message;
    container.appendChild(empty);
  }

  createRecordCard({ item, rightEl, volText, memoPlaceholder, memoAriaLabel, onMemoChange }) {
    const card = document.createElement('div');
    card.className = 'record-item-card';

    const topRow = document.createElement('div');
    topRow.className = 'record-item-top';

    const isSlab = item.type === 'slab';
    const badge = document.createElement('span');
    badge.className = `record-type-badge is-${isSlab ? 'slab' : 'wall'}`;
    badge.textContent = isSlab ? '底板' : '竪壁';

    const memoInput = document.createElement('input');
    memoInput.type = 'text';
    memoInput.className = 'record-memo-input';
    memoInput.value = item.label || '';
    memoInput.placeholder = memoPlaceholder;
    memoInput.setAttribute('aria-label', memoAriaLabel);
    memoInput.addEventListener('change', () => {
      item.label = memoInput.value.trim() || item.label;
      if (typeof onMemoChange === 'function') onMemoChange();
    });

    topRow.append(badge, memoInput, rightEl);

    const metaRow = document.createElement('div');
    metaRow.className = 'record-item-meta';

    const dimsSpan = document.createElement('span');
    dimsSpan.className = 'record-dims';
    dimsSpan.textContent = item.dimsText || '-';

    const volSpan = document.createElement('span');
    volSpan.className = 'record-vol';
    volSpan.textContent = volText;

    metaRow.append(dimsSpan, volSpan);
    card.append(topRow, metaRow);
    return card;
  }

  renderAggregateList() {
    if (this.aggCountBadge) {
      this.aggCountBadge.textContent = `${this.aggregateItems.length} 件`;
    }
    if (!this.aggListContainer) return;
    this.aggListContainer.innerHTML = '';

    if (this.aggregateItems.length === 0) {
      this.renderEmptyState(
        this.aggListContainer,
        '合算リストはまだ空です。竪壁・底板タブの「＋ 合算に追加」から複数の計算結果をまとめられます。'
      );
      return;
    }

    const fragment = document.createDocumentFragment();
    this.aggregateItems.forEach((item) => {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-icon-sm record-del-btn';
      delBtn.title = 'この明細を削除';
      delBtn.setAttribute('aria-label', `${item.label} を合算リストから削除`);
      delBtn.textContent = '🗑️';
      delBtn.addEventListener('click', () => {
        this.aggregateItems = this.aggregateItems.filter((x) => x.id !== item.id);
        this.persistAggregate();
        this.renderAll();
      });

      const lossTag = item.lossEnabled ? `ロス${item.lossVal}%` : 'ロス無';
      const card = this.createRecordCard({
        item,
        rightEl: delBtn,
        volText: `${Number(item.volLoss).toFixed(2)} m³（設計 ${Number(item.volNet).toFixed(2)} / ${lossTag}）`,
        memoPlaceholder: '工区・部位メモを入力...',
        memoAriaLabel: '合算明細メモ',
        onMemoChange: () => this.persistAggregate()
      });
      fragment.appendChild(card);
    });

    this.aggListContainer.appendChild(fragment);
  }

  renderAggregateSummary() {
    const summary = this.getSummary();
    if (this.aggTotalNetRes) this.aggTotalNetRes.textContent = `${summary.totalVolNet.toFixed(2)} m³`;
    if (this.aggTotalLossRes) this.aggTotalLossRes.textContent = `${summary.totalVolWithLoss.toFixed(2)} m³`;

    const showPump = this.aggregatePumpEnabled && summary.pumpAdd > 0;
    if (this.aggPumpRow) this.aggPumpRow.classList.toggle('hidden', !showPump);
    if (this.aggPumpAddRes) this.aggPumpAddRes.textContent = `+${summary.pumpAdd.toFixed(2)} m³`;
    if (this.aggTotalOrderRes) this.aggTotalOrderRes.textContent = `${summary.totalOrderVol.toFixed(2)} m³`;

    const isEmpty = summary.count === 0;
    if (this.aggSendTruckBtn) this.aggSendTruckBtn.disabled = isEmpty;
    if (this.aggCopyMemoBtn) this.aggCopyMemoBtn.disabled = isEmpty;
    if (this.aggClearBtn) this.aggClearBtn.disabled = isEmpty;
  }

  renderHistoryList() {
    if (this.histCountBadge) {
      this.histCountBadge.textContent = `${this.historyItems.length} / ${AggregateCalculator.MAX_HISTORY_ITEMS} 件`;
    }
    if (this.histClearBtn) {
      this.histClearBtn.disabled = this.historyItems.length === 0;
    }
    if (!this.histListContainer) return;
    this.histListContainer.innerHTML = '';

    if (this.historyItems.length === 0) {
      this.renderEmptyState(
        this.histListContainer,
        '保存された計算履歴はまだありません。竪壁・底板タブの「💾 履歴保存」で入力条件を残せます。'
      );
      return;
    }

    const fragment = document.createDocumentFragment();
    this.historyItems.forEach((entry) => {
      const dateSpan = document.createElement('span');
      dateSpan.className = 'record-date';
      dateSpan.textContent = this.formatShortDate(entry.createdAt);

      const card = this.createRecordCard({
        item: entry,
        rightEl: dateSpan,
        volText: `必要 ${Number(entry.volGross).toFixed(2)} m³（設計 ${Number(entry.volNet).toFixed(2)}）`,
        memoPlaceholder: '現場・工区メモ...',
        memoAriaLabel: '履歴メモ',
        onMemoChange: () => this.persistHistory()
      });

      const actionsRow = document.createElement('div');
      actionsRow.className = 'record-item-actions';

      const restoreBtn = document.createElement('button');
      restoreBtn.type = 'button';
      restoreBtn.className = 'btn btn-xs btn-primary';
      restoreBtn.textContent = '↩️ 復元';
      restoreBtn.addEventListener('click', () => {
        this.modal.close();
        if (entry.type === 'slab' && typeof this.onRestoreSlab === 'function') {
          this.onRestoreSlab(entry);
        } else if (entry.type === 'wall' && typeof this.onRestoreWall === 'function') {
          this.onRestoreWall(entry);
        }
      });

      const addAggBtn = document.createElement('button');
      addAggBtn.type = 'button';
      addAggBtn.className = 'btn btn-xs btn-outline';
      addAggBtn.textContent = '＋ 合算へ';
      addAggBtn.addEventListener('click', () => {
        this.addToAggregate({ ...entry, customLabel: entry.label });
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-xs btn-danger-outline record-action-compact';
      delBtn.textContent = '🗑️';
      delBtn.title = '履歴を削除';
      delBtn.setAttribute('aria-label', `${entry.label} の履歴を削除`);
      delBtn.addEventListener('click', () => {
        this.historyItems = this.historyItems.filter((x) => x.id !== entry.id);
        this.persistHistory();
        this.renderHistoryList();
      });

      actionsRow.append(restoreBtn, addAggBtn, delBtn);
      card.appendChild(actionsRow);
      fragment.appendChild(card);
    });

    this.histListContainer.appendChild(fragment);
  }

  async copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // フォールバックへ
      }
    }

    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  async copyOrderMemo() {
    if (this.aggregateItems.length === 0) {
      if (this.toast) this.toast.showWarning('⚠️ コピーする合算データがありません');
      return;
    }

    const caps = typeof this.getTruckCapacities === 'function'
      ? this.getTruckCapacities()
      : { largeCap: 4.25, smallCap: 1.75 };

    const memoText = AggregateCalculator.formatOrderMemo(
      this.aggregateItems,
      this.getSummary(),
      {
        largeCap: caps.largeCap,
        smallCap: caps.smallCap,
        pumpEnabled: this.aggregatePumpEnabled
      }
    );

    const copied = await this.copyTextToClipboard(memoText);
    if (copied) {
      if (this.toast) this.toast.show('発注メモをクリップボードにコピーしました 📋');
    } else if (this.toast) {
      this.toast.showWarning('⚠️ コピーに失敗しました。ブラウザの権限をご確認ください', 4000);
    }
  }

  clearAggregate() {
    if (this.aggregateItems.length === 0) return;
    const backup = {
      items: this.aggregateItems.map((item) => ({ ...item })),
      pumpEnabled: this.aggregatePumpEnabled,
      pumpVol: this.aggregatePumpVol
    };

    this.aggregateItems = [];
    this.persistAggregate();
    this.renderAll();

    if (this.toast) {
      this.toast.showWithAction('合算リストをクリアしました 🧹', '↩️ 元に戻す', () => {
        this.aggregateItems = backup.items;
        this.aggregatePumpEnabled = backup.pumpEnabled;
        this.aggregatePumpVol = backup.pumpVol;
        syncToggleVisibility(this.aggPumpToggle, this.aggPumpInputs, this.aggregatePumpEnabled);
        if (this.aggPumpVal) this.aggPumpVal.value = this.aggregatePumpVol;
        this.persistAggregate();
        this.renderAll();
        this.toast.show('合算リストを復元しました ↩️');
      }, 6000);
    }
  }

  clearHistory() {
    if (this.historyItems.length === 0) return;
    const backup = this.historyItems.map((item) => ({ ...item }));

    this.historyItems = [];
    this.persistHistory();
    this.renderHistoryList();

    if (this.toast) {
      this.toast.showWithAction('計算履歴をすべて削除しました 🧹', '↩️ 元に戻す', () => {
        this.historyItems = backup;
        this.persistHistory();
        this.renderHistoryList();
        this.toast.show('計算履歴を復元しました ↩️');
      }, 6000);
    }
  }

  formatShortDate(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}/${day} ${hh}:${mm}`;
  }
}
