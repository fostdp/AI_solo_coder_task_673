import { Database } from 'sql.js';
import { AcupuncturePoint, AnatomyLayer } from '../../shared/types.js';

export class PointRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  findAll(meridianId?: string): AcupuncturePoint[] {
    let sql = `
      SELECT id, name, pinyin, code, meridian_id, position_x, position_y, position_z,
             depth_min, depth_max, depth_safe, angle_vertical, angle_horizontal,
             indications_json, contraindications_json, risk_level, risk_organs_json
      FROM acupuncture_points
    `;
    if (meridianId) {
      sql += ` WHERE meridian_id = '${meridianId}'`;
    }
    sql += ' ORDER BY code';

    const results = this.db.exec(sql);
    if (results.length === 0) return [];
    const rows = results[0].values as any[][];
    const columns = results[0].columns;
    return rows.map((row) => {
      const obj: any = {};
      columns.forEach((col, i) => {
        obj[col] = row[i];
      });
      return this.rowToPoint(obj);
    });
  }

  findById(id: string): AcupuncturePoint | null {
    const results = this.db.exec(`
      SELECT id, name, pinyin, code, meridian_id, position_x, position_y, position_z,
             depth_min, depth_max, depth_safe, angle_vertical, angle_horizontal,
             indications_json, contraindications_json, risk_level, risk_organs_json
      FROM acupuncture_points
      WHERE id = '${id}'
    `);
    if (results.length === 0 || results[0].values.length === 0) return null;
    
    const row = results[0].values[0] as any[];
    const columns = results[0].columns;
    const obj: any = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });

    const point = this.rowToPoint(obj);
    point.anatomyLayers = this.findAnatomyLayersByPointId(id);
    return point;
  }

  search(query: string): AcupuncturePoint[] {
    const searchTerm = `%${query}%`;
    const results = this.db.exec(`
      SELECT id, name, pinyin, code, meridian_id, position_x, position_y, position_z,
             depth_min, depth_max, depth_safe, angle_vertical, angle_horizontal,
             indications_json, contraindications_json, risk_level, risk_organs_json
      FROM acupuncture_points
      WHERE name LIKE '${searchTerm}' OR pinyin LIKE '${searchTerm}' OR code LIKE '${searchTerm}'
      ORDER BY code
    `);
    if (results.length === 0) return [];
    const rows = results[0].values as any[][];
    const columns = results[0].columns;
    return rows.map((row) => {
      const obj: any = {};
      columns.forEach((col, i) => {
        obj[col] = row[i];
      });
      return this.rowToPoint(obj);
    });
  }

  private findAnatomyLayersByPointId(pointId: string): AnatomyLayer[] {
    const results = this.db.exec(`
      SELECT id, point_id, name, depth_from, depth_to, color, description, sensation
      FROM anatomy_layers
      WHERE point_id = '${pointId}'
      ORDER BY depth_from
    `);
    if (results.length === 0) return [];
    const rows = results[0].values as any[][];
    const columns = results[0].columns;
    return rows.map((row) => {
      const obj: any = {};
      columns.forEach((col, i) => {
        obj[col] = row[i];
      });
      return {
        id: obj.id,
        pointId: obj.point_id,
        name: obj.name,
        depthFrom: obj.depth_from,
        depthTo: obj.depth_to,
        color: obj.color,
        description: obj.description,
        sensation: obj.sensation,
      };
    });
  }

  private rowToPoint(row: any): AcupuncturePoint {
    return {
      id: row.id,
      name: row.name,
      pinyin: row.pinyin,
      code: row.code,
      meridianId: row.meridian_id,
      position: {
        x: row.position_x,
        y: row.position_y,
        z: row.position_z,
      },
      depth: {
        min: row.depth_min,
        max: row.depth_max,
        safe: row.depth_safe,
        unit: 'cun',
      },
      angle: {
        vertical: row.angle_vertical,
        horizontal: row.angle_horizontal,
      },
      indications: JSON.parse(row.indications_json),
      contraindications: JSON.parse(row.contraindications_json),
      anatomyLayers: [],
      riskLevel: row.risk_level as 'low' | 'medium' | 'high',
      riskOrgans: JSON.parse(row.risk_organs_json),
    };
  }
}
