/**
 * コンクリート打設量計算支援アプリ v5.0.3
 * メインアプリケーション統合エントリーポイント
 */

import { Toast } from './ui/Toast.js';
import { StorageManager } from './storage/StorageManager.js';
import { WallController } from './controllers/WallController.js';
import { SlabController } from './controllers/SlabController.js';
import { CsvController } from './controllers/CsvController.js';
import { WallDbController } from './controllers/WallDbController.js';
import { TruckControllerUI } from './controllers/TruckControllerUI.js';

document.addEventListener('DOMContentLoaded', () => {
  const toast = new Toast('toast');

  // 1. タブナビゲーション制御
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  function switchTab(tabId) {
    tabButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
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
    onStateChange: saveAppState
  });

  // 底板コントローラー
  const slabCtrl = new SlabController({
    toast,
    onNavigateToTruck: (data) => {
      if (data.targetVol > 0 && truckCtrl.truckTargetVol) {
        truckCtrl.truckTargetVol.value = data.targetVol.toFixed(2);
        truckCtrl.calculate();
      }
      switchTab('tab-truck');
      toast.show('底板の必要体積を生コン車計算へ送りました 🚚');
    },
    onStateChange: saveAppState
  });

  // 座標CSVコントローラー
  const csvCtrl = new CsvController({
    toast,
    onReflectToWall: (val) => {
      if (wallCtrl.wallL) wallCtrl.wallL.value = val.toFixed(3);
      wallCtrl.calculate();
      switchTab('tab-wall');
      toast.show(`竪壁の延長に ${val.toFixed(3)}m を反映しました 📐`);
    },
    onReflectToSlabDim: (val) => {
      slabCtrl.setMode('dim');
      if (slabCtrl.slabL) slabCtrl.slabL.value = val.toFixed(3);
      slabCtrl.calculate();
      switchTab('tab-slab');
      toast.show(`底板の延長に ${val.toFixed(3)}m を反映しました 🟦`);
    },
    onReflectToSlabArea: (val) => {
      slabCtrl.setMode('area');
      if (slabCtrl.slabArea) slabCtrl.slabArea.value = val.toFixed(3);
      slabCtrl.calculate();
      switchTab('tab-slab');
      toast.show(`底板の面積に ${val.toFixed(3)}m² を反映しました 🟦`);
    }
  });

  // 擁壁DBコントローラー
  const wallDbCtrl = new WallDbController({
    toast,
    onSendToWall: (item) => {
      if (wallCtrl.wallH) wallCtrl.wallH.value = item.stemH > 0 ? item.stemH.toFixed(2) : '';
      if (wallCtrl.wallW1) wallCtrl.wallW1.value = item.w1 > 0 ? item.w1.toFixed(2) : '';
      if (wallCtrl.wallW2) wallCtrl.wallW2.value = item.w2 > 0 ? item.w2.toFixed(2) : '';
      wallCtrl.calculate();
      switchTab('tab-wall');
      toast.show(`「${item.name}」の寸法を竪壁計算に反映しました 📐`);
    },
    onSendToSlab: (item) => {
      slabCtrl.setMode('dim');
      if (slabCtrl.slabT) slabCtrl.slabT.value = item.slabT > 0 ? item.slabT.toFixed(2) : '';
      slabCtrl.calculate();
      switchTab('tab-slab');
      toast.show(`「${item.name}」の厚み (${item.slabT.toFixed(2)}m) を底板計算に反映しました 🟦`);
    }
  });

  // 生コン車コントローラー
  const truckCtrl = new TruckControllerUI({
    toast,
    onStateChange: saveAppState
  });

  // 竪壁タブから直接条件を取得するボタン
  const truckImportWallBtn = document.getElementById('truck-import-wall-btn');
  if (truckImportWallBtn) {
    truckImportWallBtn.addEventListener('click', () => {
      const wallState = wallCtrl.getState();
      const wallResult = wallCtrl.currentResult;
      truckCtrl.setImportedWallData({
        targetVol: wallResult.volGross,
        wallH: wallState.wallH,
        wallL: wallState.wallL,
        wallW1: wallState.wallW1,
        wallW2: wallState.wallW2,
        haunchEnabled: wallState.wallHaunchEnabled,
        haunchHeight: wallState.wallHaunchH,
        haunchLength: wallState.wallHaunchL,
        haunchCount: wallState.wallHaunchN,
        slabHaunchEnabled: wallState.wallSlabHaunchEnabled,
        slabHaunchSize: wallState.wallSlabHaunchSize
      });
      toast.show('竪壁タブから設計寸法（高さ・延長・幅・ハンチ）を取得しました 📥');
    });
  }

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

        wallCtrl.clear();
        slabCtrl.clear();
        truckCtrl.clear();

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
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((registration) => {
        console.log('[SW] Registered with scope:', registration.scope);
        registration.update().catch(() => {});

        // 新しい Service Worker が待機中（更新可能）の場合の検知
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                toast.showWithAction('✨ 最新バージョンが利用可能です', '🔄 更新', () => {
                  window.location.reload();
                }, 10000);
              }
            });
          }
        });
      }).catch((err) => {
        console.error('[SW] Registration failed:', err);
      });
    });
  }
});
