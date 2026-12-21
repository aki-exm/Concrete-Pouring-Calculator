/**
 * コンクリート打設量計算支援アプリ v5.5.1
 * メインアプリケーション統合エントリーポイント
 */

import { Toast } from './ui/Toast.js';
import { StorageManager } from './storage/StorageManager.js';
import { WallController } from './controllers/WallController.js';
import { SlabController } from './controllers/SlabController.js';
import { CsvController } from './controllers/CsvController.js';
import { WallDbController } from './controllers/WallDbController.js';
import { TruckControllerUI } from './controllers/TruckControllerUI.js';
import { SummaryHistoryController } from './controllers/SummaryHistoryController.js';

document.addEventListener('DOMContentLoaded', () => {
  const toast = new Toast('toast');

  // 1. タブナビゲーション制御
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  function switchTab(tabId) {
    tabButtons.forEach(btn => {
      const isActive = btn.dataset.tab === tabId;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    tabContents.forEach(content => {
      content.classList.toggle('active', content.id === tabId);
    });
    if (tabId === 'tab-csv' && csvCtrl) {
      csvCtrl.renderCanvas();
    }
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // 2. コントローラー連携と状態変更保存コールバック
  const saveAppState = () => {
    const state = {
      ...wallCtrl.getState(),
      ...slabCtrl.getState(),
      ...truckCtrl.getState()
    };
    StorageManager.saveState(state);
  };

  // 竪壁コントローラー
  const wallCtrl = new WallController({
    toast,
    onNavigateToTruck: (data) => {
      truckCtrl.setImportedWallData(data);
      switchTab('tab-truck');
      toast.show('竪壁の設計寸法・必要体積を生コン車計算へ送りました 🚚');
    },
    onStateChange: saveAppState,
    onAddToAggregate: (snapshot) => summaryHistoryCtrl.addToAggregate(snapshot),
    onSaveHistory: (snapshot) => summaryHistoryCtrl.saveToHistory(snapshot)
  });

  // 底板コントローラー
  const slabCtrl = new SlabController({
    toast,
    onNavigateToTruck: (data) => {
      truckCtrl.setTargetVolume(data.targetVol);
      switchTab('tab-truck');
      toast.show('底板の必要体積を生コン車計算へ送りました 🚚');
    },
    onStateChange: saveAppState,
    onAddToAggregate: (snapshot) => summaryHistoryCtrl.addToAggregate(snapshot),
    onSaveHistory: (snapshot) => summaryHistoryCtrl.saveToHistory(snapshot)
  });

  // 座標CSVコントローラー
  const csvCtrl = new CsvController({
    toast,
    onReflectToWall: (val) => {
      wallCtrl.setLength(val);
      switchTab('tab-wall');
      toast.show(`竪壁の延長に ${val.toFixed(3)}m を反映しました 📐`);
    },
    onReflectToSlabDim: (val) => {
      slabCtrl.applyLength(val);
      switchTab('tab-slab');
      toast.show(`底板の延長に ${val.toFixed(3)}m を反映しました 🟦`);
    },
    onReflectToSlabArea: (val) => {
      slabCtrl.applyArea(val);
      switchTab('tab-slab');
      toast.show(`底板の面積に ${val.toFixed(3)}m² を反映しました 🟦`);
    }
  });

  // 擁壁DBコントローラー
  const wallDbCtrl = new WallDbController({
    toast,
    onSendToWall: (item) => {
      wallCtrl.applyDbDimensions(item);
      switchTab('tab-wall');
      toast.show(`「${item.name}」の寸法を竪壁計算に反映しました 📐`);
    },
    onSendToSlab: (item) => {
      slabCtrl.applyDbThickness(item.slabT);
      switchTab('tab-slab');
      toast.show(`「${item.name}」の厚み (${item.slabT.toFixed(2)}m) を底板計算に反映しました 🟦`);
    }
  });

  // 生コン車コントローラー
  const truckCtrl = new TruckControllerUI({
    toast,
    onStateChange: saveAppState,
    onImportFromWall: () => {
      truckCtrl.setImportedWallData(wallCtrl.getTruckTransferData());
      toast.show('竪壁タブから設計寸法（高さ・延長・幅・ハンチ・ポンプ設定）を取得しました 📥');
    }
  });

  // 合算リスト＆計算履歴 共通モーダルコントローラー
  const summaryHistoryCtrl = new SummaryHistoryController({
    toast,
    getTruckCapacities: () => truckCtrl.getTruckCapacities(),
    onSendTotalToTruck: ({ targetVol, count }) => {
      truckCtrl.setTargetVolume(targetVol);
      switchTab('tab-truck');
      toast.show(`合算合計（${count}件・${targetVol.toFixed(2)}m³）を生コン車計算へ送りました 🚚`);
    },
    onRestoreWall: (entry) => {
      if (entry.state) {
        wallCtrl.setState(entry.state);
        switchTab('tab-wall');
        toast.show(`履歴「${entry.label}」を竪壁計算へ復元しました ↩️`);
      }
    },
    onRestoreSlab: (entry) => {
      if (entry.state) {
        slabCtrl.setState(entry.state);
        switchTab('tab-slab');
        toast.show(`履歴「${entry.label}」を底板計算へ復元しました ↩️`);
      }
    }
  });

  // 3. 全入力データ初期化 (Undo機能対応)
  let lastAppStateBackup = null;
  const appResetAllBtn = document.getElementById('app-reset-all-btn');
  if (appResetAllBtn) {
    appResetAllBtn.addEventListener('click', () => {
      if (confirm('すべての入力数値データを初期化しますか？')) {
        lastAppStateBackup = {
          wall: wallCtrl.getState(),
          slab: slabCtrl.getState(),
          truck: truckCtrl.getState()
        };

        wallCtrl.clear({ silent: true });
        slabCtrl.clear({ silent: true });
        truckCtrl.clear({ silent: true });

        toast.showWithAction('入力データを初期化しました 🔄', '↩️ 元に戻す', () => {
          if (lastAppStateBackup) {
            wallCtrl.setState(lastAppStateBackup.wall);
            slabCtrl.setState(lastAppStateBackup.slab);
            truckCtrl.setState(lastAppStateBackup.truck);
            toast.show('初期化前の状態に復元しました ↩️');
          }
        }, 7000);
      }
    });
  }

  // 4. 保存状態の読み込み
  const savedState = StorageManager.loadState();
  if (savedState) {
    wallCtrl.setState(savedState);
    slabCtrl.setState(savedState);
    truckCtrl.setState(savedState);
  }

  // 5. PWA (Service Worker) 登録＆自動更新検出通知
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      let isRefreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (isRefreshing) return;
        isRefreshing = true;
        window.location.reload();
      });

      const promptUpdate = (worker) => {
        if (!worker) return;
        toast.showWithAction('✨ 最新バージョンが利用可能です', '🔄 更新', () => {
          worker.postMessage({ type: 'SKIP_WAITING' });
        }, 10000);
      };

      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((registration) => {
        console.log('[SW] Registered with scope:', registration.scope);
        registration.update().catch(() => {});

        // すでに待機中の新バージョンがある場合
        if (registration.waiting && navigator.serviceWorker.controller) {
          promptUpdate(registration.waiting);
        }

        // 新しい Service Worker が待機中（更新可能）になった場合の検知
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              promptUpdate(newWorker);
            }
          });
        });
      }).catch((err) => {
        console.error('[SW] Registration failed:', err);
      });
    });
  }
});
