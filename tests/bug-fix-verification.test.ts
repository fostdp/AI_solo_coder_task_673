import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { PointRepository } from '../api/repositories/PointRepository.js';
import { SnapshotRepository } from '../api/repositories/SnapshotRepository.js';
import { AcupunctureFramework } from '../api/services/AcupunctureFramework.js';
import { DeqiCalculationService } from '../api/services/DeqiCalculationService.js';
import { RiskAssessmentService } from '../api/services/RiskAssessmentService.js';
import { EfficacyCalculationService } from '../api/services/EfficacyCalculationService.js';
import { SnapshotService } from '../api/services/SnapshotService.js';
import {
  AcupuncturePoint,
  NeedlingParams,
  ManipulationMethod,
  PreviewRisk,
  AnimationFrame,
  computeDepthStatus,
  DEPTH_ZONES,
  MANIPULATION_MODELS,
  DepthStatus,
} from '../shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AssertionResult {
  passed: boolean;
  label: string;
  expected: string;
  actual: string;
  detail?: string;
}

const results: AssertionResult[] = [];
let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string, expected: string, actual: string, detail?: string) {
  if (condition) {
    passed++;
    results.push({ passed: true, label, expected, actual, detail });
  } else {
    failed++;
    results.push({ passed: false, label, expected, actual, detail });
  }
}

function assertEqual<T>(actual: T, expected: T, label: string, detail?: string) {
  const ok = actual === expected;
  if (!ok) passed; else passed;
  if (ok) {
    passed++;
    results.push({ passed: true, label, expected: String(expected), actual: String(actual), detail });
  } else {
    failed++;
    results.push({ passed: false, label, expected: String(expected), actual: String(actual), detail });
  }
}

function assertGreaterThan(actual: number, threshold: number, label: string, detail?: string) {
  const ok = actual > threshold;
  if (ok) {
    passed++;
    results.push({ passed: true, label, expected: `> ${threshold}`, actual: String(actual), detail });
  } else {
    failed++;
    results.push({ passed: false, label, expected: `> ${threshold}`, actual: String(actual), detail });
  }
}

function assertLessThan(actual: number, threshold: number, label: string, detail?: string) {
  const ok = actual < threshold;
  if (ok) {
    passed++;
    results.push({ passed: true, label, expected: `< ${threshold}`, actual: String(actual), detail });
  } else {
    failed++;
    results.push({ passed: false, label, expected: `< ${threshold}`, actual: String(actual), detail });
  }
}

function assertIncludes(actual: string[], expected: string, label: string, detail?: string) {
  const ok = actual.includes(expected);
  if (ok) {
    passed++;
    results.push({ passed: true, label, expected: `包含 "${expected}"`, actual: JSON.stringify(actual), detail });
  } else {
    failed++;
    results.push({ passed: false, label, expected: `包含 "${expected}"`, actual: JSON.stringify(actual), detail });
  }
}

function assertNotNull<T>(actual: T | null | undefined, label: string, detail?: string) {
  const ok = actual !== null && actual !== undefined;
  if (ok) {
    passed++;
    results.push({ passed: true, label, expected: '非 null/undefined', actual: String(actual), detail });
  } else {
    failed++;
    results.push({ passed: false, label, expected: '非 null/undefined', actual: String(actual), detail });
  }
}

