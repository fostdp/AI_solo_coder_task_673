import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { initDatabase } from './db/index.js'

import { MeridianRepository } from './repositories/MeridianRepository.js'
import { PointRepository } from './repositories/PointRepository.js'
import { SnapshotRepository } from './repositories/SnapshotRepository.js'

import { MeridianService } from './services/MeridianService.js'
import { PointService } from './services/PointService.js'
import { AcupunctureFramework } from './services/AcupunctureFramework.js'
import { DeqiCalculationService } from './services/DeqiCalculationService.js'
import { EfficacyCalculationService } from './services/EfficacyCalculationService.js'
import { RiskAssessmentService } from './services/RiskAssessmentService.js'
import { SnapshotService } from './services/SnapshotService.js'

import { MeridianController } from './controllers/MeridianController.js'
import { PointController } from './controllers/PointController.js'
import { CalculationController } from './controllers/CalculationController.js'
import { SnapshotController } from './controllers/SnapshotController.js'

import { createMeridianRoutes } from './routes/meridians.js'
import { createPointRoutes } from './routes/points.js'
import { createCalculationRoutes } from './routes/calculate.js'
import { createSnapshotRoutes } from './routes/snapshots.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

async function initializeApp() {
  const db = await initDatabase()

  const meridianRepo = new MeridianRepository(db)
  const pointRepo = new PointRepository(db)
  const snapshotRepo = new SnapshotRepository(db)
  SnapshotRepository.initTable(db)

  const meridianService = new MeridianService(meridianRepo)
  const pointService = new PointService(pointRepo)

  const framework = new AcupunctureFramework(pointRepo)

  const deqiService = new DeqiCalculationService(framework)
  const efficacyService = new EfficacyCalculationService(framework)
  const riskService = new RiskAssessmentService(framework)
  const snapshotService = new SnapshotService(snapshotRepo, pointRepo, framework)

  const meridianController = new MeridianController(meridianService)
  const pointController = new PointController(pointService)
  const calculationController = new CalculationController(
    deqiService,
    efficacyService,
    riskService,
    framework
  )
  const snapshotController = new SnapshotController(snapshotService)

  app.use('/api/meridians', createMeridianRoutes(meridianController))
  app.use('/api/points', createPointRoutes(pointController))
  app.use('/api/calculate', createCalculationRoutes(calculationController))
  app.use('/api/snapshots', createSnapshotRoutes(snapshotController))

  app.use(
    '/api/health',
    (req: Request, res: Response, next: NextFunction): void => {
      res.status(200).json({
        success: true,
        message: 'ok',
      })
    },
  )

  app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
    console.error('Server error:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Server internal error',
    })
  })

  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: 'API not found',
    })
  })
}

initializeApp().catch((error) => {
  console.error('Failed to initialize app:', error)
})

export default app
