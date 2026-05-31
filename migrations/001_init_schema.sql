CREATE TABLE meridians (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  pinyin TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  color TEXT NOT NULL,
  path_json TEXT NOT NULL,
  description TEXT
);

CREATE TABLE acupuncture_points (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  pinyin TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  meridian_id TEXT NOT NULL,
  position_x REAL NOT NULL,
  position_y REAL NOT NULL,
  position_z REAL NOT NULL,
  depth_min REAL NOT NULL,
  depth_max REAL NOT NULL,
  depth_safe REAL NOT NULL,
  angle_vertical REAL NOT NULL,
  angle_horizontal REAL NOT NULL,
  indications_json TEXT NOT NULL,
  contraindications_json TEXT NOT NULL,
  risk_level TEXT NOT NULL CHECK(risk_level IN ('low', 'medium', 'high')),
  risk_organs_json TEXT NOT NULL,
  FOREIGN KEY (meridian_id) REFERENCES meridians(id)
);

CREATE TABLE anatomy_layers (
  id TEXT PRIMARY KEY,
  point_id TEXT NOT NULL,
  name TEXT NOT NULL,
  depth_from REAL NOT NULL,
  depth_to REAL NOT NULL,
  color TEXT NOT NULL,
  description TEXT,
  sensation TEXT,
  FOREIGN KEY (point_id) REFERENCES acupuncture_points(id)
);

CREATE TABLE needling_snapshots (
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
  FOREIGN KEY (point_id) REFERENCES acupuncture_points(id)
);

CREATE INDEX idx_points_meridian ON acupuncture_points(meridian_id);
CREATE INDEX idx_points_code ON acupuncture_points(code);
CREATE INDEX idx_layers_point ON anatomy_layers(point_id);
CREATE INDEX idx_snapshots_point ON needling_snapshots(point_id);
CREATE INDEX idx_snapshots_timestamp ON needling_snapshots(timestamp DESC);