function computePreviewRisk(
  point: AcupuncturePoint,
  depth: number,
  angle: number
): PreviewRisk {
  const ds = computeDepthStatus(depth, point);
  const { riskLevel, riskOrgans, anatomyLayers, contraindications } = point;

  const dangerLayers: string[] = [];
  const organWarnings: string[] = [];

  anatomyLayers.forEach((layer) => {
    if (depth >= layer.depthFrom) {
      const desc = layer.description || '';
      if (desc.includes('延髓') || desc.includes('心脏') || desc.includes('主动脉') || desc.includes('肺')) {
        dangerLayers.push(layer.name);
      }
      if (desc.includes('血管') || desc.includes('静脉') || desc.includes('动脉')) {
        dangerLayers.push(layer.name);
      }
      if (desc.includes('神经')) {
        dangerLayers.push(layer.name);
      }
    }
  });

  if (ds.depthRatio > 0.8) {
    riskOrgans.forEach((organ) => {
      if (organ.includes('心') || organ.includes('延髓') || organ.includes('主动脉')) {
        organWarnings.push(`${organ}：深刺可致严重损伤，甚至危及生命`);
      } else if (organ.includes('肺') || organ.includes('气管')) {
        organWarnings.push(`${organ}：深刺可致气胸或大出血`);
      } else {
        organWarnings.push(`${organ}：深刺可能造成损伤`);
      }
    });
  }

  contraindications.forEach((c) => {
    organWarnings.push(`禁忌：${c}`);
  });

  let level: 'safe' | 'caution' | 'danger' = 'safe';
  let warningMessage = '';

  if (ds.depthRatio > 1.0 && (riskLevel === 'high' || riskOrgans.length > 0)) {
    level = 'danger';
    const zoneName = DEPTH_ZONES[ds.depthZone]?.tcmName || '刺深伤脏';
    warningMessage = `⚠️ 危险！${zoneName}！深度已超过安全线 ${(depth * 10).toFixed(1)}mm，可能损伤${riskOrgans.join('、') || '深层组织'}`;
  } else if (ds.depthRatio > 0.8 && (riskLevel !== 'low' || riskOrgans.length > 0)) {
    level = 'caution';
    warningMessage = `⚡ 谨慎：深度接近安全极限，邻近${riskOrgans.join('、') || '重要结构'}`;
  } else if (ds.depthRatio > 1.0) {
    level = 'caution';
    warningMessage = `深度超过安全范围(${DEPTH_ZONES[ds.depthZone]?.tcmName})，请注意控制`;
  } else if (dangerLayers.length > 0) {
    level = 'caution';
    warningMessage = `已进入危险层次：${dangerLayers.join('、')}`;
  }

  const angleDiff = Math.abs(angle - point.angle.vertical) / 90;
  if (angleDiff > 0.3 && level === 'safe') {
    level = 'caution';
    warningMessage = '进针角度偏差较大，可能降低疗效并增加风险';
  }

  return { level, depthRatio: ds.depthRatio, depthZone: ds.depthZone, penetratedLayers: ds.penetratedLayers, dangerLayers, organWarnings, warningMessage };
}

