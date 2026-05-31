import { Database } from 'sql.js';
import { Meridian } from '../../shared/types.js';

export class MeridianRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  findAll(): Meridian[] {
    const results = this.db.exec(`
      SELECT id, name, pinyin, code, color, path_json, description
      FROM meridians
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
      return this.rowToMeridian(obj);
    });
  }

  findById(id: string): Meridian | null {
    const results = this.db.exec(`
      SELECT id, name, pinyin, code, color, path_json, description
      FROM meridians
      WHERE id = '${id}'
    `);
    if (results.length === 0 || results[0].values.length === 0) return null;
    const row = results[0].values[0] as any[];
    const columns = results[0].columns;
    const obj: any = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return this.rowToMeridian(obj);
  }

  private rowToMeridian(row: any): Meridian {
    return {
      id: row.id,
      name: row.name,
      pinyin: row.pinyin,
      code: row.code,
      color: row.color,
      points: [],
      path: JSON.parse(row.path_json),
      description: row.description,
    };
  }
}
