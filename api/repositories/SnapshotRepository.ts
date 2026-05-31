import { Database } from 'sql.js';
import { NeedlingSnapshot, DepthRecord } from '../../shared/types.js';

const ALL_COLUMNS = `id, point_id, point_name, depth, angle, timestamp,
  deqi_result_json, efficacy_result_json, risk_result_json, animation_data_json,
  needling_params_json, animation_summary_json, depth_record_json`;

export class SnapshotRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  static initTable(db: Database): void {
    db.run(`
      CREATE TABLE IF NOT EXISTS needling_snapshots (
        id TEXT PRIMARY KEY,
        point_id TEXT NOT NULL,
        point_name TEXT NOT NULL,
        depth REAL NOT NULL,
        angle REAL NOT NULL,
        timestamp INTEGER NOT NULL,
        deqi_result_json TEXT NOT NULL,
        efficacy_result_json TEXT NOT NULL,
        risk_result_json TEXT NOT NULL,
        animation_data_json TEXT NOT NULL,
        needling_params_json TEXT,
        animation_summary_json TEXT,
        depth_record_json TEXT
      )
    `);

    try { db.run(`ALTER TABLE needling_snapshots ADD COLUMN needling_params_json TEXT`); } catch {}
    try { db.run(`ALTER TABLE needling_snapshots ADD COLUMN animation_summary_json TEXT`); } catch {}
    try { db.run(`ALTER TABLE needling_snapshots ADD COLUMN depth_record_json TEXT`); } catch {}
  }

  findAll(limit?: number, offset?: number): NeedlingSnapshot[] {
    let sql = `SELECT ${ALL_COLUMNS} FROM needling_snapshots ORDER BY timestamp DESC`;
    if (limit !== undefined) sql += ` LIMIT ${limit}`;
    if (offset !== undefined) sql += ` OFFSET ${offset}`;
    const results = this.db.exec(sql);
    if (results.length === 0) return [];
    const columns = results[0].columns;
    return results[0].values.map((row) => {
      const obj: any = {};
      columns.forEach((col, i) => { obj[col] = (row as any[])[i]; });
      return this.rowToSnapshot(obj);
    });
  }

  findById(id: string): NeedlingSnapshot | null {
    const results = this.db.exec(`SELECT ${ALL_COLUMNS} FROM needling_snapshots WHERE id = '${id}'`);
    if (results.length === 0 || results[0].values.length === 0) return null;
    const columns = results[0].columns;
    const obj: any = {};
    columns.forEach((col, i) => { obj[col] = (results[0].values[0] as any[])[i]; });
    return this.rowToSnapshot(obj);
  }

  create(snapshot: NeedlingSnapshot): NeedlingSnapshot {
    const id = snapshot.id || `snap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const paramsJson = snapshot.needlingParams ? this.safeJson(snapshot.needlingParams) : 'NULL';
    const summaryJson = snapshot.animationSummary ? this.safeJson(snapshot.animationSummary) : 'NULL';
    const depthRecordJson = snapshot.depthRecord ? this.safeJson(snapshot.depthRecord) : 'NULL';

    this.db.run(`
      INSERT INTO needling_snapshots (
        id, point_id, point_name, depth, angle, timestamp,
        deqi_result_json, efficacy_result_json, risk_result_json, animation_data_json,
        needling_params_json, animation_summary_json, depth_record_json
      ) VALUES (
        '${id}',
        '${snapshot.pointId}',
        '${snapshot.pointName}',
        ${snapshot.depth},
        ${snapshot.angle},
        ${snapshot.timestamp},
        ${this.safeJson(snapshot.deqiResult)},
        ${this.safeJson(snapshot.efficacyResult)},
        ${this.safeJson(snapshot.riskResult)},
        ${this.safeJson(snapshot.animationData)},
        ${paramsJson},
        ${summaryJson},
        ${depthRecordJson}
      )
    `);

    return { ...snapshot, id };
  }

  delete(id: string): boolean {
    this.db.run(`DELETE FROM needling_snapshots WHERE id = '${id}'`);
    return true;
  }

  private safeJson(obj: any): string {
    return `'${JSON.stringify(obj).replace(/'/g, "''")}'`;
  }

  private rowToSnapshot(row: any): NeedlingSnapshot {
    return {
      id: row.id,
      pointId: row.point_id,
      pointName: row.point_name,
      depth: row.depth,
      angle: row.angle,
      timestamp: row.timestamp,
      deqiResult: JSON.parse(row.deqi_result_json),
      efficacyResult: JSON.parse(row.efficacy_result_json),
      riskResult: JSON.parse(row.risk_result_json),
      animationData: JSON.parse(row.animation_data_json),
      needlingParams: row.needling_params_json ? JSON.parse(row.needling_params_json) : undefined,
      animationSummary: row.animation_summary_json ? JSON.parse(row.animation_summary_json) : undefined,
      depthRecord: row.depth_record_json ? JSON.parse(row.depth_record_json) : undefined,
    };
  }
}