async function main() {
  const SQL = await initSqlJs({
    locateFile: (file: string) =>
      path.join(__dirname, '..', 'node_modules', 'sql.js', 'dist', file),
  });

  const dbPath = path.join(__dirname, '..', 'data', 'acupuncture.db');
  let db;
  if (fs.existsSync(dbPath)) {
    const buf = fs.readFileSync(dbPath);
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
    const migDir = path.join(__dirname, '..', 'migrations');
    const files = fs.readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort();
    for (const f of files) {
      db.exec(fs.readFileSync(path.join(migDir, f), 'utf-8'));
    }
  }

  const pointRepo = new PointRepository(db);
  const snapshotRepo = new SnapshotRepository(db);
  SnapshotRepository.initTable(db);

  const framework = new AcupunctureFramework(pointRepo);
  const deqiService = new DeqiCalculationService(framework);
  const efficacyService = new EfficacyCalculationService(framework);
  const riskService = new RiskAssessmentService(framework);
  const snapshotService = new SnapshotService(snapshotRepo, pointRepo, framework);

  const allPoints = (() => {
    const r = db.exec('SELECT id FROM acupuncture_points');
    if (r.length === 0) return [];
    return r[0].values.map((v) => v[0] as string);
  })();
  const highRiskPoints = allPoints
    .map((id) => pointRepo.findById(id))
    .filter((p): p is AcupuncturePoint => p !== null && p.riskLevel === 'high');
  const lowRiskPoints = allPoints
    .map((id) => pointRepo.findById(id))
    .filter((p): p is AcupuncturePoint => p !== null && p.riskLevel === 'low');

  console.log('\n' + '='.repeat(70));
  console.log('  针灸铜人教学模拟 - Bug 修复验证测试');
  console.log('='.repeat(70));
  console.log(`  高危穴位: ${highRiskPoints.map((p) => p.name).join(', ')}`);
  console.log(`  低危穴位(前3): ${lowRiskPoints.slice(0, 3).map((p) => p.name).join(', ')}`);
  console.log('='.repeat(70) + '\n');

  // ============================================================
  // BUG 1: 深刺危险穴应触发风险警告
  // ============================================================
  console.log('━'.repeat(70));
  console.log('  BUG 1: 深刺危险穴深度从浅到深时是否触发风险警告');
  console.log('━'.repeat(70) + '\n');

  const dangerPoint = highRiskPoints[0];
  if (dangerPoint) {
    console.log(`  测试穴位: ${dangerPoint.name} (${dangerPoint.code})`);
    console.log(`  风险等级: ${dangerPoint.riskLevel}`);
    console.log(`  邻近器官: ${dangerPoint.riskOrgans.join(', ')}`);
    console.log(`  安全深度: ${dangerPoint.depth.safe}, 最大深度: ${dangerPoint.depth.max}\n`);

    const testDepths = [
      { depth: dangerPoint.depth.min, label: '最小深度(浅刺)' },
      { depth: dangerPoint.depth.safe * 0.5, label: '安全深度50%' },
      { depth: dangerPoint.depth.safe * 0.8, label: '安全深度80%' },
      { depth: dangerPoint.depth.safe, label: '安全深度(标准)' },
      { depth: dangerPoint.depth.safe * 1.1, label: '安全深度110%(超安全线)' },
      { depth: dangerPoint.depth.safe * 1.5, label: '安全深度150%(深刺)' },
      { depth: dangerPoint.depth.max, label: '最大深度(极限)' },
    ];

    const riskProgression: string[] = [];

    for (const { depth, label } of testDepths) {
      const preview = computePreviewRisk(dangerPoint, depth, 90);
      const risk = riskService.assessRisk({ pointId: dangerPoint.id, depth, angle: 90 });
      riskProgression.push(preview.level);

      console.log(`  [${label}] depth=${depth.toFixed(3)}`);
      console.log(`    前端预览: level=${preview.level}, depthRatio=${(preview.depthRatio * 100).toFixed(0)}%, warning="${preview.warningMessage.slice(0, 40)}..."`);
      console.log(`    后端评估: level=${risk.level}, risks=${risk.risks.length}, nearOrgans=[${risk.nearOrgans.join(',')}]\n`);
    }

    assert(
      riskProgression[0] === 'safe' || riskProgression[0] === 'caution',
      `[BUG1-1] ${dangerPoint.name}最小深度应safe或caution`,
      'safe 或 caution',
      riskProgression[0],
      `depth=${testDepths[0].depth}`
    );

    assertEqual(
      riskProgression[riskProgression.length - 1],
      'danger',
      `[BUG1-2] ${dangerPoint.name}最大深度必须danger`,
      `depth=${testDepths[testDepths.length - 1].depth}`
    );

    assert(
      riskProgression.indexOf('danger') >= 0,
      `[BUG1-3] ${dangerPoint.name}风险等级必须从safe/caution升级到danger`,
      '包含 danger',
      riskProgression.join(' → '),
      `完整递进: ${riskProgression.join(' → ')}`
    );

    const deepRisk = riskService.assessRisk({
      pointId: dangerPoint.id,
      depth: dangerPoint.depth.safe * 1.5,
      angle: 90,
    });
    assert(
      deepRisk.risks.length > 0,
      `[BUG1-4] ${dangerPoint.name}深刺时应有具体风险条目`,
      '> 0',
      String(deepRisk.risks.length),
      JSON.stringify(deepRisk.risks.map((r) => r.type))
    );

    assert(
      deepRisk.nearOrgans.length > 0,
      `[BUG1-5] ${dangerPoint.name}深刺时应显示邻近器官`,
      '> 0',
      String(deepRisk.nearOrgans.length),
      `nearOrgans: ${deepRisk.nearOrgans.join(', ')}`
    );

    const deepPreview = computePreviewRisk(dangerPoint, dangerPoint.depth.safe * 1.5, 90);
    assert(
      deepPreview.organWarnings.length > 0,
      `[BUG1-6] ${dangerPoint.name}前端预览深刺时应有器官警告`,
      '> 0',
      String(deepPreview.organWarnings.length),
      deepPreview.organWarnings.join('; ')
    );

    assert(
      deepPreview.warningMessage.length > 0,
      `[BUG1-7] ${dangerPoint.name}前端预览深刺时应有警告消息`,
      '非空',
      deepPreview.warningMessage ? `"${deepPreview.warningMessage.slice(0, 50)}..."` : '(空)',
      `level=${deepPreview.level}`
    );

    if (highRiskPoints.length > 1) {
      const secondPoint = highRiskPoints[1];
      const secondDeepRisk = riskService.assessRisk({
        pointId: secondPoint.id,
        depth: secondPoint.depth.safe * 1.5,
        angle: 90,
      });
      assertEqual(
        secondDeepRisk.level,
        'danger',
        `[BUG1-8] ${secondPoint.name}深刺也应danger`,
        `depth=${(secondPoint.depth.safe * 1.5).toFixed(3)}`
      );
    }

    console.log('\n  --- 对比：低危穴位深刺风险 ---');
    if (lowRiskPoints.length > 0) {
      const safePoint = lowRiskPoints[0];
      const safeDeepRisk = riskService.assessRisk({
        pointId: safePoint.id,
        depth: safePoint.depth.safe,
        angle: safePoint.angle.vertical,
      });
      assert(
        safeDeepRisk.level === 'safe' || safeDeepRisk.level === 'caution',
        `[BUG1-9] ${safePoint.name}(低危)安全深度+标准角度应safe或caution`,
        'safe 或 caution',
        safeDeepRisk.level,
        `depth=${safePoint.depth.safe}, angle=${safePoint.angle.vertical}`
      );
      assert(
        safeDeepRisk.level !== 'danger',
        `[BUG1-10] ${safePoint.name}(低危)安全深度绝不应danger`,
        '≠ danger',
        safeDeepRisk.level,
        `低危穴位安全深度下不应触发danger级别`
      );
      console.log(`  ${safePoint.name} 安全深度+标准角度 → level=${safeDeepRisk.level}`);
    }
  } else {
    failed++;
    results.push({ passed: false, label: '[BUG1-SKIP]', expected: '找到高危穴位', actual: '无高危穴位', detail: '数据库中缺少高危穴位数据' });
  }

  // ============================================================
  // BUG 2: 不同手法下得气感应应变化
  // ============================================================
  console.log('\n' + '━'.repeat(70));
  console.log('  BUG 2: 不同手法下得气感应是否变化');
  console.log('━'.repeat(70) + '\n');

  const testPoint = highRiskPoints[0] || lowRiskPoints[0];
  if (testPoint) {
    console.log(`  测试穴位: ${testPoint.name} (${testPoint.code})\n`);

    const methods: ManipulationMethod[] = ['tiCha', 'nianZhuan', 'bu', 'xie'];
    const methodLabels: Record<ManipulationMethod, string> = {
      tiCha: '提插法',
      nianZhuan: '捻转法',
      bu: '补法',
      xie: '泻法',
    };

    const N = 50;
    const aggregated: Record<string, {
      avgIntensity: number;
      avgSoreness: number;
      avgNumbness: number;
      avgDistension: number;
      avgPain: number;
      avgPropDist: number;
      avgSpeed: number;
    }> = {};

    const noManipResults: DeqiResult[] = [];
    for (let i = 0; i < N; i++) {
      noManipResults.push(deqiService.calculateDeqi({ pointId: testPoint.id, depth: testPoint.depth.safe, angle: 90 }));
    }
    aggregated['none'] = {
      avgIntensity: noManipResults.reduce((s, r) => s + r.intensity, 0) / N,
      avgSoreness: noManipResults.reduce((s, r) => s + r.sensations.soreness, 0) / N,
      avgNumbness: noManipResults.reduce((s, r) => s + r.sensations.numbness, 0) / N,
      avgDistension: noManipResults.reduce((s, r) => s + r.sensations.distension, 0) / N,
      avgPain: noManipResults.reduce((s, r) => s + r.sensations.pain, 0) / N,
      avgPropDist: noManipResults.reduce((s, r) => s + r.propagation.distance, 0) / N,
      avgSpeed: noManipResults.reduce((s, r) => s + r.propagation.speed, 0) / N,
    };

    for (const method of methods) {
      const resArr: DeqiResult[] = [];
      for (let i = 0; i < N; i++) {
        resArr.push(deqiService.calculateDeqi({
          pointId: testPoint.id,
          depth: testPoint.depth.safe,
          angle: 90,
          manipulation: { method, amplitude: 0.7, frequency: 0.7, retentionTime: 15 },
        }));
      }
      aggregated[method] = {
        avgIntensity: resArr.reduce((s, r) => s + r.intensity, 0) / N,
        avgSoreness: resArr.reduce((s, r) => s + r.sensations.soreness, 0) / N,
        avgNumbness: resArr.reduce((s, r) => s + r.sensations.numbness, 0) / N,
        avgDistension: resArr.reduce((s, r) => s + r.sensations.distension, 0) / N,
        avgPain: resArr.reduce((s, r) => s + r.sensations.pain, 0) / N,
        avgPropDist: resArr.reduce((s, r) => s + r.propagation.distance, 0) / N,
        avgSpeed: resArr.reduce((s, r) => s + r.propagation.speed, 0) / N,
      };
    }

    console.log('  方法      | 得气强度 | 酸    | 麻    | 胀    | 痛    | 传感距离 | 速度');
    console.log('  ' + '-'.repeat(78));
    const allKeys = ['none', ...methods] as const;
    for (const key of allKeys) {
      const a = aggregated[key];
      const label = key === 'none' ? '无手法    ' : methodLabels[key] + '  ';
      console.log(`  ${label}| ${a.avgIntensity.toFixed(3)} | ${a.avgSoreness.toFixed(3)} | ${a.avgNumbness.toFixed(3)} | ${a.avgDistension.toFixed(3)} | ${a.avgPain.toFixed(3)} | ${a.avgPropDist.toFixed(2)}   | ${a.avgSpeed.toFixed(2)}`);
    }
    console.log('');

    for (const method of methods) {
      const diff = Math.abs(aggregated[method].avgIntensity - aggregated.none.avgIntensity);
      assert(
        aggregated[method].avgIntensity !== aggregated.none.avgIntensity,
        `[BUG2-1] ${methodLabels[method]}与无手法的得气强度应不同`,
        `≠ ${aggregated.none.avgIntensity.toFixed(3)}`,
        aggregated[method].avgIntensity.toFixed(3),
        `差异=${diff.toFixed(4)}`
      );
    }

    const nianZhuanNumbness = aggregated.nianZhuan.avgNumbness;
    const noManipNumbness = aggregated.none.avgNumbness;
    assert(
      nianZhuanNumbness > noManipNumbness,
      `[BUG2-2] 捻转法麻感应高于无手法`,
      `> ${noManipNumbness.toFixed(3)}`,
      nianZhuanNumbness.toFixed(3),
      '捻转法sensationShift.numbness=+0.2，应增加麻感'
    );

    const buPropDist = aggregated.bu.avgPropDist;
    const noManipPropDist = aggregated.none.avgPropDist;
    assert(
      buPropDist > noManipPropDist,
      `[BUG2-3] 补法传感距离应大于无手法`,
      `> ${noManipPropDist.toFixed(2)}`,
      buPropDist.toFixed(2),
      '补法propagationMultiplier=1.35，应增大传导'
    );

    const xiePain = aggregated.xie.avgPain;
    const noManipPain = aggregated.none.avgPain;
    assert(
      xiePain > noManipPain,
      `[BUG2-4] 泻法痛感应高于无手法`,
      `> ${noManipPain.toFixed(3)}`,
      xiePain.toFixed(3),
      '泻法sensationShift.pain=+0.15，应增加痛感'
    );

    const tiChaSoreness = aggregated.tiCha.avgSoreness;
    const noManipSoreness = aggregated.none.avgSoreness;
    assert(
      tiChaSoreness > noManipSoreness,
      `[BUG2-5] 提插法酸感应高于无手法`,
      `> ${noManipSoreness.toFixed(3)}`,
      tiChaSoreness.toFixed(3),
      '提插法sensationShift.soreness=+0.15，应增加酸感'
    );

    const intensities = methods.map((m) => aggregated[m].avgIntensity);
    const allDifferent = new Set(intensities.map((v) => Math.round(v * 100))).size === methods.length;
    assert(
      allDifferent,
      `[BUG2-6] 四种手法得气强度应互不相同`,
      '4种不同值',
      intensities.map((v) => v.toFixed(3)).join(', '),
      '各手法intensityMultiplier不同'
    );

    console.log('\n  --- 手法幅度/频率对得气的影响 ---');
    const ampLow = deqiService.calculateDeqi({
      pointId: testPoint.id, depth: testPoint.depth.safe, angle: 90,
      manipulation: { method: 'nianZhuan', amplitude: 0.2, frequency: 0.7, retentionTime: 15 },
    });
    const ampHigh = deqiService.calculateDeqi({
      pointId: testPoint.id, depth: testPoint.depth.safe, angle: 90,
      manipulation: { method: 'nianZhuan', amplitude: 1.0, frequency: 0.7, retentionTime: 15 },
    });
    assert(
      ampHigh.intensity >= ampLow.intensity,
      `[BUG2-7] 高幅度捻转法得气强度应≥低幅度`,
      `${ampHigh.intensity} >= ${ampLow.intensity}`,
      `${ampHigh.intensity} vs ${ampLow.intensity}`,
      'amplitude 0.2 vs 1.0'
    );
  } else {
    failed++;
    results.push({ passed: false, label: '[BUG2-SKIP]', expected: '找到穴位', actual: '无穴位数据', detail: '' });
  }

  // ============================================================
  // BUG 3: 后端针刺快照是否增加深度记录
  // ============================================================
  console.log('\n' + '━'.repeat(70));
  console.log('  BUG 3: 后端针刺数据是否已增加深度记录');
  console.log('━'.repeat(70) + '\n');

  if (testPoint) {
    const testFrames: AnimationFrame[] = [
      { time: 0, needleDepth: 0, deqiIntensity: 0, sensoryLevel: 0, activePoints: [testPoint.id] },
      { time: 1, needleDepth: 0.3, deqiIntensity: 0.2, sensoryLevel: 0.15, activePoints: [testPoint.id] },
      { time: 2.5, needleDepth: testPoint.depth.safe, deqiIntensity: 0.75, sensoryLevel: 0.65, activePoints: [testPoint.id] },
      { time: 4, needleDepth: testPoint.depth.safe, deqiIntensity: 0.8, sensoryLevel: 0.7, activePoints: [testPoint.id] },
      { time: 5, needleDepth: 0, deqiIntensity: 0, sensoryLevel: 0, activePoints: [] },
    ];

    const testParams: NeedlingParams = {
      pointId: testPoint.id,
      depth: testPoint.depth.safe,
      angle: 90,
      manipulation: { method: 'tiCha', amplitude: 0.6, frequency: 0.7, retentionTime: 15 },
    };

    const testSummary = {
      maxDepthReached: testPoint.depth.safe,
      averageDepth: (0 + 0.3 + testPoint.depth.safe + testPoint.depth.safe + 0) / 5,
      maxDeqiIntensity: 0.8,
      totalRetentionTime: 15,
      deqiAchievedFrame: 2,
      totalFrames: 5,
    };

    const snapshot = snapshotService.createSnapshot(testParams, testFrames, testSummary);

    assertNotNull(snapshot.needlingParams, '[BUG3-1] 快照应包含needlingParams字段');
    assertNotNull(snapshot.animationSummary, '[BUG3-2] 快照应包含animationSummary字段');

    if (snapshot.needlingParams) {
      assertEqual(
        snapshot.needlingParams.depth,
        testPoint.depth.safe,
        '[BUG3-3] needlingParams.depth应记录实际针刺深度',
        `expected=${testPoint.depth.safe}, actual=${snapshot.needlingParams.depth}`
      );

      assertEqual(
        snapshot.needlingParams.angle,
        90,
        '[BUG3-4] needlingParams.angle应记录进针角度',
        `actual=${snapshot.needlingParams.angle}`
      );

      assertNotNull(
        snapshot.needlingParams.manipulation,
        '[BUG3-5] needlingParams应包含手法数据',
        `method=${snapshot.needlingParams.manipulation?.method}, amp=${snapshot.needlingParams.manipulation?.amplitude}`
      );

      if (snapshot.needlingParams.manipulation) {
        assertEqual(
          snapshot.needlingParams.manipulation.method,
          'tiCha',
          '[BUG3-6] 手法类型应正确记录为提插法',
          `actual=${snapshot.needlingParams.manipulation.method}`
        );
        assertEqual(
          snapshot.needlingParams.manipulation.amplitude,
          0.6,
          '[BUG3-7] 手法幅度应正确记录',
          `actual=${snapshot.needlingParams.manipulation.amplitude}`
        );
        assertEqual(
          snapshot.needlingParams.manipulation.retentionTime,
          15,
          '[BUG3-8] 留针时间应正确记录',
          `actual=${snapshot.needlingParams.manipulation.retentionTime}`
        );
      }
    }

    if (snapshot.animationSummary) {
      assertEqual(
        snapshot.animationSummary.maxDepthReached,
        testPoint.depth.safe,
        '[BUG3-9] animationSummary.maxDepthReached应记录最大深度',
        `expected=${testPoint.depth.safe}, actual=${snapshot.animationSummary.maxDepthReached}`
      );

      assertGreaterThan(
        snapshot.animationSummary.averageDepth,
        0,
        '[BUG3-10] animationSummary.averageDepth应大于0',
        `actual=${snapshot.animationSummary.averageDepth}`
      );

      assertEqual(
        snapshot.animationSummary.maxDeqiIntensity,
        0.8,
        '[BUG3-11] animationSummary.maxDeqiIntensity应记录峰值得气',
        `actual=${snapshot.animationSummary.maxDeqiIntensity}`
      );

      assertEqual(
        snapshot.animationSummary.totalRetentionTime,
        15,
        '[BUG3-12] animationSummary.totalRetentionTime应记录留针时间',
        `actual=${snapshot.animationSummary.totalRetentionTime}`
      );

      assertEqual(
        snapshot.animationSummary.deqiAchievedFrame,
        2,
        '[BUG3-13] animationSummary.deqiAchievedFrame应记录得气帧',
        `actual=${snapshot.animationSummary.deqiAchievedFrame}`
      );

      assertEqual(
        snapshot.animationSummary.totalFrames,
        5,
        '[BUG3-14] animationSummary.totalFrames应记录总帧数',
        `actual=${snapshot.animationSummary.totalFrames}`
      );
    }

    console.log('\n  --- 快照持久化读取验证 ---');
    const readBack = snapshotRepo.findById(snapshot.id);
    assertNotNull(readBack, '[BUG3-15] 快照应能通过ID从数据库读回');
    if (readBack) {
      assertNotNull(readBack.needlingParams, '[BUG3-16] 读回的快照应包含needlingParams');
      assertNotNull(readBack.animationSummary, '[BUG3-17] 读回的快照应包含animationSummary');

      if (readBack.needlingParams) {
        assertEqual(
          readBack.needlingParams.depth,
          testPoint.depth.safe,
          '[BUG3-18] 读回的深度值应与写入一致',
          `write=${testPoint.depth.safe}, read=${readBack.needlingParams.depth}`
        );
      }

      if (readBack.animationSummary) {
        assertEqual(
          readBack.animationSummary.maxDepthReached,
          testPoint.depth.safe,
          '[BUG3-19] 读回的最大深度应与写入一致',
          `write=${testPoint.depth.safe}, read=${readBack.animationSummary.maxDepthReached}`
        );
      }
    }

    console.log('\n  --- 无手法快照兼容性验证 ---');
    const noManipParams: NeedlingParams = {
      pointId: testPoint.id,
      depth: testPoint.depth.safe * 0.5,
      angle: 90,
    };
    const noManipFrames: AnimationFrame[] = [
      { time: 0, needleDepth: 0, deqiIntensity: 0, sensoryLevel: 0, activePoints: [] },
      { time: 2.5, needleDepth: testPoint.depth.safe * 0.5, deqiIntensity: 0.4, sensoryLevel: 0.35, activePoints: [testPoint.id] },
    ];
    const noManipSnap = snapshotService.createSnapshot(noManipParams, noManipFrames);
    assertNotNull(noManipSnap.needlingParams, '[BUG3-20] 无手法快照也应包含needlingParams');
    assertEqual(
      noManipSnap.needlingParams?.depth,
      testPoint.depth.safe * 0.5,
      '[BUG3-21] 无手法快照深度应正确',
      `actual=${noManipSnap.needlingParams?.depth}`
    );
    if (noManipSnap.animationSummary) {
      assertEqual(
        noManipSnap.animationSummary.maxDepthReached,
        testPoint.depth.safe * 0.5,
        '[BUG3-22] 无手法快照最大深度应正确',
        `actual=${noManipSnap.animationSummary.maxDepthReached}`
      );
    }

    console.log('\n  --- findAll 批量读取验证 ---');
    const allSnaps = snapshotRepo.findAll(10);
    assert(
      allSnaps.length > 0,
      '[BUG3-23] findAll应返回快照',
      '> 0',
      String(allSnaps.length)
    );
    if (allSnaps.length > 0) {
      const first = allSnaps[0];
      assertNotNull(first.needlingParams, '[BUG3-24] 批量读回的快照应包含needlingParams');
      assertNotNull(first.animationSummary, '[BUG3-25] 批量读回的快照应包含animationSummary');
    }
  } else {
    failed++;
    results.push({ passed: false, label: '[BUG3-SKIP]', expected: '找到穴位', actual: '无穴位数据', detail: '' });
  }

  // ============================================================
  // 结果汇总
  // ============================================================
  console.log('\n' + '='.repeat(70));
  console.log('  测试结果汇总');
  console.log('='.repeat(70));
  console.log(`  总计: ${passed + failed}  通过: ${passed}  失败: ${failed}`);
  console.log('='.repeat(70));

  if (failed > 0) {
    console.log('\n  ❌ 失败用例明细:');
    console.log('  ' + '-'.repeat(66));
    const failResults = results.filter((r) => !r.passed);
    for (const r of failResults) {
      console.log(`  [FAIL] ${r.label}`);
      console.log(`         期望: ${r.expected}`);
      console.log(`         实际: ${r.actual}`);
      if (r.detail) console.log(`         详情: ${r.detail}`);
      console.log('');
    }
  }

  console.log('\n  ✅ 通过用例:');
  console.log('  ' + '-'.repeat(66));
  const passResults = results.filter((r) => r.passed);
  for (const r of passResults) {
    console.log(`  [PASS] ${r.label}  (期望: ${r.expected}, 实际: ${r.actual})`);
  }

  console.log('\n' + '='.repeat(70));
  if (failed === 0) {
    console.log('  🎉 全部测试通过！');
  } else {
    console.log(`  ⚠️ 有 ${failed} 个测试失败，请检查上方明细`);
  }
  console.log('='.repeat(70) + '\n');

  db.close();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('测试运行出错:', err);
  process.exit(2);
});
