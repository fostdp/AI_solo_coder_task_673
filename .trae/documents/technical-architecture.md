## 1. 架构设计

本系统采用前后端分离架构，前端使用React + Canvas实现交互式铜人展示与动画效果，后端使用Node.js + Express提供RESTful API，SQLite存储穴位参数和针刺快照数据。

```mermaid
graph TD
    subgraph "前端层"
        A["React 18 + TypeScript"]
        B["Canvas 2D 渲染引擎"]
        C["Zustand 状态管理"]
        D["TailwindCSS 3 样式"]
        E["动画系统 (requestAnimationFrame)"]
    end
    
    subgraph "后端层"
        F["Express 4 API服务"]
        G["穴位参数服务"]
        H["针刺快照服务"]
        I["疗效计算引擎"]
    end
    
    subgraph "数据层"
        J["SQLite 数据库"]
        K["穴位数据表"]
        L["经络数据表"]
        M["针刺快照表"]
    end
    
    A --> B
    A --> C
    A --> D
    B --> E
    A <-->|REST API| F
    F --> G
    F --> H
    F --> I
    G --> J
    H --> J
    I --> J
    J --> K
    J --> L
    J --> M
```

## 2. 技术描述

- **前端**：React 18 + TypeScript + Vite 6 + TailwindCSS 3 + Zustand 4
- **初始化工具**：vite-init react-express-ts 模板
- **后端**：Express 4 + TypeScript + ESM
- **数据库**：SQLite 3 + better-sqlite3
- **Canvas渲染**：原生 Canvas 2D API，自定义渲染引擎
- **动画系统**：requestAnimationFrame + 自定义时间轴动画
- **图标**：lucide-react

## 3. 路由定义

| 路由 | 页面/用途 |
|------|----------|
| `/` | 铜人展示主页面 - Canvas铜人渲染、操作面板、疗效评估 |
| `/history` | 历史记录页面 - 针刺快照列表、详情回放 |

## 4. API 定义

### 4.1 TypeScript 类型定义

```typescript
// 穴位类型
interface AcupuncturePoint {
  id: string;
  name: string;
  pinyin: string;
  code: string;
  meridianId: string;
  position: { x: number; y: number; z: number };
  depth: { min: number; max: number; safe: number; unit: string };
  angle: { vertical: number; horizontal: number };
  indications: string[];
  contraindications: string[];
  anatomyLayers: AnatomyLayer[];
  riskLevel: 'low' | 'medium' | 'high';
  riskOrgans: string[];
}

// 经络类型
interface Meridian {
  id: string;
  name: string;
  pinyin: string;
  code: string;
  color: string;
  points: string[];
  path: { x: number; y: number }[];
  description: string;
}

// 解剖层次
interface AnatomyLayer {
  name: string;
  depthFrom: number;
  depthTo: number;
  color: string;
  description: string;
  sensation: string;
}

// 针刺快照
interface NeedlingSnapshot {
  id: string;
  pointId: string;
  pointName: string;
  depth: number;
  angle: number;
  timestamp: number;
  deqiResult: DeqiResult;
  efficacyResult: EfficacyResult;
  riskResult: RiskResult;
  animationData: AnimationFrame[];
}

// 得气结果
interface DeqiResult {
  achieved: boolean;
  intensity: number;
  timing: number;
  sensations: {
    soreness: number;
    numbness: number;
    distension: number;
    pain: number;
  };
  propagation: {
    distance: number;
    direction: string;
    speed: number;
  };
}

// 疗效结果
interface EfficacyResult {
  score: number;
  level: 'excellent' | 'good' | 'fair' | 'poor';
  syndromeMatch: number;
  indications: string[];
  suggestions: string[];
}

// 风险结果
interface RiskResult {
  level: 'safe' | 'caution' | 'danger';
  risks: {
    type: string;
    probability: number;
    severity: string;
    description: string;
  }[];
  penetratedLayers: string[];
  nearOrgans: string[];
  safetyTips: string[];
}

// 动画帧
interface AnimationFrame {
  time: number;
  needleDepth: number;
  deqiIntensity: number;
  sensoryLevel: number;
  activePoints: string[];
}
```

### 4.2 API 接口

