import { AcupuncturePoint } from '../../shared/types.js';
import { PointRepository } from '../repositories/PointRepository.js';

export class PointService {
  private repository: PointRepository;

  constructor(repository: PointRepository) {
    this.repository = repository;
  }

  getAllPoints(meridianId?: string): AcupuncturePoint[] {
    return this.repository.findAll(meridianId);
  }

  getPointById(id: string): AcupuncturePoint | null {
    return this.repository.findById(id);
  }

  searchPoints(query: string): AcupuncturePoint[] {
    if (!query || query.trim().length < 1) {
      return [];
    }
    return this.repository.search(query.trim());
  }
}
