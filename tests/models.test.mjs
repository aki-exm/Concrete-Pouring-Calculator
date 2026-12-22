import { WallCalculator } from '../js/models/WallCalculator.js';
import { SlabCalculator } from '../js/models/SlabCalculator.js';
import { TruckCalculator } from '../js/models/TruckCalculator.js';
import { CoordinateParser } from '../js/models/CoordinateParser.js';
import { RetainingWallDb } from '../js/models/RetainingWallDb.js';
import { AggregateCalculator } from '../js/models/AggregateCalculator.js';
import { EncodingDetector } from '../js/utils/EncodingDetector.js';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message || 'assertEqual'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertClose(actual, expected, tolerance = 1e-6, message = '') {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`${message || 'assertClose'}: expected ${expected} (±${tolerance}), got ${actual}`);
  }
}

const tests = [
  {
    name: 'WallCalculator: 基本台形体積・ロス込・ポンプ込',
    fn: () => {
      const res = WallCalculator.calculate({
        height: 2.0,
        length: 10.0,
        w1: 0.3,
        w2: 0.5,
        lossEnabled: true,
        loss: 5.0,
        pumpEnabled: true,
        pumpVolume: 0.3
      });
      assertClose(res.area, 0.8, 1e-9, '断面積');
      assertClose(res.volBase, 8.0, 1e-9, '本体体積');
      assertClose(res.volNet, 8.0, 1e-9, '設計体積');
      assertClose(res.volLoss, 8.4, 1e-9, 'ロス込体積');
      assertClose(res.pumpAdd, 0.3, 1e-9, 'ポンプ加算');
      assertClose(res.volGross, 8.7, 1e-9, '必要体積');
    }
  },
  {
    name: 'WallCalculator: 縦ハンチ＋底板ハンチ併用・ロス無',
    fn: () => {
      const res = WallCalculator.calculate({
        height: 2.0,
        length: 10.0,
        w1: 0.3,
        w2: 0.5,
        lossEnabled: false,
        loss: 5.0,
        pumpEnabled: false,
        haunchEnabled: true,
        haunchHeight: 2.0,
        haunchLength: 0.3,
        haunchCount: 2,
        slabHaunchEnabled: true,
        slabHaunchSize: 0.2
      });
      // 縦ハンチ: 0.5 * 0.09 * 2.0 * 2 = 0.18
      // 底板ハンチ: 0.5 * 0.04 * 10.0 = 0.20
      assertClose(res.volVertHaunch, 0.18, 1e-9, '縦ハンチ');
      assertClose(res.volSlabHaunch, 0.20, 1e-9, '底板ハンチ');
      assertClose(res.volHaunch, 0.38, 1e-9, 'ハンチ合計');
      assertClose(res.volNet, 8.38, 1e-9, '設計体積');
      assertClose(res.volGross, 8.38, 1e-9, '必要体積(ロス無)');
    }
  },
  {
    name: 'WallCalculator: 空入力・負値入力の安全な0クランプ',
    fn: () => {
      const res = WallCalculator.calculate({ height: -1, length: '', w1: null, w2: undefined });
      assertEqual(res.volGross, 0, '負値・空入力は0');
    }
  },
  {
    name: 'SlabCalculator: 寸法モードと面積モード',
    fn: () => {
      const dim = SlabCalculator.calculate({
        mode: 'dim',
        width: 3.0,
        length: 15.0,
        thickness: 0.5,
        lossEnabled: true,
        loss: 5.0,
        pumpEnabled: true,
        pumpVolume: 0.3
      });
      assertClose(dim.volNet, 22.5, 1e-9, '寸法モード設計体積');
      assertClose(dim.volGross, 22.5 * 1.05 + 0.3, 1e-9, '寸法モード必要体積');

      const area = SlabCalculator.calculate({
        mode: 'area',
        area: 45.0,
        thickness: 0.5,
        lossEnabled: false,
        pumpEnabled: false
      });
      assertClose(area.volNet, 22.5, 1e-9, '面積モード設計体積');
      assertClose(area.volGross, 22.5, 1e-9, '面積モード必要体積');
    }
  },
  {
    name: 'TruckCalculator: 台数・待ち数量と通常台形の打設高さ逆算',
    fn: () => {
      const res = TruckCalculator.calculate({
        largeCap: 4.25,
        smallCap: 1.75,
        targetVol: 10.0,
        countN: 1,
        truckType: 'large',
        wallH: 2.0,
        wallW1: 0.3,
        wallW2: 0.5,
        wallL: 10.0
      });
      assertEqual(res.largeCount, 2, '大型台数');
      assertClose(res.largeRem, 1.5, 1e-9, '大型待ち数量');
      assertEqual(res.smallCount, 5, '小型台数');
      assertClose(res.smallRem, 1.25, 1e-9, '小型待ち数量');
      assertClose(res.supplyVol, 4.25, 1e-9, '供給量');
      assertEqual(res.isFull, false, '未達');

      // 逆算結果の高さを検算: w(h) = 0.5 + (0.3 - 0.5)*(h/2) = 0.5 - 0.1h
      // V(h) = ((0.5 + w(h)) / 2) * h * 10 = (5 - 0.5h) * h
      const h = res.possibleHeight;
      const checkVol = ((0.5 + (0.5 - 0.1 * h)) / 2) * h * 10;
      assertClose(checkVol, 4.25, 1e-5, '逆算高さの体積検算');
    }
  },
  {
    name: 'TruckCalculator: 逆台形（上幅 > 下幅）・ハンチ補正・全高完了',
    fn: () => {
      const inv = TruckCalculator.calculatePossibleHeight({
        supplyVol: 4.0,
        h0: 2.0,
        w1: 0.6,
        w2: 0.2,
        length: 10.0,
        haunchEnabled: true,
        haunchHeight: 1.5,
        haunchLength: 0.3,
        haunchCount: 2,
        slabHaunchEnabled: true,
        slabHaunchSize: 0.2
      });
      assertEqual(inv.isFull, false, '逆台形未達');
      assert(inv.height > 0 && inv.height < 2.0, '逆台形高さ範囲');

      const full = TruckCalculator.calculatePossibleHeight({
        supplyVol: 10.0,
        h0: 2.0,
        w1: 0.3,
        w2: 0.5,
        length: 10.0
      });
      assertEqual(full.isFull, true, '全高完了');
      assertClose(full.height, 2.0, 1e-9, '設計高さ上限');
      assertClose(full.remainderVol, 2.0, 1e-9, '余剰体積');
    }
  },
  {
    name: 'TruckCalculator: ポンプのロス（1台目のみ差引・複数台・境界値）',
    fn: () => {
      // 1台目: 4.25 - 0.30 = 3.95 m³
      const oneTruck = TruckCalculator.calculate({
        largeCap: 4.25,
        countN: 1,
        truckType: 'large',
        pumpEnabled: true,
        pumpLoss: 0.3,
        wallH: 2.0,
        wallW1: 0.3,
        wallW2: 0.5,
        wallL: 10.0
      });
      assertClose(oneTruck.loadedVol, 4.25, 1e-9, '1台積み込み量');
      assertClose(oneTruck.pumpLossVol, 0.3, 1e-9, '1台目ポンプのロス');
      assertClose(oneTruck.supplyVol, 3.95, 1e-9, '1台実打設量');
      const h1 = oneTruck.possibleHeight;
      const checkVol1 = ((0.5 + (0.5 - 0.1 * h1)) / 2) * h1 * 10;
      assertClose(checkVol1, 3.95, 1e-5, 'ポンプ差引後の逆算高さ検算');

      // 2台目: 8.50 - 0.30 = 8.20 m³（2台目以降は差し引かない）
      const twoTrucks = TruckCalculator.calculate({
        largeCap: 4.25,
        countN: 2,
        truckType: 'large',
        pumpEnabled: true,
        pumpLoss: 0.3,
        wallH: 2.0,
        wallW1: 0.3,
        wallW2: 0.5,
        wallL: 10.0
      });
      assertClose(twoTrucks.loadedVol, 8.5, 1e-9, '2台積み込み量');
      assertClose(twoTrucks.pumpLossVol, 0.3, 1e-9, '2台時もロスは1回分');
      assertClose(twoTrucks.supplyVol, 8.2, 1e-9, '2台実打設量');
      assertEqual(twoTrucks.isFull, true, '全高完了(8.0m³)');
      assertClose(twoTrucks.remainderVol, 0.2, 1e-9, '余剰0.20m³');

      // 境界値: 0台・ロス超過・負値
      const zeroTruck = TruckCalculator.calculate({ countN: 0, pumpEnabled: true, pumpLoss: 0.3 });
      assertEqual(zeroTruck.pumpLossVol, 0, '0台時はロス0');
      assertEqual(zeroTruck.supplyVol, 0, '0台時は供給量0');

      const overLoss = TruckCalculator.calculate({
        smallCap: 1.75,
        countN: 1,
        truckType: 'small',
        pumpEnabled: true,
        pumpLoss: 2.0,
        wallH: 2.0,
        wallW1: 0.3,
        wallW2: 0.5,
        wallL: 10.0
      });
      assertEqual(overLoss.supplyVol, 0, 'ロス超過は0クランプ');
      assertEqual(overLoss.possibleHeight, 0, 'ロス超過時の打設可能高さは0');

      const negLoss = TruckCalculator.calculate({ countN: 1, largeCap: 4.25, pumpEnabled: true, pumpLoss: -0.5 });
      assertClose(negLoss.supplyVol, 4.25, 1e-9, '負のロスは0クランプ');
    }
  },
  {
    name: 'CoordinateParser: CSVパース・延長・面積・自己交差・凹多角形保持',
    fn: () => {
      const csv = [
        '点名,X,Y',
        '"P1",0,0',
        'P2,0,4',
        'P3,3,4',
        'P4,3,0'
      ].join('\n');
      const pts = CoordinateParser.parseText(csv);
      assertEqual(pts.length, 4, 'ヘッダースキップ後の点数');
      assertEqual(pts[0].name, 'P1', '引用符除去');

      const len = CoordinateParser.calculateTotalLength(pts, [0, 1, 2]);
      assertClose(len, 7.0, 1e-9, '折れ線総延長');

      const area = CoordinateParser.calculatePolygonArea(pts);
      assertClose(area, 12.0, 1e-9, '長方形面積');
      assertEqual(CoordinateParser.hasSelfIntersection(pts), false, '非交差');

      // 蝶々型（自己交差）
      const bowtie = [pts[0], pts[2], pts[1], pts[3]];
      assertEqual(CoordinateParser.hasSelfIntersection(bowtie), true, '自己交差検知');
    }
  },
  {
    name: 'RetainingWallDb: 検索・追加・削除・CSV往復（引用符とカンマ対応）',
    fn: () => {
      const db = new RetainingWallDb();
      assert(db.items.length >= 18, 'デフォルト件数');
      const added = db.addItem({ name: 'L型, "特注" H2500', totalH: 2.5, stemH: 2.2, w1: 0.2, w2: 0.35, slabT: 0.3 });
      assertEqual(db.getById(added.id).name, 'L型, "特注" H2500', '追加取得');

      const exported = db.exportCsv();
      const db2 = new RetainingWallDb();
      db2.setItems([]);
      const count = db2.parseCsv(exported);
      assertEqual(count, db.items.length, 'CSV往復件数一致');
      const last = db2.items[db2.items.length - 1];
      assertEqual(last.name, 'L型, "特注" H2500', 'カンマ・引用符含む規格名の復元');
      assertClose(last.stemH, 2.2, 1e-9, '底板上高さ復元');
    }
  },
  {
    name: 'EncodingDetector: UTF-8 / Shift-JIS 自動判定デコード',
    fn: () => {
      const utf8Bytes = new TextEncoder().encode('点名,X,Y\nP1,1.0,2.0').buffer;
      assertEqual(EncodingDetector.decode(utf8Bytes), '点名,X,Y\nP1,1.0,2.0', 'UTF-8デコード');

      // Shift-JIS で「点」は 0x93 0x5F
      const sjisBytes = new Uint8Array([0x93, 0x5f, 0x2c, 0x31, 0x2c, 0x32]).buffer;
      assertEqual(EncodingDetector.decode(sjisBytes), '点,1,2', 'Shift-JISデコード');
    }
  },
  {
    name: 'TruckCalculator: 高さ早見表（通常・ポンプ1台目ロス・上限打ち切り・空入力）',
    fn: () => {
      // 全高体積: ((0.3 + 0.5)/2) * 2.0 * 10.0 = 8.0 m³
      // 大型4.25m³ + ポンプ0.30m³ -> 1台目: 3.95m³, 2台目: 8.20m³ (完了・余剰0.20m³)
      const table = TruckCalculator.calculateHeightTable({
        largeCap: 4.25,
        truckType: 'large',
        pumpEnabled: true,
        pumpLoss: 0.3,
        wallH: 2.0,
        wallW1: 0.3,
        wallW2: 0.5,
        wallL: 10.0
      });
      assertEqual(table.rows.length, 2, '2台目で全高完了');
      assertEqual(table.truncated, false, '打ち切りなし');
      assertClose(table.totalFullVol, 8.0, 1e-9, '全高体積');
      assertClose(table.rows[0].supplyVol, 3.95, 1e-9, '1台目実打設量');
      assertClose(table.rows[1].supplyVol, 8.2, 1e-9, '2台目実打設量');
      assertEqual(table.rows[1].isFull, true, '2台目完了フラグ');
      assertClose(table.rows[1].remainderVol, 0.2, 1e-9, '2台目余剰');
      assertClose(table.rows[0].height + table.rows[0].remainingHeight, 2.0, 1e-6, '1台目の到達高さ＋下がり(残り)が設計高さ一致');
      assertClose(table.rows[1].remainingHeight, 0, 1e-9, '完了時の下がり(残り)は0');
      assertClose(table.rows[0].deltaHeight + table.rows[1].deltaHeight, 2.0, 1e-6, '増分合計が設計高さ一致');

      // 上限打ち切り
      const truncated = TruckCalculator.calculateHeightTable({
        smallCap: 1.0,
        truckType: 'small',
        wallH: 5.0,
        wallW1: 1.0,
        wallW2: 1.0,
        wallL: 10.0,
        maxTrucks: 5
      });
      assertEqual(truncated.rows.length, 5, '上限5台で打ち切り');
      assertEqual(truncated.truncated, true, 'truncated=true');

      // 空入力
      const empty = TruckCalculator.calculateHeightTable({ wallH: 0, wallL: 10, wallW1: 0.3, wallW2: 0.5 });
      assertEqual(empty.rows.length, 0, '寸法不正時は空配列');
    }
  },
  {
    name: 'AggregateCalculator: 合算集計（ポンプ1回加算）・発注メモ整形・履歴上限',
    fn: () => {
      const items = [
        { type: 'wall', label: '東側竪壁', dimsText: 'h2.00×L10.00', volNet: 8.0, volLoss: 8.4, lossEnabled: true, lossVal: '5.0' },
        { type: 'slab', label: '底板1工区', dimsText: 'W2.00×L22.00×T0.50', volNet: 22.0, volLoss: 23.1, lossEnabled: true, lossVal: '5.0' }
      ];
      const summary = AggregateCalculator.calculateSummary(items, { pumpEnabled: true, pumpVolume: 0.3 });
      assertEqual(summary.count, 2, '件数');
      assertClose(summary.totalVolNet, 30.0, 1e-9, '設計合計');
      assertClose(summary.totalVolWithLoss, 31.5, 1e-9, 'ロス込合計');
      assertClose(summary.pumpAdd, 0.3, 1e-9, 'ポンプ加算は1回のみ');
      assertClose(summary.totalOrderVol, 31.8, 1e-9, '発注合計');

      // 0件時はポンプONでも0
      const emptySummary = AggregateCalculator.calculateSummary([], { pumpEnabled: true, pumpVolume: 0.3 });
      assertEqual(emptySummary.totalOrderVol, 0, '空リスト時は0');

      const memo = AggregateCalculator.formatOrderMemo(items, summary, {
        largeCap: 4.25,
        smallCap: 1.75,
        pumpEnabled: true,
        date: new Date(2026, 11, 21)
      });
      assert(memo.includes('2026/12/21'), '日付記載');
      assert(memo.includes('東側竪壁'), '明細1記載');
      assert(memo.includes('ポンプ打ち加算 (1回): +0.30 m³'), 'ポンプ加算記載');
      assert(memo.includes('合計必要量: 31.80 m³'), '合計記載');

      const trimmed = AggregateCalculator.trimHistory(Array.from({ length: 60 }, (_, i) => i), 50);
      assertEqual(trimmed.length, 50, '履歴上限50件');
      assertEqual(trimmed[0], 0, '最新が先頭維持');
    }
  },
  {
    name: 'RetainingWallDb: 既存データのID保持更新・バリデーション',
    fn: () => {
      const db = new RetainingWallDb();
      const target = db.items[0];
      const updated = db.updateItem(target.id, {
        name: 'H2.0 改訂版',
        totalH: 2.05,
        stemH: 1.85,
        w1: 0.22,
        w2: 0.24,
        slabT: 0.25
      });
      assert(updated !== null, '更新成功');
      assertEqual(updated.id, target.id, '元のIDを保持');
      assertEqual(db.getById(target.id).name, 'H2.0 改訂版', '更新名が反映');
      assertClose(db.getById(target.id).slabT, 0.25, 1e-9, '更新底板厚が反映');

      assertEqual(db.updateItem(target.id, { name: '   ' }), null, '空名称は拒否');
      assertEqual(db.updateItem('non-existent-id', { name: 'X' }), null, '存在しないIDはnull');
    }
  }
];

export function runAllTests() {
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const t of tests) {
    try {
      t.fn();
      passed++;
      results.push({ name: t.name, ok: true });
    } catch (err) {
      failed++;
      results.push({ name: t.name, ok: false, error: err.message });
    }
  }

  return { passed, failed, total: tests.length, results };
}

// Node.js から直接実行された場合
if (typeof process !== 'undefined' && process.versions && process.versions.node) {
  const summary = runAllTests();
  summary.results.forEach(r => {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}: ${r.name}${r.ok ? '' : ` -> ${r.error}`}`);
  });
  console.log(`\n合計: ${summary.passed}/${summary.total} 成功`);
  if (summary.failed > 0) process.exit(1);
}