| 方法 | 路径 | 描述 | 请求参数 | 响应 |
|------|------|------|----------|------|
| `GET` | `/api/meridians` | 获取所有经络列表 | - | `Meridian[]` |
| `GET` | `/api/meridians/:id` | 获取单条经络详情 | `id: string` | `Meridian` |
| `GET` | `/api/points` | 获取所有穴位列表 | `meridianId?: string` | `AcupuncturePoint[]` |
| `GET` | `/api/points/:id` | 获取穴位详情 | `id: string` | `AcupuncturePoint` |
| `GET` | `/api/points/search` | 搜索穴位 | `q: string` | `AcupuncturePoint[]` |
| `POST` | `/api/calculate/deqi` | 计算得气状态 | `{ pointId, depth, angle, duration }` | `DeqiResult` |
| `POST` | `/api/calculate/efficacy` | 计算疗效 | `{ pointId, depth, angle, syndrome }` | `EfficacyResult` |
| `POST` | `/api/calculate/risk` | 评估风险 | `{ pointId, depth, angle }` | `RiskResult` |
| `POST` | `/api/snapshots` | 保存针刺快照 | `NeedlingSnapshot` | `{ id: string }` |
| `GET` | `/api/snapshots` | 获取快照列表 | `limit?: number, offset?: number` | `NeedlingSnapshot[]` |
| `GET` | `/api/snapshots/:id` | 获取快照详情 | `id: string` | `NeedlingSnapshot` |
| `DELETE` | `/api/snapshots/:id` | 删除快照 | `id: string` | `{ success: boolean }` |

## 5. 服务器架构图

后端采用经典的三层架构，实现关注点分离，便于维护和扩展。

```mermaid
graph TD
    subgraph "API 层 (Controller)"
        A["MeridianController"]
        B["PointController"]
        C["CalculationController"]
        D["SnapshotController"]
    end
    
    subgraph "服务层 (Service)"
        E["MeridianService"]
        F["PointService"]
        G["DeqiCalculationService"]
        H["EfficacyCalculationService"]
        I["RiskAssessmentService"]
        J["SnapshotService"]
    end
    
    subgraph "数据访问层 (Repository)"
        K["MeridianRepository"]
        L["PointRepository"]
        M["SnapshotRepository"]
    end
    
    subgraph "数据库"
        N["SQLite Database"]
    end
    
    A --> E
    B --> F
    C --> G
    C --> H
    C --> I
    D --> J
    E --> K
    F --> L
    J --> M
    G --> L
    H --> L
    I --> L
    K --> N
    L --> N
    M --> N
```

## 6. 数据模型

### 6.1 ER 图

```mermaid
erDiagram
    MERIDIAN ||--o{ ACUPUNCTURE_POINT : contains
    ACUPUNCTURE_POINT ||--o{ ANATOMY_LAYER : has
    ACUPUNCTURE_POINT ||--o{ NEEDLING_SNAPSHOT : referenced_by
    
    MERIDIAN {
        string id PK
        string name
        string pinyin
        string code
        string color
        string path_json
        string description
    }
    
    ACUPUNCTURE_POINT {
        string id PK
        string name
        string pinyin
        string code
        string meridian_id FK
        float position_x
        float position_y
        float position_z
        float depth_min
        float depth_max
        float depth_safe
        float angle_vertical
        float angle_horizontal
        string indications_json
        string contraindications_json
        string risk_level
        string risk_organs_json
    }
    
    ANATOMY_LAYER {
        string id PK
        string point_id FK
        string name
        float depth_from
        float depth_to
        string color
        string description
        string sensation
    }
    
    NEEDLING_SNAPSHOT {
        string id PK
        string point_id FK
        string point_name
        float depth
        float angle
        integer timestamp
        string deqi_result_json
        string efficacy_result_json
        string risk_result_json
        string animation_data_json
    }
```

### 6.2 DDL 语句

```sql
-- 经络表
CREATE TABLE meridians (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  pinyin TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  color TEXT NOT NULL,
  path_json TEXT NOT NULL,
  description TEXT
);

-- 穴位表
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

-- 解剖层次表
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

-- 针刺快照表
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

-- 索引
CREATE INDEX idx_points_meridian ON acupuncture_points(meridian_id);
CREATE INDEX idx_points_code ON acupuncture_points(code);
CREATE INDEX idx_layers_point ON anatomy_layers(point_id);
CREATE INDEX idx_snapshots_point ON needling_snapshots(point_id);
CREATE INDEX idx_snapshots_timestamp ON needling_snapshots(timestamp DESC);
```

### 6.3 初始数据

系统预置14条主要经络和约100个常用穴位的基础数据，包括：
- 手太阴肺经、手阳明大肠经、足阳明胃经等14经脉
- 合谷、内关、足三里、三阴交等常用穴位
- 每个穴位包含位置坐标、安全深度、解剖层次、主治病症等信息

